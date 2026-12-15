'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Scene = require('../lib/scene-model.js');
const Jarvis = require('../lib/jarvis-state.js');
const { getAllProviders } = require('../lib/provider-labels.js');
const { createSessionStore } = require('../lib/session-store.cjs');

const task = (activity, patch = {}) => ({ id: 'codex:a', provider: 'codex', status: 'active', activity, ...patch });

test('Jarvis distinguishes each work form and retains bilingual evidence when silhouettes coincide', () => {
  const expected = {
    planning: 'think', designing: 'think', coding: 'code', reading: 'read', searching: 'search',
    testing: 'test', running: 'run', building: 'build', 'waiting-tool': 'run', 'waiting-user': 'wait',
    error: 'error', idle: 'idle', unknown: 'idle'
  };
  const labels = { zh: new Set(), en: new Set() };
  for (const [activity, kind] of Object.entries(expected)) {
    const zh = Jarvis.describe(task(activity)), en = Jarvis.describe(task(activity), 'en');
    assert.equal(zh.kind, kind);
    assert.deepEqual({ ...zh, label: en.label }, en);
    assert.match(zh.label, /\p{Script=Han}/u);
    assert.match(en.label, /[a-z]/i);
    assert.ok(zh.speed > 0 && zh.speed <= 1.24);
    assert.ok(['ice', 'mint', 'violet', 'amber', 'coral', 'dim'].includes(zh.tint));
    labels.zh.add(zh.label); labels.en.add(en.label);
  }
  for (const set of Object.values(labels)) assert.equal(set.size, Object.keys(expected).length);
  assert.equal(Jarvis.describe(task('new-activity')).label, '观察中');
  assert.equal(Jarvis.describe(task('toString')).label, '观察中');
  assert.equal(Jarvis.describe(task(null, { status: 'idle' })).label, '待机');
});

test('a parallel successful call cannot clear a live request for input or a later signal loss', () => {
  let now = 1000;
  const store = createSessionStore({ now: () => now, staleMs: 100 });
  function ingest(event, patch = {}) {
    now++;
    assert.equal(store.ingest({ provider: 'codex', sessionId: 'one', eventId: 'e' + now,
      at: now, turnId: 't', event, activity: 'planning', evidence: { source: 'hook', rawEvent: event }, ...patch }), true);
  }
  ingest('turn-start');
  ingest('tool-start', { toolCallId: 'test', activity: 'testing' });
  ingest('waiting-user', { toolCallId: 'input', toolName: 'request_user_input' });
  ingest('tool-end', { toolCallId: 'test', outcome: 'success' });
  const [waiting] = Jarvis.visible(store.snapshot());
  assert.equal(waiting.kind, 'wait');
  assert.equal(waiting.tint, 'amber');
  assert.ok(waiting.priority > Jarvis.describe(task('testing')).priority);
  now += 101;
  const [stale] = Jarvis.visible(store.snapshot());
  assert.equal(stale.kind, 'stale');
  assert.equal(stale.speed, 0);
  assert.equal(stale.id, waiting.id);
});

test('alerts and approval evidence override generic work without exposing source descriptions', () => {
  const data = { attention: true, activeTools: 2, evidence: { rawEvent: 'PermissionRequest' } };
  const approval = Jarvis.describe(task('coding', data), 'en');
  assert.equal(approval.label, 'Needs approval');
  const error = Jarvis.describe(task('error', data));
  assert.equal(error.kind, 'error');
  assert.equal(error.tint, 'coral');
  assert.ok(error.priority > approval.priority);
  assert.equal(Jarvis.describe(task('error', { ...data, disconnected: true })).kind, 'stale');
  const original = Object.freeze(task('coding', { title: 'PRIVATE', summary: 'PRIVATE', events: [{ outcome: 'success' }],
    projectPath: 'PRIVATE', toolName: 'PRIVATE', turnId: 'PRIVATE', lastEventAt: 999999 }));
  assert.deepEqual(Jarvis.describe(original), Jarvis.describe(task('coding')));
  assert.deepEqual(Object.keys(Jarvis.describe(original)).sort(), ['id', 'kind', 'label', 'parentId', 'priority', 'provider', 'speed', 'tint']);
});

