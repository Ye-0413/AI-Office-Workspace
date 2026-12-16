# Local monitoring, token accounting and manual questions

Cursor desktop/CLI observation also supports the completion-only compatibility
configuration. A fresh `postToolUse` or `postToolUseFailure` hook with native
conversation/generation identity and a tool name can establish observed activity
without a matching start. It records the result itself, with no invented start,
pending call or pre-observation execution time. A native Stop settles that
generation; later results cannot reopen it. A newer generation can become active
after the prior turn settles. Unpaired results never resolve existing waits or
decrement other calls, and session teardown remains authoritative. Historical
hook-spool contents are still skipped on startup. No new gating hooks or approval
responses are required by this fallback.

Cursor 3.25.6 joins 3.24.12 in the exact-source passive-response verification
list, so an explicit reconnect also observes prompt, tool and helper starts on
those hosts. The observer still returns only `{}`. Existing CLI processes and
background workers can retain the configuration they loaded at startup; they
must reload before new hook registrations take effect. Updating the office or
rewriting hooks does not itself restart or interrupt a running AI task.

Codex hook/rollout arbitration retains a native result that arrives after the
hook lease expires but before its deferred start has replayed. Both original
records replay in order, so a completed turn cannot inherit a phantom pending
tool from that scheduling gap. Results retain their own outcomes and clocks.

At manual sizes above 100%, admission can also validate the actual small root
cast without requiring room for a hypothetical extra holding body. The same
coordinator sweeps all entry and ordered exit legs at the unchanged size, and
the renderer preserves the proved entry order. Future arrivals need their own
proof; no body, nameplate, obstacle or collision envelope is reduced.

**Last checked against source:** 2026-10-23.

