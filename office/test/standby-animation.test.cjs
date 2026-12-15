'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const Standby = require('../renderer/standby-animation.js');
const Creature = require('../renderer/creature-performance.js');
function fixture(material = 'folio', avatarStyle = 'pixel', identity = 'observed:unique-' + material) {
  const animations = [], mediaListeners = new Set(), visibilityListeners = new Set();
  const media = { matches: false, addEventListener: (_, fn) => mediaListeners.add(fn), removeEventListener: (_, fn) => mediaListeners.delete(fn) };
  const document = { hidden: false, defaultView: { matchMedia: () => media, getComputedStyle: () => ({ getPropertyValue: () => 'cubic-bezier(.77,0,.175,1)' }) }, addEventListener: (_, fn) => visibilityListeners.add(fn), removeEventListener: (_, fn) => visibilityListeners.delete(fn), createElementNS: () => element() };
  function element() {
    const node = { dataset: {}, ownerDocument: document, attrs: {}, parentNode: null, children: [], querySelector: selector => node.nodes?.[selector] || null,
      setAttribute: (name, value) => { node.attrs[name] = value; }, remove: () => { if (node.parentNode) node.parentNode.children.splice(node.parentNode.children.indexOf(node), 1); node.parentNode = null; },
      append(child) { child.parentNode = node; node.children.push(child); },
      animate(keyframes, options) {
        let resolve, reject;
        const animation = { target: node, keyframes, options, currentTime: 0, playState: 'running', finished: new Promise((a, b) => { resolve = a; reject = b; }), cancel() { this.playState = 'idle'; reject(); }, pause() { this.playState = 'paused'; }, play() { this.playState = 'running'; }, finish() { this.currentTime = options.duration; this.playState = 'finished'; resolve(); } };
        animations.push(animation); return animation;
      }
    };
    Object.defineProperty(node, 'innerHTML', { set() { node.nodes = { '.standby-sleep': element(), '.standby-toy': element() }; } });
    return node;
  }
  const rig = element(), shell = element(), body = element(), actorNode = element();
  rig.closest = () => ({ dataset: { avatarStyle } });
  actorNode.dataset = { sessionId: identity, bodyDesign: material };
  actorNode.style = { transform: 'translate3d(500px,400px,0) scale(1.35)' };
  body.nodes = { '.cp-shell': shell, '.creature-rig': rig };
  const controller = Standby.create({ actorNode, body });
  return { controller, animations, actorNode, body, rig, shell, media, document, mediaListeners, visibilityListeners };
}
test('each material gets quiet standby gestures without replacing an observed actor or moving its feet', () => {
  const gestures = new Set();
  for (const material of Standby.MATERIALS) {
    const h = fixture(material), transform = h.actorNode.style.transform;
    h.controller.update({ standby: true });
    assert.equal(h.controller.state.active, true); assert.equal(h.animations.length, 3);
    gestures.add(JSON.stringify(h.animations[0].keyframes));
    const owners = h.animations.slice(); h.animations.forEach(a => { a.currentTime = 1234; });
    h.controller.update({ standby: true, hidden: false });
    assert.deepEqual(h.animations, owners); assert.ok(owners.every(a => a.currentTime === 1234));
    assert.equal(h.actorNode.style.transform, transform); assert.equal(h.rig.children.length, 1);
    h.controller.destroy(); assert.equal(h.rig.children.length, 0);
  }
  assert.ok(gestures.size >= 4, 'paper, ink, clay, yarn and light retain material-specific gestures');
});
test('hidden time preserves exact native animation clocks and resumes the same owners', () => {
  const h = fixture(); h.controller.update({ standby: true });
  const owners = h.animations.slice(); owners.forEach((a, i) => { a.currentTime = 900 + i * 123; });
  h.controller.update({ standby: true, hidden: true });
  assert.ok(owners.every(a => a.playState === 'paused'));
  assert.deepEqual(owners.map(a => a.currentTime), [900, 1023, 1146]);
  h.controller.update({ standby: true, hidden: false });
  assert.ok(owners.every(a => a.playState === 'running')); assert.deepEqual(h.animations, owners);
  h.controller.destroy();
});
test('a style change releases the detached rig before installing the next three clocks', () => {
  const h = fixture(), painted = fixture('folio', 'painted');
  h.controller.update({ standby: true });
  const cycles = h.controller.state.cycles;
  h.body.nodes = {};
  h.controller.update({ standby: true });
  assert.ok(h.animations.every(motion => motion.playState === 'idle'));
  assert.equal(h.rig.children.length, 0);
  h.body.nodes = painted.body.nodes;
  h.controller.update({ standby: true });
  assert.equal(h.controller.state.animations, 3);
  assert.equal(h.controller.state.cycles, cycles);
  assert.equal(painted.rig.children.length, 1);
  assert.notDeepEqual(h.animations[0].keyframes, painted.animations[0].keyframes, 'painted compression is gentler');
  h.controller.destroy(); painted.controller.destroy();
});
test('dozing and idle play change only at complete native loop boundaries, including a hidden boundary', async () => {
  const h = fixture(), flush = () => Promise.resolve(); h.controller.update({ standby: true });
  let cycles = h.controller.state.cycles;
  h.controller.update({ standby: true, hidden: true });
  h.animations[0].finish(); await flush();
  assert.equal(h.controller.state.cycles, cycles, 'offscreen time cannot advance standby');
  h.controller.update({ standby: true }); assert.equal(h.controller.state.cycles, ++cycles);
  const phases = new Set([h.controller.state.phase]);
  for (let i = 0; i < 3; i++) {
    h.animations.at(-3).finish(); await flush();
    assert.equal(h.controller.state.cycles, ++cycles); phases.add(h.controller.state.phase);
  }
  assert.deepEqual([...phases].sort(), ['doze', 'play']); h.controller.destroy();
});
test('reduced motion, low power and media preferences show a static doze while fresh work cancels immediately', () => {
  for (const quiet of [{ reducedMotion: true }, { lowPower: true }]) {
    const h = fixture(); h.controller.update({ standby: true, ...quiet });
    assert.equal(h.controller.state.phase, 'static'); assert.equal(h.controller.state.animations, 0);
    h.controller.update({ standby: true }); assert.equal(h.controller.state.animations, 3);
    h.controller.update({ standby: false }); assert.equal(h.controller.state.active, false);
    assert.ok(h.animations.every(a => a.playState === 'idle')); assert.equal(h.rig.children.length, 0);
    h.controller.destroy(); assert.equal(h.mediaListeners.size + h.visibilityListeners.size, 0);
  }
  const h = fixture(); h.controller.update({ standby: true }); h.media.matches = true;
  for (const listener of h.mediaListeners) listener();
  assert.equal(h.controller.state.phase, 'static'); assert.equal(h.controller.state.animations, 0); h.controller.destroy();
});
test('walking, departure, stale evidence or attention cannot carry a standby mechanism into real activity', () => {
  for (const stop of [{ walking: true }, { departing: true }, { stale: true }, { attention: true }]) {
    const h = fixture(); h.controller.update({ standby: true }); h.controller.update({ standby: true, ...stop });
    assert.equal(h.controller.state.active, false); assert.equal(h.rig.children.length, 0);
    assert.ok(h.animations.every(a => a.playState === 'idle')); h.controller.destroy();
  }
});
test('standby chooses a resting painted pose without rewriting the observed completed session', () => {
  const session = { status: 'closed', closed: true, activity: 'idle', turnCompletedAt: 1000 }, before = JSON.stringify(session);
  assert.equal(Creature.poseFor(session, { standby: true }), 'resting');
  assert.equal(Creature.sourcePoseFor(session, { standby: true }, 'folio'), 3);
  assert.equal(Creature.poseFor(session, { standby: true, standbyPhase: 'play' }), 'idle');
  assert.equal(Creature.poseFor(session, { standby: true, walking: true }), 'idle');
  assert.equal(JSON.stringify(session), before);
});

