/* Native-grid cels share the observed creature clock. */
(function (root, factory) {
  'use strict';
  const node = typeof module === 'object' && module.exports;
  const api = factory(node ? require('./creature-frame-manifest.js') : root.OfficeCreatureFrameManifest);
  if (node) module.exports = api;
  else root.OfficeCreatureFrames = api;
})(typeof globalThis === 'object' ? globalThis : this, function (Manifest) {
  'use strict';
  const PIVOT = '77.5px 111px';
  const NS = 'http://www.w3.org/2000/svg';
  // The 60-pixel reel and the 40-pixel atlas both use two rig units
  // per texel and share the same physical floor line.
  const FEET_Y = 115, ATLAS_LEFT = 37.5, ATLAS_BODY = 80;
  const MANIFEST = Manifest || { cell: 68, span: 136, baseline: 60, columns: 12, strips: {} };
  const SPAN = MANIFEST.span, FRAME_LEFT = ATLAS_LEFT + ATLAS_BODY / 2 - SPAN / 2;
  const FRAME_TOP = FEET_Y - MANIFEST.baseline * SPAN / MANIFEST.cell;
  function strip(species, activity) { return MANIFEST.strips[species]?.[activity] || null; }
  const tracks = new WeakMap();
  function keyframes(entry) {
    if (!tracks.has(entry)) {
      const keys = Array.from({ length: entry.frames }, (_, index) => {
        const x = -(index % MANIFEST.columns) * SPAN;
        const y = -Math.floor(index / MANIFEST.columns) * SPAN;
        return { offset: index / entry.frames, transform: `translate(${x}px,${y}px)`, easing: 'step-end' };
      });
      tracks.set(entry, [...keys, { ...keys[0], offset: 1 }]);
    }
    return tracks.get(entry);
  }
  const SINE = 'cubic-bezier(.37,0,.63,1)', ORGANIC = 'cubic-bezier(.4,0,.2,1)', SETTLE = 'cubic-bezier(.2,.8,.3,1)', SNAP = 'cubic-bezier(.6,0,.9,.6)';
  // Seven families. The family decides the vocabulary; the activity picks a
  // distinct rhythm inside it so no two activities repeat a motion.
  const FAMILIES = Object.freeze({
    reading: 'study', searching: 'study', planning: 'study', designing: 'study',
    coding: 'rhythm', testing: 'rhythm', building: 'rhythm',
    running: 'run', 'waiting-tool': 'wait-tool', 'waiting-user': 'wait-user', error: 'blocked'
  });
  // Work zone side per species (Moss keeps its tools on the left).
  const SIDE = Object.freeze({ folio: 1, ink: 1, moss: -1, thread: 1, glow: 1 });
  // The reel draws the working paw behind the tool. Let its tip curl over
  // the near edge for a few contacts. Each point is [cel phase, x, y] in
  // source texels relative to the feet, on the unmirrored artwork.
  const CONTACTS = {
    coding:    [[.14, 15, -7], [.32, 18, -17], [.48, 18, -15], [.64, 16, -7]],
    reading:   [[.21, 16, -11], [.42, 18, -17], [.58, 17, -17], [.72, 16, -11]],
    searching: [[.16, 15, -7], [.29, 17, -13], [.47, 18, -15], [.62, 16, -7]],
    planning:  [[.16, 17, -17], [.28, 18, -18], [.46, 18, -12], [.55, 16, -10]],
    designing: [[.15, 17, -12], [.28, 18, -15], [.42, 18, -14], [.61, 17, -11]],
    testing:   [[.15, 18, -14], [.24, 18, -11], [.57, 18, -11], [.72, 18, -14]],
    building:  [[.16, 17, -14], [.32, 18, -18], [.52, 18, -18], [.74, 17, -11]],
    running:   [[.17, 17, -14], [.29, 18, -12], [.43, 16, -8], [.56, 17, -13]]
  };
  const DETAILS = {
    folio:  { eye: [-5, -19], skin: '#fff0c5', paw: '#efc88d', ink: '#242439', laps: 6, lead: .12, blinks: [1, 3, 4] },
    ink:    { eye: [-3, -14], skin: '#64a4ea', paw: '#64a4ea', ink: '#24274c', laps: 5, lead: .10, blinks: [2, 3] },
    moss:   { eye: [-4, -16], skin: '#d37c53', paw: '#d37c53', ink: '#402d36', laps: 7, lead: .13, blinks: [2, 4, 6] },
    thread: { eye: [-4, -17], skin: '#f38279', paw: '#f38279', ink: '#242439', laps: 6, lead: .08, blinks: [1, 2, 4] },
    glow:   { eye: [-4, -16], skin: '#fff1a3', paw: '#ffc462', ink: '#744038', laps: 7, lead: .11, blinks: [1, 4, 5] }
  };
  // The pixel manifest deliberately shares a timing entry across species.
  const workTracks = new Map();
  function workKeys(species, activity, entry) {
    const id = species + '/' + activity;
    if (workTracks.has(id)) return workTracks.get(id);
    const contacts = CONTACTS[activity], { laps, lead, blinks } = DETAILS[species];
    const paw = [], lid = [], duration = entry.duration * laps;
    const tuck = [13, -7];
    function key(index, [x, y], opacity = 1) {
      paw.push({ offset: index / (entry.frames * laps), transform: `translate(${x}px,${y}px)`, opacity, easing: 'step-end' });
    }
    function reach(lap, targets) {
      const start = targets[0][0] - lead, end = targets.at(-1)[0] + lead;
      const poses = [[start, ...tuck], ...targets, [end, ...tuck]]
        .map(([beat, x, y]) => [Math.round((lap + beat) * entry.frames), x, y]);
      // Bake integral positions once. WAAPI holds them on the same grid as
      // the sheet, with no runtime sampling or fractional pixel drift.
      for (let i = 1; i < poses.length; i++) {
        const [a, x, y] = poses[i - 1], [b, u, v] = poses[i];
        const steps = Math.max(1, Math.min(b - a, Math.max(Math.abs(u - x), Math.abs(v - y))));
        for (let j = 0; j < steps; j++) {
          const t = j / steps;
          key(a + Math.round((b - a) * t), [Math.round(x + (u - x) * t), Math.round(y + (v - y) * t)]);
        }
      }
      key(poses.at(-1)[0], tuck, 0);
    }
    key(0, tuck, 0);
    reach(0, contacts);
    reach(2, contacts.slice(-2));
    reach(laps - 2, contacts.slice(0, 2));
    key(laps * entry.frames, tuck, 0);
    // The last two cels and first cel of every working strip share the
    // same eye position. Keep a small margin at both ends of that window.
    const blink = (ms, opacity) => lid.push({ offset: ms / duration, opacity, easing: 'step-end' });
    const cel = entry.duration / entry.frames;
    blink(0, 0);
    for (const lap of blinks) {
      blink(lap * entry.duration - 2 * cel + 2, 1);
      blink(lap * entry.duration + cel - 2, 0);
    }
    blink(duration, 0);
    const result = { duration, paw, lid };
    workTracks.set(id, result);
    return result;
  }
  const r = value => Number(value.toFixed(3));
  const T = ({ x = 0, y = 0, rot = 0, sx = 1, sy = 1 }) => 'translate(' + r(x) + 'px,' + r(y) + 'px) rotate(' + r(rot) + 'deg) scale(' + r(sx) + ',' + r(sy) + ')';
  const K = (offset, pose, easing = ORGANIC) => ({ offset, transform: T(pose), easing });
  // Amplitudes are in rig units of an 80-unit body and are sized for a 64px
  // body on a five-inch display: a head needs to travel about 8–12 units
  // (6–10px there) for a beat to register. Rigid clay and weightless amber
  // never squash; they lift and drop instead.
  function signature(creature, activity) {
    const s = SIDE[creature] ?? 1, family = FAMILIES[activity];
    const soft = creature === 'ink' || creature === 'thread' || creature === 'folio';
    // One squash/press beat for soft bodies, one thud for rigid ones.
    const press = (depth, extra = {}) => soft ? { sx: 1 + depth * .5, sy: 1 - depth, y: depth * 6, ...extra } : { y: depth * 12, sy: 1 - depth * .25, ...extra };
    const lift = (height, extra = {}) => soft ? { y: -height, sx: 1 - height * .012, sy: 1 + height * .018, ...extra } : { y: -height, ...extra };
    switch (activity) {
      case 'reading': return { family, duration: 3400, frames: [
        K(0, { rot: s * 10 }), K(.28, { rot: s * 10 }), K(.4, { rot: s * 17, y: 2.5, x: s * 2 }, SNAP), K(.52, { rot: s * 6, y: -1 }, SETTLE), K(.66, { rot: s * 10 }), K(1, { rot: s * 10 })] };
      case 'searching': return { family, duration: 3000, frames: [
        K(0, { rot: s * 9, x: -8 }), K(.42, { rot: s * 9, x: 8, y: -1.5 }, SINE), K(.52, { rot: s * 9, x: 8 }, SINE), K(.94, { rot: s * 9, x: -8, y: -1.5 }, SINE), K(1, { rot: s * 9, x: -8 })] };
      case 'planning': return { family, duration: 3600, frames: [
        K(0, { rot: s * 8 }), K(.18, { rot: s * 8 }), K(.3, { rot: s * 2, x: -s * 7, y: -3 }, SNAP), K(.42, { rot: s * 4, x: -s * 6 }), K(.56, { rot: s * 14, x: s * 6, y: -3 }, SNAP), K(.68, { rot: s * 12, x: s * 5 }), K(.84, { rot: s * 8 }, SETTLE), K(1, { rot: s * 8 })] };
      case 'designing': return { family, duration: 3400, frames: [
        K(0, { rot: s * 8, x: -s * 5 }), K(.1, { rot: s * 8, x: -s * 5 }), K(.58, { rot: s * 13, x: s * 9 }, SINE), K(.68, { rot: s * 10, x: s * 8, y: -5 }, SETTLE), K(.84, { rot: s * 8, x: -s * 5, y: -3 }, SINE), K(.92, { rot: s * 8, x: -s * 5 }), K(1, { rot: s * 8, x: -s * 5 })] };
      case 'coding': return { family, duration: 2400, frames: [
        K(0, { rot: s * 5 }), K(.12, { rot: s * 5, ...press(.11) }, SNAP), K(.3, { rot: s * 5 }, SETTLE),
        K(.45, { rot: s * 5, ...press(.11) }, SNAP), K(.63, { rot: s * 5 }, SETTLE),
        K(.78, { rot: s * 5, ...press(.11) }, SNAP), K(1, { rot: s * 5 }, SETTLE)] };
      case 'testing': return { family, duration: 3200, frames: [
        K(0, { rot: s * 5 }), K(.22, { rot: s * 5, ...press(.16) }, SNAP), K(.56, { rot: s * 5, ...press(.16) }), K(.66, { rot: s * 5, ...lift(6) }, SETTLE), K(.78, { rot: s * 5, ...press(.03) }), K(1, { rot: s * 5 })] };
      case 'building': return { family, duration: 3600, frames: [
        K(0, { rot: s * 4 }), K(.3, { rot: s * 4, ...lift(9) }, SINE), K(.48, { rot: s * 4, ...lift(9) }), K(.66, { rot: s * 4 }, SINE), K(.74, { rot: s * 4, ...press(.12) }, SNAP), K(.9, { rot: s * 4 }, SETTLE), K(1, { rot: s * 4 })] };
      case 'running': return { family, duration: 3000, frames: [
        K(0, { rot: s * 3 - 8 }, SINE), K(.5, { rot: s * 3 + 8, y: -1.5 }, SINE), K(1, { rot: s * 3 - 8 }, SINE)] };
      case 'waiting-tool': return { family, duration: 3600, frames: [
        K(0, { rot: -7 }, SINE), K(.5, { rot: 7 }, SINE), K(1, { rot: -7 }, SINE)] };
      case 'waiting-user': return { family, duration: 6000, frames: [
        K(0, {}), K(.07, press(.06)), K(.16, lift(8), SETTLE), K(.3, lift(7)), K(.42, {}, SINE), K(1, {})] };
      case 'error': {
        const jam = { rot: -s * 8, x: -s * 3, ...(soft ? { sx: 1.07, sy: .92 } : { y: 1.5 }) };
        return { family, duration: 7000, frames: [
          K(0, jam), K(.5, jam), K(.53, { ...jam, rot: -s * 15, x: -s * 9 }, SNAP), K(.56, { ...jam, rot: -s * 3, x: s * 1 }), K(.6, { ...jam, rot: -s * 10, x: -s * 4 }, SETTLE), K(.66, jam), K(1, jam)] };
      }
      default: return null;
    }
  }
  function create({ document, pose, creature = 'folio', shell = null, defs = null, id = 'cp', assetBase = '../assets/avatars/' } = {}) {
    if (!document || !pose) throw new TypeError('Frames need the pose group of an existing creature.');
    let loop = null, key = '', destroyed = false, species = creature;
    let painted = null, paintedKey = '', reel = null, probe = null;
    const attribute = (node, name, value) => { value = String(value); if (node.getAttribute(name) !== value) node.setAttribute(name, value); };
    const style = (node, name, value) => { if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value); };
    const element = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v)); parent?.append(n); return n; };
    // The clip stays at the foot anchor while one image moves between
    // cells. No frame ticker or stack of transparent images per creature.
    let group = null, frameClip = null, image = null, details = null;
    if (shell && defs) {
      frameClip = element('clipPath', { id: id + '-frame-cell' }, defs);
      element('rect', { x: FRAME_LEFT, y: FRAME_TOP, width: SPAN, height: SPAN }, frameClip);
      group = element('g', { class: 'cp-frames', 'data-active': 'false', 'data-ready': 'false', 'clip-path': 'url(#' + frameClip.id + ')' }, shell);
      image = element('image', { class: 'cp-frame', x: FRAME_LEFT, y: FRAME_TOP, preserveAspectRatio: 'none' }, group);
    }
    function addDetails(activity, entry, phase) {
      if (!Object.hasOwn(CONTACTS, activity)) return;
      const profile = DETAILS[species], keys = workKeys(species, activity, entry);
      const unit = SPAN / MANIFEST.cell;
      const layer = element('g', { class: 'cp-work-detail', 'shape-rendering': 'crispEdges',
        transform: `translate(${FRAME_LEFT + SPAN / 2} ${FEET_Y}) scale(${SIDE[species] * unit} ${unit})` }, group);
      const paw = element('g', { class: 'cp-work-paw', opacity: 0 }, layer);
      element('path', { d: 'M-9 1h2v-1h1v-1h2v-1h4v4h-3v1h-2v1h-4z', fill: '#242439' }, paw);
      element('path', { d: 'M-8 2h2v-1h1v-1h2v-1h2v2h-3v1h-2v1h-2z', fill: profile.paw }, paw);
      const [x, y] = profile.eye;
      const lid = element('g', { class: 'cp-work-blink', opacity: 0 }, layer);
      const eyes = `M${x} ${y}h3v4h-3zM${x + 8} ${y}h3v4h-3z`;
      element('path', { d: eyes, fill: profile.skin }, lid);
      element('path', { d: `M${x} ${y + 2}h3v1h-3zM${x + 8} ${y + 2}h3v1h-3z`, fill: profile.ink }, lid);
      const timing = { duration: keys.duration, iterations: Infinity, fill: 'both' };
      const animations = [paw.animate(keys.paw, timing), lid.animate(keys.lid, timing)];
      const at = Number.isFinite(phase) ? ((phase % keys.duration) + keys.duration) % keys.duration : 0;
      for (const animation of animations) animation.currentTime = at;
      details = { layer, animations };
    }
    function stopPainted() {
      reel?.cancel(); reel = null; paintedKey = ''; painted = null;
      if (details) {
        for (const animation of details.animations) animation.cancel();
        details.layer.remove(); details = null;
      }
      if (probe) { probe.onload = null; probe = null; }
      if (group) { attribute(group, 'data-active', 'false'); attribute(group, 'data-ready', 'false'); }
    }
    function paint(activity, phase, still = false) {
      const entry = strip(species, activity);
      const nextKey = [species, activity, still ? 'still' : 'live'].join('|');
      if (nextKey === paintedKey) return;
      stopPainted();
      const rows = Math.ceil(entry.frames / MANIFEST.columns);
      const href = assetBase + 'frames/' + species + '/' + activity + '.png';
      attribute(image, 'width', SPAN * MANIFEST.columns);
      attribute(image, 'height', SPAN * rows);
      attribute(image, 'href', href);
      attribute(group, 'data-active', 'true');
      attribute(group, 'data-strip', activity);
      painted = entry; paintedKey = nextKey;

      // The pose atlas stays visible until the current reel has decoded.
      // Validate the dimensions so a mismatched sheet cannot show blank cels.
      const request = document.createElement('img');
      probe = request;
      const decoded = () => {
        if (probe === request && request.naturalWidth === MANIFEST.columns * MANIFEST.cell && request.naturalHeight === rows * MANIFEST.cell) {
          attribute(group, 'data-ready', 'true');
        }
      };
      request.onload = decoded;
      request.src = href;
      if (request.complete) decoded();
      if (still || typeof image.animate !== 'function') return;
      // Keep the session's selected cel, but share its next paint boundary
      // with the other 30 Hz reels. Arbitrary sub-frame offsets otherwise
      // dirty a crowded room on every display refresh. Only align at mount;
      // hiding, resuming and metadata retain the original native clocks.
      const now = document.timeline?.currentTime;
      if (Number.isFinite(now) && Number.isFinite(phase)) {
        const index = Math.floor(phase * entry.frames / entry.duration);
        const fraction = (now * entry.frames / entry.duration) % 1;
        phase = (index + fraction) * entry.duration / entry.frames;
      }
      const at = Number.isFinite(phase) ? ((phase % entry.duration) + entry.duration) % entry.duration : 0;
      reel = image.animate(keyframes(entry), { duration: entry.duration, iterations: Infinity, fill: 'both' });
      reel.currentTime = at;
      addDetails(activity, entry, phase);
    }
    function stopLoop() { if (loop) { loop.cancel(); loop = null; } key = ''; }
    function update({ creature: next = species, activity = '', animate = false, quiet = false, walking = false, painted: allowPainted = true, phase = 0 } = {}) {
      if (destroyed) return null;
      species = Object.hasOwn(SIDE, next) ? next : 'folio';
      // A painted strip replaces both the body signature and the vector
      // props for its activity; the signature stays the fallback.
      const live = animate && !walking && !quiet;
      if (group && allowPainted && !walking && (live || quiet) && strip(species, activity)) paint(activity, phase, !live); else stopPainted();
      const fallback = !painted && !walking && (quiet || live) && Object.hasOwn(FAMILIES, activity);
      const nextKey = fallback ? [species, activity, quiet ? 'still' : 'live'].join('|') : '';
      attribute(pose, 'data-family', FAMILIES[activity] || 'idle');
      if (nextKey !== key) {
        stopLoop();
        const sig = fallback ? signature(species, activity) : null;
        if (sig && live && typeof pose.animate === 'function') {
          style(pose, 'transform', 'none');
          loop = pose.animate(sig.frames, { duration: sig.duration, iterations: Infinity, easing: 'linear', fill: 'both' });
          const at = Number.isFinite(phase) ? ((phase % sig.duration) + sig.duration) % sig.duration : 0;
          loop.currentTime = at;
        } else style(pose, 'transform', sig ? sig.frames[0].transform : 'none');
        key = nextKey;
      }
      return { family: FAMILIES[activity] || 'idle', loop, painted: Boolean(painted) };
    }
    function destroy() { if (destroyed) return; destroyed = true; stopLoop(); stopPainted(); group?.remove(); frameClip?.remove(); }
    return Object.freeze({ update, destroy, has: activity => Boolean(group && strip(species, activity)), get loop() { return loop; }, get painted() { return painted; }, get reels() { return reel ? [reel] : []; } });
  }
  return Object.freeze({ create, signature, keyframes, strip, FAMILIES, SIDE, PIVOT, SPAN, FRAME_LEFT, FRAME_TOP });
});
