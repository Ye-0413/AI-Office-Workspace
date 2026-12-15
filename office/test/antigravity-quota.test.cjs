'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseAntigravityQuota, readAntigravityQuota } = require('../lib/antigravity-quota.cjs');
const { STALE_AFTER_MS, MAX_FUTURE_SKEW_MS } = require('../lib/codex-quota.cjs');

const observedAt = Date.parse('2026-12-01T12:00:00Z');
const parse = (payload, now = observedAt) => parseAntigravityQuota(payload, { observedAt, now });
const status = quota => ({ product: 'antigravity', quota, email: 'PRIVATE_ACCOUNT', conversation_title: 'PRIVATE_TASK',
  context_window: { remaining_percentage: 99 }, cost: { total_usd: 25 } });
const usage = groups => ({ status: 'SUCCESS', command: { name: 'usage', data: { groups } },
  response: 'PRIVATE_OUTPUT', usage: { total_tokens: 0 } });

test('Antigravity usage JSON keeps model groups separate and exposes only explicit quota facts', () => {
  const data = usage([
    { name: 'PRIVATE_GROUP', buckets: [
      { id: 'gemini-weekly', window: 'weekly', remaining_fraction: .875, reset_time: '2026-12-04T05:00:00Z' },
      { id: 'gemini-5h', window: '5h', remaining_fraction: .25, reset_time: '2026-12-01T16:00:00+01:00' }
    ] },
    { buckets: [
      { id: '3p-weekly', window: 'weekly', remaining_fraction: 0 },
      { id: '3p-5h', window: '5h', remaining_fraction: 1 }
    ] }
  ]);
  const result = parse(JSON.stringify(data));
  assert.equal(result.available, true);
  assert.equal(result.stale, false);
  assert.equal(result.source, 'agy-usage');
  assert.deepEqual(result.windows, [
    { label: 'Gemini', slot: 'primary', windowMinutes: 300, usedPercent: 75, resetAt: Date.parse('2026-12-01T15:00:00Z') },
    { label: 'Claude / GPT', slot: 'primary', windowMinutes: 300, usedPercent: 0, resetAt: null },
    { label: 'Gemini', slot: 'secondary', windowMinutes: 10080, usedPercent: 12.5, resetAt: Date.parse('2026-12-04T05:00:00Z') },
    { label: 'Claude / GPT', slot: 'secondary', windowMinutes: 10080, usedPercent: 100, resetAt: null }
  ]);
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE/);
});

test('Antigravity status line skips disabled or invalid buckets and retains actual zero before and after reset', () => {
  const report = status({
    'gemini-5h': { remaining_fraction: 0, reset_in_seconds: 60 },
    '3p-weekly': { remaining_fraction: 1, disabled: true },
    'gemini-weekly': { remaining_fraction: .9378, reset_time: 'invalid' },
    '3p-5h': { remaining_fraction: 1.1 }
  });
  const result = parse(report, observedAt + 59_000);
  assert.equal(result.source, 'agy-statusline');
  assert.equal(result.windows.length, 2);
  assert.equal(result.windows[0].usedPercent, 100);
  assert.equal(result.windows[0].resetAt, observedAt + 60_000);
  assert.equal(result.windows[1].resetAt, null);
  assert.ok(Math.abs(result.windows[1].usedPercent - 6.22) < 1e-10);
  assert.equal(result.stale, false);
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE/);
  const expired = parse(report, observedAt + 60_000);
  assert.equal(expired.stale, true);
  assert.deepEqual(expired.windows, result.windows);
});

test('Antigravity context percentages, token usage, counts, unknown reports and failed commands cannot invent quota', () => {
  const valid = usage([{ buckets: [{ id: 'gemini-weekly', remaining_fraction: .5 }] }]);
  const reports = [
    null, '{', {}, [], status({}), status({ 'private@example.org': { remaining_fraction: 1 } }),
    { ...status({ 'gemini-5h': { remaining_fraction: .25 } }), product: 'other' },
    { ...valid, status: 'FAILED' }, { ...valid, command: { ...valid.command, name: 'credits' } },
    status({ '3p-5h': { remaining_amount: 216 } }), status({ '3p-5h': { remaining_fraction: 1, window: 'weekly' } }),
    ...[null, false, -1, 40, NaN, Infinity, '0.95', {}, []].map(value => status({ 'gemini-5h': { remaining_fraction: value } }))
  ];
  for (const report of reports) {
    const result = parse(report);
    assert.equal(result.available, false);
    assert.deepEqual(result.windows, []);
  }
  assert.equal(parseAntigravityQuota(valid).available, false);
  assert.equal(parse(valid, observedAt - MAX_FUTURE_SKEW_MS - 1).available, false);
  assert.equal(parse(valid, observedAt + STALE_AFTER_MS + 1).stale, true);
});

test('An explicitly selected export is bounded, read-only and dated by its own last write', t => {
  const homeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'office-agy-quota-'));
  t.after(() => fs.rmSync(homeDir, { recursive: true, force: true }));
  const filePath = path.join(homeDir, 'report.json');
  const report = JSON.stringify(usage([{ buckets: [{id: 'gemini-5h', remaining_fraction: .75, reset_in_seconds: 1200}] }]));
  fs.writeFileSync(filePath, report);
  fs.utimesSync(filePath, observedAt / 1000, observedAt / 1000);
  assert.equal(readAntigravityQuota({homeDir}).available, false, 'no implicit home directory search');
  const result = readAntigravityQuota({ filePath, now: () => observedAt + 1000 });
  assert.equal(result.available, true);
  assert.equal(result.observedAt, observedAt);
  assert.equal(result.windows[0].resetAt, observedAt + 1_200_000);
  assert.equal(readAntigravityQuota({filePath, now: observedAt + 1_500_000}).stale, true);
  assert.equal(fs.readFileSync(filePath, 'utf8'), report);
  fs.symlinkSync(filePath, filePath + '.link');
  assert.equal(readAntigravityQuota({filePath: filePath + '.link', now: observedAt}).available, false);
  assert.equal(readAntigravityQuota({filePath: homeDir}).available, false);
  fs.writeFileSync(filePath, report + ' '.repeat(160_000));
  assert.equal(readAntigravityQuota({filePath, now: Date.now()}).available, false);
});
