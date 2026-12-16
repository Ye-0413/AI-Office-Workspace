'use strict';

const path = require('node:path');
const HOOK_LEASE_MS = 10000;
const DEFERRED_PER_ACTOR = 32;
const DEFERRED_GLOBAL = 1024;
// After a native Stop, a call that never reported its result is released as
// "unknown" once the session has been quiet this long. Never a success.
const ABANDONED_TOOL_MS = 60000;
// Native failure terminals end the turn; transient API errors do not.
const TRANSIENT_ERROR = /api.?error/i;

// The store owns lifecycle, not animation timers. No timeout ever means success.
function createSessionStore({ now = Date.now, staleMs = 120000, maxSessions = 100 } = {}) {
  const sessions = new Map();
  const listeners = new Set();
  const acceptedListeners = new Set();
  const seen = new Map();
  const deferred = new Map();
  const deferredReplay = Symbol('observed-fallback-record');
  let drainingDeferred = false;
  const maxSeen = Math.max(512, maxSessions * 40);
  const terminal = new Set(['turn-end', 'interrupted', 'session-end', 'subagent-end']);
  const rejected = new Map();
  const boundedAdd = (set, value, limit = 32) => {
    if (!value) return;
    set.add(value);
    while (set.size > limit) set.delete(set.values().next().value);
  };
  const emit = () => { for (const listener of listeners) { try { listener(snapshot()); } catch {} } };
  const accepted = event => { for (const listener of acceptedListeners) { try { listener({ ...event, evidence: { ...event.evidence } }); } catch {} } };
  const actorId = event => `${event.provider}:${encodeURIComponent(event.sessionId)}${event.subagentId ? `:${encodeURIComponent(event.subagentId)}` : ''}`;
  const isFallback = event => /jsonl|rollout/.test(event.evidence?.source || '');
  const isHook = event => /hook|upstream/.test(event.evidence?.source || '') && !isFallback(event);
  const activeChildren = id => [...sessions.values()].some(s => s.parentId === id && !s.closed && (s.tools.size || (!s.pendingEnd && ['active', 'waiting'].includes(s.status))));

  function retainPendingState(s) {
    if (s.closed) return;
    if (s.waits.size) {
      s.status = 'waiting'; s.activity = 'waiting-user'; s.attention = true;
    } else if (s.pendingEnd && (s.tools.size || s.externalPending || activeChildren(s.id))) {
      s.status = 'active'; s.activity = 'waiting-tool'; s.attention = false;
    }
  }

  function removeDeferred(key) {
    const entry = deferred.get(key);
    if (!entry) return;
    sessions.get(entry.actorId)?.deferredKeys.delete(key);
    deferred.delete(key);
  }
  function discardDeferred(s, callId) {
    for (const key of [...s.deferredKeys]) {
      const entry = deferred.get(key);
      if (!callId || entry?.event.toolCallId === callId) removeDeferred(key);
    }
  }
  function deferFallback(s, event, at) {
    if (!event.turnId || event.turnId !== s.turnId || s.closed || s.closedTurns.has(event.turnId)) return;
    if (at < s.turnStartedAt) return;
    const callId = event.toolCallId;
    if (['tool-start', 'tool-end', 'waiting-user'].includes(event.event)) {
      if (!callId || s.completedTools.has(callId)) return;
      const pending = s.tools.get(callId);
      const queuedStart = [...s.deferredKeys].map(key => deferred.get(key)?.event).find(e => e?.toolCallId === callId && ['tool-start', 'waiting-user'].includes(e.event));
      if (event.event === 'tool-end' && (!pending && !queuedStart || at < (pending?.startedAt ?? queuedStart?.at ?? Infinity))) return;
      if (event.event !== 'tool-end' && pending) return;
    } else if (!['turn-end', 'interrupted'].includes(event.event)) return;
    const key = `${s.id}\u0000${event.turnId}\u0000${event.event}\u0000${callId || ''}`;
    if (deferred.has(key)) return;
    while (s.deferredKeys.size >= DEFERRED_PER_ACTOR) removeDeferred(s.deferredKeys.values().next().value);
    const retained = { ...event, at, evidence: { ...event.evidence } };
    deferred.set(key, { actorId: s.id, event: retained }); s.deferredKeys.add(key);
    while (deferred.size > DEFERRED_GLOBAL) removeDeferred(deferred.keys().next().value);
  }

  function dropAnonymousTools(s) {
    for (const [key, tool] of s.tools) if (tool.anonymous) { s.tools.delete(key); s.abandonedTools++; }
  }
  // Release calls whose results never arrived after a native Stop. The turn
  // boundary is real; the calls' outcomes stay unknown.
  function releaseAbandoned(s, time) {
    if (!s.pendingEnd || s.closed || !s.tools.size || s.externalPending) return false;
    if (time - Math.max(s.lastEventAt, s.pendingEndAt || 0) < ABANDONED_TOOL_MS) return false;
    for (const key of s.tools.keys()) { boundedAdd(s.completedTools, key, 128); s.abandonedTools++; }
    s.tools.clear();
    settle(s, s.pendingEndAt || s.lastEventAt);
    retainPendingState(s);
    return true;
  }

  function settle(s, at) {
    const explicitClose = s.pendingEnd === 'session-end' || s.pendingEnd === 'subagent-end';
    if (!s.pendingEnd || s.tools.size || s.waits.size || s.externalPending || (!explicitClose && activeChildren(s.id))) return;
    const event = s.pendingEnd;
    const completedAt = Math.max(at, s.pendingEndAt || 0);
    s.pendingEnd = null;
    s.pendingEndAt = 0;
    s.status = event === 'session-end' || event === 'subagent-end' ? 'closed' : 'idle';
    s.closed = s.status === 'closed';
    s.activity = 'idle';
    s.attention = false;
    // An observed terminal can settle behind a late child/tool result even
    // while snapshot presentation is stale. Expose that reducer fact without
    // treating an abort/teardown (or restored observed-ended state) as success.
    if (terminal.has(event) || event === 'turn-failed') s.settlementBoundary = { event, at: completedAt };
    if (event === 'turn-end') s.turnCompletedAt = completedAt;
    boundedAdd(s.closedTurns, s.turnId);
    s.turnOpen = false;
    discardDeferred(s);
  }

  // Returns 'accepted' or a short rejection code. Rejections are counted per
  // session and store-wide so the reason a body looks wrong can be shown.
  function ingestDetailed(event, replayToken) {
    const result = reduce(event, replayToken);
    if (result === true) return 'accepted';
    const reason = result || 'rejected';
    rejected.set(reason, (rejected.get(reason) || 0) + 1);
    const s = event && typeof event === 'object' && event.provider && event.sessionId ? sessions.get(actorId(event)) : null;
    if (s) s.rejected[reason] = (s.rejected[reason] || 0) + 1;
    return reason;
  }
  function ingest(event, replayToken) { return ingestDetailed(event, replayToken) === 'accepted'; }

  function reduce(event, replayToken) {
    if (!event || typeof event !== 'object' || !event.provider || !event.sessionId || !event.event) return 'invalid';
    const id = actorId(event);
    const atValue = typeof event.at === 'string' ? Date.parse(event.at) : Number(event.at);
    const at = Number.isFinite(atValue) ? atValue : now();
    // A bounded rollout snapshot is emitted at its latest observed activity,
    // but may also carry the original native turn-start time. Keep those two
    // clocks separate so a late old-turn heartbeat cannot fence a newer turn.
    const turnStartAt = event.event === 'turn-start' && event.evidence?.source === 'codex-jsonl'
      && Number.isFinite(event.turnStartedAt) && event.turnStartedAt > 0 && event.turnStartedAt <= at
      ? event.turnStartedAt : at;
    const key = event.eventId ? `${id}:${event.eventId}` : null;
    let s = sessions.get(id);
    if (key && seen.has(key)) {
      // Some hosts re-deliver the identical native callback while the same
      // turn keeps running. A strictly newer delivery is a real heartbeat for
      // that open turn; it never repeats the event or reopens anything.
      const heartbeat = s && !s.closed && s.status !== 'idle' && isHook(event) && event.turnId && event.turnId === s.turnId
        && Number.isFinite(atValue) && at > s.lastEventAt && at <= now() + 5000 && at >= now() - staleMs;
      if (!heartbeat) return 'duplicate';
      s.lastEventAt = at; s.heartbeats++;
      return 'duplicate-heartbeat';
    }
    // Antigravity mirrors and optional hooks have no common tool lifecycle.
    // A delayed result or a stale mirror cannot reopen a settled conversation.
    if (s && event.provider === 'antigravity-cli') {
      const summary = event.evidence?.source === 'antigravity-db';
      if (summary && at < s.hookAt) return 'older-than-hook';
      if (s.settlementBoundary && !s.turnOpen) {
        // The CLI can resume with a new native step while last_user_input_time
        // still belongs to the previous turn. Only a later, advancing owner
        // record can supersede database idle, never a hook stop or a kill.
        const resumed = summary && event.event === 'turn-start' && s.settlementBoundary.event === 'turn-end'
          && s.evidence?.source === 'antigravity-db' && s.evidence.client === event.evidence.client
          && s.evidence.rawEvent === 'CASCADE_RUN_STATUS_IDLE'
          && ['CASCADE_RUN_STATUS_RUNNING','CASCADE_RUN_STATUS_BUSY'].includes(event.evidence.rawEvent)
          && event.evidence.stepCount > s.evidence.stepCount && at > s.settlementBoundary.at;
        if (summary && (terminal.has(event.event) || !resumed && (event.turnStartedAt || at) <= s.settlementBoundary.at)) return 'settled-antigravity-turn';
        if (isHook(event) && event.event === 'activity' && (!event.turnId || event.turnId === s.turnId)) return 'late-antigravity-result';
      }
    }
    // Cursor's conservative integration intentionally installs only passive
    // completion hooks on unverified hosts (including CLI versions). A fresh
    // native result is real activity even when its start was not observed.
    // Keep it as a result: never invent a start, a pending call, or its duration.
    const cursorResult = event.provider === 'cursor' && event.event === 'tool-end'
      && event.evidence?.source === 'hook'
      && ['postToolUse', 'postToolUseFailure'].includes(event.evidence.rawEvent)
      && Boolean(event.turnId && event.toolName)
      && Number.isFinite(atValue) && at >= now() - staleMs && at <= now() + 5000;
    const unpairedCursorResult = cursorResult && !(event.toolCallId && s?.tools.has(event.toolCallId));
    if (unpairedCursorResult && (s?.closed || s?.pendingEnd
      || event.toolCallId && s?.completedTools.has(event.toolCallId))) return 'cursor-result-after-end';
    const observedCursorTurn = unpairedCursorResult && s && !s.turnOpen
      && !s.tools.size && !s.waits.size && event.turnId !== s.turnId && at > s.lastEventAt;
    const metadata = event.event === 'metadata';
    const endedSnapshot = metadata && event.evidence?.snapshot === 'ended-turn';
    if (endedSnapshot) {
      // Only a trusted, positively newer native turn can replace stale state.
      // Attachment must never conjure completed history or override a newer
      // native Hook owner. Preserve original source clocks, even if the old
      // turn wrote a later heartbeat in another rollout.
      if (!s || s.closed || event.provider !== 'codex' || event.evidence?.source !== 'codex-jsonl'
        || event.evidence.rawEvent !== 'rollout:ended-turn-snapshot' || event.evidence.restored !== true
        || !event.turnId || !s.turnId || event.turnId === s.turnId || event.supersedesTurnId !== s.turnId
        || s.closedTurns.has(event.turnId) || !(s.turnStartedAt > 0)
        || !Number.isFinite(event.turnStartedAt) || event.turnStartedAt <= s.turnStartedAt
        || !Number.isFinite(event.turnEndedAt) || event.turnEndedAt < event.turnStartedAt
        || !Number.isFinite(atValue) || event.turnEndedAt !== at) return 'snapshot-not-newer';
      if (s.hookReceivedAt !== null) {
        const sameOrUnknownTurn = !s.hookTurnId || event.turnId === s.hookTurnId;
        if ((sameOrUnknownTurn && now() - s.hookReceivedAt <= HOOK_LEASE_MS) || at < s.hookAt) return 'hook-lease';
      }
    }
    // SessionEnd is a native lifecycle fact about the session, not a result
    // belonging to a particular turn. Its carried turn/timestamp may be old
    // when the client tears down an idle thread. Rollout fallback never owns
    // this boundary and must not synthesize it.
    const nativeSessionEnd = event.event === 'session-end' && !isFallback(event);
    // A helper's explicit teardown may follow its own Stop. Accept that native
    // boundary past the completed-turn fence, while a delayed older helper
    // turn must never close the same identity after it starts new work.
    const nativeSubagentEnd = event.event === 'subagent-end' && !isFallback(event)
      && Boolean(event.turnId && s?.turnId && event.turnId === s.turnId);
    const starts = event.event === 'turn-start' || event.event === 'session-start' || event.event === 'subagent-start';
    if (!s) {
      // Other dangling results and historical completions cannot create actors.
      if (event.event === 'tool-end' && !unpairedCursorResult || terminal.has(event.event)) return 'no-actor';
      s = {
        id, provider: event.provider, sessionId: event.sessionId,
        ...(event.subagentId ? { subagentId: event.subagentId } : {}),
        ...(event.parentId ? { parentId: event.parentId } : {}),
        title: event.title || event.provider, projectPath: event.projectPath || '',
        activity: metadata ? 'idle' : (event.activity || 'planning'), status: metadata ? 'idle' : 'active',
        lastEventAt: at, toolName: '', summary: '', evidence: event.evidence || {},
        attention: false, closed: false, tools: new Map(), completedTools: new Set(),
        closedTurns: new Set(), events: [], turnId: null, turnStartedAt: 0, turnOpen: false,
        hookAt: 0, hookReceivedAt: null, hookTurnId: null, pendingEnd: null, pendingEndAt: 0, externalPending: false,
        deferredKeys: new Set(), waits: new Map(), rejected: {}, heartbeats: 0, abandonedTools: 0,
      };
      sessions.set(id, s);
    }
    // Explicit new boundaries alone can reopen an ended session or turn.
    const pendingTool = event.toolCallId && s.tools.get(event.toolCallId);
    const queuedStart = !pendingTool && isFallback(event) && event.event === 'tool-end' && event.toolCallId
      ? [...s.deferredKeys].map(key => deferred.get(key)?.event).find(e => e?.toolCallId === event.toolCallId
        && e.turnId === event.turnId && ['tool-start', 'waiting-user'].includes(e.event)) : null;
    const correlatedFallbackResult = isFallback(event) && event.event === 'tool-end'
      && event.turnId && event.turnId === s.turnId && (pendingTool || queuedStart)
      && at >= (pendingTool?.startedAt ?? queuedStart.at);
    const supplementalResult = correlatedFallbackResult && at < s.lastEventAt;
    const advancesKnownTurn = event.event === 'turn-start' && event.turnId && s.turnId
      && event.turnId !== s.turnId && s.turnStartedAt > 0 && turnStartAt > s.turnStartedAt;
    // Codex helpers can keep sending native tool hooks after a SubagentStop
    // without a new SubagentStart. Strictly newer work in a new turn reopens
    // that identity; a late call from the closed turn stays rejected.
    const reopensHelper = s.closed && s.provider === 'codex' && Boolean(s.subagentId)
      && s.settlementBoundary?.event === 'subagent-end' && isHook(event)
      && Boolean(event.turnId) && event.turnId !== s.turnId && !s.closedTurns.has(event.turnId)
      && ['tool-start', 'waiting-user', 'activity'].includes(event.event) && Number.isFinite(atValue) && at > s.lastEventAt;
    // A strictly newer native event from a different turn proves the current
    // turn is over even when its Stop was never delivered.
    const supersedesTurn = !s.closed && isHook(event) && !metadata && !starts && !terminal.has(event.event)
      && event.event !== 'error' && Boolean(event.turnId && s.turnId) && event.turnId !== s.turnId
      && !s.closedTurns.has(event.turnId) && Number.isFinite(atValue) && at > s.lastEventAt;
    if (s.closed && !starts && !metadata && !nativeSessionEnd && !reopensHelper) return 'session-closed';
    if (event.turnId && s.closedTurns.has(event.turnId) && !metadata && !nativeSessionEnd && !nativeSubagentEnd && !reopensHelper) return 'turn-closed';
    if (!metadata && !nativeSessionEnd && event.turnId && s.turnId && event.turnId !== s.turnId && event.event !== 'turn-start' && !observedCursorTurn && !supersedesTurn && !reopensHelper) return 'turn-fence';
    if (event.event === 'turn-start' && event.turnId !== s.turnId && turnStartAt < s.turnStartedAt) return 'older-turn-start';
    if (!metadata && !nativeSessionEnd && !nativeSubagentEnd && !correlatedFallbackResult && !advancesKnownTurn && at < s.lastEventAt - 2000) return 'out-of-order';
    // Official hooks have a bounded primary lease, not permanent ownership:
    // if a hook disappears, a fresh real rollout record may repair that turn.
    // Expiration itself changes no activity and never implies completion.
    if (isFallback(event) && s.hookReceivedAt !== null && !metadata) {
      const sameOrUnknownTurn = !event.turnId || !s.hookTurnId || event.turnId === s.hookTurnId;
      const leaseActive = now() - s.hookReceivedAt <= HOOK_LEASE_MS;
      if (sameOrUnknownTurn && leaseActive) {
        if (replayToken !== deferredReplay) deferFallback(s, event, at);
        return 'deferred-hook-lease';
      }
      if (at < s.hookAt && !correlatedFallbackResult) return 'older-than-hook';
    }
    // The primary lease may expire between a deferred native start and its
    // result, before the next prune replays that start. Retain both facts for
    // ordered replay; dropping this result would later create a phantom call.
    if (correlatedFallbackResult && !pendingTool) {
      if (replayToken !== deferredReplay) deferFallback(s, event, at);
      return 'deferred-correlation';
    }
    if (isHook(event) && event.event === 'tool-end' && event.toolCallId) discardDeferred(s, event.toolCallId);
    if (event.event === 'tool-end' && (!event.toolCallId || !s.tools.has(event.toolCallId)) && !unpairedCursorResult) return 'unpaired-result';
    if (event.event === 'tool-start' && event.toolCallId && s.completedTools.has(event.toolCallId)) return 'completed-call';
    if (event.event === 'tool-end') discardDeferred(s, event.toolCallId);
    if (key) {
      seen.set(key, at);
      while (seen.size > maxSeen) seen.delete(seen.keys().next().value);
    }
    // Clear only after acceptance fences: an old/duplicate same-turn start
    // cannot erase the last real settlement merely by being observed again.
    if (starts || observedCursorTurn || supersedesTurn || reopensHelper) delete s.settlementBoundary;
    if (!supplementalResult) {
      if (event.title) s.title = String(event.title).slice(0, 100);
      if (event.projectPath) s.projectPath = String(event.projectPath).slice(0, 2048);
      if (event.parentId) s.parentId = event.parentId;
    }
    if (metadata) {
      if (endedSnapshot) {
        boundedAdd(s.closedTurns, s.turnId); boundedAdd(s.closedTurns, event.turnId);
        discardDeferred(s);
        s.tools.clear(); s.completedTools.clear(); s.waits.clear(); s.externalPending = false;
        s.turnId = event.turnId; s.turnStartedAt = event.turnStartedAt; s.turnOpen = false;
        s.lastEventAt = at; s.status = 'idle'; s.activity = 'idle'; s.attention = false;
        s.toolName = ''; s.summary = String(event.summary || '').slice(0, 240); s.evidence = event.evidence;
        delete s.turnCompletedAt; delete s.settlementBoundary;
        // Real children retain independent work. This internal pending state
        // settles without a turn-end timestamp or a completion animation.
        s.pendingEnd = activeChildren(s.id) ? 'observed-ended' : null;
        s.pendingEndAt = s.pendingEnd ? at : 0;
        retainPendingState(s);
        if (s.parentId) {
          const parent = sessions.get(s.parentId);
          if (parent) { settle(parent, at); retainPendingState(parent); }
        }
        accepted(event); prune(false); emit(); return true;
      }
      const elicitationResolved = event.evidence?.rawEvent === 'ElicitationResult'
        && [...s.waits.values()].some(wait => wait.rawEvent === 'Elicitation' && (!event.toolCallId || event.toolCallId === wait.callId));
      if (elicitationResolved) {
        for (const [key, wait] of s.waits) if (wait.rawEvent === 'Elicitation' && (!event.toolCallId || event.toolCallId === wait.callId)) {
          s.waits.delete(key);
          if (wait.callId && s.tools.get(wait.callId)?.activity === 'waiting-user') s.tools.delete(wait.callId);
        }
        s.status = 'active'; s.activity = [...s.tools.values()].at(-1)?.activity || 'planning';
        s.attention = false; s.lastEventAt = Math.max(s.lastEventAt, at);
        s.summary = '已收到你的输入，等待后续活动';
      }
      s.evidence = event.evidence || s.evidence;
      // A real model-progress record is activity evidence; quota/title writes
      // are not. Preserve the current station while refreshing its heartbeat.
      if (isFallback(event) && s.status === 'active' && /^(?:event_msg:agent_(?:message|reasoning|reasoning_raw_content)|response_item:(?:reasoning|agent_message))$/.test(event.evidence?.rawEvent || '')) {
        s.lastEventAt = Math.max(s.lastEventAt, at);
      }
      settle(s, at); retainPendingState(s);
      accepted(event); prune(false); emit(); return true;
    }
    if (isHook(event)) { s.hookAt = Math.max(s.hookAt, at); s.hookReceivedAt = now(); s.hookTurnId = event.turnId || s.turnId; }
    if (event.event === 'turn-start' || observedCursorTurn || supersedesTurn || reopensHelper || (!s.turnId && event.turnId && !terminal.has(event.event))) {
      if (s.turnId && s.turnId !== event.turnId) boundedAdd(s.closedTurns, s.turnId);
      if (s.turnId !== event.turnId || !s.turnOpen) {
        discardDeferred(s);
        s.tools.clear(); s.completedTools.clear(); s.waits.clear(); s.pendingEnd = null; s.pendingEndAt = 0; s.externalPending = false;
        s.turnStartedAt = turnStartAt;
      }
      s.turnId = event.turnId || null; s.turnOpen = true;
      delete s.turnCompletedAt; delete s.settlementBoundary;
    }
    s.lastEventAt = advancesKnownTurn ? at : Math.max(s.lastEventAt, at);
    if (!supplementalResult) {
      s.evidence = event.evidence || s.evidence;
      s.summary = String(event.summary || '').slice(0, 240);
    }
    s.closed = false;
    const callId = event.toolCallId;
    if (event.event === 'tool-start') {
      if (callId && s.completedTools.has(callId)) return 'completed-call';
      const queuedStart = [...s.deferredKeys].map(key => deferred.get(key)?.event).find(e => e?.toolCallId === callId && ['tool-start', 'waiting-user'].includes(e.event));
      const startedAt = Math.min(at, pendingTool?.startedAt ?? Infinity, queuedStart?.at ?? Infinity);
      s.tools.set(callId || event.eventId || `anonymous:${at}`, { name: event.toolName || '', activity: event.activity || 'coding', startedAt, ...(callId ? {} : { anonymous: true }) });
      s.status = 'active'; s.attention = false;
      s.activity = event.activity || 'coding'; s.toolName = event.toolName || '';
    } else if (event.event === 'tool-end') {
      // Unpaired Cursor observations never decrement another call or clear a
      // wait. Paired results retain the same correlation and settlement rules.
      if (unpairedCursorResult) {
        boundedAdd(s.completedTools, callId, 128);
        if (!s.waits.size && !s.tools.size) {
          s.activity = event.activity || 'unknown'; s.toolName = event.toolName || '';
          s.status = 'active'; s.attention = event.outcome === 'failure';
        }
      } else {
        s.tools.delete(callId); boundedAdd(s.completedTools, callId, 128);
        const matchingWait = s.waits.get(`call:${callId}`);
        if (matchingWait && at >= matchingWait.at) s.waits.delete(`call:${callId}`);
        const remaining = [...s.tools.values()].at(-1);
        if (!supplementalResult) {
          const waiting = [...s.tools.values()].some(tool => tool.activity === 'waiting-user');
          s.activity = waiting ? 'waiting-user' : remaining?.activity || (event.outcome === 'failure' ? 'error' : 'planning');
          s.toolName = remaining?.name || event.toolName || '';
          s.status = waiting ? 'waiting' : 'active'; s.attention = waiting;
        }
      }
    } else if (event.event === 'activity') {
      // Some native protocols expose activity but no call ID. Present the fact
      // without inventing a pending tool, resolving a wait, or cancelling Stop.
      if (!s.waits.size) {
        const remaining=[...s.tools.values()].at(-1);
        const knownWork=event.outcome && event.outcome!=='failure' && remaining;
        s.status='active';
        s.activity=knownWork ? remaining.activity : event.activity || 'unknown';
        s.toolName=knownWork ? remaining.name : event.toolName || '';
        s.attention=s.activity==='error';
      }
    } else if (event.event === 'waiting-user') {
      s.status = 'waiting'; s.activity = 'waiting-user'; s.attention = true;
      s.toolName = event.toolName || '';
      // request_user_input is an active correlated call, not a completion.
      if (callId) s.tools.set(callId, { name: event.toolName || 'request_user_input', activity: 'waiting-user', startedAt: pendingTool?.startedAt ?? at });
      s.waits.set(callId ? `call:${callId}` : `kind:${event.evidence?.rawEvent || 'waiting-user'}`,
        { callId, rawEvent: event.evidence?.rawEvent || '', at });
    } else if (terminal.has(event.event)) {
      delete s.settlementBoundary;
      s.pendingEnd = event.event;
      s.pendingEndAt = at;
      s.status = 'active'; s.attention = false;
      s.externalPending = event.event === 'turn-end' && event.activity === 'waiting-tool';
      if (s.externalPending || s.tools.size || activeChildren(s.id)) s.activity = 'waiting-tool';
      if (event.event === 'session-end' || event.event === 'subagent-end' || event.event === 'interrupted') {
        // Explicit teardown/abort invalidates tools, unlike ordinary Stop.
        s.tools.clear();
        s.waits.clear();
        s.toolName = '';
        delete s.turnCompletedAt;
        discardDeferred(s);
      } else {
        // A start without a call ID can never be correlated with its result.
        dropAnonymousTools(s);
      }
      if (nativeSessionEnd) boundedAdd(s.closedTurns, event.turnId);
      settle(s, at);
    } else if (event.event === 'error' && isHook(event) && !TRANSIENT_ERROR.test(event.evidence?.rawEvent || '')) {
      // A native failure terminal ends the turn without claiming completion.
      delete s.settlementBoundary;
      dropAnonymousTools(s);
      s.pendingEnd = 'turn-failed'; s.pendingEndAt = at;
      s.status = 'active'; s.activity = s.tools.size || activeChildren(s.id) ? 'waiting-tool' : 'error'; s.attention = false;
      settle(s, at);
    } else {
      s.status = event.event === 'session-start' && !s.tools.size ? 'idle' : 'active'; s.activity = event.activity || 'planning';
      s.attention = event.event === 'error'; s.pendingEnd = null;
      if (starts) s.turnOpen = event.event !== 'session-start';
    }
    // Stop can arrive before a concurrently running child/tool completes.
    settle(s, at);
    retainPendingState(s);
    if (s.parentId) {
      const parent = sessions.get(s.parentId);
      if (parent) { settle(parent, at); retainPendingState(parent); }
    }
    s.events.push({ eventId: event.eventId, event: event.event, at, activity: s.activity,
      ...(event.toolCallId ? { toolCallId: event.toolCallId } : {}),
      // Keep the observed operation separate from the reducer's *current*
      // activity. A fast edit can start and finish between two UI snapshots.
      observedActivity: event.event === 'tool-end' ? pendingTool?.activity || (unpairedCursorResult ? event.activity : 'unknown') : event.activity || 'unknown',
      summary: s.summary, toolName: event.toolName || '', outcome: event.outcome,
      evidence: event.evidence || {} });
    s.events = s.events.slice(-12);
    accepted(event); prune(false); emit();
    return true;
  }

  function snapshot() {
    const time = now();
    return [...sessions.values()].map(s => {
      const childActive = activeChildren(s.id);
      const childHeartbeat = childActive ? Math.max(0, ...[...sessions.values()].filter(child => child.parentId === s.id && !child.closed && ['active', 'waiting'].includes(child.status)).map(child => child.lastEventAt)) : 0;
      const ownStale = staleMs > 0 && time - s.lastEventAt > staleMs;
      const disconnected = !s.closed && staleMs > 0 && time - Math.max(s.lastEventAt, childHeartbeat) > staleMs;
      return {
        id: s.id, provider: s.provider, sessionId: s.sessionId,
        ...(s.subagentId ? { subagentId: s.subagentId } : {}), ...(s.parentId ? { parentId: s.parentId } : {}),
        ...(s.turnId ? { turnId: s.turnId } : {}), title: s.title,
        projectPath: s.projectPath,
        projectName: s.projectPath ? path.basename(s.projectPath.replace(/\\/g, '/')) || s.projectPath : '未分组',
        activity: disconnected ? 'unknown' : !s.closed && childActive && ownStale ? 'waiting-tool' : s.activity,
        status: disconnected ? 'stale' : childActive && s.status === 'idle' ? 'active' : s.status,
        lastEventAt: s.lastEventAt, toolName: s.toolName, summary: s.summary,
        evidence: { ...s.evidence }, activeTools: s.tools.size,
        attention: s.attention, disconnected, closed: s.closed,
        ...(s.turnStartedAt > 0 ? { turnStartedAt: s.turnStartedAt } : {}),
        ...(s.turnCompletedAt ? { turnCompletedAt: s.turnCompletedAt } : {}),
        ...(s.settlementBoundary ? { settlementBoundary: { ...s.settlementBoundary } } : {}),
        events: s.events.map(e => ({ ...e, evidence: { ...e.evidence } })),
        diagnostics: {
          rejected: { ...s.rejected }, heartbeats: s.heartbeats, abandonedTools: s.abandonedTools,
          ...(s.pendingEnd ? { blockers: { tools: s.tools.size, waits: s.waits.size, background: s.externalPending, children: childActive } } : {}),
        },
      };
    }).sort((a, b) => b.lastEventAt - a.lastEventAt || a.id.localeCompare(b.id));
  }
  function prune(notify = true) {
    let changed = false;
    if (notify) {
      const time = now();
      for (const s of sessions.values()) if (releaseAbandoned(s, time)) {
        changed = true;
        if (s.parentId) { const parent = sessions.get(s.parentId); if (parent) { settle(parent, time); retainPendingState(parent); } }
      }
    }
    if (sessions.size > maxSessions) {
      // This is a history-retention target, not permission to erase live work.
      // Recompute the observed dependency closure on every pass: an actual
      // result may release its idle/closed ancestors without a new identity.
      const retained = new Set();
      for (const session of sessions.values()) {
        if (!(['active', 'waiting'].includes(session.status) || session.tools.size || session.waits.size || session.externalPending || session.pendingEnd)) continue;
        let current = session;
        while (current && !retained.has(current.id)) {
          retained.add(current.id);
          current = current.parentId ? sessions.get(current.parentId) : null;
        }
      }
      const candidates = [...sessions.values()].filter(s => !retained.has(s.id) && (s.closed || s.status === 'closed' || s.status === 'idle'))
        .sort((a, b) => Number(b.closed) - Number(a.closed) || a.lastEventAt - b.lastEventAt);
      while (sessions.size > maxSessions && candidates.length) {
        const retired = candidates.shift(); discardDeferred(retired); sessions.delete(retired.id); changed = true;
      }
      // An unresolved cast may temporarily exceed the target. Observation age
      // never supplies a terminal; later real events retry safe reclamation.
    }
    if (notify && !drainingDeferred) {
      drainingDeferred = true;
      try {
        const records = [...deferred.entries()].sort((a, b) => a[1].event.at - b[1].event.at);
        for (const [key, entry] of records) {
          if (!deferred.has(key)) continue;
          const s = sessions.get(entry.actorId);
          if (!s || s.closed || s.turnId !== entry.event.turnId || s.closedTurns.has(entry.event.turnId)) { removeDeferred(key); continue; }
          if (s.hookReceivedAt !== null && now() - s.hookReceivedAt <= HOOK_LEASE_MS) continue;
          removeDeferred(key);
          // Replay the observed fact with its original event ID, timestamp and
          // rollout evidence. Merely reaching this timer creates no event.
          changed = ingest(entry.event, deferredReplay) || changed;
        }
      } finally { drainingDeferred = false; }
    }
    if (notify && (changed || [...sessions.values()].some(s => !s.closed && staleMs > 0 && now() - s.lastEventAt > staleMs))) emit();
    return changed;
  }
  return { ingest, ingestDetailed, snapshot, prune, rejections: () => Object.fromEntries(rejected),
    clear() { sessions.clear(); seen.clear(); deferred.clear(); rejected.clear(); emit(); },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    // Readers see the fully reduced accepted identity before safe history
    // eviction; onChange still receives the post-retention snapshot.
    // Includes a real deferred record accepted during prune; neither queueing,
    // stale/duplicate rejection nor lease expiration alone emits an event.
    onAccepted(fn) { if (typeof fn !== 'function') throw new TypeError('Callback required'); acceptedListeners.add(fn); return () => acceptedListeners.delete(fn); } };
}

module.exports = { createSessionStore, ABANDONED_TOOL_MS };
