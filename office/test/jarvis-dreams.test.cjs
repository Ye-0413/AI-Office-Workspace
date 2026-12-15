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
  assert.ok(entries.length>=1062);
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
      assert.ok(count>10&&count<=(entry.micro?900:8500),entry.id+' '+count);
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
  assert.equal(frame(23.9),null);
  const first=frame(24);
  assert.equal(first.strength,0);
  assert.ok(first.entry.anthology);
  assert.equal(first.duration,27);
  theatre.observe(time+26000,[]);
  assert.equal(frame(30.75).t,.25);
  assert.equal(frame(31,false),null);
  assert.equal(frame(32),null);
  assert.equal(frame(55.9),null);
  assert.notEqual(frame(56).entry.id,first.entry.id);
  assert.equal(frame(69.5),null);
  assert.equal(frame(130.9),null);
  assert.ok(frame(131).entry.micro);
  assert.equal(frame(144.5),null);
  assert.ok(frame(206).entry.micro);
  assert.equal(frame(219.5),null);
  assert.equal(frame(281).entry.id,'whale');
});
test('the whole orb gathers and returns symmetrically while each story runs at a continuous pace',()=>{
  const theatre=dreams.theatre(()=>.5);
  const start=Date.UTC(2026,11,16,2,4);
  const frame=s=>theatre.frame(s,start+s*1000,true);
  assert.equal(frame(0),null);
  for(const at of [24,112.5,187.5,262.5,337.5]){
    const {entry,seed,duration}=frame(at),fade=entry.micro?2.75:3.75;
    assert.equal(entry.micro,at!==24&&at!==337.5);
    assert.equal(duration,entry.micro?13.5:27);
    let previous=0;
    for(let i=0;i<=duration*60;i++){
      const f=frame(at+i/60);
      if(i===duration*60){assert.equal(f,null);break;}
      assert.equal(f.entry.id,entry.id);
      assert.equal(f.seed,seed);
      assert.ok(Math.abs(f.t-i/(duration*60))<1e-10);
      assert.ok(Math.abs(f.strength-previous)<.012);
      if(i===1||i===duration*60-1)assert.ok(f.strength<.000003);
      if(i===fade*30||i===duration*60-fade*30)assert.equal(f.strength,.5);
      if(i>=fade*60&&i<=duration*60-fade*60)assert.equal(f.strength,1);
      previous=f.strength;
    }
  }
});
test('over twelve idle hours the orb breathes for about 80% of the time with occasional small and large dreams',()=>{
  const theatre=dreams.theatre(sequence(42));
  const start=Date.UTC(2026,11,16,1,2),n=12*3600*5;
  let breathing=0,micro=0,deep=0,cues=0,previous,end=0;
  const lenses=new Set();
  for(let i=0;i<n;i++){
    const f=theatre.frame(i/5,start+i*200,true);
    if(previous&&previous.entry.id!==f?.entry.id){
      // The last frame must be within one sample of the natural ending,
      // including the transition from the pre-hour clock into fireworks.
      assert.ok((1-previous.t)*previous.duration<=.200001,previous.entry.id);
      end=i/5;
    }
    if(f&&!previous&&!['clock','fireworks'].includes(f.entry.id)){
      const gap=i/5-end;
      assert.ok(end?gap>=50&&gap<=73.2:gap>=20&&gap<=28.2);
    }
    previous=f;
    if(!f)breathing++;
    else if(f.entry.micro){micro++;assert.ok(f.duration>=12&&f.duration<=15);}
    else if(f.entry.optics){micro++;lenses.add(f.entry.id);assert.equal(f.duration,16.8);}
    else if(['clock','fireworks'].includes(f.entry.id))cues++;
    else {deep++;assert.ok(f.duration>=25&&f.duration<=29);}
  }
  assert.ok(Math.abs(breathing/n-.8)<.02);
  assert.ok(Math.abs(micro/n-.15)<.015);
  assert.ok(Math.abs(deep/n-.05)<.01);
  assert.equal(cues,12*5*(16+4*12));
  assert.deepEqual([...lenses].sort(),['optics-0-0','optics-1-0']);
});

