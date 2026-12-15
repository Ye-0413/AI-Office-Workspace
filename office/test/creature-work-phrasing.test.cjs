'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), { inflateSync } = require('node:zlib');
const Pixel = require('../renderer/creature-frames.js');
const Manifest = require('../renderer/creature-frame-manifest.js');
const Painted = require('../renderer/painted-creature-frames.js');
const work = ['reading', 'searching', 'planning', 'designing', 'coding', 'testing', 'building', 'running'];

function fixture(Frames, creature) {
  const animations = [];
  class Element {
    attrs = new Map();
    children = [];
    style = { getPropertyValue: k => this.attrs.get(k), setProperty: (k, v) => this.attrs.set(k, v) };
    setAttribute(k, v) { this.attrs.set(k, v); }
    getAttribute(k) { return this.attrs.get(k); }
    append(node) { node.parent = this; this.children.push(node); }
    remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); }
    animate(frames, timing) {
      const animation = { frames, timing, target: this, cancel() { this.cancelled = true; } };
      animations.push(animation);
      return animation;
    }
  }
  const document = { createElementNS: () => new Element(), createElement: () => ({}) };
  const pose = new Element();
  const controller = Frames.create({ document, creature, pose, shell: new Element(), defs: new Element() });
  return { controller, animations, pose, document };
}

// draw-pixel-companions writes RGBA rows with no filter in one IDAT chunk.
function texels(species, activity) {
  const data = fs.readFileSync(path.join(__dirname, '../assets/avatars/frames', species, activity + '.png'));
  assert.equal(data.toString('ascii', 37, 41), 'IDAT');
  const bytes = inflateSync(data.subarray(41, 41 + data.readUInt32BE(33)));
  const { columns, cell, baseline } = Manifest;
  const row = columns * cell * 4 + 1;
  return (index, x, y) => {
    const line = row * (Math.floor(index / columns) * cell + baseline + y);
    assert.equal(bytes[line], 0);
    const at = line + 1 + (index % columns * cell + cell / 2 + (species === 'moss' ? -x - 1 : x)) * 4;
    return bytes[at + 3] ? '#' + bytes.toString('hex', at, at + 3) : null;
  };
}

test('all pixel work details stay on the native grid and blink only over registered eyes', () => {
  const rhythms = new Set();
  for (const species of Object.keys(Manifest.strips)) for (const activity of work) {
    const { controller, animations } = fixture(Pixel, species), id = species + '/' + activity;
    controller.update({ activity, animate: true, phase: -87 });
    const [image, paw, blink] = animations, entry = Pixel.strip(species, activity);
    assert.equal(animations.length, 3, id);
    assert.equal(image.timing.duration, entry.duration);
    assert.equal(image.frames.length, entry.frames + 1);
    assert.equal(image.currentTime, entry.duration - 87);
    assert.equal(blink.timing.duration, paw.timing.duration);
    assert.equal(paw.timing.duration % entry.duration, 0);
    assert.ok(paw.timing.duration >= 5 * entry.duration);
    if (activity === 'coding') rhythms.add(blink.frames.map(f => f.offset).join(','));
    for (const track of [paw, blink]) {
      assert.equal(track.currentTime, track.timing.duration - 87);
      assert.equal(track.frames[0].opacity, 0);
      assert.equal(track.frames.at(-1).opacity, 0);
      track.frames.forEach(({ offset, easing }, i, all) => {
        assert.ok(offset >= 0 && offset <= 1 && (!i || offset > all[i - 1].offset), id);
        assert.equal(easing, 'step-end');
      });
    }
    const visible = new Set(), sample = texels(species, activity);
    const cels = paw.timing.duration / entry.duration * entry.frames;
    for (const [i, frame] of paw.frames.entries()) {
      const tick = frame.offset * cels;
      assert.ok(Math.abs(tick - Math.round(tick)) < 1e-7, id + ' shares the cel boundaries');
      assert.match(frame.transform, /^translate\(\d+px,-\d+px\)$/);
      const [x, y] = frame.transform.match(/-?\d+/g).map(Number);
      assert.ok(x >= 13 && x <= 18 && y >= -18 && y <= -7, id);
      if (!frame.opacity) continue;
      visible.add(frame.transform);
      // The three-pixel wrist must touch the source silhouette for every
      // held cel, including the mirrored tools and raised building block.
      const end = Math.round(paw.frames[i + 1].offset * cels);
      for (let cel = Math.round(tick); cel < end; cel++) {
        const solid = (dx, dy) => sample(cel % entry.frames, x + dx, y + dy);
        assert.ok([1, 2, 3].some(dy => solid(-10, dy) || solid(-9, dy)), id + ' connected wrist');
      }
    }
    assert.ok(visible.size >= 8, id + ' has a visible contact arc');
    const [skin, line] = blink.target.children;
    const [x, y] = skin.getAttribute('d').match(/-?\d+/g).map(Number);
    for (let i = 1; i + 1 < blink.frames.length; i += 2) {
      const closed = blink.frames[i], open = blink.frames[i + 1];
      assert.equal(closed.opacity, 1);
      assert.equal(open.opacity, 0);
      const start = Math.floor(closed.offset * cels), end = Math.floor(open.offset * cels);
      assert.equal(end - start, 2);
      for (let cel = start; cel <= end; cel++) for (const dx of [0, 8]) {
        for (let col = 0; col < 3; col++) for (let row = 0; row < 4; row++) {
          const pixel = sample(cel % entry.frames, x + dx + col, y + row);
          assert.equal(pixel === line.getAttribute('fill'), col !== 1 || row !== 0, id + ' pupil and glint');
        }
      }
    }
    controller.destroy();
  }
  assert.equal(rhythms.size, Object.keys(Manifest.strips).length, 'shared cel timings keep each species’ rhythm');
});

