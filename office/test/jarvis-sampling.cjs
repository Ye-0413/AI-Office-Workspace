'use strict';
// Executed in the isolated Electron fixture. Compare 20px silhouettes after
// projection. The sample key contains neither the clock nor any colour data.
module.exports=function sampleParticles(){
  const host=document.createElement('div');
  const engine=window.OfficeJarvisParticles.create(host,()=>{});
  const canvas=host.firstChild;
  const copy=document.createElement('canvas');
  copy.width=copy.height=20;
  const ctx=copy.getContext('2d',{willReadFrequently:true});
  const origin={x:140,y:140,r:114};
  function sample(child){
    const seed=child?4.656:4.405;
    const body={child,from:origin,to:origin,kind:child?'think':'code',seed,priorSeed:seed,
      flight:1,morph:1,form:child?7:1,oldForm:child?7:1,score:{},
      opacity:1,colorMix:1,emphasis:0,silent:false};
    const seen=new Set();
    for(let t=0;t<=1800;t+=5){
      body.elapsed=t;
      body.time=seed+t*(child?.86:1.08);
      engine.draw([body],'ice',t);
      ctx.clearRect(0,0,20,20);
      ctx.drawImage(canvas,0,0,20,20);
      const pixels=ctx.getImageData(0,0,20,20).data;
      const key=[];
      for(let i=3;i<pixels.length;i+=4)key.push(pixels[i]>>3);
      if(!key.some(Boolean))throw Error('Empty Jarvis surface at '+t);
      seen.add(String.fromCharCode(...key));
    }
    return seen.size;
  }
  // A new tool target alone must not move a single projected pixel. Hold
  // the clock at each interruption, then advance into the next blend.
  function retargets(){
    let count=0;
    for(const child of [null,'helper']){
      const form=child?8:1;
      const body={id:'agent',child,from:origin,to:origin,kind:'code',seed:4.405,priorSeed:4.405,
        flight:1,morph:1,form,oldForm:form,score:{},opacity:1,emphasis:0,silent:false,
        elapsed:6,time:5,work:window.OfficeJarvisMotion.work(form)};
      function frame(){
        engine.draw([body],'ice',body.elapsed);
        ctx.clearRect(0,0,20,20);
        ctx.drawImage(canvas,0,0,20,20);
        return ctx.getImageData(0,0,20,20).data;
      }
      const changes=child?[[9,'read'],[7,'run'],[8,'code']]:[[2,'read'],[1,'code'],[6,'test'],[3,'run']];
      for(const [target,signal] of changes){
        const before=frame();
        body.form=target;body.kind=signal;body.work.update(target,signal,0,false);
        const after=frame();
        if(before.some((v,i)=>v!==after[i]))throw Error('Particle jump when switching to '+signal);
        count++;
        body.work.update(target,signal,.22,false);
        body.time+=.22;body.elapsed+=.22;
      }
    }
    return count;
  }
  // A sparse horizontal stroke leaves most of the old shell empty. If
  // even a faint orb remains behind the dream, the outside band catches it.
  function transformation(){
    copy.width=copy.height=280;
    const body={id:null,from:origin,to:origin,kind:'idle',seed:.71,priorSeed:.71,
      flight:1,morph:1,form:0,oldForm:0,score:{},opacity:1,emphasis:0,silent:false,
      elapsed:6,time:5,pulseTime:9};
    const dream={seed:.32,t:.45,now:1,entry:{micro:true,draw(p){p.line(-.9,0,.9,0,2);}}};
    function frame(strength){
      body.dream=strength?{...dream,strength}:null;
      engine.draw([body],'ice',9);
      ctx.clearRect(0,0,280,280);
      ctx.drawImage(canvas,0,0,280,280);
      return ctx.getImageData(0,0,280,280).data;
    }
    const outside=pixels=>pixels.some((a,i)=>i%4===3&&a>1&&Math.abs(Math.floor(i/1120)-112)>4);
    const before=frame(0);
    if(!outside(before)||!outside(frame(.47)))throw Error('No departure from resting shell');
    for(const micro of [true,false]){
      dream.entry.micro=micro;
      const story=frame(1);
      if(!story.some(Boolean))throw Error('Missing dream stroke');
      if(outside(story))throw Error('Resting particles behind the dream');
    }
    if(!outside(frame(.52)))throw Error('No particles returning');
    const after=frame(0);
    if(before.some((v,i)=>v!==after[i]))throw Error('Resting shell changed at a fixed phase');
    return true;
  }
  // Freeze the render clock. Only the requested day changes. Both ends
  // must match the present, and no historic pose may affect a working body.
  function history(){
    copy.width=copy.height=280;
    const rest=window.OfficeJarvisRest.create();
    rest.update({days:730,intensity:.6,samples:[1,30,730].map(day=>({
      day,code:.55,read:.34,helper:.38,recentCode:.3,recentRead:.6,recentHelper:.47
    }))});
    const body={id:null,from:origin,to:origin,kind:'idle',seed:.71,priorSeed:.71,
      flight:1,morph:1,form:0,oldForm:0,score:{},opacity:1,emphasis:0,silent:false,
      elapsed:6,time:5,pulseTime:9};
    function render(t){
      const pose=rest.frame(8,false,false,t==null?null:{entry:{review:true},t});
      engine.draw([body],'ice',8,pose);
      ctx.clearRect(0,0,280,280);
      ctx.drawImage(canvas,0,0,280,280);
      return ctx.getImageData(0,0,280,280).data;
    }
    const present=render(),first=render(.25);
    if(!present.some(Boolean)||!first.some(Boolean)||!present.some((v,i)=>v!==first[i]))throw Error('No change on returning to day one');
    for(const t of [0,1]){
      const end=render(t);
      if(present.some((v,i)=>v!==end[i]))throw Error('Discontinuity at retrospective boundary');
    }
    body.id='working';body.kind='code';
    const current=render(),earlier=render(.25);
    if(!current.some(Boolean)||current.some((v,i)=>v!==earlier[i]))throw Error('Work changed during replay');
    return true;
  }
  try{
    engine.resize(280,280,1);
    return {engine:canvas.dataset.engine,main:sample(null),child:sample('helper'),retargets:retargets(),transformation:transformation(),history:history()};
  } finally {engine.destroy();}
};
