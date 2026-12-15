'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { createUsageLog } = require('../lib/usage-log.cjs');
const { createJarvisHistory } = require('../lib/jarvis-history.cjs');

const DAY = 86400000;
const empty = { days: 0, samples: [], intensity: 0 };
function fixture(t, start = '2026-12-01T04:00:00Z') {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jarvis-history-'));
  let at = Date.parse(start), seq = 0;
  const create = () => createUsageLog({ dataDir, now: () => at, staleMs: DAY });
  let log = create();
  t.after(() => { log.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });
  function record(activity, status = 'active', extra = {}) {
    const event = { provider: 'codex', sessionId: 'private', event: 'activity', eventId: String(++seq), at, activity, ...extra };
    const actor = { id: 'codex:private', projectName: 'sensitive', lastEventAt: at, activity, status };
    assert.ok(log.record(event, [actor]));
    return actor;
  }
  return {
    get log() { return log; }, record, tick(ms) { at += ms; },
    restart() { assert.ok(log.close()); log = create(); }
  };
}

test('active Hong Kong days split at midnight and persist across restarts and gaps', t => {
  const f = fixture(t, '2026-12-01T15:59:59Z');
  assert.deepEqual(f.log.jarvisHistory(), empty);
  f.record('coding');
  f.tick(2000);
  f.record('idle', 'idle');
  const history = f.log.jarvisHistory();
  assert.equal(history.days, 2);
  assert.equal(history.intensity, 1000 / 14400000);
  assert.deepEqual(history.samples, [1, 2].map(day => ({
    day, code: 1, read: 0, helper: 0, recentCode: 1, recentRead: 0, recentHelper: 0
  })));
  f.restart();
  assert.deepEqual(f.log.jarvisHistory(), history);
  f.tick(120 * DAY);
  assert.deepEqual(f.log.jarvisHistory(), { ...history, intensity: 0 });
  f.record('searching'); f.tick(4 * 3600000 + 1); f.record('idle', 'idle');
  const next = f.log.jarvisHistory();
  assert.equal(next.days, 3);
  assert.equal(next.intensity, 1);
  assert.equal(next.samples.at(-1).code, 2 / 3);
  assert.equal(next.samples.at(-1).read, 1 / 3);
});

test('metadata and wait-only days leave no trace, active task proportions exclude waiting', t => {
  const f = fixture(t);
  f.record('unknown', 'idle', { event: 'metadata' });
  f.tick(DAY);
  f.record('waiting-user', 'waiting');
  f.tick(60000); f.record('waiting-tool');
  f.tick(60000); f.record('idle', 'idle');
  assert.deepEqual(f.log.jarvisHistory(), empty);
  f.tick(DAY);
  for (const kind of ['coding', 'building', 'testing', 'waiting-user', 'searching', 'reading', 'planning']) {
    f.record(kind); f.tick(1000);
  }
  f.record('idle', 'idle');
  assert.deepEqual(f.log.jarvisHistory(), {
    days: 1, intensity: 6000 / 14400000,
    samples: [{day: 1, code: .5, read: 1 / 3, helper: 0, recentCode: .5, recentRead: 1 / 3, recentHelper: 0}]
  });
});

test('the first credited duration appears immediately and late parent evidence revises older days', t => {
  const f = fixture(t);
  assert.deepEqual(f.log.jarvisHistory(), empty);
  const active = f.record('testing');
  f.tick(2000);
  assert.ok(f.log.reconcile([active]));
  const first = f.log.jarvisHistory();
  assert.equal(first.days, 1);
  assert.equal(first.samples[0].helper, 0);
  f.record('idle', 'idle');
  f.tick(DAY);
  assert.equal(f.log.jarvisHistory().intensity, 0);
  f.record('idle', 'idle', { event: 'metadata', parentId: 'codex:parent' });
  assert.equal(f.log.jarvisHistory().samples[0].helper, 1);
});

