/* Timed variations on a session's work surface. Local, visible seconds only.
   A heartbeat, a skipped frame or a reordered session list cannot restart it. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OfficeJarvisMotion = factory();
})(globalThis, function () {
  'use strict';
  const smooth = x => (x = Math.max(0, Math.min(1, x)), x*x*(3-2*x));
  function scramble(n) {
    n = Math.imul(n ^ n >>> 16, 0x7feb352d);
    n = Math.imul(n ^ n >>> 15, 0x846ca68b);
    return (n ^ n >>> 16) >>> 0;
  }

  // Permute a full set of profiles per block. The offset is even so the
  // end and start of adjacent blocks always have different profiles.
  // Three coprime dimensions encode the block in actual shape parameters.
  function motif(section, key, helper) {
    const count = helper ? 8 : 12;
    const block = Math.floor(section / count);
    const choice = scramble(key + block);
    const profile = (section * (choice & 1 ? 5 : 7) + 2*(choice >>> 1) + key) % count;
    const setting = (block * 163 + key + profile * 137) % 385;
    return [
      profile, 2 + setting % 5,
      (Math.floor(setting / 5) % 11 - 5) * .13,
      (Math.floor(setting / 55) - 3) * .31
    ];
  }

  // Cache the two endpoints for each live draw. The blend starts at rest,
  // sweeps through the points and finishes before the next pair takes over.
  function sample(seconds, seed, helper = false, state = {}, epoch = 0) {
    const key = scramble(Math.floor(seed * 1000003));
    const duration = (helper ? 6.3 : 9.1) + (key % 277) / 100;
    // Return visits and new turns of a familiar ID meet the field at its
    // current phase. The arrival envelope is relative to this visit only.
    const position = (seconds + epoch) / duration;
    const section = Math.floor(position);
    if (state.section !== section || state.key !== key || state.helper !== helper) {
      state.from = motif(section, key, helper);
      state.to = motif(section + 1, key, helper);
      state.section = section;
      state.key = key;
      state.helper = helper;
    }
    const phase = position - section;
    state.blend = smooth((phase - .39) / .61);
    state.amplitude = smooth((seconds - (helper ? .35 : 1.2)) / (helper ? 2.5 : 4.1));
    return state;
  }
  // Exact critically damped step. Both value and velocity survive an
  // interruption, even if several tools report in one transition. Applying
  // the same step to each basis keeps the shape weights summing to one.
  function channel(length, selected) {
    const value = new Float32Array(length), velocity = new Float64Array(length);
    if (selected >= 0) value[selected] = 1;
    return {value, velocity};
  }
  function advance({value, velocity}, selected, dt, rate, snap) {
    const decay = Math.exp(-rate * dt);
    for (let i = 0; i < value.length; i++) {
      const goal = Number(i === selected);
      const distance = value[i] - goal;
      if (snap || (Math.abs(distance) < .00001 && Math.abs(velocity[i]) < .00005)) {
        value[i] = goal;
        velocity[i] = 0;
      } else if (dt > 0) {
        const tangent = velocity[i] + rate * distance;
        value[i] = goal + (distance + tangent * dt) * decay;
        velocity[i] = (velocity[i] - rate * tangent * dt) * decay;
      }
    }
  }
  const kinds = ['idle','code','think','read','build','search','test','run','wait','error','stale'];
  function work(form, kind) {
    const shape = channel(10, form);
    const pigment = channel(kinds.length, kinds.indexOf(kind));
    const focus = channel(1, -1);
    let lastForm = form, remaining = 0;
    function update(next, signal, dt, quiet) {
      const urgent = signal === 'wait' || signal === 'error' || signal === 'stale';
      if (next !== lastForm && !urgent) remaining = 1.65;
      lastForm = next;
      // Urgent evidence has its own text and colour immediately. No change
      // to the previous surface's proportions while the alert is still.
      advance(pigment, kinds.indexOf(signal), dt, 10, quiet || urgent);
      if (urgent && !quiet) return;
      advance(shape, next, dt, 4.3, quiet);
      advance(focus, remaining > 0 && !quiet ? 0 : -1, dt, remaining > 0 ? 3.35 : 2.2, quiet);
      remaining = quiet ? 0 : Math.max(0, remaining - dt);
    }
    return {shape:shape.value, velocity:shape.velocity, pigment:pigment.value, focus:focus.value, update};
  }
  return Object.freeze({sample,work,kinds:Object.freeze(kinds)});
});
