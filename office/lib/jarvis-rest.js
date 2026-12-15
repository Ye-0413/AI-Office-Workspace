/* The live clock owns the gesture. Only anonymous daily proportions shape
   the persistent surface. No date, application identity or text is needed. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeJarvisRest=factory();
})(globalThis,function(){
  'use strict';
  const clamp=x=>Math.max(0,Math.min(1,x));
  const mix=(a,b,k)=>a+(b-a)*k;
  const smooth=value=>{
    const x=clamp(value);
    return x*x*x*(10+x*(6*x-15));
  };
  const blank={days:0,samples:[],intensity:0};
  const ratio=value=>Number.isFinite(value)?clamp(value):0;
  const breath=8.4;
  function dayAt(t,days){
    const age=t*16.8;
    const past=smooth(age/4.2)*(1-smooth((age-5.1)/11.7));
    return 1+(days-1)*(1-past)**2;
  }
  // Interpolate the bounded history in active days. The first month and
  // most recent four weeks influence different parts of the movement.
  function profile(history,day,out){
    const {samples}=history;
    if(day<=1||!samples.length){
      out.set([0,0,-.53,.075,0,0,0]);
      return out;
    }
    let end=0;
    while(end+1<samples.length&&samples[end].day<day)end++;
    const a=samples[Math.max(0,end-1)],b=samples[end];
    const k=clamp((day-a.day)/Math.max(1,b.day-a.day));
    const read=field=>mix(ratio(a[field]),ratio(b[field]),k);
    const first=day<=30?read('code'):ratio((samples.find(s=>s.day===30)||samples[0]).code);
    const focus=.53*first+.47*read('code');
    const drift=.38*read('read')+.62*read('recentRead');
    const recent=read('recentHelper'),twin=.57*read('helper')+.43*recent;
    const seam=1-Math.exp(-(day-1)/9),depth=1-Math.exp(-(day-1)/99);
    out[0]=seam;
    out[1]=depth*clamp(.05+2.06*twin);
    out[2]=-.53+seam*(1.04*focus-.69*drift)-.79*depth*twin;
    out[3]=.075+depth*(.043+.31*drift+.15*twin-.065*read('recentCode'));
    out[4]=.13*seam+.24*drift*depth;
    out[5]=1.25*recent*depth;
    out[6]=depth;
    return out;
  }

  function create(random=Math.random){
    const target=new Float64Array(7),current=new Float64Array(7),past=new Float64Array(7);
    const pose={surface:new Float32Array(4),timing:new Float32Array(4),
      turn:new Float32Array(4),gaze:new Float32Array(3)};
    let history=blank,initialized=false,last=0,time=0,load=0;
    let inInterval=false,due=Infinity,event=null,axis=0,place=null;
    profile(blank,0,target);current.set(target);
    function update(data){
      if(!data||!Number.isSafeInteger(data.days)||data.days<0||!Array.isArray(data.samples)
        ||data.days>0&&data.samples.at(-1)?.day!==data.days)return;
      history=data;
      profile(history,history.days,target);
      if(!initialized){current.set(target);load=ratio(history.intensity);initialized=true;}
    }
    function remember(dx,dy){
      const r=Math.hypot(dx,dy);
      if(r>8&&Number.isFinite(r))place=[.48*dx/r,.48*dy/r];
    }
    function begin(){
      const pick=random();
      if(pick<1/3)return null;
      if(pick<2/3){
        const sign=Math.abs(axis)>.14?-Math.sign(axis):random()<.5?-1:1;
        return {at:time,kind:'turn',delta:sign*(.145+.072*random()),line:random()<.5?.5:.32};
      }
      const direction=random()*Math.PI*2;
      const lookBack=place&&random()<.6;
      const [x,y]=lookBack?place:[.48*Math.cos(direction),.48*Math.sin(direction)];
      return {at:time,kind:'gaze',x,y,hold:lookBack?5:3+1.3*random()};
    }
    function gesture(available,quiet){
      const {turn,gaze}=pose;
      turn[0]=axis;turn[1]=0;turn[2]=0;gaze[2]=0;
      if(quiet){event=null;inInterval=false;return;}
      if(!available)inInterval=false;
      else if(!inInterval){
        // At most one gesture per uninterrupted stretch between dreams.
        // Start on an exhale, leaving room for the homecoming first.
        inInterval=true;
        due=Math.ceil((time+1.6-breath/2)/breath)*breath+breath/2;
      }
      if(available&&time>=due){
        due=Infinity;
        if(!event)event=begin();
      }
      if(!event)return;
      const age=time-event.at;
      if(event.kind==='turn'){
        turn[1]=event.delta;turn[2]=age;turn[3]=event.line;
        if(age>=6.4){axis+=event.delta;turn[0]=axis;turn[1]=0;event=null;}
      }else{
        const approach=1-(1-clamp(age/.45))**3;
        const release=smooth((age-.45-event.hold)/1.72);
        gaze[0]=event.x*(.44+.56*approach)-event.y*.15*release;
        gaze[1]=event.y*(.44+.56*approach)+event.x*.15*release;
        gaze[2]=smooth(age/.38)*(1-release);
        if(release===1)event=null;
      }
    }
    // Reuse these uniform arrays on every frame, even during the replay.
    function frame(clock,available,quiet,dream){
      const dt=Math.max(0,clock-last);
      last=clock;
      const blend=quiet?1:1-Math.exp(-dt/4);
      load=mix(load,ratio(history.intensity),blend);
      if(!quiet)time+=dt*(1-.16*load);
      gesture(available&&!dream,quiet);
      const replay=dream?.entry.review&&!quiet;
      const weight=replay?smooth(dream.remaining??1):0;
      if(replay)profile(history,dayAt(dream.t,history.days),past);
      for(let i=0;i<7;i++){
        current[i]=mix(current[i],target[i],blend);
        const v=mix(current[i],past[i],weight);
        if(i<4)pose.surface[i]=v;
        else pose.timing[i-3]=v;
      }
      pose.timing[0]=time;
      return pose;
    }
    return {update,remember,frame,get days(){return history.days;}};
  }
  return Object.freeze({create,dayAt,profile});
});