test('Jarvis retains every open identity, an absent immediate parent and the original input order', () => {
  const sessions = [
    task('idle', { status: 'idle' }),
    task('reading', { id: 'codex:a:b', parentId: 'codex:a', closed: true }),
    task('coding', { id: 'codex:a:c', parentId: 'codex:a:b' }),
    task('planning', { id: 'codex:other', status: 'closed' }),
    task('unknown', { id: 'codex:last', status: 'stale' })
  ].map(Object.freeze);
  const before = JSON.stringify(sessions);
  assert.deepEqual(Jarvis.visible(Object.freeze(sessions)).map(s => [s.id, s.parentId]), [
    ['codex:a', null], ['codex:a:c', 'codex:a:b'], ['codex:last', null]
  ]);
  assert.equal(JSON.stringify(sessions), before);
  assert.deepEqual(Jarvis.visible([{}, null, { id: '' }, { sessionId: 'unqualified' }]), []);
  assert.deepEqual(Jarvis.visible(null), []);
});

test('the renderer and Node use the same provider catalog and return the same form for all providers', () => {
  const context = vm.createContext({ OfficeScene: Scene });
  vm.runInContext(fs.readFileSync(require.resolve('../lib/jarvis-state.js'), 'utf8'), context);
  const sessions = getAllProviders().map(({ id }) => task('planning', { id: id + ':one', provider: id }));
  const browser = context.OfficeJarvisState.visible(sessions, 'en');
  assert.deepEqual(JSON.parse(JSON.stringify(browser)), Jarvis.visible(sessions, 'en'));
  for (const [i, state] of browser.entries()) {
    assert.equal(state.provider, Scene.providerName(sessions[i].provider).replace(/ \(experimental\)$/, ''));
  }
});

test('Jarvis groups descendants under their observed root without losing nested parent links or changing its activity', () => {
  const items = Jarvis.visible([
    task('waiting-user', { id: 'a:child:wait', parentId: 'a:child' }),
    task('coding', { id: 'b' }),
    task('idle', { id: 'a', status: 'idle' }),
    task('planning', { id: 'a:child', parentId: 'a' }),
    task('error', { id: 'a:child:error', parentId: 'a:child' }),
    task('reading', { id: 'b:child', parentId: 'b' })
  ]).map(Object.freeze);
  const { mains, orphaned } = Jarvis.families(Object.freeze(items));
  assert.deepEqual(orphaned, []);
  assert.deepEqual(mains.map(m => m.id), ['b', 'a']);
  const [b, a] = mains;
  assert.deepEqual(b.children, [items[5]]);
  assert.equal(b.alert, null);
  assert.deepEqual(a.children.map(s => [s.id, s.parentId]), [
    ['a:child:wait', 'a:child'], ['a:child', 'a'], ['a:child:error', 'a:child']
  ]);
  assert.equal(a.alert.id, 'a:child:error');
  assert.equal(a.priority, items[4].priority);
  assert.equal(a.kind, 'idle');
  assert.equal(a.label, items[2].label);
  assert.equal(items[2].priority, 10);
  const withoutError = Jarvis.families(items.filter(item => item.id !== 'a:child:error'));
  assert.equal(withoutError.mains[1].alert.id, 'a:child:wait');
  const recovered = Jarvis.families([items[2], items[3]]).mains[0];
  assert.equal(recovered.alert, null);
  assert.equal(recovered.priority, items[3].priority);
  assert.equal(Jarvis.families([items[2]]).mains[0].priority, items[2].priority);
});

test('a parent alert takes precedence over equal or lower priority children', () => {
  const items = Jarvis.visible([
    task('error', { id: 'main' }),
    task('waiting-user', { id: 'wait', parentId: 'main' }),
    task('error', { id: 'error', parentId: 'main' })
  ]);
  const [main] = Jarvis.families(items).mains;
  assert.equal(main.kind, 'error');
  assert.equal(main.alert, null);
  assert.equal(main.priority, items[0].priority);
  assert.equal(main.children.length, 2);
});

test('missing roots, closed ancestors, cycles and self-links never create a fictional Jarvis body', () => {
  const items = Jarvis.visible([
    task('idle', { id: 'gone', closed: true }),
    task('reading', { id: 'child', parentId: 'gone' }),
    task('error', { id: 'nested', parentId: 'child' }),
    task('planning', { id: 'self', parentId: 'self' }),
    task('coding', { id: 'a', parentId: 'b' }),
    task('coding', { id: 'b', parentId: 'a' }),
    task('waiting-user', { id: 'branch', parentId: 'b' })
  ]);
  assert.deepEqual(Jarvis.families(items), { mains: [], orphaned: items });
  const root = Jarvis.describe(task('planning', { id: 'gone' }));
  const { mains, orphaned } = Jarvis.families([...items, root]);
  assert.deepEqual(mains.map(s => s.id), ['gone']);
  assert.deepEqual(mains[0].children, items.slice(0, 2));
  assert.equal(mains[0].alert.id, 'nested');
  assert.deepEqual(orphaned, items.slice(2));
  assert.deepEqual(Jarvis.families([]), { mains: [], orphaned: [] });
});

