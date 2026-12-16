'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { actorKey } = require('./provider-events.cjs');
const { classifyAntigravityTool } = require('./antigravity-tool.cjs');

const provider = 'antigravity-cli';
const roots = ['antigravity', 'antigravity-cli', 'antigravity-acp'];
const limit = 96, tailBytes = 64 * 1024, freshMs = 180000;
const validId = value => typeof value === 'string' && /^[\w-][\w.-]{0,255}$/.test(value);
const timestamp = value => typeof value === 'string' && /^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value)
  ? Date.parse(value.replace(' ', 'T')) : NaN;
function signature(file, optional = false) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: !optional });
  if (!stat) return '';
  if (!stat.isFile()) throw Object.assign(new Error(), { code: 'UNSAFE_SOURCE' });
  return [stat.ino, stat.size, stat.mtimeMs, stat.ctimeMs].join(':');
}

// Read the committed WAL too. Never open a conversation body database or
// select preview, title, workspace, raw_summary or full-text search data.
function summaries(source, rejectLinks) {
  const file = path.join(source.dir, 'conversation_summaries.db');
  rejectLinks(file);
  const key = signature(file) + '/' + signature(file + '-wal', true);
  if (key === source.key) return source.rows;
  signature(file + '-shm', true);
  signature(file + '-journal', true);
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    db.exec('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF; PRAGMA busy_timeout=10;');
    const columns = new Set(db.prepare('PRAGMA table_info(conversation_summaries)').all().map(c => c.name));
    if (!['conversation_id','last_modified_time','status'].every(k => columns.has(k))) {
      throw Object.assign(new Error(), {code:'UNSUPPORTED_SQLITE_SCHEMA'});
    }
    const optional = ['step_count','parent_conversation_id','last_user_input_time','not_fully_idle','killed','source']
      .map(k => columns.has(k) ? k : 'NULL AS ' + k);
    source.rows = db.prepare(`SELECT conversation_id, status, last_modified_time, ${optional.join(',')}
      FROM conversation_summaries WHERE length(conversation_id) BETWEEN 1 AND 256
      ORDER BY last_modified_time DESC LIMIT ?`).all(limit);
    source.key = key;
    return source.rows;
  } finally { db.close(); }
}

// The summary determines whether the session is running. Only consult the
// small tail of a running session for a more specific activity. A transcript
// write alone cannot wake a finished conversation or renew its heartbeat.
function activity(row, dirs, previous, rejectLinks) {
  if (row.pending) return { activity: 'waiting-tool' };
  const base = { activity: 'planning' };
  for (const dir of dirs) {
    const file = path.join(dir, 'brain', row.id, '.system_generated', 'logs', 'transcript.jsonl');
    let fd;
    try {
      rejectLinks(file);
      const key = file + ':' + signature(file) + ':' + row.steps + ':' + row.input;
      if (previous?.detail?.key === key) return previous.detail;
      fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
      const size = fs.fstatSync(fd).size, start = Math.max(0, size - tailBytes);
      const buf = Buffer.alloc(size - start);
      const n = fs.readSync(fd, buf, 0, buf.length, start);
      const lines = buf.toString('utf8', 0, n).split('\n');
      if (start) lines.shift();
      for (const line of lines.slice(-16).reverse()) {
        if (!line) continue;
        let step;
        try { step = JSON.parse(line); } catch { continue; }
        const at = timestamp(step?.created_at);
        if (!Number.isFinite(at) || at > row.at + 5000 || at + 999 < row.input) continue;
        if (step.type === 'USER_INPUT' || step.type === 'ERROR_MESSAGE') break;
        if (step.type !== 'PLANNER_RESPONSE') continue;
        const tool = Array.isArray(step.tool_calls) && step.tool_calls.at(-1);
        if (!tool || !validId(tool.name) || ['ERROR','CANCELED'].includes(step.status)) break;
        return { key, activity: classifyAntigravityTool(tool.name, tool.args), toolName: tool.name.slice(0,96) };
      }
      return { key, ...base };
    } catch { /* A mirror may have no transcript. The summary is sufficient. */ }
    finally { if (fd !== undefined) fs.closeSync(fd); }
  }
  return base;
}

