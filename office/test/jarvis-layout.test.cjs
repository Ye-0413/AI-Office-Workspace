'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {layout,arrange}=require('../lib/jarvis-layout.js');
test('one empty form, no central body, no extra forms on non-empty pages',()=>{
  for(const [w,h] of [[800,341],[960,429],[1280,572],[1900,820],[880,850]]) {
    for(let n=0;n<=72;n++){
      const {slots,capacity}=layout(w,h,n);
      assert.equal(slots.length,Math.min(capacity,Math.max(n,1)));
      assert.ok(capacity>=14);assert.equal(new Set(slots.map(s=>s.r)).size,1);
      for(const [i,s] of slots.entries()){
        assert.ok(s.r>=23&&s.y-s.r>=0&&s.y+s.r+(n>6?39:50)<=h);
        assert.ok(s.x>s.r&&s.x+s.r<w);
        for(const b of slots.slice(i+1))assert.ok(Math.abs(b.x-s.x)>s.r*2||Math.abs(b.y-s.y)>s.r*2);
      }
    }
  }
});
test('an unchanged group keeps its order, pending items take precedence over overflow',()=>{
  const a={id:'original',priority:50},b={id:'child',parentId:a.id,priority:50},c={id:'new',priority:90};
  assert.deepEqual(arrange([a.id,b.id],[b,a,c],3),[a,b,c]);
  assert.deepEqual(arrange([a.id,b.id],[b,a,c],2),[a,c]);
  assert.deepEqual(arrange([c.id,b.id],[b],2),[b]);
});
