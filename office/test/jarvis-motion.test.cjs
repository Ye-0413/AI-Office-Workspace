'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {sample,work,kinds}=require('../lib/jarvis-motion.js');
const {fingerprint}=require('../lib/jarvis-layout.js');
for(const helper of [false,true]) {
  test((helper?'helper':'main')+' motion uses distinct geometry throughout half an hour of uninterrupted work',()=>{
    for(let id=0;id<32;id++) {
      const seed=fingerprint('session-'+id)*Math.PI*2;
      const seen=new Set(), state={};
      for(let t=0;t<=1800;t+=.5){
        const {section,from,to,blend,amplitude}=sample(t,seed,helper,state);
        assert.ok(blend>=0&&blend<=1&&amplitude>=0&&amplitude<=1);
        assert.notEqual(from[0],to[0]);
        if(section===seen.size){
          // Ignore phase and elapsed time. Each entry is only a geometric
          // profile, a winding number, an axial inclination and a twist.
          const key=JSON.stringify(from);
          assert.ok(!seen.has(key));seen.add(key);
        }
        assert.equal(section,seen.size-1);
      }
      assert.ok(seen.size>=(helper?199:152));
    }
  });
  test((helper?'helper':'main')+' profiles join continuously and can seek without dropped-frame drift',()=>{
    const seed=4.278, state={};
    let prev=sample(0,seed,helper);
    for(let t=.01;t<500;t+=.01){
      const next=sample(t,seed,helper,state);
      if(next.section!==prev.section){
        assert.deepEqual(next.from,prev.to);
        assert.ok(prev.blend>.9999&&next.blend===0);
        assert.deepEqual(next,sample(t,seed,helper));
      }
      prev={...next};
    }
    assert.deepEqual(sample(0,seed,helper,state),sample(0,seed,helper));
  });
}
test('a returning identity enters at the current phase without replaying its first sculpture',()=>{
  const initial=sample(0,.71);
  const returning=sample(0,.71,false,{},774);
  assert.equal(returning.amplitude,0);
  assert.notDeepEqual(returning.from,initial.from);
  assert.deepEqual(returning.from,sample(774,.71).from);
});

test('rapid tool switches carry shape, velocity, and colour at different refresh rates',()=>{
  function play(hz){
    const state=work(1,'code');
    for(const [form,kind] of [[2,'read'],[1,'code'],[6,'test'],[3,'run'],[1,'code']]){
      const before=[...state.shape,...state.velocity,...state.pigment,...state.focus];
      state.update(form,kind,0,false);
      assert.deepEqual([...state.shape,...state.velocity,...state.pigment,...state.focus],before);
      for(let i=0;i<hz/5;i++){
        state.update(form,kind,1/hz,false);
        for(const weights of [state.shape,state.pigment]){
          assert.ok(weights.every(n=>n>=0&&n<=1));
          assert.ok(Math.abs(weights.reduce((a,b)=>a+b,0)-1)<.00001);
        }
      }
      assert.ok(state.velocity.some(n=>Math.abs(n)>.1));
    }
    return [...state.shape,...state.velocity,...state.pigment,...state.focus];
  }
  const reference=play(60);
  for(const hz of [30,50,120])play(hz).forEach((v,i)=>assert.ok(Math.abs(v-reference[i])<.00001));
});
test('urgent signals keep the current outline and reduced motion settles immediately',()=>{
  const state=work(8,'code');
  state.update(9,'read',.21,false);
  const before=state.shape.slice();
  for(const signal of ['wait','error','stale']){
    state.update(9,signal,.2,false);
    assert.deepEqual(state.shape,before);
    assert.equal(state.pigment[kinds.indexOf(signal)],1);
  }
  state.update(7,'think',0,true);
  assert.equal(state.shape[7],1);
  assert.ok(state.velocity.every(n=>n===0));
  assert.equal(state.focus[0],0);
  assert.equal(state.pigment[kinds.indexOf('think')],1);
});
