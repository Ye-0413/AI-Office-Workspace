'use strict';
// Observe actual production transforms and joint Animation objects. No seek or fake path.
const { app, BrowserWindow, ipcMain } = require('electron');
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { installAudit } = require('./support/walking-native-audit.cjs');
const { CLIPS, SPAN } = require('../renderer/creature-emotes.js');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'office-natural-walk-'));
app.setPath('userData', profile); app.disableHardwareAcceleration();
// A 50Hz panel can expose only two speed intervals in a 57ms corner.
// Decouple test presentation from the host display. Keep the native document
// timeline, route and playback rate intact.
app.commandLine.appendSwitch('disable-frame-rate-limit');
let win, settings = { language: 'zh', avatarStyle: 'pixel', agentScale: 1, reducedMotion: false, lowPower: false, idleVisitor: false, sceneTheme: 'spring', sceneWeather: 'off' };
let snapshot = { mode: 'live', now: Date.now(), connections: [], sessions: [] };
const checks = [], errors = [], traces = [], wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const task = (id, activity, parentId) => ({ id: 'codex:natural-' + id, provider: 'codex', sessionId: 'natural-' + id, parentId, status: 'active', activity, activeTools: 1, lastEventAt: Date.now(), events: [], projectPath: '/fixture/natural-walk' });
function bounded(promise, label, ms = 20000) { let timer; return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(Error(label + ' timed out')), ms); })]).finally(() => clearTimeout(timer)); }
const run = code => bounded(win.webContents.executeJavaScript(code, true), 'native observation');
function send(sessions) { snapshot = { ...snapshot, now: Date.now(), sessions }; win.webContents.send('office:snapshot', snapshot); }
async function until(code, label) { const end = Date.now() + 25000; while (Date.now() < end) { if (await run(code)) return; await wait(20); } throw Error(label); }
const selector = id => `document.querySelector('.actor[data-session-id="${id}"]')`;
// Install in the renderer before shipping a snapshot. Polling from the main
// process can lose the first frame of a short acceleration window to IPC.
function captureWalk(id, span) {
  return new Promise((resolve, reject) => {
    const observer = new MutationObserver(admit);
    const timeout = setTimeout(() => { observer.disconnect(); reject(Error('Expected an actual finite body walk')); }, 25000);
    observer.observe(document.getElementById('world'), { subtree: true, childList: true, attributes: true, attributeFilter: ['data-walking'] });
    let node, motion, keys, duration, image, rig, loop, cel, travel, started;
    const rows = []; let identity = true;
    function admit() {
      node = document.querySelector('.actor[data-session-id="' + id + '"]');
      if (node?.dataset.walking !== 'true') return;
      motion = node.getAnimations().find(a => a.constructor.name === 'Animation' && a.effect?.target === node && a.effect.getKeyframes().length >= 2);
      if (!motion) return;
      observer.disconnect(); clearTimeout(timeout);
      keys = motion.effect.getKeyframes().map(k => {
        const m = new DOMMatrixReadOnly(k.transform);
        return { x: m.m41, y: m.m42, scale: Math.hypot(m.m11, m.m12), offset: k.computedOffset, easing: k.easing };
      });
      duration = motion.effect.getTiming().duration;
      image = node.querySelector('.character-body>img'); rig = node.querySelector('.ap-rig');
      loop = node.getAnimations({ subtree: true }).find(animation => animation.animationName === 'cp-walk-cels');
      cel = node.querySelector('[data-pixel-emote]'); travel = node.querySelector('.cp-travel');
      started = performance.now();
      tick(started);
    }
    function tick(now) {
      if (!node.isConnected) return reject(Error('The admitted body disappeared'));
      if (now - started > 16000) return reject(Error('Actual walk did not reach its endpoint'));
      const walking = node.dataset.walking === 'true';
      identity &&= node.querySelector('.ap-rig') === rig && node.querySelector('.character-body>img') === image;
      if (walking) identity &&= node.getAnimations().includes(motion) && (!loop || node.getAnimations({ subtree: true }).includes(loop));
      const t = Number.isFinite(motion.currentTime) ? motion.currentTime : duration;
      // Capture at most 125Hz. Retain the true initial and final samples,
      // and avoid sub-millisecond deltas below the speed measurement floor.
      if (walking && rows.length && t - rows.at(-1).t < 8) return requestAnimationFrame(tick);
      const m = new DOMMatrixReadOnly(getComputedStyle(node).transform);
      const row = { now, t, x: m.m41, y: m.m42, gaitTime: Number.isFinite(loop?.currentTime) ? loop.currentTime : null };
      if (walking && loop && cel?.parentNode.dataset.ready === 'true') {
        const style = getComputedStyle(cel), matrix = new DOMMatrixReadOnly(style.transform);
        if (Number(style.opacity) !== 1 || style.visibility !== 'visible' || matrix.m42 !== 0 || loop.playState !== 'paused') {
          return reject(Error('The decoded walk must be visible and distance-owned'));
        }
        row.cel = (0 - matrix.m41) / span;
        row.facing = travel.dataset.strideFacing;
      }
      rows.push(row);
      if (!walking && (motion.playState === 'idle' || motion.playState === 'finished')) {
        return resolve({ keys, duration, rows, identity, loopObserved: Boolean(loop), loopDuration: loop?.effect.getTiming().duration });
      }
      requestAnimationFrame(tick);
    }
  });
}
async function beginWalk(session) {
  await run('window.naturalWalk = (' + captureWalk.toString() + ')(' + JSON.stringify(session.id) + ', ' + SPAN + '); void 0');
  send([session]);
  await until(`${selector(session.id)}?.dataset.walking==='true'`, 'the admitted body must start its actual route');
}
async function setLowPower(value) {
  await run(`(()=>{const n=document.getElementById('setting-lowPower');n.checked=${value};n.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await until(`document.getElementById('office').dataset.lowPower==='${value}'`, 'apply low-power preference before changing station');
}
const median = values => values.slice().sort((a, b) => a - b)[Math.floor(values.length / 2)];
// Solve the actual native keyframe curve independently of WalkTiming. This
// proves the sampled compositor uses its advertised curve and that a short
// segment still stops at a corner, even when +/-60ms includes its next sprint.
function nativeCurve(easing) {
  if (easing === 'linear') return { at: u => u, startSlope: 1, endSlope: 1 };
  const match = /^cubic-bezier\(([^)]+)\)$/.exec(easing);
  assert.ok(match, 'physical native easing is an inspectable cubic');
  const [x1, y1, x2, y2] = match[1].split(',').map(Number);
  const cubic = (t, a, b) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
  return { startSlope: y1 / x1, endSlope: (1 - y2) / (1 - x2), at(u) {
    let low = 0, high = 1;
    for (let i = 0; i < 40; i++) { const t = (low + high) / 2; if (cubic(t, x1, x2) < u) low = t; else high = t; }
    return cubic((low + high) / 2, y1, y2);
  } };
}

function assess(trace, label, distanceGait) {
  assert.equal(trace.identity, true, 'one original body, rig, image, body motion and gait loop must survive');
  assert.ok(trace.rows.length >= 31);
  assert.ok(new Set(trace.rows.map(r => r.x.toFixed(2) + '/' + r.y.toFixed(2))).size >= 31);
  const legs = trace.keys.slice(1).map((b, i) => ({ a: trace.keys[i], b, from: trace.keys[i].offset * trace.duration, to: b.offset * trace.duration }));
  const curves = trace.keys.map(key => nativeCurve(key.easing));
  let maximumCurveError = 0;
  for (const row of trace.rows) {
    const leg = legs.find(leg => leg.to > leg.from && row.t <= leg.to) || legs.findLast(leg => leg.to > leg.from);
    const index = legs.indexOf(leg), u = Math.max(0, Math.min(1, (row.t - leg.from) / (leg.to - leg.from))), progress = curves[index].at(u);
    maximumCurveError = Math.max(maximumCurveError, Math.hypot(row.x - leg.a.x - (leg.b.x - leg.a.x) * progress, row.y - leg.a.y - (leg.b.y - leg.a.y) * progress));
    if (row.cel !== undefined && row.t !== leg.to) {
      const dx = leg.b.x - leg.a.x, direction = dx / Math.hypot(dx, leg.b.y - leg.a.y);
      assert.equal(row.facing, direction > .2 ? 'right' : direction < -.2 ? 'left' : 'front', 'stance follows the physical route');
    }
  }
  assert.ok(maximumCurveError < .08, 'every actual compositor sample follows its native physical time law: ' + maximumCurveError);
  const speeds = trace.rows.slice(1).flatMap((b, i) => { const a = trace.rows[i], dt = b.t - a.t; return dt > 4 ? [{ t: (a.t + b.t) / 2, speed: Math.hypot(b.x - a.x, b.y - a.y) / dt * 1000 }] : []; });
  const peak = Math.max(...speeds.map(r => r.speed));
  const start = speeds.filter(r => r.t < Math.min(100, legs[0].to / 6)).map(r => r.speed);
  const end = speeds.filter(r => r.t > trace.duration - Math.min(100, (legs.at(-1).to - legs.at(-1).from) / 6)).map(r => r.speed);
  assert.ok(start.length >= 3 && end.length >= 3, 'sample actual start and braking windows: ' + JSON.stringify({ label, start, end }));
  assert.ok(median(start) < peak * .4, 'actual body starts gently: ' + JSON.stringify({ start: median(start), peak }));
  assert.ok(median(end) < peak * .4, 'actual body brakes at its endpoint: ' + JSON.stringify({ end: median(end), peak }));
  assert.ok(peak <= 340, 'physical peak remains below its 320 bound plus compositor measurement tolerance');
  const turns = [];
  for (let i = 1; i < trace.keys.length - 1; i++) {
    const a = trace.keys[i - 1], b = trace.keys[i], c = trace.keys[i + 1], ux = b.x - a.x, uy = b.y - a.y, vx = c.x - b.x, vy = c.y - b.y;
    if (!Math.hypot(ux, uy) || !Math.hypot(vx, vy) || Math.abs(ux * vy - uy * vx) < .001 && ux * vx + uy * vy > 0) continue;
    const before = legs[i - 1], after = legs[i];
    const incoming = Math.hypot(ux, uy) / (before.to - before.from) * 1000 * curves[i - 1].endSlope;
    const outgoing = Math.hypot(vx, vy) / (after.to - after.from) * 1000 * curves[i].startSlope;
    assert.ok(Math.abs(incoming) < .001 && Math.abs(outgoing) < .001, 'each native physical corner has zero incoming and outgoing velocity');
    const t = b.offset * trace.duration, window = Math.min(60, (before.to - before.from) / 12, (after.to - after.from) / 12);
    const nearby = speeds.filter(r => Math.abs(r.t - t) < window).map(r => r.speed);
    assert.ok(nearby.length >= 3 && median(nearby) < peak * .25, 'each original real corner slows before changing direction: ' + JSON.stringify({ t, window, nearby, peak }));
    turns.push({ t, window, medianSpeed: median(nearby), incomingSpeed: incoming, outgoingSpeed: outgoing });
  }
  if (distanceGait) {
    assert.equal(trace.loopObserved, true, 'the live pixel creature has a distance-driven walk cycle');
    assert.equal(trace.loopDuration, CLIPS.walk.duration);
    let distance = 0; const ratios = [];
    for (let i = 1; i < trace.rows.length; i++) {
      const a = trace.rows[i - 1], b = trace.rows[i], d = Math.hypot(b.x - a.x, b.y - a.y); distance += d;
      if (a.gaitTime !== null && b.gaitTime !== null && d > .2 && a.t > 220 && b.t < trace.duration - 40) ratios.push((b.gaitTime - a.gaitTime) / d);
    }
    assert.ok(ratios.length >= 31);
    const scale = Math.min(1.4, Math.max(.6, trace.keys[0].scale));
    assert.ok(Math.abs(median(ratios) - CLIPS.walk.duration / (192 * scale)) < .08, 'same-instance foot phase follows actual path distance at its rendered body scale');
    const visible = trace.rows.filter(row => row.cel !== undefined);
    assert.ok(visible.length >= 31, 'the real atlas must be visible throughout the walk');
    for (const row of visible) {
      const index = Math.floor((row.gaitTime % CLIPS.walk.duration) * CLIPS.walk.frames / CLIPS.walk.duration);
      const expected = row.facing === 'right' ? CLIPS.walk.frames - 1 - index : index;
      assert.equal(row.cel, expected, 'the displayed cel follows foot phase in the current direction');
    }
    checks.push({ label, frames: trace.rows.length, peak, initialSpeed: median(start), finalSpeed: median(end), turns, maximumCurveError, gaitMsPerWorldPixel: median(ratios), distance, atlasSamples: visible.length });
  } else checks.push({ label, frames: trace.rows.length, peak, initialSpeed: median(start), finalSpeed: median(end), turns, maximumCurveError });
}
const guard = setTimeout(() => { console.error('Natural walk fixture timed out'); app.exit(1); }, 180000);
app.whenReady().then(async () => {
  for (const [name, handler] of Object.entries({ snapshot: () => snapshot, settings: () => settings, 'set-settings': patch => (settings = { ...settings, ...patch }), displays: () => [], progression: () => ({ ok: true, keepsakes: [], decorations: [], growth: 0 }) })) ipcMain.handle('office:' + name, (_, ...args) => handler(...args));
  ipcMain.on('office:renderer-error', (_, error) => errors.push(error));
  win = new BrowserWindow({ width: 1280, height: 720, useContentSize: true, enableLargerThanScreen: true, show: true, focusable: false, webPreferences: { preload: path.join(__dirname, '../preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  win.webContents.on('console-message', details => { if (details.level === 'error') errors.push(details.message); });
  win.webContents.on('render-process-gone', (_, details) => errors.push('renderer gone: ' + details.reason));
  win.webContents.debugger.attach('1.3');
  await bounded(win.loadFile(path.join(__dirname, '../renderer/index.html')), 'production page');
  await bounded(win.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] }), 'ordinary motion');
  await run('(' + installAudit.toString() + ')()');
  let main = task('main', 'reading');
  await run(`crowdAudit.begin('actual natural door entry',${JSON.stringify([main.id])},[])`);
  await beginWalk(main);
  const observation = run('window.naturalWalk');
  for (let i = 0; i < 7; i++) { await wait(80); send([{ ...main, title: 'observed metadata ' + i, lastEventAt: Date.now() }]); }
  const entry = await observation; traces.push({ label: 'main door entry', ...entry }); assess(entry, 'main door entry', true);
  const audit = await run('crowdAudit.finish()'); assert.deepEqual(audit.violations, []); checks.push(audit);
  await setLowPower(true);
  main = { ...main, activity: 'coding', lastEventAt: Date.now() };
  await beginWalk(main);
  const lowPower = await run('window.naturalWalk'); traces.push({ label: 'lowPower physical walk', ...lowPower }); assess(lowPower, 'lowPower physical walk', false);
  assert.equal(lowPower.loopObserved, false, 'low power never starts the atlas');
  assert.equal(await run(`${selector(main.id)}.dataset.locomotion===undefined`), true, 'lowPower pauses the decorative stride without teleporting the body');
  await setLowPower(false);
  await beginWalk({ ...main, activity: 'building', lastEventAt: Date.now() });
  const rightward = await run('window.naturalWalk'); traces.push({ label: 'rightward workbench walk', ...rightward }); assess(rightward, 'rightward workbench walk', true);
  for (const facing of ['left', 'right']) {
    const cells = new Set([...entry.rows, ...rightward.rows].filter(row => row.facing === facing).map(row => row.cel));
    assert.equal(cells.size, CLIPS.walk.frames, 'every ' + facing + ' cel is presented during real travel');
    checks.push({ facing, cells: cells.size });
  }
  assert.deepEqual(errors, []); console.log(JSON.stringify({ ok: true, scope: 'natural-body-time-and-distance-stride', checks, errors }));
}).catch(error => { console.error(error); process.exitCode = 1; }).finally(() => {
  const directory = process.env.MINI_OFFICE_NATURAL_PREVIEW_DIR;
  if (directory) { fs.mkdirSync(directory, { recursive: true }); fs.writeFileSync(path.join(directory, 'traces.json'), JSON.stringify({ checks, errors, traces }, null, 2)); }
  clearTimeout(guard); win?.destroy(); fs.rmSync(profile, { recursive: true, force: true }); app.exit(process.exitCode || 0);
});
