/* Local play with companions: a hover glance, petting by slow strokes, and a
 * yarn ball that draws a look. Play only asks a body for a finite cosmetic
 * cue; it never changes a session, a seat, a route or an observation clock. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.OfficeCompanionPlay = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  const GLANCE_GAP_MS = 6000, PET_GAP_MS = 4000, TOY_GAP_MS = 1500;
  const STROKE_PX = 6, STROKES = 3, STROKE_WINDOW_MS = 1200;

  function create({ office, getActors, getContext, tr = value => value, now = () => Date.now() } = {}) {
    if (!office?.ownerDocument) throw new TypeError('Companion play needs the office element.');
    const document = office.ownerDocument;
    const last = new WeakMap(), strokes = new WeakMap(), hearts = new Set();
    const physicalBusy = document.defaultView?.OfficeSocialInteractions?.physicalBusy;
    let toyAt = -Infinity, destroyed = false;
    const context = () => ({ hidden: false, reducedMotion: false, lowPower: false, ...(getContext?.() || {}) });
    const quiet = () => { const value = context(); return destroyed || document.hidden || value.hidden || value.reducedMotion || value.lowPower; };

    function actorFor(target) {
      const node = target?.closest?.('.actor[data-session-id]');
      if (!node) return null;
      const actors = getActors?.(), actor = actors?.get?.(node.dataset.sessionId);
      if (actor?.node === node) return actor;
      for (const candidate of actors?.values?.() || []) if (candidate.node === node) return candidate;
      return null;
    }
    // Local gestures never interrupt attention, route or family ownership.
    function free(actor) {
      const session = actor?.session;
      return session && actor.performance && !session.attention && !session.closed && !session.disconnected
        && !['stale', 'closed', 'waiting'].includes(session.status) && !['waiting-user', 'error'].includes(session.activity)
        && !actor.entryPending && !actor.stagedEntry && !actor.navigation && !actor.motion && !physicalBusy?.(actor)
        && !actor.departing && !actor.completing && !actor.retireRequested && !actor.holdingFamily && !actor.cloneCharge
        && !['splitting', 'returning', 'absorbing'].includes(actor.clonePhase)
        && actor.node.dataset.reaction !== 'true' && actor.node.dataset.walking !== 'true' && !actor.spec?.stale;
    }
    function due(actor, kind, gap) {
      const previous = last.get(actor) || {}, time = now();
      if (time - (previous[kind] ?? -Infinity) < gap) return false;
      previous[kind] = time;
      last.set(actor, previous);
      return true;
    }
    function side(actor, x) {
      const box = actor.node.getBoundingClientRect?.();
      return box && Number.isFinite(x) ? Math.sign(x - (box.left + box.width / 2)) || 1 : 1;
    }

    function heart(actor) {
      const mark = document.createElement('span');
      mark.className = 'companion-heart';
      mark.setAttribute('aria-hidden', 'true');
      actor.node.append(mark);
      hearts.add(mark);
      const done = () => { hearts.delete(mark); mark.remove(); };
      const animation = mark.animate?.([
        { opacity: 0, transform: 'translate(-50%, 0) rotate(-9deg) scale(.45)', easing: 'ease-out' },
        { opacity: 1, transform: 'translate(-42%, -9px) rotate(5deg) scale(1.18)', offset: .21 },
        { opacity: 1, transform: 'translate(-52%, -12px) rotate(-3deg) scale(.96)', offset: .38 },
        { opacity: 1, transform: 'translate(-55%, -15px) rotate(0deg) scale(1)', offset: .59 },
        { opacity: 0, transform: 'translate(-34%, -29px) rotate(4deg) scale(.84)' }
      ], { duration: 900, easing: 'linear' });
      if (animation?.finished) animation.finished.then(done, done); else done();
    }

    function glance(actor, x) {
      if (quiet() || !free(actor) || !due(actor, 'glance', GLANCE_GAP_MS)) return false;
      return Boolean(actor.performance.cue?.('glance', { direction: side(actor, x) }));
    }
    function pet(actor) {
      if (quiet() || !free(actor) || !due(actor, 'pet', PET_GAP_MS)) return false;
      if (!actor.performance.cue?.('greet')) return false;
      heart(actor);
      return true;
    }

    function onOver(event) {
      const actor = actorFor(event.target);
      if (!actor || actorFor(event.relatedTarget) === actor) return;
      glance(actor, event.clientX);
    }
    function onMove(event) {
      if (event.buttons || event.pointerType === 'touch') return;
      const actor = actorFor(event.target);
      if (!actor) return;
      if (quiet() || !free(actor)) { strokes.delete(actor); return; }
      const time = now(), track = strokes.get(actor) || { x: event.clientX, direction: 0, turns: [] };
      const dx = event.clientX - track.x;
      if (Math.abs(dx) >= STROKE_PX) {
        const direction = Math.sign(dx);
        if (track.direction && direction !== track.direction) track.turns.push(time);
        track.direction = direction; track.x = event.clientX;
      }
      track.turns = track.turns.filter(at => time - at <= STROKE_WINDOW_MS);
      strokes.set(actor, track);
      if (track.turns.length >= STROKES && pet(actor)) track.turns = [];
    }
    function onLeave(event) {
      const actor = actorFor(event.target);
      if (actor && actorFor(event.relatedTarget) !== actor) strokes.delete(actor);
    }

    const toy = document.createElement('button');
    toy.type = 'button';
    toy.className = 'companion-toy';
    const label = () => tr('毛线球：点一下，大家会看过来');
    toy.setAttribute('aria-label', label()); toy.title = label();
    function toss() {
      if (quiet() || now() - toyAt < TOY_GAP_MS) return 0;
      toyAt = now();
      const box = toy.getBoundingClientRect?.(), x = box ? box.left + box.width / 2 : NaN;
      // The ball compresses against the floor between two diminishing hops.
      // Scale stays in screen axes so the contact patch is always horizontal.
      toy.animate?.([
        { transform: 'none' },
        { transform: 'translate(-2px, 2px) scale(1.11,.86) rotate(-8deg)', offset: .09, easing: 'ease-out' },
        { transform: 'translate(11px, -18px) scale(.97,1.03) rotate(42deg)', offset: .26, easing: 'ease-in' },
        { transform: 'translate(22px, 2px) scale(1.13,.86) rotate(89deg)', offset: .43, easing: 'ease-out' },
        { transform: 'translate(25px, -7px) scale(1) rotate(102deg)', offset: .54, easing: 'ease-in' },
        { transform: 'translate(23px, 1px) scale(1.06,.93) rotate(92deg)', offset: .65, easing: 'ease-out' },
        { transform: 'translate(-2px, 0) scale(1) rotate(-8deg)', offset: .92 },
        { transform: 'none' }
      ], { duration: 860, easing: 'linear' });
      let looked = 0;
      for (const actor of getActors?.()?.values?.() || []) if (glance(actor, x)) looked++;
      return looked;
    }
    toy.addEventListener('click', toss);
    office.append(toy);

    office.addEventListener('pointerover', onOver);
    office.addEventListener('pointermove', onMove);
    office.addEventListener('pointerout', onLeave);

    return Object.freeze({
      glance, pet, toss, toy,
      relabel() { toy.setAttribute('aria-label', label()); toy.title = label(); },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        office.removeEventListener('pointerover', onOver);
        office.removeEventListener('pointermove', onMove);
        office.removeEventListener('pointerout', onLeave);
        toy.removeEventListener('click', toss);
        toy.remove();
        for (const mark of hearts) mark.remove();
        hearts.clear();
      }
    });
  }

  return Object.freeze({ GLANCE_GAP_MS, PET_GAP_MS, create });
});
