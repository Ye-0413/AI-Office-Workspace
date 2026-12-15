'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const dir=path.join(__dirname,'..','renderer','dreams');
const dreams=require(path.join(dir,'core.js'))();
const {pen}=require(path.join(dir,'painter.js'));
const {timeAt}=require(path.join(dir,'clock.js'));
const source=fs.readFileSync(path.join(dir,'..','index.html'),'utf8');
for(const file of fs.readdirSync(dir)){
  if(!file.endsWith('.js'))continue;
  assert.ok(source.includes('src="dreams/'+file+'"'));
  if(!['core.js','painter.js'].includes(file))dreams.add(require(path.join(dir,file)));
}

test('every story is individually named, drawable and animated, including all 1000 variations',()=>{
  const entries=dreams.list();
  assert.ok(entries.length>=1004);
  assert.equal(new Set(entries.map(e=>e.title)).size,entries.length);
  assert.equal(new Set(entries.map(e=>e.description)).size,entries.length);
  const sequences=new Set();
  for(const entry of entries){
    const frames=new Set();
    for(const t of [.14,.41,.55,.82]){
      let count=0,hash=0;
      const p=pen((x,y,z=0,tone=0,alpha=1,size=1)=>{
        if(!Number.isFinite(x+y+z+tone+alpha+size)||tone<0||tone>4||!Number.isInteger(tone)||size<=0)
          throw Error('Invalid particle '+entry.id);
        if(alpha>.03)count++;
        hash=Math.imul(hash^Math.round(x*137+y*301+z*53+alpha*71+tone*96),16777619);
      });
      entry.draw(p,t,entry.v,.436,Date.UTC(2026,11,16,3,58,Math.floor(16*t)));
      assert.ok(count>10&&count<8500,entry.id+' '+count);
      frames.add(hash);
    }
    assert.ok(frames.size>1,entry.id);
    const sequence=[...frames].join(',');
    assert.ok(!sequences.has(sequence),entry.id);
    sequences.add(sequence);
  }
});
test('random encounters exhaust a shuffled deck before repeating, separate from time cues',()=>{
  let seed=7;
  const next=dreams.shuffleDeck(()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
  const all=Array.from({length:1000},()=>next());
  assert.equal(new Set(all.map(s=>s.id)).size,1000);
  assert.ok(all.every(s=>!['whale','bird','clock','fireworks'].includes(s.id)));
  assert.ok(all.slice(1,30).every((s,i)=>s.key!==all[i].key));
});
test('theatre wakes immediately, keeps its encounter history and allows a quiet interval',()=>{
  const theatre=dreams.theatre(()=>.5);
  const time=Date.UTC(2026,11,16,2,4,0);
  const frame=(s,idle=true)=>theatre.frame(s,time+s*1000,idle);
  assert.equal(frame(0),null);
  assert.equal(frame(7.9),null);
  assert.equal(frame(8).strength,0);
  assert.equal(frame(16).entry.id,'whale');
  assert.equal(frame(16.1,false),null);
  assert.equal(frame(21),null);
  assert.equal(frame(29).entry.id,'bird');
  assert.equal(frame(46),null);
  assert.equal(frame(47),null);
  assert.equal(frame(73).entry.id,'clock');
});
test('clock and fireworks use Hong Kong wall time, skip busy periods and never replay a missed hour',()=>{
  const h=Date.UTC(2026,11,15,16);
  assert.deepEqual(timeAt(h-500),[23,59,59.5]);
  assert.deepEqual(timeAt(h),[0,0,0]);
  const theatre=dreams.theatre(()=>.2);
  const frame=(s,idle=true)=>theatre.frame(s+100,h+s*1000,idle);
  assert.equal(frame(-34),null);
  assert.equal(frame(-25),null);
  assert.equal(frame(-16).entry.id,'clock');
  assert.equal(frame(-.1).entry.id,'clock');
  assert.equal(frame(0).entry.id,'fireworks');
  assert.equal(frame(5).entry.id,'fireworks');
  assert.equal(frame(6,false),null);
  assert.equal(frame(7),null);
  assert.equal(frame(900).entry.id,'clock');
  assert.equal(frame(3600,false),null);
  assert.equal(frame(3605),null);
  assert.equal(frame(3606),null);
});