test('both styles keep five distinct gestures and physically anchored, continuous standby tracks', async () => {
  for (const style of ['pixel', 'painted']) {
    const gestures = new Set(), toys = new Set();
    for (const material of Standby.MATERIALS) {
      const h = fixture(material, style);
      h.controller.update({ standby: true });
      const durations = new Set();
      for (let count = 0; count < 12; count++) {
        const [body, accent, toy] = h.animations.slice(-3);
        durations.add(body.options.duration);
        for (const motion of [body, accent, toy]) {
          assert.equal(motion.options.duration, body.options.duration, 'all clocks share one cycle');
          assert.equal(motion.keyframes.at(-1).offset, 1);
          assert.ok(motion.keyframes.every((frame, i, frames) => frame.easing.startsWith('cubic-bezier')
            && (!i || frame.offset > frames[i - 1].offset)));
        }
        for (const motion of [accent, toy]) {
          assert.equal(motion.keyframes[0].opacity, 0);
          assert.equal(motion.keyframes.at(-1).opacity, 0);
          assert.ok(motion.keyframes.some(frame => frame.opacity === 1), 'each clock contributes a visible part');
        }
        assert.equal(body.keyframes[0].transform, body.keyframes.at(-1).transform);
        assert.ok(body.keyframes.every(frame => !frame.transform.includes('translate')));
        if (h.controller.state.phase === 'play') {
          gestures.add(body.keyframes[2].transform.split(' scale')[0]);
          toys.add(toy.keyframes[2].transform);
        }
        body.finish(); await Promise.resolve();
      }
      assert.ok(durations.size >= 4, 'the visible beat varies over longer stretches');
      h.controller.destroy();
    }
    assert.equal(gestures.size, 5); assert.equal(toys.size, 5);
  }
});

test('standby timing is identity-seeded across recreation, static startup and metadata changes', () => {
  function sample(identity, initiallyStatic = false) {
    const h = fixture('ink', 'pixel', identity);
    if (initiallyStatic) h.controller.update({ standby: true, lowPower: true });
    h.controller.update({ standby: true });
    const first = h.animations[0];
    h.controller.update({ standby: true, title: 'changed', now: 9999999 });
    const result = [h.controller.state.phase, first.options.duration, first.currentTime, first.keyframes];
    h.controller.destroy();
    return result;
  }
  assert.deepEqual(sample('observed:a'), sample('observed:a'));
  assert.deepEqual(sample('observed:a'), sample('observed:a', true));
  assert.notDeepEqual(sample('observed:a'), sample('observed:b'));
});
