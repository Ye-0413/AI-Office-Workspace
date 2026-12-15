/* Pure choices for original articulated performances. Activity is observation,
 * never a command, a progress estimate or an invented tool result. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.OfficeAvatarPerformanceModel = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const KINDS = Object.freeze({ reading: 'folio', searching: 'lens', planning: 'notebook', coding: 'keyboard', designing: 'drafting', testing: 'probe', building: 'assembly', running: 'console', 'waiting-tool': 'listening', 'waiting-user': 'hand', error: 'puzzled' });
  const PROGRAMS = Object.freeze(Object.fromEntries(Object.entries({
    folio: ['read-turn', 'read-annotate', 'read-compare', 'read-scroll', 'read-outline', 'read-footnote', 'read-bookmark', 'read-diagram'],
    lens: ['search-sweep', 'search-index', 'search-compare', 'search-catalogue', 'search-map', 'search-clues', 'search-shelves', 'search-query'],
    notebook: ['plan-chin', 'plan-pencil', 'plan-map', 'plan-temple', 'plan-decompose', 'plan-sequence', 'plan-branches', 'plan-trace'],
    keyboard: ['code-burst', 'code-pointer', 'code-review', 'code-debug', 'code-refactor', 'code-terminal', 'code-patch', 'code-document'],
    drafting: ['design-brush', 'design-swatches', 'design-ruler', 'design-layout', 'design-compass', 'design-type', 'design-trace', 'design-palette'],
    probe: ['test-measure', 'test-notes', 'test-inspect', 'test-cases', 'test-boundary', 'test-calibrate', 'test-reproduce', 'test-compare'],
    assembly: ['build-wrench', 'build-align', 'build-blueprint', 'build-fit', 'build-sort', 'build-wire', 'build-rotate', 'build-stack'],
    console: ['run-watch', 'run-notes', 'run-keyboard', 'run-log', 'run-scroll', 'run-monitor', 'run-reference', 'run-trace'],
    listening: ['wait-chin', 'wait-listen', 'wait-console', 'wait-tray', 'wait-headset', 'wait-bookmark', 'wait-pencil-roll', 'wait-wrist'],
    hand: ['ask-raised', 'ask-card', 'ask-present', 'ask-point-line', 'ask-tilt-card', 'ask-pencil-rest', 'ask-open-folder', 'ask-hand-to-heart'],
    puzzled: ['error-scratch', 'error-review', 'error-magnify', 'error-trace', 'error-overlay', 'error-reference', 'error-mark-place', 'error-set-down']
  }).map(([kind, programs]) => [kind, Object.freeze(programs)])));
  const text = value => typeof value === 'string' ? value : '';
  const PROVIDER_ALIASES = Object.freeze({ claude: 'claude-code', 'claude code': 'claude-code', 'cursor-agent': 'cursor', 'cursor agent': 'cursor' });
  function identityFor(input) {
    const session = input && typeof input === 'object' ? input : {};
    const name = String(session.provider || '').trim().toLowerCase();
    const provider = Object.hasOwn(PROVIDER_ALIASES, name) ? PROVIDER_ALIASES[name] : name || 'agent';
    return JSON.stringify([provider, String(session.id || session.sessionId || '')]);
  }

  // This is the underlying state even when visibility or a physical move
  // suspends its work loop. A parallel result must not replace that state.
  function priorityFor(session = {}, options = {}) {
    if (session.closed || session.status === 'closed') return 'closed';
    if (session.disconnected || session.status === 'stale' || options.stale) return 'stale';
    if (options.departing) return 'departing';
    if (session.activity === 'error') return 'error';
    if (session.attention === true || session.activity === 'waiting-user') return 'waiting-user';
    return '';
  }
  function allowsCue(priority, kind) {
    return !priority || priority === 'waiting-user' && kind === 'attention'
      || priority === 'error' && (kind === 'startle' || kind === 'sulk');
  }

  function poseFor(session = {}, options = {}) {
    if (session.disconnected || session.status === 'stale' || options.stale) return 'resting';
    if (options.walking || options.reaction) return 'idle';
    const priority = priorityFor(session, options);
    if (priority === 'error') return 'attention';
    if (priority === 'waiting-user') return 'idle';
    if (priority === 'departing') return 'resting';
    if (options.standby) return options.standbyPhase === 'play' ? 'idle' : 'resting';
    if (!priority && session.activity === 'waiting-tool') return 'idle';
    if (priority === 'closed' || session.status === 'idle' || session.activity === 'idle') {
      return Number.isFinite(session.turnCompletedAt) && session.turnCompletedAt > 0 ? 'completed' : 'resting';
    }
    if (['reading', 'searching', 'planning'].includes(session.activity)) return 'thinking';
    if (['coding', 'designing', 'testing', 'building', 'running'].includes(session.activity)) return 'working';
    return 'idle';
  }

  // The room supplies distance in world pixels. The atlas and the painted
  // feet share a 600ms cycle, spanning 192 pixels on a full-size body.
  // Bound the cadence for the smallest helpers so both footfalls stay legible.
  const strideScale = scale => Number.isFinite(scale) && scale > 0 ? Math.max(.6, Math.min(1.4, scale)) : 1;

  // Travel overlays only the shift of weight. The toes, leaf, wick and tail
  // already have a local gait. Both layers follow the same distance phase.
  const STRIDES = Object.freeze({
    folio:  { lean: 5.4, lift: 3.3, squash: .032, sway: 1.2 },
    ink:    { lean: 4.6, lift: 2.6, squash: .054, sway: 1.5 },
    moss:   { lean: 3.6, lift: 1.5, squash: .018, sway: 1.8 },
    thread: { lean: 6.2, lift: 4.0, squash: .037, sway: 1.3 },
    glow:   { lean: 4.2, lift: 2.6, squash: .009, sway: 1.0 }
  });
  const unit = value => Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
  function strideFor(creature, sample, previous) {
    const old = previous?.owner === sample.owner ? previous : null;
    const distance = sample.distanceWorld, speed = sample.speedWorld;
    if (old && distance < old.distance) return old;
    const step = old ? distance - old.distance : 0;
    const scale = strideScale(sample.bodyScale);
    const phase = (previous?.phase || 0) + step * 600 / (192 * scale);
    // v² - u² = 2as. Distance, rather than a frame count, distinguishes
    // pushing off from braking, including at low refresh rates.
    const acceleration = step ? (speed - old.speed) * (speed + old.speed) / (2 * step) : old?.acceleration || 0;
    const x = unit(sample.directionX), y = unit(sample.directionY);
    const facing = x > .2 ? 'right' : x < -.2 ? 'left' : 'front';
    const result = { owner: sample.owner, distance, speed, phase, acceleration, facing, transform: 'none' };
    if (!speed || !(x || y)) return result;
    const profile = STRIDES[creature] || STRIDES.folio;
    const t = phase * Math.PI / 300;
    // A real corner goes through zero speed. Ease the lean back to the
    // foot line there, then load the next leg in the new direction.
    const pace = Math.min(1, speed / 235);
    const weight = pace * pace * (3 - 2 * pace);
    const transfer = unit(acceleration / 1200) * 4 * pace * (1 - pace);
    const amplitude = weight * (1 + Math.max(0, 1 - scale) * .65);
    const swing = Math.sin(t), floating = creature === 'glow';
    const rise = floating ? .5 - .5 * Math.cos(t) : swing * swing;
    const lift = profile.lift * rise * amplitude;
    const sway = profile.sway * swing * amplitude;
    const lean = profile.lean * x * (weight + transfer * .7) + sway * .65;
    const squash = (profile.squash * (1 - 1.5 * rise) + y * .024) * weight + profile.squash * Math.abs(transfer);
    result.transform = 'translate(' + sway.toFixed(2) + 'px,' + (-lift).toFixed(2)
      + 'px) rotate(' + lean.toFixed(2) + 'deg) scale(' + (1 + squash * .75).toFixed(3) + ',' + (1 - squash).toFixed(3) + ')';
    return result;
  }

  // Shared by the room, not by a timer. Only elapsed visible work survives a
  // renderer's destruction; timestamps and playback ownership are lease-local.
  // A new lease for the same full identity invalidates the old one immediately.
  function createClockRegistry({ limit = 2048 } = {}) {
    const capacity = Number.isInteger(limit) && limit > 0 ? limit : 2048;
    const entries = new Map();
    function touch(identity, entry) { entries.delete(identity); entries.set(identity, entry); }
    function trim() {
      for (const [identity, entry] of entries) {
        if (entries.size <= capacity) break;
        if (!entry.owner) entries.delete(identity);
      }
    }
    function open(session) {
      const identity = identityFor(session);
      const entry = entries.get(identity) || { elapsed: new Map(), owner: null };
      const token = {};
      entry.owner = token; touch(identity, entry); trim();
      let lastNow = null, lastKind = '', lastVisible = false, released = false;
      const owns = () => !released && entry.owner === token;
      const elapsed = kind => entry.elapsed.get(kind) || 0;
      function sample(kind, { now, visible = true } = {}) {
        if (!owns()) return elapsed(kind);
        const stamp = Number.isFinite(now) ? now : null;
        if (stamp !== null && lastNow !== null && lastVisible && lastKind) {
          entry.elapsed.set(lastKind, elapsed(lastKind) + Math.max(0, stamp - lastNow));
        }
        lastNow = stamp === null ? null : Math.max(lastNow === null ? stamp : lastNow, stamp);
        lastKind = Object.hasOwn(PROGRAMS, kind) ? kind : '';
        lastVisible = Boolean(visible && lastKind);
        touch(identity, entry); trim();
        return elapsed(kind);
      }
      function release() {
        if (owns()) { entry.owner = null; touch(identity, entry); trim(); }
        released = true; lastNow = null; lastKind = ''; lastVisible = false;
      }
      return Object.freeze({ sample, elapsed, release });
    }
    function clear() { for (const entry of entries.values()) entry.owner = null; entries.clear(); }
    return Object.freeze({ open, clear, get size() { return entries.size; } });
  }
  function hash(value) {
    let result = 2166136261;
    for (let index = 0; index < value.length; index += 1) result = Math.imul(result ^ value.charCodeAt(index), 16777619);
    return (result ^ (result >>> 16)) >>> 0;
  }
  function plan(input, options = {}) {
    const session = input && typeof input === 'object' ? input : {};
    const identity = identityFor(session);
    const inactive = reason => ({ active: false, animate: false, kind: 'none', program: '', programIndex: 0, programMs: 0, variant: 0, key: identity + '/' + reason, reason, phaseOffset: 0 });
    // Lifecycle, safety, and explicit user feedback each keep one owner.
    const priority = priorityFor(session, options);
    if (priority === 'closed' || priority === 'stale' || priority === 'departing') return inactive(priority);
    if (options.walking) return inactive('walking');
    if (options.reaction) return inactive('reaction');
    if (options.hidden) return inactive('hidden');
    const activity = priority || text(session.activity);
    const kind = KINDS[activity];
    if (!kind) return inactive('unclassified');
    const seed = hash(identity + '/' + activity);
    const animate = !options.reducedMotion && !options.lowPower;
    const programMs = 18000 + seed % 6001;
    const elapsed = Number.isFinite(options.visibleElapsed) ? Math.max(0, options.visibleElapsed) : 0;
    const programIndex = (seed % PROGRAMS[kind].length + Math.floor(elapsed / programMs)) % PROGRAMS[kind].length;
    const program = PROGRAMS[kind][programIndex];
    return { active: true, animate, kind, program, programIndex, programMs, variant: seed % 3,
      key: identity + '/' + kind + '/' + (seed % 3) + '/' + program,
      reason: options.reducedMotion ? 'reduced-motion' : options.lowPower ? 'low-power' : 'observed-' + activity,
      // A static phase offset gives every actor its own rhythm without timers,
      // Math.random(), or restarting a performance at each metadata snapshot.
      phaseOffset: -(seed % 9600) };
  }
  return Object.freeze({ plan, KINDS, PROGRAMS, identityFor, createClockRegistry, priorityFor, allowsCue, poseFor, strideFor });
});
