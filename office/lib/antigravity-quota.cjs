'use strict';

// Explicit exports only. Reading the report never launches agy, contacts
// Google or reads the CLI's sign-in data or conversation directories.
// https://antigravity.google/docs/cli/commands/usage/
// https://antigravity.google/docs/cli/statusline/
const fs = require('node:fs');
const path = require('node:path');
const { STALE_AFTER_MS, MAX_FUTURE_SKEW_MS } = require('./codex-quota.cjs');

const MAX_BYTES = 128 * 1024;
const MAX_BUCKETS = 64;
const unavailable = reason => ({ available: false, observedAt: null, stale: false, windows: [], reason });

function resetTime(bucket, observedAt) {
  const absolute = bucket.reset_time;
  if (typeof absolute === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(absolute)) {
    const ms = Date.parse(absolute);
    if (Number.isFinite(ms) && ms > 0) return ms;
  }
  const seconds = bucket.reset_in_seconds;
  if (!Number.isFinite(seconds) || seconds < 0) return null;
  const ms = observedAt + Math.round(seconds * 1000);
  return ms <= 8.64e15 ? ms : null;
}

function readBucket(id, bucket, observedAt) {
  if (!bucket || typeof id !== 'string' || id.length > 64 || bucket.disabled) return null;
  const match = /^(gemini|3p)(-[a-z0-9-]+)?-(5h|weekly)$/.exec(id);
  if (!match || bucket.window != null && bucket.window !== match[3]) return null;
  const fraction = bucket.remaining_fraction;
  if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) return null;
  const short = match[3] === '5h';
  const family = match[1] === 'gemini' ? 'Gemini' : 'Claude / GPT';
  return {
    slot: short ? 'primary' : 'secondary',
    label: family + (match[2] || ''),
    windowMinutes: short ? 300 : 10080,
    usedPercent: 100 - fraction * 100,
    resetAt: resetTime(bucket, observedAt)
  };
}

function parseAntigravityQuota(input, { observedAt, now = Date.now() } = {}) {
  if (typeof now === 'function') now = now();
  if (!Number.isFinite(now) || !Number.isFinite(observedAt) || observedAt <= 0 || observedAt > now + MAX_FUTURE_SKEW_MS) {
    return unavailable('invalid-time');
  }
  if (typeof input === 'string') {
    if (Buffer.byteLength(input) > MAX_BYTES) return unavailable('invalid-report');
    try { input = JSON.parse(input); } catch { return unavailable('invalid-report'); }
  }
  const windows = new Map();
  function add(id, bucket) {
    const window = readBucket(id, bucket, observedAt);
    if (window && !windows.has(id)) windows.set(id, window);
  }
  let source;
  const groups = input?.command?.data?.groups;
  if (input?.status === 'SUCCESS' && input.command?.name === 'usage' && Array.isArray(groups)) {
    source = 'agy-usage';
    if (groups.length > MAX_BUCKETS) return unavailable('invalid-report');
    let count = 0;
    for (const group of groups) {
      if (!Array.isArray(group?.buckets)) continue;
      count += group.buckets.length;
      if (count > MAX_BUCKETS) return unavailable('invalid-report');
      for (const bucket of group.buckets) add(bucket?.id, bucket);
    }
  } else if (input?.product === 'antigravity' && input.quota && typeof input.quota === 'object' && !Array.isArray(input.quota)) {
    source = 'agy-statusline';
    const ids = Object.keys(input.quota);
    if (ids.length > MAX_BUCKETS) return unavailable('invalid-report');
    for (const id of ids) add(id, input.quota[id]);
  } else {
    return unavailable('invalid-report');
  }
  // An amount without its allowance cannot be represented as a fraction.
  // In particular, never substitute context_window.remaining_percentage.
  if (!windows.size) return unavailable('no-percentage');
  const ordered = [...windows.values()].sort((a, b) => a.windowMinutes - b.windowMinutes);
  return { available: true, observedAt, source, windows: ordered,
    stale: now - observedAt > STALE_AFTER_MS || ordered.some(w => w.resetAt !== null && w.resetAt <= now) };
}

function readAntigravityQuota({ filePath, now = Date.now() } = {}) {
  if (typeof filePath !== 'string' || !path.isAbsolute(filePath)) return unavailable('no-report');
  let fd;
  try {
    if (!fs.lstatSync(filePath).isFile()) return unavailable('invalid-report');
    fd = fs.openSync(filePath, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.size === 0 || stat.size > MAX_BYTES) return unavailable('invalid-report');
    const bytes = Buffer.alloc(stat.size + 1);
    if (fs.readSync(fd, bytes, 0, bytes.length, 0) !== stat.size) return unavailable('invalid-report');
    // agy usage emits no capture timestamp. Anchor to export mtime, so
    // opening an old report cannot extend the lifetime of a relative reset.
    return parseAntigravityQuota(bytes.toString('utf8', 0, stat.size), { observedAt: Math.trunc(stat.mtimeMs), now });
  } catch {
    return unavailable('no-report');
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

module.exports = { readAntigravityQuota, parseAntigravityQuota };
