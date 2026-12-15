'use strict';

// Read only the WidgetKit report and opt-in figures cache published by CodexBar.
// This module never invokes a CLI, inspects a login or fetches account data.
// https://github.com/steipete/CodexBar/blob/main/Sources/CodexBarCore/AppGroupSupport.swift
// https://github.com/steipete/CodexBar/blob/main/Sources/CodexBarCore/WidgetSnapshot.swift
// https://github.com/steipete/CodexBar/blob/main/Sources/CodexBar/UsageStore/UsageStore+WidgetSnapshot.swift
// https://github.com/steipete/CodexBar/blob/main/Sources/CodexBarCore/CLIUsageCache.swift
// https://github.com/steipete/CodexBar/blob/main/Sources/CodexBarCLI/CLIPayloads.swift
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { STALE_AFTER_MS, MAX_FUTURE_SKEW_MS } = require('./codex-quota.cjs');

const MAX_BYTES = 1024 * 1024;
const MAX_CACHE_AGE_MS = 3600 * 1000;
const SNAPSHOTS = [
  ['Group Containers', 'Y5PE65HELJ.com.steipete.codexbar'],
  ['Application Support', 'CodexBar'],
  ['Group Containers', 'group.com.steipete.codexbar']
];
const SLOTS = ['primary', 'secondary', 'tertiary'];
const CURSOR_TITLES = new Set(['Total', 'Weekly', 'Requests', 'Cursor', 'Third Party', 'Auto', 'API']);
const unavailable = (reason, source = 'codexbar') => ({ available: false, source, observedAt: null, stale: false, windows: [], reason });
const percent = value => Number.isFinite(value) && value >= 0 && value <= 100;

function isoTime(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):\d\d:\d\d(?:\.\d{1,9})?(?:Z|[+-]\d\d:\d\d)$/.test(value)) return null;
  const time = Date.parse(value);
  if (!Number.isFinite(time) || time <= 0) return null;
  const date = value.slice(0, 10);
  return new Date(date).toISOString().startsWith(date) ? time : null;
}

function normalizeWindow(slot, label, window, row) {
  if (window?.isSyntheticPlaceholder || row?.window?.isSyntheticPlaceholder) return null;
  const left = row?.percentLeft;
  const usedPercent = window?.usedPercent ?? (percent(left) ? 100 - left : null);
  // Reject contradictory values. Placeholder rows can be present even when
  // the provider did not report a percentage for this particular pool.
  if (!percent(usedPercent) || row && (!percent(left) || Math.abs(usedPercent + left - 100) > .0001)) return null;
  const minutes = window?.windowMinutes;
  return { slot, label, usedPercent, windowMinutes: Number.isSafeInteger(minutes) && minutes > 0 && minutes <= 1e7 ? minutes : null,
    resetAt: isoTime(window?.resetsAt) };
}

function windowsFor(entry, provider, labels = null) {
  const rows = labels === null && Array.isArray(entry.usageRows) ? entry.usageRows : [];
  if (provider === 'antigravity') {
    // Named rows have their own cadence and reset. Never collapse measured
    // model lanes into a fabricated single account-wide allowance.
    const named = rows.filter(r => typeof r?.id === 'string' && r.id.startsWith('antigravity-quota-summary-'));
    if (named.length) {
      const windows = [];
      for (const row of named) {
        const family = /^antigravity-quota-summary-(gemini|3p|third-party)(?:-|$)/.exec(row.id)?.[1];
        if (!family) continue;
        const model = typeof row.title === 'string' && /^(Gemini \d{1,2}(?:\.\d{1,2})?(?: (?:Pro|Flash|Argon))?)(?: 5-hour| weekly)$/.exec(row.title);
        const label = family === 'gemini' ? model?.[1] || 'Gemini' : 'Claude / GPT';
        const slot = row.window?.windowMinutes === 10080 ? 'secondary' : 'primary';
        const window = normalizeWindow(slot, label, row.window, row);
        if (window) windows.push(window);
        if (windows.length === 8) break;
      }
      return windows;
    }
  }
  const weekly = entry.cursorHasUnifiedWeeklyPool === true && entry.primary?.windowMinutes === 10080 && !entry.secondary;
  const defaults = provider === 'cursor' ? [weekly ? 'Weekly' : 'Total', 'Cursor', 'Third Party'] : ['Gemini Models', 'Claude / GPT'];
  return defaults.map((fallback, i) => {
    const slot = SLOTS[i];
    const row = rows.find(r => r?.id === slot);
    // Titles are allowlisted so account strings and free text cannot reach IPC.
    const title = labels?.[slot] ?? row?.title;
    const label = provider === 'cursor' && CURSOR_TITLES.has(title) ? title : fallback;
    return normalizeWindow(slot, label, entry[slot] ?? row?.window, row);
  }).filter(Boolean);
}

