'use strict';
const os = require('node:os');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

// Only fixed, local, unprivileged commands. No shell, user paths or arguments.
const execute = promisify(execFile);
async function run(binary, args) {
  const {stdout} = await execute(binary, args, {
    encoding: 'utf8', env: {LC_ALL: 'C'}, timeout: 1100,
    killSignal: 'SIGKILL', maxBuffer: 256 * 1024
  });
  return stdout;
}
const percent = (used, total) => Number.isFinite(used) && Number.isFinite(total) && total > 0
  ? Math.max(0, Math.min(100, 100 * used / total)) : null;

function cpuTicks(cores) {
  if (!cores.length) return null;
  let busy = 0, idle = 0;
  for (const {times} of cores) {
    busy += times.user + times.nice + times.sys + times.irq;
    idle += times.idle;
  }
  return {busy, idle, count: cores.length};
}
function cpuUsage(prev, next) {
  if (!prev || !next || prev.count !== next.count) return null;
  const busy = next.busy - prev.busy, idle = next.idle - prev.idle;
  return busy < 0 || idle < 0 ? null : percent(busy, busy + idle);
}

// IOAccelerator reports whole-device utilization directly. Tiler and
// renderer counters overlap. If several GPUs report, show the busiest.
function gpuUsage(output) {
  let busiest = null;
  for (const [, stats] of output.matchAll(/^\s*"PerformanceStatistics"\s*=\s*\{([^{}\n]*)\}\s*$/gm)) {
    const value = /(?:^|,)\s*"Device Utilization %"\s*=\s*(\d{1,3}(?:\.\d+)?)\s*(?=,|$)/.exec(stats);
    if (!value) continue;
    const usage = Number(value[1]);
    if (usage <= 100 && (busiest === null || usage > busiest)) busiest = usage;
  }
  return busiest;
}

// Physical footprint of non-purgeable anonymous memory, wired pages and
// the compressor itself. File cache and uncompressed logical sizes do not
// represent RAM occupied by apps. Apple Silicon may use 16 KiB pages.
function memoryUsage(output, total) {
  const pageSize = Number(/page size of (\d+) bytes/.exec(output)?.[1]);
  if (!pageSize) return null;
  const pages = Object.create(null);
  for (const [, key, count] of output.matchAll(/^([\w ]+):\s*(\d+)\.?\s*$/gm)) {
    pages[key] = Number(count);
  }
  const app = Math.max(0, pages['Anonymous pages'] - pages['Pages purgeable']);
  const used = app + pages['Pages wired down'] + pages['Pages occupied by compressor'];
  return percent(used * pageSize, total);
}

// Probe the block driver layer once for all devices, not each APFS volume.
// Keep only the transient registry ID and cumulative byte counters. Never
// pass device metadata or command output on to the renderer.
function diskCounters(output) {
  const drives = new Map();
  for (const block of output.split(/^\+-o /m).slice(1)) {
    const id = /<class [^,>]+, id (0x[\da-f]+),/i.exec(block)?.[1];
    if (!id || drives.has(id)) return null;
    const stats = /^\s*"Statistics"\s*=\s*\{([^\n]*)\}/m.exec(block)?.[1];
    const read = /"Bytes \(Read\)"\s*=\s*(\d+)\b/.exec(stats)?.[1];
    const write = /"Bytes \(Write\)"\s*=\s*(\d+)\b/.exec(stats)?.[1];
    drives.set(id, {read: read ? BigInt(read) : null, write: write ? BigInt(write) : null});
  }
  return drives.size ? drives : null;
}
function bytesPerSecond(prev, next, field, elapsed) {
  if (!prev || !next || prev.size !== next.size) return null;
  let bytes = 0n;
  for (const [id, counters] of next) {
    const before = prev.get(id)?.[field], after = counters[field];
    if (before == null || after == null || after < before) return null;
    bytes += after - before;
  }
  return Number(bytes) * 1000 / elapsed;
}

function createSystemMetrics({platform = process.platform, now = Date.now,
  cpus = os.cpus, totalmem = os.totalmem, command = run} = {}) {
  let previous, pending, last;
  async function probe(binary, args, parse) {
    if (platform !== 'darwin') return null;
    try { return parse(await command(binary, args)); } catch { return null; }
  }
  async function measure(observedAt) {
    const elapsed = observedAt - previous?.observedAt;
    // A resumed / recently hidden window gets a fresh baseline, without
    // averaging an old interval into the live rates.
    const prev = elapsed >= 750 && elapsed <= 8000 ? previous : null;
    let ticks = null;
    try { ticks = cpuTicks(cpus()); } catch { /* Other gauges are independent. */ }
    const [memory, drives, gpu] = await Promise.all([
      probe('/usr/bin/vm_stat', [], text => memoryUsage(text, totalmem())),
      probe('/usr/sbin/ioreg', ['-r','-c','IOBlockStorageDriver','-w','0','-l','-d','1'], diskCounters),
      probe('/usr/sbin/ioreg', ['-r','-c','IOAccelerator','-w','0','-l','-d','1'], gpuUsage)
    ]);
    previous = {ticks, drives, observedAt};
    last = Object.freeze({
      cpu: cpuUsage(prev?.ticks, ticks), gpu, memory,
      read: bytesPerSecond(prev?.drives, drives, 'read', elapsed),
      write: bytesPerSecond(prev?.drives, drives, 'write', elapsed),
      observedAt
    });
    return last;
  }
  function sample() {
    if (pending) return pending;
    const time = now();
    if (last && time >= last.observedAt && time - last.observedAt < 750) return Promise.resolve(last);
    pending = measure(time).finally(() => { pending = null; });
    return pending;
  }
  return Object.freeze({sample});
}

module.exports = {createSystemMetrics};