test('pixel reels and details share paint boundaries without synchronising the pets’ poses', () => {
  const starts = new Set();
  for (const [activity, phase, now] of [['coding', -87, 121.2], ['coding', 1000, 121.2], ['building', 7251, 326.8], ['reading', 19.5, 640.1]]) {
    const { controller, animations, document } = fixture(Pixel, 'folio');
    document.timeline = { currentTime: now };
    controller.update({ activity, phase, animate: true });
    for (const { currentTime, timing } of animations) {
      const requested = ((phase % timing.duration) + timing.duration) % timing.duration;
      assert.equal(Math.floor(currentTime * Manifest.fps / 1000), Math.floor(requested * Manifest.fps / 1000));
      const ticks = (currentTime - now) * Manifest.fps / 1000;
      assert.ok(Math.abs(ticks - Math.round(ticks)) < 1e-7, activity + ' shares the document clock');
    }
    starts.add(animations[0].currentTime);
    const first = animations.map(a => a.currentTime);
    document.timeline.currentTime += 151;
    controller.update({ activity, phase: phase + 151, animate: true });
    assert.deepEqual(animations.map(a => a.currentTime), first);
    controller.destroy();
  }
  assert.equal(starts.size, 4);
});

test('a quiet fallback lands on the observed pose and releases it on departure', () => {
  for (const Frames of [Pixel, Painted]) {
    const { controller, animations, pose } = fixture(Frames, 'folio');
    for (const activity of ['coding', 'waiting-user', 'error']) {
      controller.update({ activity, quiet: true, painted: false });
      assert.equal(pose.style.getPropertyValue('transform'), Frames.signature('folio', activity).frames[0].transform);
    }
    controller.update({ walking: true });
    assert.equal(pose.style.getPropertyValue('transform'), 'none');
    assert.equal(animations.length, 0);
    controller.destroy();
  }
});

test('painted work varies the authored beats while keeping the five owners in phase', () => {
  for (const species of Object.keys(Manifest.strips)) for (const activity of work) {
    const { controller, animations } = fixture(Painted, species), id = species + '/' + activity;
    const entry = Painted.strip(species, activity);
    controller.update({ activity, animate: true, phase: -87 });
    assert.equal(animations.length, 5, id);
    const duration = animations[0].timing.duration;
    assert.ok(duration > 3 * entry.duration);
    assert.ok(animations.every(a => a.currentTime === duration - 87 && a.timing.duration === duration));
    const images = animations.slice(0, 4), sway = animations[4].frames;
    const approved = new Set(Painted.motion(entry).map(frame => frame.transform));
    assert.equal(sway.at(-1).transform, sway[0].transform);
    assert.ok(sway.every(frame => approved.has(frame.transform)), id + ' no extra distortion');
    const holds = sway.filter((frame, i) => i && frame.transform === sway[i - 1].transform);
    if (activity !== 'running') assert.ok(holds.length, id + ' includes a study pause');
    const pass = entry.sequence.length;
    assert.notEqual(sway[pass].offset, sway[pass * 2].offset - sway[pass].offset, id + ' varies the pace');
    for (const [i, frame] of images[0].frames.entries()) {
      const keys = images.map(a => a.frames[i]);
      assert.ok(keys.every(k => k.offset === frame.offset && k.easing === frame.easing));
      assert.equal(keys.reduce((n, k) => n + k.opacity, 0), 1, id + ' complementary layers');
    }
    controller.destroy();
  }
});

test('work details do not restart on metadata, leak into waits or errors, or outlive their owner', () => {
  for (const Frames of [Pixel, Painted]) {
    const { controller, animations } = fixture(Frames, 'moss');
    const options = { activity: 'coding', animate: true };
    controller.update(options);
    const initial = animations.slice();
    controller.update({ ...options, phase: 3456 });
    assert.deepEqual(animations, initial);
    assert.ok(initial.every(a => a.currentTime === 0 && !a.cancelled));
    for (const activity of ['waiting-tool', 'waiting-user', 'error']) {
      controller.update({ ...options, activity });
      const live = animations.filter(a => !a.cancelled);
      assert.equal(live.length, Frames === Pixel ? 1 : 5);
      assert.ok(live.every(a => a.timing.duration === Frames.strip('moss', activity).duration));
    }
    for (const stop of [{ quiet: true }, { walking: true }, { animate: false }]) {
      controller.update(options);
      controller.update({ ...options, ...stop });
      assert.ok(animations.every(a => a.cancelled));
    }
    controller.update(options);
    controller.destroy();
    assert.ok(animations.every(a => a.cancelled));
  }
});