function measurement(source, now, observedAt, windows) {
  if (!Number.isFinite(observedAt) || observedAt <= 0 || !Number.isFinite(now)
      || observedAt > now + MAX_FUTURE_SKEW_MS) return unavailable('invalid', source);
  if (!windows.length) return unavailable('unavailable', source);
  const stale = now - observedAt > STALE_AFTER_MS || windows.some(w => w.resetAt !== null && w.resetAt <= now);
  return { available: true, source, observedAt, stale, windows };
}

// Parse one Cursor ProviderPayload. The opt-in cache contains a narrower
// version of this shape and always requires an explicit provider timestamp.
function cursorPayload(payload, now, source, queryAt) {
  const usage = payload?.usage;
  if (payload?.provider !== 'cursor' || !usage || typeof usage !== 'object' || Array.isArray(usage)
    || payload.error != null || payload.accounts != null || usage.accounts != null
    || (payload.account != null && typeof payload.account !== 'string')
    || (usage.identity?.providerID != null && usage.identity.providerID !== 'cursor')) return unavailable('invalid', source);

  const fromFile = source === 'codexbar-cli-cache';
  const cached = fromFile || payload.source === 'codexbar-app';
  let observedAt = isoTime(usage.updatedAt);
  let timeSource;
  if (usage.updatedAt === undefined && !fromFile && Number.isFinite(queryAt)) {
    if (cached && Number.isSafeInteger(payload.ageSeconds) && payload.ageSeconds >= 0) {
      observedAt = queryAt - payload.ageSeconds * 1000;
      timeSource = 'cache-age';
    } else if (!cached) {
      observedAt = queryAt;
      timeSource = 'query';
    }
  }
  if (cached && (observedAt > now || now - observedAt > MAX_CACHE_AGE_MS)) return unavailable('invalid', source);
  const labels = fromFile ? {} : payload.rateWindowLabels ?? {};
  const report = measurement(source, now, observedAt, windowsFor(usage, 'cursor', labels));
  if (report.available && timeSource) report.timeSource = timeSource;
  return report;
}

// Only accept a single result, never a combined view of multiple accounts.
// A caller-supplied query time is evidence for a live command without a date.
function parseCursorUsage(input, { now } = {}) {
  const source = 'codexbar-cli';
  if (Buffer.isBuffer(input) || typeof input === 'string') {
    if (Buffer.byteLength(input) > MAX_BYTES) return unavailable('invalid', source);
    try { input = JSON.parse(input.toString()); }
    catch { return unavailable('invalid', source); }
  }
  if (Array.isArray(input)) {
    if (input.length !== 1) return unavailable('unavailable', source);
    [input] = input;
  }
  const queryAt = typeof now === 'function' ? now() : now;
  return cursorPayload(input, queryAt ?? Date.now(), source, queryAt);
}

