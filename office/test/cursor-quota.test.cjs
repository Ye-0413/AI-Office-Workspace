'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readCursorQuota, readWidgetQuota, readWidgetQuotas, parseCursorUsage } = require('../lib/cursor-quota.cjs');
const { MAX_FUTURE_SKEW_MS, STALE_AFTER_MS } = require('../lib/codex-quota.cjs');

const NOW = Date.parse('2026-12-15T10:00:00Z');
const at = delta => new Date(NOW + delta).toISOString();
const cursor = patch => ({ provider: 'cursor', updatedAt: at(0), primary: { usedPercent: 32.7 }, ...patch });
const usage = patch => ({ provider: 'cursor', usage: { updatedAt: at(0), primary: { usedPercent: 41.5 }, ...patch } });
const fixture = t => {
  const homeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'office-widget-quota-'));
  t.after(() => fs.rmSync(homeDir, { recursive: true, force: true }));
  const names = ['Group Containers/Y5PE65HELJ.com.steipete.codexbar', 'Application Support/CodexBar', 'Group Containers/group.com.steipete.codexbar'];
  const files = names.map(name => path.join(homeDir, 'Library', name, 'widget-snapshot.json'));
  const write = (input, i = 0) => {
    fs.mkdirSync(path.dirname(files[i]), { recursive: true });
    fs.writeFileSync(files[i], typeof input === 'string' ? input : JSON.stringify(input));
  };
  const read = (now = NOW) => readCursorQuota({ homeDir, now });
  const agy = () => readWidgetQuota({ provider: 'antigravity', homeDir, now: () => NOW });
  const cacheFile = path.join(path.dirname(files[1]), 'CLIUsageCache', 'usage.json');
  const cache = entries => {
    fs.mkdirSync(path.dirname(cacheFile), { recursive: true, mode: 0o700 });
    fs.writeFileSync(cacheFile, JSON.stringify({ entries }), { mode: 0o600 });
  };
  return { homeDir, files, write, read, agy, cacheFile, cache };
};

test('a Cursor widget entry reports real pool percentages and excludes all account and billing data', t => {
  const f = fixture(t);
  const entry = cursor({
    primary: { usedPercent: 25.5, windowMinutes: 10080, resetsAt: at(60000) },
    secondary: { usedPercent: 0 },
    tertiary: { usedPercent: 100, resetsAt: 'unknown' },
    usageRows: [{ id: 'tertiary', title: 'Third Party', percentLeft: 0 },
      { id: 'primary', title: 'Weekly', percentLeft: 74.5 },
      { id: 'secondary', title: 'PRIVATE_NAME', percentLeft: 100 }],
    quotaOwnerKey: 'PRIVATE_ID', creditsRemaining: 42, providerCost: { used: 239 },
    details: [{ title: 'PRIVATE_DATA' }]
  });
  f.write({ entries: [{ provider: 'codex', primary: { usedPercent: 66 } }, entry], enabledProviders: ['cursor'] });
  assert.deepEqual(f.read(), {
    available: true, observedAt: NOW, stale: false, source: 'codexbar',
    windows: [
      { slot: 'primary', label: 'Weekly', usedPercent: 25.5, windowMinutes: 10080, resetAt: NOW + 60000 },
      { slot: 'secondary', label: 'Cursor', usedPercent: 0, windowMinutes: null, resetAt: null },
      { slot: 'tertiary', label: 'Third Party', usedPercent: 100, windowMinutes: null, resetAt: null }
    ]
  });
  assert.equal(f.read(NOW + 60000).stale, true);
  assert.equal(f.agy().available, false);
});

