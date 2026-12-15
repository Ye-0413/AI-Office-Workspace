/* Visual waiting between observed tasks. Never advances a work clock or
 * creates a session, completion, question, tool call or success claim. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.OfficeStandbyAnimation = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', DURATION = 6000;
  const MATERIALS = Object.freeze(['folio', 'ink', 'moss', 'thread', 'glow']);
  const PHASES = Object.freeze(['doze', 'doze', 'play', 'doze', 'play', 'doze', 'doze', 'doze', 'play']);
  const BREATHE = 'cubic-bezier(.37,0,.63,1)', SETTLE = 'cubic-bezier(.22,.76,.28,1)';
  // The prop and its delayed accent share the two sleep-mark tracks. Keep
  // all art inside the clipped body, even when the room is scaled down.
  const PROPS = Object.freeze({
    folio: '<path fill="#fff1c5" d="M94 91 113 84 107 102 103 96 99 99 99 94Z"/><path fill="#efa55e" d="M99 94 113 84 103 96 99 99Z"/>',
    ink: '<path fill="#6cc9ff" d="M104 84Q106 87 110 92Q114 101 104 101Q94 101 98 92Z"/><path stroke="#edffff" d="M100 95 102 92"/>',
    moss: '<path stroke="#7c4b3d" d="M104 101V91"/><path fill="#a6e176" d="M104 94Q95 94 95 86Q103 86 104 92Q105 83 113 83Q113 93 104 94Z"/><path fill="#f0a061" d="M97 97H111L109 103H99Z"/>',
    thread: '<circle cx="104" cy="93" r="8" fill="#f67871"/><path fill="none" stroke="#ffe4bd" d="M99 88 110 94M98 92 106 97M101 99 110 90"/>',
    glow: '<path fill="#ffd154" d="M104 82 107 89 114 92 107 95 104 103 101 95 94 92 101 89Z"/><path stroke="#fffce4" d="M104 89V95M101 92H107"/>'
  });
  // Angles and vertical compression are measured around the planted foot.
  // Each toy has an independent trail after the creature leans towards it.
  // Toy poses are [x, y, angle], relative to the right hand in rig units.
  const GESTURES = Object.freeze({
    folio: { breath: .05, tilt: 2.4, reach: 6, press: .06,
      toy: [[-3,3,-16],[-8,7,5],[1,-19,-22],[3,-20,-15],[-1,-10,14],[2,-14,-6],[-3,3,-16]] },
    ink: { breath: .091, tilt: 1.2, reach: 4, press: .12,
      toy: [[-3,8,0],[-4,10,0],[1,-12,0],[1,-13,0],[2,9,5],[2,1,-3],[-3,8,0]] },
    moss: { breath: .014, tilt: 2.6, reach: 4.5, press: .016,
      toy: [[0,7,0],[-2,7,-12],[2,6,23],[2,6,18],[-1,7,-13],[1,7,6],[0,7,0]] },
    thread: { breath: .06, tilt: 2.7, reach: 7, press: .082,
      toy: [[-8,10,-40],[-10,9,-60],[5,6,62],[5,10,67],[-7,10,-36],[0,10,20],[-8,10,-40]] },
    glow: { breath: .035, tilt: 1.9, reach: 3.5, press: .035,
      toy: [[-2,2,0],[-4,4,-20],[1,-14,46],[2,-15,52],[3,-4,86],[0,-9,100],[-2,2,180]] }
  });
  function seed(value) {
    let hash = 2166136261;
    for (const letter of String(value)) { hash ^= letter.charCodeAt(0); hash = Math.imul(hash, 16777619); }
    return hash >>> 0;
  }
  function choreography(material, phase, painted, variation) {
    const { breath, tilt, reach, press, toy } = GESTURES[material];
    const echo = (variation & 1) !== 0;
    const depth = (.85 + ((variation >>> 4) % 4) * .05) * (painted ? .76 : 1);
    const pose = (offset, degrees = 0, pressure = 0, easing = BREATHE) => {
      const squash = pressure * depth;
      return { offset, transform: 'rotate(' + degrees + 'deg) scale(' + (1 + squash * .46) + ',' + (1 - squash) + ')', easing };
    };
    if (phase === 'doze') {
      const side = (variation & 2) ? tilt : -tilt;
      const drift = (offset, x, y, opacity) => ({ offset, opacity, transform: 'translate(' + x + 'px,' + y + 'px)' });
      return {
        body: [pose(0), pose(.36, side, breath), pose(.44, side, breath),
          pose(.66, -side * .22, -.01), pose(.82, side * .45, echo ? breath * .5 : 0), pose(1)],
        accent: [drift(0, -3, 4, 0), drift(.28, 0, 0, 1), drift(.52, 2, -5, .9), drift(.8, 3, -12, 0)],
        prop: [drift(0, -4, 6, 0), drift(.23, -4, 6, 0), drift(.46, 0, 0, 1), drift(.65, 1, -3, .94), drift(1, 3, -9, 0)]
      };
    }
    const times = [0, .23, .4, .47, .63, .73, .92];
    // The painted heads are wider than their pixel counterparts. Keep the
    // toy outside the eyes as the creature bends in for a closer look.
    const hand = painted ? 5 : 0;
    const prop = toy.map(([x, y, angle], index) => ({
      offset: times[index], opacity: index === 0 || index === toy.length - 1 ? 0 : 1,
      transform: 'translate(' + (x + hand) + 'px,' + y + 'px) rotate(' + angle + 'deg)',
      easing: index === 1 || index === 4 ? SETTLE : BREATHE
    }));
    if (!echo) prop.splice(5, 1);
    // Hold the accent just above this toy's highest pose. A common height
    // would cross the plane's nose and float far above the rolling ball.
    const accentY = toy[2][1] + 5;
    const flash = (offset, opacity, scale) => ({ offset, opacity, transform: 'translate(' + hand + 'px,' + accentY + 'px) scale(' + scale + ')' });
    return {
      body: [pose(0), pose(.21, -reach * .6, press, SETTLE), pose(.32, reach, -press * .56),
        pose(.42, reach * .78, 0), pose(.55, -reach * .35, press * .45),
        pose(.68, echo ? reach * .65 : reach * .2, -press * .2), pose(.83, -reach * .14), pose(1)],
      accent: [flash(0, 0, .7), flash(.28, 0, .72), flash(.38, 1, 1), flash(.52, 0, 1.1),
        flash(.6, 0, .85), flash(.68, echo ? .85 : 0, 1), flash(.8, 0, 1.1)],
      prop
    };
  }
  function create({ actorNode, body, onPhaseChange } = {}) {
    if (!actorNode || !body?.ownerDocument) throw new TypeError('Standby motion needs an observed actor and its body.');
    const document = body.ownerDocument, view = document.defaultView;
    const media = view?.matchMedia?.('(prefers-reduced-motion: reduce)');
    const identitySeed = seed(actorNode.dataset.sessionId || actorNode.id || 'standby');
    let destroyed = false, active = false, cycle = identitySeed % PHASES.length, generation = 0, shell = null, overlay = null, material = '', painted = false, motions = [], paused = false, boundaryPending = false, input = {};
    const attribute = (name, value) => {
      if (actorNode.dataset[name] === value) return;
      actorNode.dataset[name] = value;
      // Presentation may choose a resting/awake painted pose at the same
      // boundary. Defer notification so an ordinary renderer refresh cannot
      // recursively create a second set of native animation owners.
      if (typeof onPhaseChange === 'function') Promise.resolve().then(() => {
        if (!destroyed && active && actorNode.dataset[name] === value) onPhaseChange(value);
      }).catch(() => {});
    };
    function clear() {
      generation += 1;
      for (const motion of motions) motion.cancel();
      motions = []; paused = false; boundaryPending = false;
      overlay?.remove(); overlay = null; shell = null;
      delete actorNode.dataset.standbyMotion;
    }
    function mount() {
      const nextShell = body.querySelector('.cp-shell'), rig = body.querySelector('.creature-rig');
      const nextMaterial = MATERIALS.includes(actorNode.dataset.bodyDesign) ? actorNode.dataset.bodyDesign
        : MATERIALS.includes(body.querySelector('.creature-performance')?.dataset.creature) ? body.querySelector('.creature-performance').dataset.creature : 'folio';
      if (!rig || !nextShell) {
        if (overlay) clear();
        return false;
      }
      if (shell === nextShell && material === nextMaterial && overlay?.parentNode === rig) return true;
      clear(); shell = nextShell; material = nextMaterial;
      painted = rig.closest?.('.creature-performance')?.dataset.avatarStyle === 'painted';
      overlay = document.createElementNS(NS, 'g');
      overlay.setAttribute('class', 'standby-decoration'); overlay.setAttribute('aria-hidden', 'true');
      overlay.innerHTML = '<g class="standby-sleep">' +
        '<path class="standby-rest" d="M94 61H105V64L99 70H105V73H94V70L100 64H94Z"/>' +
        '<path class="standby-play" fill="#ffda74" d="M94 68V63H97V68ZM101 65 104 60 107 62 104 67ZM109 70 113 67 115 70 111 73Z"/></g>' +
        '<g class="standby-toy"><path class="standby-rest" d="M104 40H114V43L109 48H114V51H104V48L109 43H104Z"/>' +
        '<g class="standby-play">' + PROPS[material] + '</g></g>';
      rig.append(overlay);
      return true;
    }
    function quiet() { return Boolean(input.reducedMotion || input.lowPower || media?.matches); }
    function hidden() { return Boolean(input.hidden || document.hidden); }
    function startCycle(initial = false) {
      const owner = ++generation, phase = PHASES[cycle % PHASES.length];
      boundaryPending = false;
      for (const motion of motions) motion.cancel(); motions = [];
      attribute('standbyMotion', phase);
      overlay.setAttribute('data-phase', phase);
      // Use the visible cycle ordinal, never wall time. Repeated metadata and
      // a sleeping window cannot roll a new beat or consume a variation.
      const variation = seed(identitySeed + '/' + cycle);
      const duration = DURATION + (phase === 'doze' ? 800 : -400) + ((variation >>> 8) % 17 - 8) * 95;
      const frames = choreography(material, phase, painted, variation);
      const add = (target, keyframes) => {
        if (!target?.animate) return;
        // Avoid interpolating an early fade-out back to the static SVG.
        if (keyframes.at(-1).offset < 1) keyframes.push({ ...keyframes.at(-1), offset: 1 });
        const motion = target.animate(keyframes.map(frame => ({ easing: BREATHE, ...frame })), { duration, fill: 'both' });
        motion.finished.catch(() => {});
        if (initial) motion.currentTime = identitySeed % duration;
        motions.push(motion);
      };
      add(shell, frames.body);
      add(overlay.querySelector('.standby-sleep'), frames.accent);
      add(overlay.querySelector('.standby-toy'), frames.prop);
      const driver = motions[0];
      driver?.finished.then(() => {
        if (destroyed || !active || generation !== owner || quiet()) return;
        if (hidden()) { boundaryPending = true; return; }
        cycle += 1; startCycle();
      }).catch(() => {});
      syncPause();
    }
    function syncPause() {
      const shouldPause = hidden();
      if (paused === shouldPause) return;
      paused = shouldPause;
      if (!shouldPause && boundaryPending) { cycle += 1; startCycle(); return; }
      for (const motion of motions) {
        if (shouldPause) { const at = motion.currentTime; motion.pause(); if (Number.isFinite(at)) motion.currentTime = at; }
        else motion.play();
      }
    }
    function update(value = input) {
      if (destroyed) return;
      input = { ...value };
      const nextActive = Boolean(input.standby && !input.walking && !input.departing && !input.attention && !input.stale);
      if (!nextActive) { if (active || overlay) clear(); active = false; return; }
      active = true;
      if (!mount()) return;
      if (quiet()) {
        if (motions.length) { generation += 1; for (const motion of motions) motion.cancel(); motions = []; paused = false; }
        attribute('standbyMotion', 'static'); overlay.setAttribute('data-phase', 'doze');
      } else if (!motions.length) {
        startCycle(true);
      } else syncPause();
    }
    const refresh = () => update(input);
    media?.addEventListener?.('change', refresh); document.addEventListener?.('visibilitychange', refresh);
    function destroy() {
      if (destroyed) return;
      destroyed = true; clear(); active = false;
      media?.removeEventListener?.('change', refresh); document.removeEventListener?.('visibilitychange', refresh);
    }
    return Object.freeze({ update, destroy, get state() { return Object.freeze({ active, phase: actorNode.dataset.standbyMotion || '', paused, cycles: cycle, animations: motions.length }); } });
  }
  return Object.freeze({ create, MATERIALS, DURATION });
});
