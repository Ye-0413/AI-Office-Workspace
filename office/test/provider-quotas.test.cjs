'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createProviderQuotas}=require('../lib/provider-quotas.cjs');
const stamp=Date.parse('2026-12-12T10:00:00Z');
const none={available:false,observedAt:null,windows:[],reason:'missing'};
const local=()=>({cursor:none,antigravity:none});
const agy={status:'SUCCESS',command:{name:'usage',data:{groups:[{buckets:[
  {id:'gemini-5h',remaining_fraction:.87,reset_in_seconds:45},
  {id:'3p-weekly',remaining_fraction:.24}
]}]}}};
function cursor(time=stamp) {
  return JSON.stringify([{provider:'cursor',account:'never cross IPC',usage:{updatedAt:new Date(time).toISOString(),primary:{usedPercent:42}}}]);
}
test('heartbeats read only passive quota snapshots and expire the in-memory copy',()=>{
  let time=stamp,reads=0;
  const model=createProviderQuotas({now:()=>time,read:()=>{reads++;return local();},request:()=>assert.fail()});
  for(let i=0;i<35;i++)assert.equal(model.snapshot().cursor.available,false);
  assert.equal(reads,1);time+=10000;model.snapshot();assert.equal(reads,2);
});
test('explicit fixed commands coalesce, preserve each measurement and expose only quota fields',async()=>{
  let time=stamp;
  const observed=[];
  const model=createProviderQuotas({now:()=>time,read:local,request:async args=>{
    observed.push(args);
    return args[0]==='agy'?JSON.stringify(agy):cursor();
  }});
  await assert.rejects(model.refresh('__proto__'),/Unknown/);
  await assert.rejects(model.refresh(['cursor']),/Unknown/);
  await Promise.all([model.refresh('cursor'),model.refresh('cursor'),model.refresh('antigravity')]);
  assert.deepEqual(observed,[['codexbar',['usage','--provider','cursor','--json','--json-only']],['agy',['usage','--json']]]);
  assert.equal((await model.refresh('cursor')).reason,'cooldown');
  const view=model.snapshot();
  assert.equal(view.cursor.windows[0].usedPercent,42);
  assert.deepEqual(view.antigravity.windows.map(w=>w.usedPercent),[13,76]);
  assert.doesNotMatch(JSON.stringify(view),/never cross IPC/);
  time+=45000;assert.ok(model.snapshot().antigravity.stale);assert.ok(!model.snapshot().cursor.stale);
});
test('failed refresh never substitutes a zero, leaks output, or advances observation time',async()=>{
  let time=stamp,result=cursor();
  const model=createProviderQuotas({now:()=>time,read:local,request:async()=>{if(result instanceof Error)throw result;return result;}});
  assert.ok((await model.refresh('cursor')).ok);
  for(result of [new Error('private'),null,cursor(stamp-20000),'{bad']){
    time+=20000;
    const response=await model.refresh('cursor');
    assert.doesNotMatch(JSON.stringify(response),/private/);
    assert.equal(model.snapshot().cursor.observedAt,stamp);
  }
  time+=300000;assert.ok(model.snapshot().cursor.stale);
});