test('widget generation and file rewrite never refresh an old observation or merge two accounts', t => {
  const f = fixture(t);
  f.write({ generatedAt: at(0), entries: [cursor({ updatedAt: at(-STALE_AFTER_MS - 1) })] });
  assert.equal(f.read().stale, true);
  assert.equal(f.read().observedAt, NOW - STALE_AFTER_MS - 1);
  for (const entries of [
    [cursor(), cursor({ secondary: { usedPercent: 55 } })],
    [cursor({ updatedAt: at(MAX_FUTURE_SKEW_MS + 1) })],
    [cursor({ updatedAt: null })],
    [cursor({ updatedAt: '2026-02-31T08:00:00Z' })],
    [cursor({ updatedAt: 'yesterday' })],
    [{ provider: 'antigravity', updatedAt: at(0), primary: { usedPercent: 1 } }]
  ]) {
    f.write({ generatedAt: at(0), entries });
    assert.equal(f.read().available, false);
  }
});

test('token costs, missing allowance, placeholder rows and conflicting percentages never become a quota', t => {
  const f = fixture(t);
  for (const row of [
    { primary: null, dailyUsage: [{ count: 1000 }], creditsRemaining: 100, providerCost: { limit: 20, used: 1 } },
    { primary: { usedPercent: 0, isSyntheticPlaceholder: true } },
    { primary: { usedPercent: '50' } }, { primary: { usedPercent: -1 } }, { primary: { usedPercent: 101 } },
    { usageRows: [{ id: 'primary', title: 'Total', percentLeft: 95 }] },
    { primary: null, usageRows: [{ id: 'primary', title: 'Total', percentLeft: null }] }
  ]) {
    f.write({ entries: [cursor(row)] });
    assert.equal(f.read().available, false);
  }
  f.write({ entries: [cursor({ primary: null, usageRows: [{ id: 'primary', title: 'Requests', percentLeft: 59.5 }] })] });
  assert.equal(f.read().windows[0].usedPercent, 40.5);
});

test('measured Antigravity model periods keep their own limits and ignore unknown-capacity buckets', t => {
  const f = fixture(t);
  const usageRows = [
    { id: 'antigravity-quota-summary-gemini-5h', title: 'Gemini 5-hour', percentLeft: 91,
      window: { usedPercent: 9, windowMinutes: 300, resetsAt: at(3600000) } },
    { id: 'antigravity-quota-summary-3p-weekly', title: 'Claude/GPT weekly', percentLeft: 80,
      window: { usedPercent: 20, windowMinutes: 10080 } },
    { id: 'antigravity-quota-summary-3p-5h', title: 'Claude/GPT 5-hour' }
  ];
  const entry = { provider: 'antigravity', updatedAt: at(-700), primary: { usedPercent: 0 }, usageRows };
  f.write({ entries: [cursor(), entry] });
  assert.deepEqual(f.agy().windows, [
    { label: 'Gemini', slot: 'primary', usedPercent: 9, windowMinutes: 300, resetAt: NOW + 3600000 },
    { label: 'Claude / GPT', slot: 'secondary', usedPercent: 20, windowMinutes: 10080, resetAt: null }
  ]);
  assert.equal(f.agy().observedAt, NOW - 700);
  f.write({ entries: [{ ...entry, usageRows: usageRows.slice(2) }] });
  assert.equal(f.agy().available, false);
});

test('widget priority respects migration and an authoritative disabled provider stays disabled', t => {
  const f = fixture(t);
  assert.equal(f.read().reason, 'missing');
  assert.deepEqual(fs.readdirSync(f.homeDir), []);
  f.write({ entries: [cursor()] }, 2);
  assert.equal(f.read().windows[0].usedPercent, 32.7);
  f.write({ entries: [cursor({ primary: { usedPercent: 3 } })] }, 1);
  assert.equal(f.read().windows[0].usedPercent, 3);
  f.write({ enabledProviders: ['codex'], entries: [cursor()] });
  assert.equal(f.read().reason, 'unavailable');
  assert.equal(readWidgetQuota({ provider: 'codex', homeDir: f.homeDir }).available, false);
});

