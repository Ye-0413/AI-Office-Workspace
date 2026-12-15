'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { create, dayAt, profile } = require('../lib/jarvis-rest.js');

const sample = (day, code = 0, read = 0, helper = 0) =>
  ({ day, code, read, helper, recentCode: code, recentRead: read, recentHelper: helper });
const history = (...samples) => ({ days: samples.at(-1)?.day || 0, samples, intensity: 0 });
const shape = (h, day = h.days) => profile(h, day, new Float64Array(7));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' differs from ' + b);
const review = (t, remaining = 1) => ({ entry: { review: true }, t, remaining });
const archive = history(sample(1), sample(30, .8), sample(180, .3, .4, .3),
  sample(730, .5, .3, .2), sample(1090, .25, .7, .5));

test('an active month brings out the seam and later habits shape the echo and curvature', () => {
  assert.deepEqual(shape(history()), shape(archive, 1));
  assert.ok(shape(archive, 30)[0] > shape(archive, 1)[0]);
  assert.ok(shape(archive, 180)[1] > shape(archive, 30)[1]);
  const code = shape(history(sample(30, 1), sample(180, 1)));
  const books = shape(history(sample(30, 0, 1), sample(180, 0, 1)));
  const team = shape(history(sample(30, 1), sample(180, 1, 0, .5)));
  assert.ok(books[3] > code[3]);
  assert.ok(team[1] > code[1] && team[5] > code[5]);
  assert.notEqual(shape(history(sample(30, 0, 1), sample(180, 1)))[2], code[2]);
});

test('a sparse archive interpolates beyond the 730-day study and keeps both endpoints', () => {
  const explicit = history(...archive.samples.slice(0, -1), sample(910, .375, .5, .35), archive.samples.at(-1));
  for (const day of [1, 30, 180, 730, 863.75, 910, 1040, 1090]) {
    const expected = shape(explicit, day);
    shape(archive, day).forEach((value, i) => near(value, expected[i]));
  }
  assert.notDeepEqual(shape(archive, 730), shape(archive));
});

test('two breaths revisit the first surface, pause there and return to the latest active day', () => {
  const rest = create();
  rest.update(archive);
  const now = [...rest.frame(0, false, false).surface];
  let last = archive.days;
  for (let i = 0; i <= 1008; i++) {
    const day = dayAt(i / 1008, archive.days);
    if (i <= 252) assert.ok(day <= last + 1e-8);
    else assert.ok(day >= last - 1e-8);
    if (i >= 252 && i <= 306) near(day, 1);
    last = day;
  }
  near(last, archive.days);
  assert.deepEqual([...rest.frame(0, false, false, review(0)).surface], now);
  const first = rest.frame(4.2, false, false, review(.25)).surface;
  first.forEach((value, i) => near(value, shape(archive, 1)[i]));
  assert.deepEqual([...rest.frame(16.8, false, false, review(1)).surface], now);
});

test('interrupting a retrospective blends out from its current pose without moving at zero elapsed time', () => {
  const rest = create();
  rest.update(archive);
  const today = [...rest.frame(0, false, false).surface];
  const visible = remaining => [...rest.frame(4.2, false, false, review(.25, remaining)).surface];
  const before = visible(1);
  assert.notDeepEqual(before, today);
  visible(.5).forEach((value, i) => near(value, (before[i] + today[i]) / 2));
  assert.deepEqual(visible(0), today);
  rest.update(history(sample(1)));
  assert.deepEqual([...rest.frame(4.2, false, false).surface], today);
});

test('a heavy day slows breathing while a long break preserves the same active-day shape', () => {
  const busy = create(), rested = create();
  busy.update({ ...archive, intensity: 1 });
  rested.update(archive);
  const a = busy.frame(8.4, false, false), b = rested.frame(8.4, false, false);
  assert.ok(a.timing[0] > 0 && a.timing[0] < b.timing[0]);
  assert.deepEqual(a.surface, b.surface);
  busy.update(archive);
  assert.deepEqual(busy.frame(30 * 86400, false, false).surface, b.surface);
  assert.equal(busy.days, archive.days);
});

test('work, dreams and an intentionally empty breathing interval never launch a gesture', () => {
  let calls = 0;
  const rest = create(() => { calls++; return .1; });
  rest.frame(0, false, false);
  rest.frame(30, true, false, { entry: { micro: true } });
  assert.equal(calls, 0);
  for (let i = 31; i <= 95; i++) {
    const pose = rest.frame(i, true, false);
    assert.equal(pose.turn[1], 0);
    assert.equal(pose.gaze[2], 0);
  }
  assert.equal(calls, 1);
});

test('a turn starts on exhalation and keeps its new axis through the following breaths', () => {
  const rest = create(() => .5);
  rest.frame(0, true, false);
  assert.equal(rest.frame(4.1, true, false).turn[1], 0);
  const [axis, delta] = rest.frame(4.2, true, false).turn;
  assert.ok(Math.abs(delta) > .1);
  for (const t of [12, 30, 60]) {
    const turn = rest.frame(t, true, false).turn;
    near(turn[0], axis + delta);
    assert.equal(turn[1], 0);
  }
});

test('a gaze recalls a real direction, lingers and releases; reduced motion cancels it', () => {
  const choices = [.95, .25, .1];
  const rest = create(() => choices.shift() ?? .95);
  rest.remember(-80, 60);
  rest.remember(0, 0);
  rest.frame(0, true, false);
  rest.frame(4.2, true, false);
  const [x, y, strength] = rest.frame(4.7, true, false).gaze;
  assert.ok(x < 0 && y > 0);
  near(y / x, -.75);
  near(strength, 1);
  near(rest.frame(9.5, true, false).gaze[2], 1);
  assert.equal(rest.frame(12, true, false).gaze[2], 0);
  rest.frame(13, false, false);
  rest.frame(14, true, false);
  rest.frame(21, true, false);
  assert.ok(rest.frame(22, true, false).gaze[2] > 0);
  const still = rest.frame(22, false, true);
  assert.equal(still.gaze[2], 0);
  const frozen = still.timing[0];
  assert.equal(rest.frame(60, true, true).timing[0], frozen);
  assert.equal(rest.frame(60, true, false).gaze[2], 0);
});
