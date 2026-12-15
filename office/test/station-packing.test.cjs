'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Scene=require('../lib/scene-model.js');
const Walking=require('../lib/walking-layout.js');
const Size=require('../lib/size-stability.js');
const Appearance=require('../lib/agent-appearance.js');

const activities=['reading','planning','testing','coding','unknown','waiting-user'];
function workshop(count){
  const cast=Array.from({length:count},(_,i)=>({
    id:'m'+String(i).padStart(3,'0'),activity:activities[i%activities.length],status:'active',provider:'codex'
  }));
  const allocator=Appearance.createAllocator();
  allocator.update(cast.map(s=>s.id));
  return {cast,designIds:new Map(cast.map(s=>[s.id,allocator.forRoot(s.id).id]))};
}

function audit(page,designIds){
  const actor={uniformScale:page.uniformScale,footprint:Size.ACTOR_FOOTPRINT.root};
  const paint=[];
  for(const [id,p] of page.seats){
    assert.ok(Walking.legalPoint(p,actor),id);
    const design=designIds.get(id);
    const left=design==='moss'?109:design==='thread'?90:73;
    const right=design==='moss'?73:109;
    const tool=Scene.actorBounds(p,{...actor,footprint:{left,right,top:150,bottom:6}});
    const body=Scene.actorBounds(p,actor);
    assert.ok(tool.left>=Scene.ACTOR_VIEWPORT.left-1e-6 && tool.right<=Scene.ACTOR_VIEWPORT.right+1e-6);
    for(const other of paint){
      assert.equal(Scene.boundsOverlap(body,other.body,page.gap),false,id+' and '+other.id+' labels');
      assert.equal(Scene.boundsOverlap(tool,other.tool,page.gap),false,id+' and '+other.id+' tools');
    }
    paint.push({id,tool,body});
  }
}

test('six distinct activities have usable front and rear stations in their own work areas',()=>{
  const {cast,designIds}=workshop(6);
  const page=Walking.layoutAdaptiveWalking(cast,{designIds});
  assert.equal(page.uniformScale,1);
  assert.equal([...page.seats.values()].filter(p=>p.y<60).length,3);
  for(const s of cast){
    const p=page.seats.get(s.id),zone=Scene.activitySpec(s).zone;
    assert.equal(p.workZone,zone);
    assert.ok(Walking.ZONE_AREAS[zone].some(a=>a.id===p.area),s.id);
  }
  audit(page,designIds);
});

test('a cold workshop can fill fourteen real stations and only surplus arrivals wait',()=>{
  const {cast,designIds}=workshop(16);
  for(const count of [14,16]){
    const page=Walking.layoutAdaptiveWalking(cast.slice(0,count),{designIds});
    assert.equal(page.uniformScale,.9);
    assert.equal(page.seats.size,14);
    assert.deepEqual(page.overflowIds,cast.slice(14,count).map(s=>s.id));
    assert.ok(page.scheduledProof.entry.moves.length>=14);
    audit(page,designIds);
  }
});

test('opposing tools invalidate a label-only proof and unchanged geometry keeps the new stations',()=>{
  const cast=Array.from({length:5},(_,i)=>({id:'codex:case'+i,activity:'coding',status:'active',provider:'codex'}));
  const designs=['moss','ink','glow','thread','folio'];
  const designIds=new Map(cast.map((s,i)=>[s.id,designs[i]]));
  const plain=Walking.layoutFullSizeWalking(cast);
  const pixels=Walking.layoutFullSizeWalking(cast,{designIds,previousSeats:plain.seats,currentPositions:plain.seats});
  assert.equal(pixels.cachedProof,false);
  assert.equal(pixels.uniformScale,1);
  audit(pixels,designIds);
  const same=Walking.layoutFullSizeWalking(cast.toReversed(),{designIds,previousSeats:pixels.seats,currentPositions:pixels.seats});
  assert.equal(same.cachedProof,true);
  assert.deepEqual(same.seats,pixels.seats);
});

test('manual rearrangement may readmit the cast when resident routes block a fresh column',()=>{
  const {cast,designIds}=workshop(14);
  const before=Walking.layoutAdaptiveWalking(cast.slice(0,12),{designIds});
  const previousSeats=before.seats,original=JSON.stringify([...previousSeats]);
  const result=Walking.layoutAdaptiveWalking(cast,{designIds,refit:true,previousSeats,
    previousScale:before.uniformScale,currentPositions:previousSeats,residentIds:new Set(previousSeats.keys())});
  const next=result.adaptiveReflowPage||result;
  assert.equal(next.uniformScale,before.uniformScale);
  assert.equal(next.seats.size,14);
  assert.equal(JSON.stringify([...previousSeats]),original);
  audit(next,designIds);
});