test('one CLI payload exposes just the measured Cursor windows and the original timestamp', () => {
  const payload = { ...usage({
    updatedAt: at(-34000),
    primary: { usedPercent: 1.75, windowMinutes: 10080, resetsAt: at(89000), resetDescription: 'PRIVATE_TEXT' },
    secondary: { usedPercent: 0 }, tertiary: { usedPercent: 100 },
    identity: { providerID: 'cursor', accountEmail: 'PRIVATE_EMAIL' }
  }), source: 'web', account: 'PRIVATE_ACCOUNT', credits: { remaining: 790 },
  rateWindowLabels: { primary: 'Requests', secondary: 'PRIVATE_NAME', tertiary: 'Third Party' } };
  const json = JSON.stringify([payload]);
  for (const input of [payload, [payload], json, Buffer.from(json)]) {
    assert.deepEqual(parseCursorUsage(input, { now: NOW }), {
      available: true, observedAt: NOW - 34000, stale: false, source: 'codexbar-cli',
      windows: [
        { slot: 'primary', label: 'Requests', usedPercent: 1.75, windowMinutes: 10080, resetAt: NOW + 89000 },
        { slot: 'secondary', label: 'Cursor', usedPercent: 0, windowMinutes: null, resetAt: null },
        { slot: 'tertiary', label: 'Third Party', usedPercent: 100, windowMinutes: null, resetAt: null }
      ]
    });
  }
  assert.equal(parseCursorUsage(payload, { now: NOW + 89000 }).stale, true);
});

test('CLI fallback time distinguishes a live query from a cached measurement', () => {
  const undated = usage({ updatedAt: undefined });
  const fresh = parseCursorUsage(undated, { now: NOW });
  assert.equal(fresh.timeSource, 'query');
  assert.equal(fresh.observedAt, NOW);
  assert.equal(parseCursorUsage(undated).available, false);
  const cached = { ...undated, source: 'codexbar-app', ageSeconds: 436 };
  const report = parseCursorUsage(cached, { now: NOW });
  assert.equal(report.observedAt, NOW - 436000);
  assert.equal(report.stale, true);
  assert.equal(report.timeSource, 'cache-age');
  for (const ageSeconds of [null, undefined, -1, 0.25, '0', 3601]) {
    assert.equal(parseCursorUsage({ ...cached, ageSeconds }, { now: NOW }).available, false);
  }
});

test('CLI rejects multiple accounts, mismatched providers and errors without exposing arbitrary text', () => {
  for (const input of [
    null, [], '{', ' '.repeat(1024 * 1024 + 1), [usage(), usage()],
    { ...usage(), provider: 'antigravity' }, { ...usage(), account: ['PRIVATE_A', 'PRIVATE_B'] },
    { ...usage(), accounts: ['PRIVATE_A', 'PRIVATE_B'] }, { ...usage(), error: { message: 'PRIVATE_ERROR' } },
    usage({ identity: { providerID: 'codex' } }), usage({ updatedAt: null }), usage({ updatedAt: 'bad' }),
    usage({ updatedAt: at(MAX_FUTURE_SKEW_MS + 1) }), usage({ primary: { usedPercent: 0, isSyntheticPlaceholder: true } }),
    usage({ primary: { usedPercent: '9.5' } }), usage({ primary: null, creditsRemaining: 999, dailyUsage: [8000] })
  ]) {
    const result = parseCursorUsage(input, { now: NOW });
    assert.equal(result.available, false);
    assert.equal(result.source, 'codexbar-cli');
    assert.deepEqual(result.windows, []);
    assert.doesNotMatch(JSON.stringify(result), /PRIVATE/);
  }
});