test('provider ordinals survive reordered snapshots, new arrivals, a lone survivor and a provider correction', () => {
  const names = Jarvis.createIdentities();
  const [a, b, c, other] = Jarvis.visible([
    task('planning', { id: 'a' }), task('reading', { id: 'b' }),
    task('coding', { id: 'c' }), task('coding', { id: 'other', provider: 'claude-code' })
  ]);
  names.update([a, b, other]);
  assert.deepEqual(names.label('a'), { provider: 'Codex', ordinal: '01' });
  assert.deepEqual(names.label('b'), { provider: 'Codex', ordinal: '02' });
  assert.deepEqual(names.label('other'), { provider: 'Claude Code', ordinal: '' });
  names.update([other, b, a]);
  assert.equal(names.label('b').ordinal, '02');
  names.update([other, b]);
  assert.equal(names.label('a'), undefined);
  assert.equal(names.label('b').ordinal, '');
  names.update([c, b, other]);
  assert.equal(names.label('b').ordinal, '02');
  assert.equal(names.label('c').ordinal, '01');
  names.update([{ ...c, provider: other.provider }, other, b]);
  assert.deepEqual(names.label('c'), { provider: 'Claude Code', ordinal: '02' });
  assert.equal(names.label('other').ordinal, '01');
  assert.equal(names.label('b').ordinal, '');
  names.update([]);
  assert.equal(names.label('b'), undefined);
  names.update([b, a]);
  assert.equal(names.label('b').ordinal, '01');
});

test('each manual Jarvis palette overrides the daily cycle and automatic mode tracks every Hong Kong phase', () => {
  const phases = { dawn: 'ember', morning: 'ink', afternoon: 'ink', sunset: 'ember', night: 'ice' };
  for (const [phase, expected] of Object.entries(phases)) {
    assert.equal(Jarvis.paletteFor('auto', phase), expected);
    assert.equal(Jarvis.paletteFor(undefined, phase), expected);
    for (const palette of ['ice', 'ink', 'ember']) assert.equal(Jarvis.paletteFor(palette, phase), palette);
  }
});

test('bilingual work phrases cycle within their own activity and leave waiting, uncertain and inactive states alone', () => {
  const periods = { coding: 4, designing: 4, planning: 5, searching: 3, reading: 3, testing: 3, running: 4, building: 4 };
  for (const [activity, period] of Object.entries(periods)) {
    for (const lang of ['zh', 'en']) {
      const sequence = Array.from({ length: period }, (_, i) => Jarvis.phrase(activity, i, lang));
      assert.equal(new Set(sequence).size, period);
      for (const [i, word] of sequence.entries()) {
        assert.match(word, lang === 'zh' ? /\p{Script=Han}/u : /^[a-z]+$/i);
        assert.equal(Jarvis.phrase(activity, period * 20 + i, lang), word);
      }
    }
  }
  // The renderer maps these bilingual phrase pairs to distinct silhouettes.
  for (const [activity, index, zh, en] of [
    ['designing', 0, '构建蓝图中', 'Architecting'],
    ['designing', 3, '编舞中', 'Choreographing'],
    ['building', 0, '凝聚中', 'Coalescing']
  ]) {
    assert.equal(Jarvis.phrase(activity, index, 'zh'), zh);
    assert.equal(Jarvis.phrase(activity, index, 'en'), en);
  }
  for (const activity of ['waiting-user', 'waiting-tool', 'error', 'stale', 'idle', 'unknown', 'toString', undefined]) {
    assert.equal(Jarvis.phrase(activity, 1, 'zh'), '');
    assert.equal(Jarvis.phrase(activity, 1, 'en'), '');
  }
});

test('completed turns reunite while retaining real parent links through idle ancestors',()=>{
  const root=task('idle',{id:'main',status:'idle'});
  const mid=task('idle',{id:'split',parentId:'main',status:'idle'});
  const leaf=task('searching',{id:'nested',parentId:'split'});
  const project=(...present)=>Jarvis.projection(present,{present,standby:['main']},'en');
  assert.deepEqual(project(root,mid),{mains:[],children:0,attention:0});
  const open=project(root,mid,leaf);
  assert.equal(open.children,1);
  assert.equal(open.mains[0].id,'main');
  assert.equal(open.mains[0].children[0].id,'nested');
  assert.equal(open.mains[0].children[0].parentId,'split');
  assert.equal(project(root,{...mid,activity:'waiting-user',attention:true}).attention,1);
  assert.deepEqual(Jarvis.projection([root,mid,leaf],{present:[]},'en').mains,[]);
});