test('3,000 active days stay within 72 anonymous samples and use 28 actual active days for recent habits', t => {
  const f = fixture(t);
  const db = new DatabaseSync(f.log.status().path);
  try {
    db.exec("BEGIN; INSERT INTO actors VALUES ('localA','codex','','private',0,0,'idle','idle'), ('localB','codex','localA','private',0,0,'idle','idle')");
    const work = db.prepare('INSERT INTO actor_days (actor_id,day,active_ms) VALUES(?,?,?)');
    const task = db.prepare('INSERT INTO activity_days (actor_id,day,activity,ms) VALUES(?,?,?,?)');
    // One gap between every pair of active days. The last 28 days also
    // contain helper activity overlapping the main actor's working time.
    for (let i = 1; i <= 3000; i++) {
      const day = new Date(Date.UTC(2000, 0, 1) + i * DAY * 2).toISOString().slice(0, 10);
      work.run('localA', day, 300);
      const recent = i > 2972;
      task.run('localA', day, recent ? 'reading' : 'coding', 300);
      if (recent) { work.run('localB', day, 100); task.run('localB', day, 'planning', 100); }
    }
    db.exec('COMMIT');
  } finally { db.close(); }
  const h = f.log.jarvisHistory();
  assert.equal(h.days, 3000);
  assert.equal(h.samples.length, 72);
  assert.equal(h.intensity, 0);
  assert.deepEqual(h.samples.slice(0, 30).map(s => s.day), Array.from({ length: 30 }, (_, i) => i + 1));
  assert.deepEqual(h.samples.at(-1), {day: 3000, code: 2972 / 3000, read: 21 / 3000, helper: 7 / 3000,
    recentCode: 0, recentRead: .75, recentHelper: .25});
  for (const [i, sample] of h.samples.entries()) {
    assert.ok(!i || sample.day > h.samples[i - 1].day);
    assert.deepEqual(Object.keys(sample).sort(), ['code','day','helper','read','recentCode','recentHelper','recentRead']);
  }
  assert.doesNotMatch(JSON.stringify(h), /localA|localB|private|codex|\d{4}-\d\d-\d\d/);
});

test('idle heartbeats reuse the cache and normal refreshes only read the changed suffix', () => {
  let queries = 0, broken = false;
  const ranges = [];
  const yesterday = '2026-11-30', today = '2026-12-01', tomorrow = '2026-12-02';
  const history = createJarvisHistory(() => ({ prepare() { return { all(from,to) {
    queries++;
    ranges.push([from,to]);
    if (broken) throw Error('read unavailable');
    return [yesterday,today].filter(day => day>=from && day<=to).map(day => ({day,active:100,code:10,reading:20,helper:0}));
  }}; }}));
  const a = history.snapshot(0,today);
  for (let i = 0; i < 100; i++) assert.equal(history.snapshot(i*10000,today), a);
  assert.equal(queries, 1);
  history.changed(today);
  const b = history.snapshot(1000000,today);
  assert.deepEqual(b,a);
  history.changed(today);
  assert.equal(history.snapshot(1299999,today), b);
  assert.deepEqual(history.snapshot(1300000,today), b);
  assert.deepEqual(ranges,[['',today],[today,today],[today,today]]);
  broken = true;
  assert.deepEqual(history.snapshot(1300001,tomorrow),{...a,intensity:0});
  history.changed(tomorrow);
  history.snapshot(1300002,tomorrow);
  assert.equal(queries,4);
  broken = false;
  assert.deepEqual(history.snapshot(1600001,tomorrow),{...a,intensity:0});
  assert.deepEqual(ranges.at(-1),[today,tomorrow]);
});

test('first month, sampling threshold and latest endpoint remain exact', () => {
  for (const count of [1, 27, 28, 29, 30, 31, 71, 72, 73, 74, 180, 730]) {
    const rows = Array.from({ length: count }, (_, i) => ({ day: String(i+1), active: 100, code: 50, reading: 25, helper: 10 }));
    const history = createJarvisHistory(() => ({ prepare() { return { all: () => rows }; } }));
    const { samples } = history.snapshot(0, 'today');
    assert.equal(samples.length, Math.min(count, 72));
    assert.equal(samples[0].day, 1);
    assert.equal(samples.at(-1).day, count);
    assert.equal(samples[Math.min(30,count)-1].day, Math.min(30,count));
  }
});

test('a corrected zero-length turn disappears and an invalid clock cannot stop monitoring', t => {
  const f = fixture(t);
  const start = f.record('reading');
  f.tick(1000);
  assert.ok(f.log.reconcile([start]));
  const h = f.log.jarvisHistory();
  assert.equal(h.days, 1);
  f.record('idle', 'idle', { event: 'turn-end', at: start.lastEventAt });
  f.tick(300000);
  assert.deepEqual(f.log.jarvisHistory(), empty);
  f.tick(NaN);
  assert.deepEqual(f.log.jarvisHistory(), empty);
});
