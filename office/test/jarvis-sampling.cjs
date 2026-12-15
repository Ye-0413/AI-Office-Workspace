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
        elapsed:6,time:5,work:window.OfficeJarvisMotion.work(form,'code')};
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
  try{
    engine.resize(280,280,1);
    return {engine:canvas.dataset.engine,main:sample(null),child:sample('helper'),retargets:retargets()};
  } finally {engine.destroy();}
};
