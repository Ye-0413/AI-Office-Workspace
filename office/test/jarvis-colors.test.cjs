'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {create} = require('../lib/jarvis-colors.js');
const kinds = ['code','build','read','search','think','run','test'];
function seeded(seed) {
  return () => (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
}
const session = (id,kind='code',children=[]) => ({id,kind,children});

test('Jarvis has a fixed resting colour and each task family offers eight distinct shader colours',()=>{
  const random=seeded(111);
  const bases=new Set();
  for (const kind of kinds) {
    const colors=create(random), ids=new Set();
    const rest=colors.get(null);
    assert.deepEqual(rest,{id:'jarvis',base:[.055,.26,.93],light:[.84,.96,1],edge:[.0667,.6968,.9144]});
    for (let i=0;i<150;i++) {
      colors.assign([session(i,kind)]);
      const c=colors.get(i);
      assert.ok(c.id.startsWith(kind+'-'));
      ids.add(c.id);
      bases.add(c.base.join(','));
      for (const channel of [c.base,c.light,c.edge]) {
        assert.equal(channel.length,3);
        assert.ok(channel.every(n=>n>=0&&n<=1));
      }
    }
    assert.equal(ids.size,8);
    colors.assign([]);
    assert.equal(colors.get(null),rest);
  }
  assert.equal(bases.size,56);
});

test('identity keeps its colour through tool and provider changes, alerts, reordering and a missing parent',()=>{
  let draws=0;
  const colors=create(()=>{draws++;return .5;});
  const initial=[session('a','code',[session('child','run')]),session('b','think')];
  colors.assign(initial);
  const ids=['a','child','b'], expected=ids.map(colors.get);
  const firstDraws=draws;
  for (const kind of ['read','test','wait','error','stale','idle','code']) {
    colors.assign([session('b',kind),{...session('a',kind,[session('child',kind)]),provider:'other'}]);
    ids.forEach((id,i)=>assert.equal(colors.get(id),expected[i]));
  }
  colors.assign([]);
  colors.assign([session('child','build')]);
  colors.assign(initial);
  ids.forEach((id,i)=>assert.equal(colors.get(id),expected[i]));
  assert.equal(draws,firstDraws);
});

test('concurrent copies are visually separated and a whole palette is used before repeating',()=>{
  const tone=c=>c.base.map((v,i)=>.6*v+.22*c.edge[i]+.18*c.light[i]);
  for (const kind of kinds) {
    for (let seed=0;seed<32;seed++) {
      const colors=create(seeded(seed));
      const tasks=Array.from({length:56},(_,i)=>session(i,kind));
      colors.assign(tasks);
      assert.equal(new Set(tasks.map(s=>colors.get(s.id).id)).size,56);
      const a=tone(colors.get(0)), b=tone(colors.get(1));
      assert.ok(Math.hypot(...a.map((v,i)=>v-b[i]))>.19);
    }
  }
});

test('main bodies take precedence over new helpers and active IDs never age out',()=>{
  const colors=create(()=>.1);
  const many=Array.from({length:560},(_,i)=>session(i,'read'));
  colors.assign([session('a','code',many),session('b','read')]);
  const root=colors.get('a'), b=colors.get('b'), child=colors.get(1);
  assert.ok(b.id.startsWith('read-'));
  assert.notEqual(child.id,b.id);
  for (let i=0;i<600;i++) {
    colors.assign([session('a','test',[session(1,'think')]),session('other'+i)]);
  }
  assert.equal(colors.get('a'),root);
  assert.equal(colors.get(1),child);
  assert.equal(colors.get('b'),colors.get(null));
});

test('a new body does not borrow a returning session’s fading colour',()=>{
  const colors=create(()=>.5);
  colors.assign([session('a'),session('b')]);
  const original=colors.get('b');
  colors.assign([session('a'),session('c')]);
  colors.assign([session('a'),session('c'),session('b')]);
  assert.equal(colors.get('b'),original);
  assert.notEqual(colors.get('c'),original);
});
