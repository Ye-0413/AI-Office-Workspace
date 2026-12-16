'use strict';
// Run via Electron with an optional absolute app.asar path. Everything from
// the native session reader to the particle draw call uses the same build.
const { app, BrowserWindow, ipcMain } = require('electron');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const root = process.argv[2] || path.resolve(__dirname, '..');
const { createSessionStore } = require(path.join(root, 'lib/session-store.cjs'));
const { createAdditionalSessionMonitor } = require(path.join(root, 'lib/additional-session-monitor.cjs'));
const settings = { ...require(path.join(root, 'lib/settings.cjs')).DEFAULTS, idleVisitor: false };
const homeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'office-antigravity-'));
app.setPath('userData', homeDir);
app.dock?.hide();
const errors = [], databases = [];
const live = createSessionStore();
const monitor = createAdditionalSessionMonitor({
  homeDir, env: {}, store: { cursor() {}, commit() { return true; } }, onEvent: event => live.ingest(event)
});
const snapshot = () => ({ mode: 'live', now: Date.now(), sessions: live.snapshot(), connections: [] });
const main = '10000000-0000-4000-8000-000000000001', child = '10000000-0000-4000-8000-000000000002';
let win;
function source(folder) {
  const dir = path.join(homeDir, '.gemini', folder);
  fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, 'conversation_summaries.db'));
  databases.push(db);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE conversation_summaries (
    conversation_id TEXT PRIMARY KEY, parent_conversation_id TEXT, status TEXT,
    last_modified_time TEXT, last_user_input_time TEXT, step_count INTEGER,
    not_fully_idle INTEGER, killed INTEGER, source TEXT)`);
  return db.prepare('INSERT INTO conversation_summaries VALUES(?,?,?,?,?,?,?,?,?)');
}
function scan() {
  monitor.scan();
  win.webContents.send('office:snapshot', snapshot());
}
async function rendered(expr) {
  const end = Date.now() + 8000;
  while (Date.now() < end) {
    assert.deepEqual(errors, []);
    if (await win.webContents.executeJavaScript(expr)) return;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  const frame = await win.webContents.executeJavaScript(`({
    layers: window.layers, names: [...document.querySelectorAll('#j-stage .j-name')].map(node => node.textContent)
  })`);
  throw Error('Expected Jarvis frame: ' + expr + ', got ' + JSON.stringify(frame));
}
const guard = setTimeout(() => app.exit(2), 30000);
app.whenReady().then(async () => {
  const cli = source('antigravity-cli'), desktop = source('antigravity');
  monitor.scan();
  for (const [name, handler] of Object.entries({ snapshot, settings: () => settings, displays: () => [], progression: () => null }))
    ipcMain.handle('office:' + name, handler);
  ipcMain.on('office:renderer-error', (_, error) => errors.push(error));
  win = new BrowserWindow({ show: false, focusable: false, width: 800, height: 450, useContentSize: true,
    webPreferences: { preload: path.join(root, 'preload.cjs'), sandbox: true, contextIsolation: true, backgroundThrottling: false } });
  await win.loadURL('about:blank');
  const debug = win.webContents.debugger;
  debug.attach('1.3');
  await debug.sendCommand('Page.enable');
  await debug.sendCommand('Page.addScriptToEvaluateOnNewDocument', { source: `
    let particles;
    Object.defineProperty(window, 'OfficeJarvisParticles', {
      get: () => particles,
      set(api) { particles = { create(...args) {
        const engine = api.create(...args);
        return { ...engine, draw(bodies, ...rest) {
          engine.draw(bodies, ...rest);
          window.layers = bodies.filter(b => b.opacity > .5).map(b => b.child || b.id);
        }};
      }}; }
    });
  ` });
  await win.loadFile(path.join(root, 'renderer/index.html'));
  const idle = 'window.layers?.length===1 && layers[0]===null && document.querySelector("#j-stage .j-name")?.textContent==="Jarvis"';
  await rendered(idle);
  const timestamp = () => new Date().toISOString().replace('T', ' ').replace('Z', '+00:00');
  const started = timestamp();
  for (const id of [main, child])
    cli.run(id, id === child ? main : '', 'CASCADE_RUN_STATUS_RUNNING', started, started, 1, 1, 0, '');
  scan();
  assert.equal(live.snapshot().length, 2, 'Antigravity must reach the session store without hooks');
  await rendered(`layers.length===2 && layers[0]==="antigravity-cli:${main}" && layers[1]==="antigravity-cli:${child}"
    && document.querySelectorAll('#j-stage .j-body').length===1
    && document.querySelector('#j-stage .j-body').dataset.kind==='think'
    && Number(getComputedStyle(document.querySelector('#j-stage .j-body')).opacity)>.5
    && document.querySelector('#j-stage .j-name').textContent.includes('Antigravity')`);
  // The desktop index can advance while the owner is still running.
  for (const id of [child, main])
    desktop.run(id, id === child ? main : '', 'CASCADE_RUN_STATUS_IDLE', timestamp(), started, 2, 0, 0, 'CORTEX_TRAJECTORY_SOURCE_CLI');
  scan();
  assert.equal(live.snapshot().filter(s => s.status === 'active').length, 2, 'the desktop index must not stop CLI agents');
  await new Promise(resolve => setTimeout(resolve, 350));
  await rendered(`layers.length===2 && layers[0]==="antigravity-cli:${main}" && layers[1]==="antigravity-cli:${child}"`);
  // The owner can end a turn without advancing last_modified_time or step_count.
  databases[0].exec("UPDATE conversation_summaries SET status='CASCADE_RUN_STATUS_IDLE', not_fully_idle=0");
  scan();
  await rendered(idle);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ ok: true, scope: 'antigravity', main: 1, helpers: 1, returnedToIdle: true }));
}).catch(error => { console.error(error); process.exitCode = 1; }).finally(() => {
  clearTimeout(guard);
  monitor.stop();
  for (const db of databases) db.close();
  win?.destroy();
  fs.rmSync(homeDir, { recursive: true, force: true });
  app.exit(process.exitCode || 0);
});
