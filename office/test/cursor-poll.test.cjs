'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { startCursorPoll } = require('../lib/cursor-poll.cjs');

function fixture(respond, env = {}) {
  const calls = [], ticks = new Set();
  let broadcasts = 0;
  const stop = startCursorPoll({
    env,
    quotas: { refresh(id) { calls.push(id); return respond(calls.length); } },
    onRefresh() { broadcasts++; },
    timers: {
      setInterval(fn, ms) {
        assert.equal(ms, 30000);
        ticks.add(fn);
        return fn;
      },
      clearInterval(fn) { ticks.delete(fn); }
    }
  });
  return { calls, ticks, stop, get broadcasts() { return broadcasts; } };
}

test('startup requests Cursor immediately and retries on the 30-second clock after failed or skipped queries', async () => {
  const f = fixture(attempt => {
    if (attempt === 2) return { ok: false, reason: 'cooldown' };
    if (attempt === 3) throw new Error('offline');
    return { ok: true };
  });
  assert.deepEqual(f.calls, ['cursor']);
  await Promise.resolve();
  assert.equal(f.broadcasts, 1);
  const [tick] = f.ticks;
  await tick();
  await tick();
  assert.equal(f.broadcasts, 1);
  await tick();
  assert.equal(f.broadcasts, 2);
  assert.deepEqual(f.calls, Array(4).fill('cursor'));
  f.stop();
  assert.equal(f.ticks.size, 0);
});

test('a slow request never overlaps and a late response after quit cannot broadcast', async () => {
  let complete;
  const f = fixture(() => new Promise(resolve => { complete = resolve; }));
  const [tick] = f.ticks;
  await tick();
  assert.equal(f.calls.length, 1);
  complete({ ok: true });
  await Promise.resolve();
  assert.equal(f.broadcasts, 1);
  const pending = tick();
  assert.equal(f.calls.length, 2);
  f.stop();
  f.stop();
  complete({ ok: true });
  await pending;
  await tick();
  assert.equal(f.broadcasts, 1);
  assert.equal(f.calls.length, 2);
  assert.equal(f.ticks.size, 0);
});

test('isolated profiles and smoke reports never query the local account or start a polling clock', () => {
  for (const env of [{ MINI_OFFICE_DATA_DIR: '/fixture' }, { MINI_OFFICE_SMOKE_REPORT: '/report' }]) {
    const f = fixture(() => ({ ok: true }), env);
    assert.deepEqual(f.calls, []);
    assert.equal(f.ticks.size, 0);
    f.stop();
  }
});
