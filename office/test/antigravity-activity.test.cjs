'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { DatabaseSync } = require('node:sqlite');
const { createAdditionalSessionMonitor } = require('../lib/additional-session-monitor.cjs');
const { createSessionStore } = require('../lib/session-store.cjs');
const { createAttendance } = require('../lib/attendance-model.js');
const { mergeObservationHealth } = require('../lib/observation-health.cjs');
const Jarvis = require('../lib/jarvis-state.js');
const { normalizeEvent } = require('../lib/provider-events.cjs');

const provider = 'antigravity-cli', desktop = 'antigravity', acp = 'antigravity-acp';
const stamp = time => new Date(time).toISOString().replace('T',' ').replace('Z','438+00:00');
function fixture(t) {
  const homeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'office-ag-'));
  const root = name => path.join(homeDir, '.gemini', name);
  const handles = new Map(), events = [], writes = [];
  let clock = Date.parse('2026-12-16T06:49:08.123Z');
  const now = () => clock, live = createSessionStore({now}), attendance = createAttendance({now});
  const monitor = createAdditionalSessionMonitor({homeDir, env:{}, now, store:{cursor(){},commit(...args){writes.push(args);return true;}},
    onEvent(event){events.push(event);return live.ingest(event);}});
  t.after(()=>{monitor.stop();for(const db of handles.values())db.close();fs.rmSync(homeDir,{recursive:true,force:true});});
  function record(name, id, status, {time=clock, input=time, steps=1, parent='', killed=0, pending=0, source=''}={}) {
    if (!handles.has(name)) {
      fs.mkdirSync(root(name), {recursive:true});
      const db = new DatabaseSync(path.join(root(name),'conversation_summaries.db'));
      db.exec(`PRAGMA journal_mode=WAL;
        CREATE TABLE conversation_summaries(conversation_id TEXT PRIMARY KEY, status TEXT,
        last_modified_time datetime,last_user_input_time datetime,step_count INTEGER,
        parent_conversation_id TEXT,not_fully_idle NUMERIC,killed NUMERIC,
        title TEXT, preview TEXT, source TEXT)`);
      handles.set(name,db);
    }
    handles.get(name).prepare('INSERT OR REPLACE INTO conversation_summaries VALUES(?,?,?,?,?,?,?,?,?,?,?)')
      .run(id,'CASCADE_RUN_STATUS_'+status,stamp(time),stamp(input),steps,parent,pending,killed,'PRIVATE_TITLE','PRIVATE_PREVIEW',source);
  }
  function step(name,id,index,tool,args={}){
    const folder=path.join(root(name),'brain',id,'.system_generated','logs');
    fs.mkdirSync(folder,{recursive:true});
    fs.appendFileSync(path.join(folder,'transcript.jsonl'),JSON.stringify({step_index:index,status:'DONE',type:'PLANNER_RESPONSE',
      created_at:new Date(clock).toISOString(),content:'PRIVATE_MESSAGE',tool_calls:[{name:tool,args}]})+'\n');
  }
  function scan(){
    monitor.scan();
    const sessions=live.snapshot();
    return Jarvis.projection(sessions,attendance.update(sessions),'en');
  }
  return {now,monitor,live,scan,record,root,step,events,writes,tick(ms=1000){clock+=ms;}};
}

test('an already running Antigravity conversation reaches Jarvis without hooks and follows tools, children and completion',t=>{
  const f=fixture(t),input=f.now()-4000;
  f.record(provider,'main','RUNNING',{input,time:input,pending:1});
  assert.deepEqual(f.scan().mains.map(m=>[m.id,m.kind]),[['antigravity-cli:main','think']]);
  f.tick();f.step(provider,'main',1,'read_file',{Path:'PRIVATE_PATH'});
  f.record(provider,'main','BUSY',{input,steps:2});
  assert.equal(f.scan().mains[0].kind,'read');
  f.tick();f.step(provider,'main',2,'run_command',{CommandLine:'npm test'});
  f.record(provider,'main','RUNNING',{input,steps:3});
  f.record(acp,'helper','RUNNING',{parent:'main'});
  const cast=f.scan();
  assert.equal(cast.mains[0].kind,'test');assert.equal(cast.mains.length,1);assert.equal(cast.children,1);
  f.tick();f.record(provider,'main','IDLE',{input,steps:4});
  assert.equal(f.scan().children,1);
  f.tick();f.record(acp,'helper','IDLE',{steps:2});
  assert.equal(f.scan().mains.length,0);
  assert.doesNotMatch(JSON.stringify([f.events,f.live.snapshot(),f.monitor.status()]),/PRIVATE|npm test|transcript\.jsonl/);
  assert.deepEqual(f.writes,[]);
});