test('retrospectives take a short slot only with enough observed days and never displace a real task',()=>{
  const start=Date.UTC(2026,11,16,1,2);
  for(const days of [0,6,7,730]){
    const theatre=dreams.theatre(sequence(71));
    const reviews=[];
    let previous;
    for(let s=0;s<7500;s+=.5){
      const f=theatre.frame(s,start+s*1000,true,days);
      if(f?.entry.review&&!previous?.entry.review){
        assert.equal(f.duration,16.8);
        if(reviews.length)assert.ok(s-reviews.at(-1)>=2700);
        reviews.push(s);
        assert.equal(theatre.frame(s+.1,start+s*1000+100,false,days),null);
        assert.equal(theatre.frame(s+.2,start+s*1000+200,true,days),null);
      }
      previous=f;
    }
    if(days<7)assert.equal(reviews.length,0);
    else assert.ok(reviews.length>=2);
  }
});
test('actual activity duration biases the first regular deep dream and clears at midnight in Hong Kong',()=>{
  const start=Date.UTC(2026,11,16,1,2);
  function firstDeep(mains,random,workAt=start-12000){
    const theatre=dreams.theatre(random);
    for(let i=0;i<6;i++)theatre.observe(workAt+2000*i,mains);
    theatre.observe(start,[]);
    for(let s=0;s<420;s++){
      const f=theatre.frame(s,start+s*1000,true);
      if(f&&!f.entry.micro&&!f.entry.anthology)return f.entry.key;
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
  for(let s=8;s<2200;s++){
    const f=theatre.frame(s,start+s*1000,true);
    if(f?.entry.id==='reverie-1-0'){
      assert.deepEqual(f.echo,[1,3,2,4,3]);
      return;
    }
  }
  assert.fail('echo was not drawn');
});
test('a pending long story waits for clock signals and the following quiet interval without losing its place',()=>{
  const hour=Date.UTC(2026,11,15,16);
  for(const cue of [hour-16*1000,hour+15*60000]){
    const theatre=dreams.theatre(()=>.5);
    const frame=s=>theatre.frame(s,cue+(s-358.5)*1000,true);
    assert.equal(frame(0),null);
    assert.ok(frame(24).entry.anthology);
    assert.equal(frame(51),null);
    for(const at of [112.5,187.5,262.5]){
      assert.ok(frame(at).entry.micro);
      assert.equal(frame(at+13.5),null);
    }
    // Only 21 seconds remain when a 27-second scene would have started.
    assert.equal(frame(337.5),null);
    assert.equal(frame(358.4),null);
    assert.equal(frame(358.5).entry.id,'clock');
    const end=cue<hour?386.5:370.5;
    if(cue<hour)assert.equal(frame(374.5).entry.id,'fireworks');
    assert.equal(frame(end),null);
    assert.equal(frame(end+61.5).entry.id,'whale');
  }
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

test('a single moving mesh gathers surplus points and can branch into a denser dream',()=>{
  const {create,stride}=require('../renderer/jarvis-dream-morph.js');
  const stream=create(),home=Float32Array.from({length:40},(_,i)=>i/40);
  let targets=4;
  const entry={micro:true,draw({dot}){
    for(let i=0;i<targets;i++)dot(.5*Math.sin(i),.5*Math.cos(i),.1,2,i%2?.4:1);
  }};
  const sample=(strength,clock)=>stream.pack({entry,seed:.7,t:.5,strength},home,800,320,clock);
  const sparse=sample(.5,0);
  assert.equal(sparse.count,10);
  assert.equal(sparse.targets,4);
  for(let i=0;i<10;i++){
    const k=i*stride;
    assert.deepEqual(sparse.points.slice(k,k+4),home.slice(i*4,i*4+4));
    assert.equal(sparse.points[k+11],1);
    assert.equal(sparse.points[k+7]>0,i<4);
  }
  assert.equal(sample(1,.02).count,4);
  targets=6200;
  const dense=sample(.98,.04);
  assert.equal(dense.count,6200);
  assert.ok(dense.points.every(Number.isFinite));
  for(let i=0;i<dense.count;i++)assert.equal(dense.points[i*stride+11],+(i<10));
  targets=0;
  const dark=sample(1,.06);
  assert.equal(dark.points[7],0);
});

test('four voices alternate with a distinct story from each in every set of four',()=>{
  const entries=dreams.list().filter(e=>e.anthology);
  assert.equal(entries.length,40);
  assert.ok(entries.every(e=>e.en&&!e.micro));
  assert.equal(new Set(entries.map(e=>e.en)).size,40);
  const next=dreams.shuffleDeck(sequence(85),false,true);
  for(let round=0;round<3;round++){
    const all=Array.from({length:40},()=>next());
    assert.equal(new Set(all.map(e=>e.id)).size,40);
    for(let i=0;i<40;i+=4){
      assert.deepEqual(all.slice(i,i+4).map(e=>e.key).sort(),['glass','lattice','letters','threshold']);
    }
  }
});

test('each anthology scene keeps its particle count through both transfers and the performance',()=>{
  for(const entry of dreams.list().filter(e=>e.anthology)){
    let n=0;
    const p=pen(()=>n++);
    const count=t=>{n=0;entry.draw(p,t,entry.v,.47,0);return n;};
    const start=count(0);
    assert.ok(start>0,entry.id);
    for(let frame=1;frame<=60;frame++){
      assert.equal(count(frame/60),start,entry.id+' at frame '+frame);
    }
  }
});
