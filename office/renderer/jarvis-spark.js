/* The wordmark has its own small continuous current. It shares the stage's
   visible clock and pauses with the stage, including on a hidden display. */
(function (root) {
  'use strict';
  const colors={
    ice:['#5975ff','#58ccff','#a9fbff','#f1faff'],
    ember:['#d87a65','#ffb75d','#ffe8ae','#fff6de'],
    ink:['#486dce','#257fa5','#173e7c','#0d213e']
  };
  const tau=Math.PI*2;
  const points=Array.from({length:312},(_,i)=>{
    const lat=1-2*(i+.5)/312;
    const phase=i*2.39996323;
    return {lat,ring:Math.sqrt(1-lat*lat),phase,offset:Math.sin(i*1.717),size:1.14+.88*(i%7)/6};
  });
  function create(canvas){
    const ctx=canvas.getContext('2d');
    let previous=-1,theme;
    return function draw(time,palette,quiet){
      if(!quiet&&theme===palette&&time-previous<1/30-.001)return;
      previous=time;theme=palette;
      const colorset=colors[palette];
      const pitch=.55*Math.cos(time*.62),roll=.33*Math.sin(time*.83);
      const cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
      ctx.clearRect(0,0,120,120);
      ctx.globalCompositeOperation=palette==='ink'?'source-over':'lighter';
      for(const {lat,ring,phase,offset,size} of points){
        const angle=phase+.92*time+.66*Math.sin(lat*4+time*1.15);
        const wave=3*angle+lat*5-time*1.36;
        const r=43+6*Math.sin(wave)+4*Math.cos(phase+time*1.58)+2*offset;
        const x=ring*r*Math.cos(angle),y=lat*r+ring*Math.cos(wave)*4;
        const z=ring*r*Math.sin(angle), h=y*cp+z*sp, depth=(z*cp-y*sp)/52;
        const spot=.5+.5*Math.sin(2.6*lat+phase*2-time*1.27);
        ctx.fillStyle=colorset[Math.min(3,Math.max(0,Math.floor(1+1.7*depth+1.2*spot)))];
        ctx.globalAlpha=Math.min(1,.57+.35*depth+.22*spot);
        ctx.beginPath();
        ctx.arc(60+x*cr-h*sr,60+h*cr+x*sr,size*(1.32+.37*depth),0,tau);
        ctx.fill();
      }
    };
  }
  root.OfficeJarvisSpark=Object.freeze({create});
})(window);