function snapshot(input, provider, now) {
  if (!Array.isArray(input?.entries)) return unavailable('invalid');
  if (input.enabledProviders != null && (!Array.isArray(input.enabledProviders)
    || !input.enabledProviders.includes(provider))) return unavailable('unavailable');
  const entries = input.entries.filter(entry => entry?.provider === provider);
  if (entries.length !== 1) return unavailable(entries.length ? 'unavailable' : 'missing');
  const entry = entries[0], observedAt = isoTime(entry.updatedAt);
  // The widget may republish a preserved measurement. Its generatedAt and
  // file modification time are not evidence of a fresh provider observation.
  return measurement('codexbar', now, observedAt, windowsFor(entry, provider));
}

function readReport(homeDir, parts, name, isCache = false) {
  let fd;
  try {
    let dir = homeDir, meta;
    for (const component of ['', 'Library', ...parts]) {
      dir = path.join(dir, component);
      meta = fs.lstatSync(dir);
      if (!meta.isDirectory()) return { reason: 'unreadable' };
    }
    const uid = process.geteuid?.();
    if (isCache && (meta.uid !== uid || (meta.mode & 0o7777) !== 0o700)) return { reason: 'unreadable' };
    const file = path.join(dir, name);
    const before = fs.lstatSync(file);
    if (!before.isFile() || before.nlink !== 1) return { reason: 'unreadable' };
    if (before.size === 0 || before.size > MAX_BYTES) return { reason: 'invalid' };
    fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.dev !== before.dev || stat.ino !== before.ino || stat.size !== before.size
      || (isCache && (stat.uid !== uid || (stat.mode & 0o7777) !== 0o600))) return { reason: 'unreadable' };
    const bytes = Buffer.alloc(stat.size + 1);
    if (fs.readSync(fd, bytes, 0, bytes.length, 0) !== stat.size) return { reason: 'invalid' };
    return { report: JSON.parse(bytes.toString('utf8', 0, stat.size)) };
  } catch (error) {
    if (error.code === 'ENOENT') return { reason: 'missing' };
    return { reason: error instanceof SyntaxError ? 'invalid' : 'unreadable' };
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

function readCursorCache(homeDir, now) {
  // CodexBar publishes this file only if sharing is enabled and removes it
  // when disabled. Do not persist its contents or inspect the user's config.
  const { report, reason } = readReport(homeDir, ['Application Support', 'CodexBar', 'CLIUsageCache'], 'usage.json', true);
  if (reason) return unavailable(reason);
  if (!Array.isArray(report?.entries)) return unavailable('invalid');
  const entries = report.entries.filter(e => e?.provider === 'cursor');
  if (entries.length !== 1) return unavailable('unavailable');
  return cursorPayload(entries[0], now, 'codexbar-cli-cache');
}

function readWidgetQuotas({ homeDir = os.homedir(), now = Date.now() } = {}, allowCursorCache = true) {
  const none = reason => ({ cursor: unavailable(reason), antigravity: unavailable(reason) });
  if (typeof homeDir !== 'string' || !path.isAbsolute(homeDir)) return none('invalid');
  const time = typeof now === 'function' ? now() : now;
  for (const parts of SNAPSHOTS) {
    const { report, reason } = readReport(homeDir, parts, 'widget-snapshot.json');
    if (reason === 'missing') continue;
    if (reason) return none(reason);
    // A disabled provider or an ambiguous observation in the current report
    // must stay unavailable even if a cache or pre-migration report remains.
    let cursor = snapshot(report, 'cursor', time);
    if (allowCursorCache && cursor.reason === 'missing') cursor = readCursorCache(homeDir, time);
    return { cursor, antigravity: snapshot(report, 'antigravity', time) };
  }
  return { cursor: allowCursorCache ? readCursorCache(homeDir, time) : unavailable('missing'), antigravity: unavailable('missing') };
}

function readWidgetQuota({ provider, ...options } = {}) {
  if (provider !== 'cursor' && provider !== 'antigravity') return unavailable('invalid');
  return readWidgetQuotas(options, provider === 'cursor')[provider];
}
function readCursorQuota(options) { return readWidgetQuotas(options).cursor; }

module.exports = { readCursorQuota, readWidgetQuota, readWidgetQuotas, parseCursorUsage };