test('the latest native state wins without historical replay or duplicate events',t=>{
  const f=fixture(t),input=f.now()-9000;
  f.record(provider,'mirror','RUNNING',{time:input,input});
  f.record(desktop,'mirror','IDLE',{input,steps:2});
  f.record(acp,'old','RUNNING',{time:input-600000});
  f.record(desktop,'bad','UNSPECIFIED');f.record(provider,'future','BUSY',{time:f.now()+60000});
  f.record(provider,'../invalid','RUNNING');
  assert.equal(f.scan().mains.length,0);assert.equal(f.events.length,0);
  f.tick();const next=f.now();
  for(const root of [desktop,provider])f.record(root,'mirror','RUNNING',{input:next,steps:3});
  assert.equal(f.scan().mains.length,1);f.scan();
  assert.equal(f.events.length,1);
  f.tick();f.record(desktop,'mirror','IDLE',{input:next,steps:4});
  assert.equal(f.scan().mains.length,0);assert.equal(f.events.length,2);
  f.tick();f.record(provider,'mirror','RUNNING',{input:next,time:next+100,steps:3});
  assert.equal(f.scan().mains.length,0);assert.equal(f.events.length,2);
  const source=f.monitor.status().sources.find(s=>s.provider===provider);
  assert.equal(source.available,true);assert.equal(source.usage,false);assert.equal(source.activity,true);
  assert.equal(mergeObservationHealth({provider},{...f.monitor.status(),running:true}).watching,true);
});

test('a real stop outranks a lagging hook result and database mirrors, and a new input reopens only its own session',t=>{
  const f=fixture(t),input=f.now();
  function hook(name){
    return f.live.ingest(normalizeEvent(provider,{hookEventName:name,conversationId:'one',toolCall:{name:'edit_file',id:'x'}},{receivedAt:f.now()}));
  }
  assert.equal(hook('PreInvocation'),true);
  f.record(provider,'one','RUNNING',{input});f.scan();
  f.tick();assert.equal(hook('PostInvocation'),true);
  f.tick();f.record(provider,'one','RUNNING',{input,steps:2});
  assert.equal(hook('PostToolUse'),false);assert.equal(f.scan().mains.length,0);
  f.tick();f.record(provider,'one','RUNNING',{steps:3});
  assert.equal(f.scan().mains.length,1);
  f.tick();f.record(provider,'one','IDLE',{killed:1,steps:4});
  assert.equal(f.scan().mains.length,0);
  assert.equal(f.live.snapshot()[0].settlementBoundary.event,'interrupted');
});

test('desktop edits change the particle form without retaining command text or confusing a missing tool result with a turn end', t=>{
  const f=fixture(t),input=f.now();
  f.record(desktop,'native','RUNNING',{input});
  const [first]=f.scan().mains;
  assert.equal(first.provider,'Antigravity');
  f.tick();f.step(desktop,'native',1,'edit_file',{content:'PRIVATE_BODY'});
  f.record(desktop,'native','RUNNING',{input,steps:2});
  assert.equal(f.scan().mains[0].kind,'code');
  f.tick();f.record(desktop,'native','IDLE',{input,steps:3,pending:1});
  assert.equal(f.scan().mains[0].kind,'run');
  f.tick();f.record(desktop,'native','IDLE',{input,steps:4});
  assert.equal(f.scan().mains.length,0);
  assert.doesNotMatch(JSON.stringify(f.events),/PRIVATE/);
});

test('a quiet agent can still finish after a long interval with no heartbeat',t=>{
  const f=fixture(t),input=f.now();
  f.record(provider,'long','RUNNING',{input});
  assert.equal(f.scan().mains.length,1);
  f.tick(240000);f.scan();
  assert.equal(f.events.length,1,'no invented heartbeat or completion');
  f.record(provider,'long','IDLE',{input,steps:10});
  f.scan();
  assert.equal(f.live.snapshot()[0].status,'idle');
});

