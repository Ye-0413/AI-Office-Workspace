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
  assert.ok(entries.length>=1020);
  assert.equal(entries.filter(e=>e.micro).length,16);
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
      assert.ok(count>10&&count<(entry.micro?220:8500),entry.id+' '+count);
      frames.add(hash);
    }
    assert.ok(frames.size>1,entry.id);
    const sequence=[...frames].join(',');
    assert.ok(!sequences.has(sequence),entry.id);
    sequences.add(sequence);
  }
});
function sequence(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
test('short and long stories each exhaust their own weighted deck before repeating',()=>{
  for(const micro of [false,true]){
    const next=dreams.shuffleDeck(sequence(7),micro);
    const length=micro?16:1000;
    const all=Array.from({length},()=>next([3600,0,0]));
    assert.equal(new Set(all.map(s=>s.id)).size,length);
    assert.ok(all.every(s=>s.micro===micro&&!['whale','bird','clock','fireworks'].includes(s.id)));
    assert.notEqual(next().id,all.at(-1).id);
    if(!micro)assert.ok(all.slice(1,30).every((s,i)=>s.key!==all[i].key));
  }
});
test('an interrupted dream gives way to work and leaves a new breathing interval on return',()=>{
  const theatre=dreams.theatre(()=>.5);
  const time=Date.UTC(2026,11,16,2,4,0);
  const frame=(s,idle=true)=>theatre.frame(s,time+s*1000,idle);
  assert.equal(frame(0),null);
  assert.equal(frame(19.9),null);
  const first=frame(20);
  assert.equal(first.strength,0);
  assert.ok(first.entry.micro);
  assert.equal(first.duration,8);
  theatre.observe(time+22000,[]);
  assert.equal(frame(24).t,.5);
  assert.equal(frame(24.1,false),null);
  assert.equal(frame(25),null);
  assert.equal(frame(44.9),null);
  assert.notEqual(frame(45).entry.id,first.entry.id);
  assert.equal(frame(53),null);
  assert.equal(frame(90.9),null);
  assert.ok(frame(91).entry.micro);
  assert.equal(frame(99),null);
  assert.equal(frame(137).entry.id,'whale');
});
test('over twelve idle hours the orb breathes for about 80% of the time with occasional small and large dreams',()=>{
  const theatre=dreams.theatre(sequence(42));
  const start=Date.UTC(2026,11,16,1,2),n=12*3600*5;
  let breathing=0,micro=0,deep=0,cues=0;
  for(let i=0;i<n;i++){
    const f=theatre.frame(i/5,start+i*200,true);
    if(!f)breathing++;
    else if(f.entry.micro){micro++;assert.ok(f.duration>=7&&f.duration<=9);}
    else if(['clock','fireworks'].includes(f.entry.id))cues++;
    else {deep++;assert.ok(f.duration>=16&&f.duration<=18);}
  }
  assert.ok(Math.abs(breathing/n-.8)<.02);
  assert.ok(Math.abs(micro/n-.15)<.015);
  assert.ok(Math.abs(deep/n-.05)<.01);
  assert.equal(cues,12*5*(16+4*12));
});
test('actual activity duration biases the first deep dream and clears at midnight in Hong Kong',()=>{
  const start=Date.UTC(2026,11,16,1,2);
  function firstDeep(mains,random,workAt=start-12000){
    const theatre=dreams.theatre(random);
    for(let i=0;i<6;i++)theatre.observe(workAt+2000*i,mains);
    theatre.observe(start,[]);
    for(let s=0;s<230;s++){
      const f=theatre.frame(s,start+s*1000,true);
      if(f&&!f.entry.micro)return f.entry.key;
    }
    assert.fail('expected a full story');
  }
  const random=sequence(71);
  for(const [tasks,preferred] of [
    [[{kind:'code'}],['math']],[[{kind:'build'}],['math']],[[{kind:'test'}],['math']],
    [[{kind:'read'}],['space','sea']],[[{kind:'search'}],['space','sea']],
    [[{kind:'code'},{kind:'test'}],['flight','wild']],
    [[{kind:'think',children:[{kind:'run'}]}],['flight','wild']]
  ]){
    const favoured=Array.from({length:100},()=>firstDeep(tasks,random)).filter(key=>preferred.includes(key));
    assert.ok(favoured.length>33,JSON.stringify([tasks,favoured.length]));
  }
  assert.equal(firstDeep([{kind:'code'}],random,Date.UTC(2026,11,15,15,59)),'whale');
});
test('daytime echo keeps at most five distinct consecutive tones and discards identifying fields',()=>{
  const theatre=dreams.theatre(()=>.5);
  const start=Date.UTC(2026,11,16,1,2);
  for(const [i,kind] of ['code','read','think','code','build','search','test'].entries()){
    theatre.observe(start+i*1000,[{kind,id:'session',title:'sensitive',children:i===5?[{kind:'run'}]:[]}]);
  }
  theatre.observe(start+8000,[]);
  for(let s=8;s<1200;s++){
    const f=theatre.frame(s,start+s*1000,true);
    if(f?.entry.id==='reverie-1-0'){
      assert.deepEqual(f.echo,[1,3,2,4,3]);
      return;
    }
  }
  assert.fail('echo was not drawn');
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
  assert.equal(frame(7180,false),null);
  assert.equal(frame(7191),null);
  assert.equal(frame(7200,false),null);
  assert.equal(frame(7200.2),null);
});
