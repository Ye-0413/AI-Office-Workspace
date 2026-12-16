'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {createSystemMetrics} = require('../lib/system-metrics.cjs');

const memory = `Mach Virtual Memory Statistics: (page size of 16384 bytes)
Pages wired down:                          200.
Pages purgeable:                            50.
Anonymous pages:                           500.
File-backed pages:                         200.
Pages stored in compressor:               3000.
Pages occupied by compressor:              100.`;
const disk = (id, read, write) => `+-o IOBlockStorageDriver  <class IOBlockStorageDriver, id 0x${id}, registered, active>
    {
      "Statistics" = {"Bytes (Write)"=${write},"Operations (Read)"=37,"Bytes (Read)"=${read}}
    }
`;
const core = (user, idle, sys=0) => ({times: {user, idle, sys, nice: 0, irq: 0}});
const gpu = value => `+-o AGXAcceleratorG16G  <class AGXAcceleratorG16G, id 0x1, registered, active>
    {
      "PerformanceStatistics" = {"Tiler Utilization %"=66,"Device Utilization %"=${value},"Renderer Utilization %"=50}
    }
`;
function fixture() {
  const data = {time: 10000, cpus: [core(10, 10), core(20, 20)], memory, gpu: gpu(32), disks: disk('a', 0, 0), calls: []};
  const {sample} = createSystemMetrics({
    platform: 'darwin', now: () => data.time, cpus: () => data.cpus, totalmem: () => 16384 * 1000,
    async command(path, args) {
      data.calls.push([path, args]);
      const output = path === '/usr/bin/vm_stat' ? data.memory : args.includes('IOAccelerator') ? data.gpu : data.disks;
      if (output instanceof Error) throw output;
      return output;
    }
  });
  return {data, sample, next(ms=2000) { data.time += ms; return sample(); }};
}

test('system gauges share a bounded probe and return no imaginary rates on first paint', async () => {
  const {data, sample, next} = fixture();
  const pending = sample();
  assert.equal(sample(), pending);
  const initial = await pending;
  assert.deepEqual(initial, {cpu: null, gpu: 32, memory: 75, read: null, write: null, observedAt: 10000});
  assert.equal(await next(400), initial);
  assert.deepEqual(data.calls, [
    ['/usr/bin/vm_stat', []],
    ['/usr/sbin/ioreg', ['-r','-c','IOBlockStorageDriver','-w','0','-l','-d','1']],
    ['/usr/sbin/ioreg', ['-r','-c','IOAccelerator','-w','0','-l','-d','1']]
  ]);
  data.cpus = [core(20, 90, 10), core(50, 90)];
  data.disks = disk('a', 2000, 500);
  assert.deepEqual(await next(1600), {cpu: 25, gpu: 32, memory: 75, read: 1000, write: 250, observedAt: 12000});
  const idle = await next();
  assert.equal(idle.read, 0);
  assert.equal(idle.write, 0);
  assert.equal(idle.cpu, null);
});

test('GPU reports measured device utilization including zero and ignores individual engines', async () => {
  const {data, next} = fixture();
  for (const value of [0, 100, 42.5]) {
    data.gpu = gpu(value);
    assert.equal((await next()).gpu, value);
  }
  data.gpu = gpu(17) + gpu(63) + gpu(24);
  assert.equal((await next()).gpu, 63);
  for (const output of [new Error('timeout'), '', gpu(32).replace('PerformanceStatistics','Other'),
    gpu(24).replace('Device Utilization %','Other'), gpu(-1), gpu(101), gpu('0xab'), gpu('23%'), gpu('')]) {
    data.gpu = output;
    const current = await next();
    assert.equal(current.gpu, null);
    assert.equal(current.memory, 75);
    assert.equal(current.read, 0);
  }
});

test('non-macOS platforms expose a missing GPU sample without a command', async () => {
  let calls = 0;
  const monitor = createSystemMetrics({platform: 'linux', command: async () => { calls++; }});
  assert.equal((await monitor.sample()).gpu, null);
  assert.equal(calls, 0);
});

test('disk deltas follow driver identity, exact counters and actual elapsed time', async () => {
  const {data, sample, next} = fixture();
  const baseline = 9007199254740993n;
  data.disks = disk('a', baseline, 100) + disk('b', 100, 300);
  await sample();
  data.disks = disk('b', 115, 400) + disk('a', baseline+15n, 105);
  const total = await next(1500);
  assert.equal(total.read, 20);
  assert.equal(total.write, 70);
  data.disks = disk('b', 150, 5) + disk('a', baseline+30n, 130);
  const reset = await next();
  assert.equal(reset.write, null);
  assert.equal(reset.read, 25);
  data.disks = disk('d', 999999, 999999) + disk('a', baseline+30n, 135);
  assert.equal((await next()).read, null);
  data.disks = disk('a', baseline+30n, 140);
  assert.equal((await next()).write, null);
  assert.equal((await next()).write, 0);
});

test('stalled or malformed probes cannot mask other gauges or leak previous rates', async () => {
  const {data, sample, next} = fixture();
  await sample();
  data.cpus = [core(10, 20), core(20, 30)];
  data.disks = new Error('timeout');
  data.memory = 'unknown';
  assert.deepEqual(await next(), {cpu: 0, gpu: 32, memory: null, read: null, write: null, observedAt: 12000});
  data.disks = disk('a', 1, 1);
  data.memory = memory.replace('16384', '4096');
  data.cpus = [core(100, 200)];
  assert.deepEqual(await next(), {cpu: null, gpu: 32, memory: 18.75, read: null, write: null, observedAt: 14000});
  data.memory = new Error('unavailable');
  data.disks = disk('a', 'n/a', 201);
  data.cpus = [core(1, 1000)];
  assert.deepEqual(await next(), {cpu: null, gpu: 32, memory: null, read: null, write: 100, observedAt: 16000});
});

test('sleep and clock changes discard interval baselines; usage percentages stay bounded', async () => {
  const {data, sample, next} = fixture();
  await sample();
  data.memory = memory.replace('500.', '9999.');
  data.cpus = [core(20, 10), core(30, 20)];
  const busy = await next();
  assert.equal(busy.memory, 100);
  assert.equal(busy.cpu, 100);
  for (const delay of [9000, -4000]) {
    data.cpus[0].times.idle++;
    const first = await next(delay);
    assert.equal(first.cpu, null);
    assert.equal(first.read, null);
    assert.equal(first.write, null);
  }
});

test('read/write labels use decimal units and fit the small header at unit boundaries', () => {
  const {rate} = require('../renderer/jarvis-system.js');
  assert.deepEqual(rate(null), ['—', '']);
  assert.deepEqual(rate(0), ['0', 'B/s']);
  assert.deepEqual(rate(999900), ['1.00', 'MB/s']);
  assert.deepEqual(rate(1280000), ['1.28', 'MB/s']);
  assert.deepEqual(rate(17500000000), ['17.5', 'GB/s']);
});