test('missing, unsafe and broken databases leave healthy sources available, and activity never implies token support',t=>{
  const f=fixture(t);f.scan();
  const status=()=>f.monitor.status().sources.find(s=>s.provider===provider);
  assert.equal(status().available,false);
  fs.mkdirSync(f.root(desktop),{recursive:true});
  fs.writeFileSync(path.join(f.root(desktop),'conversation_summaries.db'),'invalid');
  f.scan();assert.equal(status().available,false);assert.ok(status().error);
  f.record(provider,'one','RUNNING');
  fs.symlinkSync(f.root(provider),f.root(acp),'dir');
  assert.equal(f.scan().mains.length,1);
  assert.equal(status().files,1);assert.equal(status().available,true);
  assert.equal(f.monitor.status().providers.includes(provider),false);
});

test('desktop CLI index stays IDLE during real running work, even one step ahead and in the next poll',t=>{
  const f=fixture(t),input=f.now()-330000;
  const mirror=steps=>f.record(desktop,'cli','IDLE',{input,steps,source:'CORTEX_TRAJECTORY_SOURCE_CLI'});
  const working=steps=>f.record(provider,'cli','RUNNING',{input,steps,pending:1});
  working(146);f.tick(307);mirror(146);
  assert.equal(f.scan().mains.length,1,'the CLI still owns its turn at startup');
  f.tick(39000);working(148);f.tick(151);mirror(148);
  assert.equal(f.scan().mains.length,1);
  f.tick(25000);mirror(149);
  assert.equal(f.scan().mains.length,1,'a step in the desktop index is not a completion');
  f.tick(21000);working(150);const lastChange=f.now();
  assert.equal(f.scan().mains.length,1);
  f.tick(118);mirror(150);assert.equal(f.scan().mains.length,1);
  f.tick(33000);f.record(provider,'cli','IDLE',{input,time:lastChange,steps:150});
  assert.equal(f.scan().mains.length,0,'the CLI can change status without changing the timestamp');
  assert.deepEqual(f.events.map(e=>e.event),['turn-start','activity','activity','turn-end']);
});

test('an idle index seen on its own does not bury an active CLI row that arrives later',t=>{
  const f=fixture(t),input=f.now()-8000;
  f.record(desktop,'cli','IDLE',{input,steps:4,source:'CORTEX_TRAJECTORY_SOURCE_CLI'});
  assert.equal(f.scan().mains.length,0);
  f.record(provider,'cli','RUNNING',{input,time:f.now()-300,steps:4,pending:1});
  assert.equal(f.scan().mains.length,1);
  f.tick();f.record(desktop,'cli','IDLE',{input,steps:5,source:'CORTEX_TRAJECTORY_SOURCE_CLI'});
  const source=path.join(f.root(provider),'conversation_summaries.db');
  fs.renameSync(source,source+'.offline');
  try {assert.equal(f.scan().mains.length,1,'missing owner is not a confirmed stop');}
  finally {fs.renameSync(source+'.offline',source);}
  assert.equal(f.scan().mains.length,1);
  assert.equal(f.events.length,1);
});

test('a CLI may resume on a new step before it updates its last user input timestamp', t=>{
  const f=fixture(t), input=f.now()-330000, stamp=f.now();
  f.record(provider,'resume','RUNNING',{input,steps:150,pending:1});
  assert.equal(f.scan().mains.length,1);
  f.tick(32000);
  f.record(provider,'resume','IDLE',{input,steps:150,time:stamp});
  assert.equal(f.scan().mains.length,0);
  f.tick(200000);f.scan();
  f.record(provider,'resume','RUNNING',{input,steps:150,pending:1});
  assert.equal(f.scan().mains.length,0,'same step is not evidence of resumed work');
  f.tick(1000);f.record(provider,'resume','RUNNING',{input,steps:151,pending:1});
  assert.equal(f.scan().mains.length,1,'a new native step can resume work on the same input');
  f.record(provider,'resume','IDLE',{input,steps:151});
  assert.equal(f.scan().mains.length,0);
  f.tick();f.record(provider,'resume','RUNNING',{input,steps:152,pending:1});
  assert.equal(f.scan().mains.length,1);
  f.tick();f.record(provider,'resume','IDLE',{input,steps:152,killed:1});
  assert.equal(f.scan().mains.length,0);
  f.tick();f.record(provider,'resume','RUNNING',{input,steps:153,pending:1});
  assert.equal(f.scan().mains.length,0,'a killed task needs a fresh user boundary');
});