The local usage mechanisms adapt
[CC Switch revision `03707c400dc4bdd16c687e712d818c4629175351`](https://github.com/farion1231/cc-switch/tree/03707c400dc4bdd16c687e712d818c4629175351).
Its MIT notice is retained in [UPSTREAM-NOTICE.md](../UPSTREAM-NOTICE.md).
The manual question channel reuses the preserved Clawd on Desk contracts in
[`src/agent-question-wire.js`](../../src/agent-question-wire.js),
[`src/server-route-question.js`](../../src/server-route-question.js) and
[`hooks/opencode-family-plugin/core.mjs`](../../hooks/opencode-family-plugin/core.mjs).
Those sources remain covered by the project's AGPL notice.

## Separate evidence paths

```text
Hooks/plugins + live Codex observer ──────────┐
Fresh Gemini/Pi/OMP session-log boundaries ────┴─> SessionStore
                                                    │ accepted events only
                                                    ├─> observed activity archive
                                                    └─> daily observed identities

Supported historical session logs / SQLite ────────> token request ledger
                                                    │
                                                    ├─> homepage day/week totals
                                                    └─> usage-history token section

Supported native question event ─> manual question channel ─> user submission
                                                     └─> native pending check,
                                                         reply and delivery receipt
```

Only accepted live events enter observed work/wait intervals and daily Agent
counts. The activity archive does not infer offline time from a transcript or
treat a token write as work. Historical token imports can include requests
made while the studio was closed; those imports cannot create room actors or
credit working time.

### Lost signals and floor readability (2026-10-29)

The reducer still labels a source with no fresh evidence for three minutes as
stale; it does not complete the turn or discard pending calls/waits. Visual
attendance gives an already-present disconnected body twenty further seconds
of grace, then removes only that body and releases its floor position. The
original identity, parent relationship, state and event history stay in the
roster. An initially stale row stays in the roster immediately. New observed
work returns the same identity; clearing a stale flag without newer evidence
does not. A currently active descendant protects its real ancestor anchors.
No exit, clone-completion or success event is emitted for a lost signal.

Signal loss does not resize the remaining bodies or labels. The room keeps the
chosen manual size and reuses released positions for observations awaiting a
safe work dock; every observed identity remains available in the roster.
[`attendance-model.test.cjs`](../test/attendance-model.test.cjs) covers signal-loss
grace, same-identity recovery, preservation of observed state and live-child
ancestry with isolated synthetic observations. The former 55-body renderer
fixture assumes the retired automatic-fitting policy and does not establish
current fixed-size room capacity. See [fixed-size admission](#fixed-agent-size-and-floor-admission).

### Reducer recovery and explanations (2026-11-12)

Every ingest returns `accepted` or a fixed reason code (for example
`duplicate`, `turn-fence`, `hook-lease`, `out-of-order`). Counts per session
and store-wide appear in the snapshot `diagnostics` field and in the details
panel, which also lists the last accepted event and the blockers of a pending
Stop. They hold reasons and counts only, never event content.

- A repeated hook event ID with a strictly newer time in the same open turn is
  a heartbeat: it refreshes freshness without replaying the event.
- A hook event with a new, unclosed turn ID and a newer time supersedes an
  unterminated turn; the old turn's calls are dropped.
- A hook error that is not a transient API error settles the turn as failed:
  idle, without a completion time, recorded as `turn-failed`.
- After Stop, calls that never received a result are released once the
  session has been quiet for 60 seconds, and counted as abandoned. External
  pending work still blocks this.
- A Codex helper closed by its own helper-stop reopens only on hook work with a
  new turn ID; late events from the closed turn stay rejected.

A source that sent no stop at all is not settled; it still becomes a lost
signal after three minutes. `node scripts/replay-spool.cjs` replays the local
spool through the reducer and prints aggregate counts only.

### Connection evidence and repair

Connection status comes from evidence, not from configuration alone:
`configured` (installed, no event ever), `received` (a real event arrived in
an earlier run; [`connection-ledger.cjs`](../lib/connection-ledger.cjs) keeps
first and last event times in `connection-evidence.json`), and `observing` (a
real event arrived in this run). Every installer family compares the observer
paths it owns with this app copy through
[`observer-command-owner.cjs`](../lib/observer-command-owner.cjs) and reports
`stale` as `missing` or `other-copy`. Repair is the existing explicit Connect:
it removes owned entries with old paths and writes current ones. A Kimi or
CodeWhale block whose digest still matches is replaced; an edited block is
preserved and reported.

Send test event runs this app's observer once with a nonce. The bridge
consumes the marked record before the session store, so it creates no
session, companion or usage record. The hook script appends dropped-event
reason codes to `events/collector-drops.log` only when the spool folder exists;
main logs new counts as `collector-drops` in `diagnostics.log`, and the panel
shows a 24-hour total. [`stale-lock.cjs`](../lib/stale-lock.cjs) removes a
lock only when it is a small regular file owned by this user and its PID has
exited, or it has no PID and is older than ten
minutes.

### Result reactions

[`reaction-model.js`](../lib/reaction-model.js) picks one finite body cue
from events that are new to a companion: a test or build tool that ends with
an explicit success celebrates, an explicit failure or a failed turn sulks,
and a turn that ran at least 15 minutes stretches and shows the persona's
sign-off. An unknown outcome plays nothing. History, duplicates and results
that arrive while hidden, walking, in reduced motion or in low power are
consumed without replay.

[`session-usage-monitor.cjs`](../lib/session-usage-monitor.cjs) imports Codex
and Claude Code accounting independently from the live reducer.
[`additional-session-monitor.cjs`](../lib/additional-session-monitor.cjs)
imports five further tools and has a separate live-event output for Gemini
CLI, Pi and OMP. That output accepts actual boundaries only after the
observer's startup time and within its five-minute freshness window. It does
not reconstruct a working actor from old startup history. The reducer's
bounded hook lease preserves recent hooks as the primary source while allowing
fresh log evidence to repair a missing hook stream.

[Antigravity](../lib/antigravity-monitor.cjs) uses the native conversation ID
across Desktop, CLI and ACP. Each scan checks local summary databases under
`~/.gemini/{antigravity,antigravity-cli,antigravity-acp}`. The observer reads
only state columns for up to 96 recent conversations per database and reuses
unchanged results. The Desktop index can mark a CLI session idle throughout
its run, even while the CLI is advancing. That placeholder is excluded from
lifecycle decisions. A real CLI stop is honored even when the timestamp and
step count stay the same. A new running step from the same client can resume
a database-idled turn even if its last user input time has not changed.
Among valid records the latest timestamp wins,
with step count and terminal state breaking ties. At startup a running summary
must be fresh within three minutes. An idle snapshot cannot create an actor.
Only a recorded parent ID links a helper. Silence never signals completion.

For running sessions the reader can classify tools in the last 64 KiB of
`brain/<id>/.system_generated/logs/transcript.jsonl`. It discards text and
arguments locally. A missing transcript leaves the summary usable. Optional
Antigravity hooks also report point-in-time tool results, with no invented
pending calls. The observer does not install hooks or issue agent commands.

## Actual coverage

| Tool | Local token source | Activity source |
| --- | --- | --- |
| Codex | JSONL in `CODEX_HOME/sessions` and `CODEX_HOME/archived_sessions`, defaulting to `~/.codex` | Existing hooks and bounded live rollout observer, including evidence-based fresh-state restoration |
| Claude Code | JSONL in `CLAUDE_CONFIG_DIR/projects`, defaulting to `~/.claude/projects` | Existing hooks |
| Antigravity Desktop, CLI and ACP | No token import | Read-only conversation summaries, recent tool activity and optional hooks |
| Gemini CLI | `~/.gemini/tmp/*/chats/session-*.json` or `.jsonl`; native JSONL takes precedence over its JSON shadow | Existing hooks plus fresh native user/tool/explicit terminal records |
| Pi | JSONL under the effective Pi agent directory's `sessions/`, normally `~/.pi/agent/sessions` | Existing extension plus fresh native session/tool records |
| OMP | JSONL under the effective OMP agent/profile directory's `sessions/`, normally `~/.omp/agent/sessions` | Existing extension plus fresh native session/tool records |
| Kimi Code | Committed records in `~/.kimi/sessions/**/agents/main/wire.jsonl` | Existing hooks; the new native reader is accounting-only |
| OpenCode | Read-only `opencode/opencode.db` under `XDG_DATA_HOME`, normally `~/.local/share`; V2 tables take precedence over frozen V1 tables | Existing plugin; the new SQLite reader is accounting-only |

Pi/OMP paths follow the relevant agent-directory and profile overrides. The
same physical directory is not counted under two tool identities. Other
connected tools retain their existing hook/plugin activity integrations but
do not acquire token coverage from this importer. UI coverage comes from the
reported provider list; unsupported filters display unknown coverage instead
of presenting missing data as a known zero.

The native readers preserve session identity and explicit parent/call
relationships. A quiet source is not a completed task. A token total is not
proof of a successful tool or test. Gemini records without a native terminal
`finishReason` do not establish turn completion. Provider-specific source
errors remain scoped to that provider's health.

## Accounting and recovery mechanisms

| Mechanism | Local implementation |
| --- | --- |
| Persistent byte checkpoints | Committed offsets and bounded parser state resume JSONL reads; a partial final line waits for its newline. |
| Rewrite detection | Device/inode identity and hashes of the file beginning and committed boundary detect truncation, replacement and in-place rewrites, including unchanged size/mtime. |
| Atomic batches | Native request rows and the next file cursor commit in one SQLite transaction. A failed batch retains its previous cursor and cannot publish its associated live events. |
| Durable deduplication | A permanent ledger uses native request/message/response identities or deterministic snapshot keys. Streaming snapshots update counters rather than adding requests. |
| Codex provisional native records | Uncorroborated native usage stays in bounded parser state across EOF/restart. A matching authoritative token snapshot or explicit zero-last evidence is required before charging it. Poll timing cannot turn a timing companion into an extra request. |
| Codex continuation pages | Discovery indexes native pages before resolving cumulative dependencies. A total-only page waits for its immediate indexed predecessor's completed checkpoint and counter baseline. The predecessor's current identity, size, mtime and fingerprints are rechecked. An unfinished page cannot be skipped for an older baseline. |
| Fork boundaries | Native filename/thread identity, inherited-history ordinals, exact thread markers and original task times fence copied parent usage. |
| Kimi receipts | Native provider namespace plus committed message ID deduplicates copied fork history across session directories. |
| Pi projections | Tool-result usage projections are excluded so a child response is not charged again through its parent's result. |
| OpenCode SQLite | Read-only queries run in a consistent transaction, follow WAL updates, and revisit incomplete messages. An oversized row is skipped without reading its body so later valid rows can progress; bounded deferred-row warnings persist and keep the source incomplete. |
| Foreground UI refresh | History refreshes coalesce, pause while the dialog is closed or hidden, preserve successful same-filter values on error, and update rolling Hong Kong date ranges at midnight. |

The existing live Codex observer also checks its bounded byte boundary before
following an old offset. A rewritten log is silently reattached through the
existing snapshot/turn-watermark fences, so newer state can replace stale
state without replaying historical tool actions. Historical-directory read
failures are exposed as monitor errors.

Discovery, content reads and parser state have per-pass bounds. Large histories
populate progressively. Missing source directories are normal; unsafe source
links and failed reads are handled conservatively. Oversized or incomplete
native JSON remains visibly incomplete rather than advancing a successful
checkpoint. Malformed/oversized JSONL records are bounded, skipped and counted
in importer diagnostics; partial final lines are retried.

## Homepage statistics and storage

**Daily Token** uses the Hong Kong calendar date. **Weekly usage** uses the
Hong Kong Monday–Sunday week, across all supported local projects and tools.
M, B and T mean one million, one billion and one trillion. Values below one
million use meaningful fractional M values. The keyboard-focusable source
description contains exact counts, day/week bounds, supported providers, last
scan time and incomplete/error status. Beneath the two totals, the green segment
of the bar shows today’s share of this week’s tokens. The blue-grey segment
covers earlier days of the same week. The bar appears when the counts are
complete and consistent and the weekly total is positive.

**Codex quota** is a separate, passive view of allowance reported in Codex
rollout `event_msg:token_count` records' `rate_limits`. Each static ring shows
the remaining percentage for one reported window. A single window uses only
the outer ring. When both durations are known, the
shorter window sits outside the longer one. The percentage at the center
belongs to the outer ring. The indicator
distinguishes an unavailable report from zero remaining. An observation is
stale after five minutes or once a reported reset time passes; it remains
visible as stale until a newer report arrives. A click or keyboard opens the
details card, including the observation time and any reported windows and reset
times in Hong Kong time.

The live observer selects the newest generic Codex report it has observed by
the record's timestamp, without combining windows from separate reports.
Windows use the durations in the source. Spark and unknown named limit IDs
are excluded. Because Spark can also use the generic Codex limit ID, the
observer requires evidence of a non-Spark model in the current turn; an
ambiguous report is not presented as the generic allowance.

On startup, a valid report no more than ten minutes old may be recovered from
a recently modified native file. If its model context is before the normal
256 KiB tail, the observer can look back up to 4 MiB in 256 KiB slices using
spare read budget. It requires a matching, timestamp-ordered task start and
model context, and stops without guessing across user or terminal boundaries,
conflicting turn IDs, out-of-order evidence, or copied/forked history. The
search retains only minimal quota and turn metadata and a fixed model hint in
memory. The report's original timestamp is retained, and quota is not persisted
separately.

The local records have no reliable account identifier, so a report cannot be
bound to the currently signed-in account and may reflect another account
used on this machine. The Codex quota observer does not read credentials or make network
requests, and the value does not represent a monetary API balance. Quota
observations do not create sessions or change activity state.

**Cursor quota** follows the approach in [OpenBot's Cursor reader](https://github.com/openbot-hub/openbot/blob/main/src/backend/cursor-usage.ts).
At launch and every 30 seconds, the main process uses the existing Cursor CLI
sign-in from macOS Keychain to request current usage and plan information over
HTTPS from `api2.cursor.sh`. The requests reject redirects. Jarvis keeps only
the observation time, pool labels, percentages and billing window in memory.
It does not save the login or raw response, or send them to the renderer.
The gauge shows remaining Total, Auto and API allowances when reported.
Merged plans show one total.

Manual and scheduled checks share a request. If the direct check fails,
Jarvis tries the local CodexBar CLI. Local widget reports remain available
as a fallback. Failed checks never advance the observation time or set usage
to zero. A reading is stale after five minutes or at its billing reset.
Isolated test profiles and smoke runs skip automatic account checks.

The usage-history token section uses the same date, tool and root/helper
filters as the observed activity section, while keeping their meanings
separate. The existing CSV export remains an export of observed Agent
activity. Model breakdown displays the 100 largest matching provider/model
groups; overview totals include all matching records.

Uncached input, cache reads, cache writes and output are disjoint. Source
formats with separate reasoning output are normalized into output, and the
reasoning breakdown is then a subset rather than an extra addition. Counts
are those reported by local logs. No price, cost, balance, subscription quota
or server-side completeness is inferred.

[`session-usage-store.cjs`](../lib/session-usage-store.cjs) keeps the permanent
ledger in `usage-history/tokens.sqlite3`, separate from the observed activity
database `usage.sqlite3`. It uses SQLite WAL and full synchronous commits,
0700 directories and 0600 files, with unsafe-destination checks. Full source
paths and request keys are hashed; native identities, native rollout
filenames, relationships, model labels, dates, counters and bounded parser
checkpoints are retained. No prompt, response body or tool argument is copied
into the token database, and full source paths are not sent to the renderer.

Removing or editing a transcript does not remove previously imported usage.
The retained ledger allows source rescans to upsert native receipts without
recharging the same history; it records past local reports rather than acting
as a deletion-synchronized transcript mirror.

### Daily recap

`usage.sqlite3` is at schema version 2. Version 2 adds `check_days`, which
holds per-actor, per-day counts of test and build tool results that ended
with an explicit success or failure. Opening a version-1 archive backfills
it once from the stored tool-end rows; other tables are unchanged, and a
newer unknown version is refused. A result counts as a check when its own
classified activity is testing or building, falling back to the session's
activity when the event has none.

[`usage-recap.cjs`](../lib/usage-recap.cjs) combines the day's observed
totals, check counts, top three activities and provider counts with the
token store's daily total. Project names are returned only when the request
sets `includeProjects`; titles, prompts and paths are never read. The
renderer draws the card to a canvas and main writes the PNG through the same
safe-destination, temporary-file and rename path as the CSV export, after
checking the PNG signature and an 8 MB limit.

### Earned progression

[`progression-model.js`](../lib/progression-model.js) turns lifetime counts
into unlocks. A keepsake is earned when an actor whose persona carries it has
an observed `turn-end`. Decorations need 10 turn endings, 100 tool calls, 10
passed checks, 5 observed days or 10 hours of observed work. Growth stages
start at 25, 100 and 400 turn endings. [`usage-log.cjs`](../lib/usage-log.cjs)
`lifetime()` supplies the counts and finished actor identities;
[`unlock-ledger.cjs`](../lib/unlock-ledger.cjs) keeps only first-earned times
in `usage-history/unlocks.json` (0600, atomic rename). Deleting or corrupting
the file loses only those times, and a later refresh rebuilds every unlock the
log still supports. Earned items are never withdrawn when history is pruned.
The renderer reads the ledger once a minute while visible; play never writes
to it. Decoration art is original pixel SVG in `assets/decorations/`,
registered in the release artwork allowlist.

## Manual native questions

[`manual-questions.cjs`](../lib/manual-questions.cjs) and the owned plugin
[`questions.cjs`](../hooks/passive-plugins/questions.cjs) adapt Clawd's
request-scoped question protocol. Current answerable contracts are:

- OpenCode **1.x**, starting at **1.18.31**.
- MiMo Code **0.1.x**, starting at **0.1.15**.

The plugin checks native host health/version and the exact pending request.
It snapshots and bounds the schema before asynchronous work. The UI displays
the provider/session attribution, supports single/multiple/custom answers and
keeps drafts only in memory. New questions do not open the dialog or take
focus automatically. Only an explicit user submission sends an answer.

Immediately before the single native reply, the plugin rechecks session,
request, message/tool IDs and the complete question schema. Equivalent object
key order is accepted; array order and values remain significant. Native
delivery is confirmed through a request-bound receipt. Missing or uncertain
confirmation leaves the request locked with native fallback, without an
automatic retry. A valid late terminal receipt may still resolve that locked
request. Resolution elsewhere, cancellation, expiry and disconnection return
control to the original tool.

The local server binds to `127.0.0.1`, uses an owner-private runtime file and
random bearer token, rejects browser `Origin` requests, bounds request bodies
and queue size, and exposes no arbitrary host URL to renderer IPC. The
renderer can submit only an opaque pending ID and indexed answers; the main
process owns identity binding and checks the IPC sender. Runtime credentials,
question bodies and answer drafts are not written to the activity/token
archives. This channel has no automatic-answer, tool-approval or ordinary
chat-message API.

Codex questions, OpenCode 2.x and other unsupported contracts remain native
to the original tool. Update existing OpenCode/MiMo installations with an explicit
reconnect in the connection panel or one-click Initialize, followed by the
host's normal plugin reload/new-session path. Startup starts the local runtime
channel but does not rewrite host configuration.

<a id="full-room-fitting-and-the-saved-size-ceiling"></a>

## Fixed Agent size and floor admission

The Agent size slider selects a manual baseline of **65%–135%** for bodies
and nameplates. Main-agent capacity selects either that baseline or exactly
90% of it; repeated snapshots never compound the reduction. The saved setting
stays unchanged, helpers retain their relative ratios, and the room restores
the manual size once the complete cast can safely fit. At 100%, main artwork uses a
1.8 presentation scale; helpers use 1.44 inside an additional 82% frame, giving
a visible body ratio of **65.6%** of a main. The smaller frame also scales the
helper's nameplate. Nested helpers use the same helper ratio rather than
shrinking again at each generation. Full names and real parent relationships
remain available in the roster and inspector. Floor labels use a fixed
176×76 box with the full 29px nickname, family badge, AI tool and concise
activity on separate visible rows. Only real parent links or nonzero clone
counts add a relation row; no hover or click is needed for passive observation.

An observed completed or confirmed-idle main stays on the floor in standby
until new real work arrives elsewhere or it has been quiet on standby for 10
minutes (`standbyMs`), whichever comes first. Both causes use the same
`standby-released` walk out; the cause is kept as `releaseCause` (`new-work`
or `quiet`). The identity stays in the roster, and fresh real work from the
same session brings the same body back. History-only idle rows never reenter. Standby
uses local doze/play animation, without source events or usage accounting.
Hidden scenes pause it exactly; reduced motion and low power use a static
resting pose. A fresh main or helper releases unrelated standby mains while
retaining the helper's actual ancestors.

A released standby main no longer consumes a stationary work dock. Its actual body
walks along a separately validated route to the shared transient doorway,
then is removed. This avoids requiring the retiring and arriving casts to
fit simultaneously before anyone can leave. Live or returning descendants
retain their ancestor anchor; resumed work or a late descendant cancels the
exit at the real rendered foot without reopening an ended native session.

The production renderer first tries the entire observed cast at the chosen
size. Moving agents may pass through one another, while furniture and the clock
reservation still constrain their routes. Settled work positions keep the
complete painted-body and nameplate envelopes separate. **Rearrange** computes
new destinations at the current size; it does not change the size or task state.

If the current floor or a clone transition cannot safely admit another body,
the fixed-size fallback preserves existing residents and shows an explicit
count of agents **awaiting a work dock**. Those identities remain in the roster
and can enter when space becomes available. This does not establish unlimited
room capacity, after the single 90% main-capacity fallback; no further reduction is substituted. Existing actual
feet and the real entry, split, return and exit transitions remain authoritative.
A manual size change during a finite clone transition is saved immediately and
applied after that transition finishes safely. Geometry-only readmission does
not fabricate a work event or arrival response.

[`agent-size-policy-renderer.cjs`](../test/agent-size-policy-renderer.cjs) checks
the production page with two, four and then two feasible identities: fixed
100% size, the smaller family helper, passing bodies during real station swaps,
separate final work docks, stable metadata refreshes and explicit 110%/100%
manual changes. These are isolated renderer fixtures. Legacy dense-cast fitting
fixtures do not certify the capacity of the current larger fixed-size bodies.

## Evidence boundaries

- A fork without an inherited baseline and without exact request usage seeds
  its first cumulative snapshot conservatively. Ambiguous inherited usage is
  not charged to the child and may be omitted.
- A cumulative-only Codex continuation with an unavailable or ambiguous
  immediate predecessor remains deferred and visibly incomplete; it does not
  consume that first increment as a successful zero.
- Last-only snapshots without native request identity cannot always separate
  a repeated write from a distinct equal-sized request. Distinct timestamps
  count separately; native identity enables exact upserts.
- Supported formats and version gates are tested with isolated fixtures and
  native renderer checks. Those checks do not imply that every real tool,
  account, host version or plugin lifecycle has been accepted end to end.
- Tests use synthetic question clients. A passing fixture is not evidence
  that a real user's Agent question was answered or a tool approval granted.