test('opt-in cache covers only missing Cursor data, preserves age and disappears on withdrawal', t => {
  const f = fixture(t);
  const weekly = usage({ cursorHasUnifiedWeeklyPool: true, updatedAt: at(-419000),
    primary: { usedPercent: 12.5, windowMinutes: 10080 } });
  const agy = { ...usage(), provider: 'antigravity' };
  f.cache([weekly, agy]);
  assert.deepEqual(f.read(), {
    available: true, source: 'codexbar-cli-cache', observedAt: NOW - 419000, stale: true,
    windows: [{ slot: 'primary', label: 'Weekly', usedPercent: 12.5, windowMinutes: 10080, resetAt: null }]
  });
  assert.equal(f.agy().available, false);
  f.write({ entries: [{ ...cursor(), provider: 'antigravity' }], enabledProviders: ['cursor', 'antigravity'] });
  const both = readWidgetQuotas({ homeDir: f.homeDir, now: NOW });
  assert.equal(both.antigravity.source, 'codexbar');
  assert.equal(both.cursor.source, 'codexbar-cli-cache');
  f.write({ entries: [cursor()] });
  assert.equal(f.read().source, 'codexbar');
  f.write({ entries: [], enabledProviders: [] });
  assert.equal(f.read().available, false);
  f.write({ entries: [cursor(), cursor()] });
  assert.equal(f.read().available, false);
  f.write({ entries: [] });
  fs.unlinkSync(f.cacheFile);
  assert.equal(f.read().available, false);
});

test('cache requires exactly one Cursor observation within the official age and privacy bounds', t => {
  const f = fixture(t);
  for (const entries of [[], [usage(), usage()], [usage({ updatedAt: undefined })],
    [usage({ updatedAt: at(1) })], [usage({ updatedAt: at(-3600001) })]]) {
    f.cache(entries);
    assert.equal(f.read().available, false);
  }
  f.cache([usage({ updatedAt: at(-3600000) })]);
  assert.equal(f.read().available, true);
  fs.chmodSync(f.cacheFile, 0o644);
  assert.equal(f.read().available, false);
  fs.chmodSync(f.cacheFile, 0o600);
  fs.chmodSync(path.dirname(f.cacheFile), 0o755);
  assert.equal(f.read().available, false);
  fs.chmodSync(path.dirname(f.cacheFile), 0o700);
  fs.renameSync(f.cacheFile, f.cacheFile + '.copy');
  fs.symlinkSync(f.cacheFile + '.copy', f.cacheFile);
  assert.equal(f.read().available, false);
});

test('one widget read keeps both providers independent and takes its time sample once', t => {
  const f = fixture(t);
  f.write({ entries: [cursor({ updatedAt: at(-STALE_AFTER_MS - 400) }), {
    provider: 'antigravity', updatedAt: at(-500),
    usageRows: [{ id: 'antigravity-quota-summary-gemini-4-argon-weekly', title: 'Gemini 4 Argon weekly',
      percentLeft: 17, window: { usedPercent: 83, windowMinutes: 10080 } }]
  }] });
  let samples = 0;
  const values = readWidgetQuotas({ homeDir: f.homeDir, now() { samples++; return NOW; } });
  assert.equal(samples, 1);
  assert.equal(values.cursor.stale, true);
  assert.equal(values.antigravity.stale, false);
  assert.equal(values.antigravity.windows[0].label, 'Gemini 4 Argon');
  assert.equal(values.antigravity.windows[0].usedPercent, 83);
  assert.equal(values.cursor.windows[0].usedPercent, 32.7);
});

test('malformed, oversized and linked snapshots fail closed without following external paths', t => {
  const f = fixture(t);
  f.write('{');
  assert.equal(f.read().reason, 'invalid');
  f.write(' '.repeat(1024 * 1024 + 1));
  assert.equal(f.read().reason, 'invalid');
  f.write({ entries: [cursor()] }, 1);
  fs.unlinkSync(f.files[0]);
  fs.symlinkSync(f.files[1], f.files[0]);
  assert.equal(f.read().reason, 'unreadable');
  fs.unlinkSync(f.files[0]);
  fs.rmdirSync(path.dirname(f.files[0]));
  fs.symlinkSync(path.dirname(f.files[1]), path.dirname(f.files[0]), 'dir');
  assert.equal(f.read().reason, 'unreadable');
});
