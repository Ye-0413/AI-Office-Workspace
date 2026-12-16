'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createCursorPlanReader, planReport } = require('../lib/cursor-plan.cjs');
const { createProviderQuotas } = require('../lib/provider-quotas.cjs');
const stamp = Date.parse('2026-12-17T03:00:00Z');
const end = stamp + 86400000;
const usage = {
  billingCycleStart: String(end - 31 * 86400000), billingCycleEnd: String(end),
  planUsage: { totalPercentUsed: .8, autoPercentUsed: 10.25, apiPercentUsed: 0 },
  email: 'PRIVATE_EMAIL', other: 'PRIVATE_RESPONSE'
};
const missing = {available:false,observedAt:null,windows:[]};

test('Cursor plan uses only the two fixed dashboard requests and publishes percentages and reset times',async()=>{
  const calls=[];
  const read=createCursorPlanReader({now:()=>stamp,login:async()=>'PRIVATE_SIGNIN',request:async(url,opts)=>{
    calls.push(url);assert.equal(opts.method,'POST');assert.equal(opts.redirect,'error');
    assert.equal(opts.headers.Authorization,'Bearer PRIVATE_SIGNIN');assert.equal(opts.body,'{}');
    return Response.json(url.endsWith('GetPlanInfo')?{isMerged:false}:usage);
  }});
  const report=await read();
  assert.equal(report.source,'cursor-cli');
  assert.equal(report.observedAt,stamp);
  assert.deepEqual(calls.sort(),['GetCurrentPeriodUsage','GetPlanInfo'].map(m=>'https://api2.cursor.sh/aiserver.v1.DashboardService/'+m));
  assert.deepEqual(report.windows.map(w=>[w.label,w.usedPercent,w.resetAt,w.windowMinutes]),
    [['Total',.8,end,44640],['Auto',10.25,end,44640],['API',0,end,44640]]);
  assert.doesNotMatch(JSON.stringify(report),/PRIVATE|Bearer|email/);
});

test('a combined plan shows a single total, no invented pools and no expired periods',()=>{
  assert.deepEqual(planReport(usage,{isMerged:true},stamp).windows.map(w=>w.label),['Total']);
  assert.equal(planReport(usage,{},end),null);
  assert.equal(planReport({},null,stamp),null);
  assert.equal(planReport({planUsage:{totalPercentUsed:'11',autoPercentUsed:-1}},null,stamp),null);
  assert.equal(planReport({planUsage:{totalPercentUsed:103}},null,stamp).windows[0].usedPercent,100);
  assert.equal(planReport({planUsage:{apiPercentUsed:30}},{isMerged:true},stamp),null);
});

test('denied sign-in backs off, malformed responses and network failures do not leak private data',async()=>{
  let reads=0,time=stamp;
  const denied=createCursorPlanReader({now:()=>time,login:async()=>{reads++;throw Error('PRIVATE');},request:()=>assert.fail()});
  assert.equal(await denied(),null);time+=30000;assert.equal(await denied(),null);assert.equal(reads,1);
  time+=300000;assert.equal(await denied(),null);assert.equal(reads,2);
  for(const response of [()=>Response.json({},{status:403}),()=>new Response('x'.repeat(270000)),()=>new Response('invalid'),()=>{throw Error('PRIVATE');}]){
    const read=createCursorPlanReader({login:async()=>'PRIVATE',request:response});
    assert.equal(await read(),null);
  }
  const read=createCursorPlanReader({now:()=>stamp,login:async()=>'PRIVATE',request:async url=>{
    if(url.endsWith('GetPlanInfo')) throw Error('plan unavailable');
    return Response.json(usage);
  }});
  assert.equal((await read()).windows.length,3);
});

test('manual and scheduled reads share the CLI request, then fall back without replacing data with zero',async()=>{
  let time=stamp,reads=0,backups=0;
  const model=createProviderQuotas({now:()=>time,read:()=>({cursor:missing,antigravity:missing}),
    readCursorPlan:async()=>++reads===1?planReport(usage,{},stamp):null,
    request:async([cmd])=>{
      assert.equal(cmd,'codexbar');
      if(++backups>1) throw Error('private');
      return [{provider:'cursor',usage:{primary:{usedPercent:21},updatedAt:new Date(time).toISOString()}}];
    }});
  await Promise.all([model.refresh('cursor'),model.refresh('cursor')]);
  assert.equal(reads,1);assert.equal(backups,0);assert.equal(model.snapshot().cursor.source,'cursor-cli');
  time+=30000;assert.ok((await model.refresh('cursor')).ok);
  assert.equal(model.snapshot().cursor.source,'codexbar-cli');
  assert.equal(model.snapshot().cursor.windows[0].usedPercent,21);
  const last=model.snapshot().cursor;
  time+=30000;assert.equal((await model.refresh('cursor')).ok,false);
  assert.deepEqual(model.snapshot().cursor,last);
});