function createAntigravityMonitor({ homeDir, now, onEvent, rejectLinks }) {
  const sources = roots.map(name => ({ name, dir: path.join(homeDir, '.gemini', name) }));
  const seen = new Map();
  const status = { provider, activity: true, usage: false, available: false, files: 0, error: '' };
  function scan() {
    const clock = now(), latest = new Map();
    let files = 0, error = '';
    for (const source of sources) {
      try {
        const rows = summaries(source, rejectLinks);
        files++;
        for (const r of rows) {
          const id = r.conversation_id, at = timestamp(r.last_modified_time);
          if (!validId(id) || !Number.isFinite(at) || at < clock - freshMs || at > clock + 5000) continue;
          const status = r.status, killed = r.killed === 1;
          const idle = status === 'CASCADE_RUN_STATUS_IDLE';
          if (!killed && !idle && !['CASCADE_RUN_STATUS_RUNNING','CASCADE_RUN_STATUS_BUSY','CASCADE_RUN_STATUS_CANCELING'].includes(status)) continue;
          const pending = idle && r.not_fully_idle === 1;
          const ended = killed || (idle && !pending);
          // The desktop search index labels CLI copies IDLE throughout a
          // running turn. Its write may be later, even a step ahead. Never
          // let that placeholder close a turn or fence off its next update,
          // including when the CLI database is missing for one scan.
          const cliIndex = source.name === 'antigravity' && r.source === 'CORTEX_TRAJECTORY_SOURCE_CLI';
          if (cliIndex && idle && !killed && !pending) continue;
          const parent = validId(r.parent_conversation_id) && r.parent_conversation_id !== id ? r.parent_conversation_id : '';
          const input = Math.max(0, timestamp(r.last_user_input_time) || 0);
          const client = r.source === 'CORTEX_TRAJECTORY_SOURCE_CLI' || source.name === provider
            ? 'cli' : source.name === 'antigravity' ? 'desktop' : 'acp';
          const steps = Number.isSafeInteger(r.step_count) ? r.step_count : 0;
          const old = latest.get(id);
          // Among real lifecycle records, prefer a terminal on an exact tie.
          if (old && (old.at > at || old.at === at && (old.steps > steps || old.steps === steps && old.ended))) continue;
          latest.set(id, {id, at, input, parent:parent || old?.parent || '', steps, killed, pending, ended, status, client, dir:source.dir});
        }
      } catch (e) {
        if (e.code !== 'ENOENT') error = e.code === 'UNSAFE_SOURCE' ? e.code : 'ANTIGRAVITY_SUMMARY_READ';
      }
    }
    Object.assign(status, { available: files > 0, files, error: files ? '' : error });
    // Retain an open identity through a loss of signal so a later explicit
    // stop still settles it. Only a new source timestamp counts as progress.
    for (const [id, row] of seen) if (row.ended && clock - row.at > freshMs) seen.delete(id);
    if (typeof onEvent !== 'function') return;
    for (const row of latest.values()) {
      const {id, at, input, parent, steps, ended, killed} = row;
      const prior = seen.get(id);
      if (prior && (at < prior.at || at === prior.at && (steps < prior.steps || prior.ended && !ended))) continue;
      if (prior?.ended && !ended && input && input <= prior.input && steps <= prior.steps) continue;
      if (!ended) {
        const dirs = [row.dir, ...sources.map(s => s.dir).filter(dir => dir !== row.dir)];
        row.detail = activity(row, dirs, prior, rejectLinks);
        if (prior && !prior.ended && prior.at === at && prior.steps === steps && prior.input === input &&
          prior.parent === parent && prior.detail.activity === row.detail.activity && prior.detail.toolName === row.detail.toolName) continue;
      }
      seen.delete(id);
      seen.set(id, row);
      if (seen.size > limit * roots.length * 2) seen.delete(seen.keys().next().value);
      if (ended && (!prior || prior.ended)) continue;
      const starts = !prior || prior.ended || input > prior.input;
      const event = ended ? killed ? 'interrupted' : 'turn-end' : starts ? 'turn-start' : 'activity';
      const kind = row.detail?.activity || 'idle', toolName = row.detail?.toolName;
      const fingerprint = createHash('sha256').update(JSON.stringify([id,at,input,steps,event,kind,toolName,parent])).digest('hex');
      const observation = {
        provider, id: actorKey(provider,id), sessionId:id, eventId:'antigravity-db-'+fingerprint,
        ...(parent ? {parentId:actorKey(provider,parent)} : {}), at, event, activity:kind,
        ...(toolName ? {toolName} : {}), title:'Antigravity',
        summary: killed ? '本轮已中断' : ended ? '观察到本轮结束' : toolName ? '观察到工具调用' : '观察到新任务活动',
        evidence:{source:'antigravity-db', client:row.client, rawEvent:row.status, confidence:'native-session-derived'},
        ...(input > 0 && input <= at ? {turnStartedAt:input} : {})
      };
      try { onEvent(observation); } catch { status.error = 'EVENT_RECEIVER'; }
    }
  }
  function stop() { seen.clear(); for (const source of sources) {delete source.key; delete source.rows;} }
  return {scan, status, stop};
}
module.exports = {createAntigravityMonitor};
