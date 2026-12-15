'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { readWidgetQuotas, parseCursorUsage } = require('./cursor-quota.cjs');
const { parseAntigravityQuota } = require('./antigravity-quota.cjs');
const { STALE_AFTER_MS } = require('./codex-quota.cjs');

// Ordinary broadcasts read only published local measurements. A user can
// request a fresh report via one of two fixed, non-interactive usage commands.
// The command, arguments and paths are never supplied by a renderer.
const commands = {
  antigravity: ['agy', ['usage', '--json']],
  cursor: ['codexbar', ['usage', '--provider', 'cursor', '--json', '--json-only']]
};
const execute = promisify(execFile);
async function query([binary, args]) {
  const exe = ['/opt/homebrew/bin','/usr/local/bin'].map(dir=>path.join(dir,binary))
    .find(file=>{try {fs.accessSync(file,fs.constants.X_OK);return fs.statSync(file).isFile();} catch {return false;}});
  if (!exe) return null;
  const {stdout} = await execute(exe, args, { encoding:'utf8', timeout:15000,
    maxBuffer:256*1024, killSignal:'SIGKILL', windowsHide:true });
  return stdout;
}

function createProviderQuotas({homeDir, now=Date.now, read=readWidgetQuotas, request=query}={}) {
  const manual = new Map(), pending = new Map(), last = new Map();
  let local, checkedAt;
  function snapshot() {
    const time=now();
    if(!local || time<checkedAt || time-checkedAt>=10000) {
      local=read({homeDir,now:time});
      checkedAt=time;
    }
    const result={};
    for(const id of Object.keys(commands)) {
      const recent=manual.get(id), passive=local[id];
      const best=recent && (!passive.available || recent.observedAt>passive.observedAt) ? recent : passive;
      const stale=best.available && (best.stale || time<best.observedAt-60000 || time-best.observedAt>STALE_AFTER_MS
        || best.windows.some(w=>w.resetAt!=null && w.resetAt<=time));
      result[id]={...best,stale};
    }
    return result;
  }
  async function refresh(id) {
    if(typeof id!=='string'||!Object.hasOwn(commands,id)) throw new TypeError('Unknown quota provider');
    if(pending.has(id)) return pending.get(id);
    const started=now();
    if(started>=last.get(id)&&started-last.get(id)<15000) return {ok:false,reason:'cooldown'};
    last.set(id,started);
    const job=(async()=>{
      try {
        const raw=await request(commands[id]);
        if(raw==null)return {ok:false,reason:'missing'};
        const report=id==='cursor'?parseCursorUsage(raw,{now:started}):parseAntigravityQuota(raw,{now:now(),observedAt:started});
        if(!report.available) return {ok:false,reason:'unavailable'};
        if (!manual.has(id) || report.observedAt>=manual.get(id).observedAt) manual.set(id,report);
        return {ok:true};
      } catch { return {ok:false,reason:'failed'}; }
    })();
    pending.set(id,job);
    try { return await job; } finally { pending.delete(id); }
  }
  return Object.freeze({snapshot,refresh});
}
module.exports={createProviderQuotas};
