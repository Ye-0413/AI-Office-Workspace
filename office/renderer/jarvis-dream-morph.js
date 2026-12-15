/* Map the moving surface samples to the actual points of a scene. Each
   vertex has both endpoints, so a single draw forms the dream and the
   reverse journey can start immediately, even during a change of session. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./dreams/painter.js'));
  else root.OfficeDreamMorph=factory(root.OfficeDreamPainter);
})(globalThis,function(painter){
  'use strict';
  const stride=12;
  const colors=[[.894,.965,1],[.384,.675,1],[.263,.937,.878],[.729,.6,1],[1,.812,.518]];
  function create(){
    let points=new Float32Array(4096*stride);
    let cx,cy,r,size,opacity,phase,n,previousCount=0,previous,previousTime;
    function reserve(count){
      if(points.length>=stride*count)return;
      const next=new Float32Array(Math.max(points.length*2,stride*count));
      next.set(points);points=next;
    }
    function dot(x,y,z=0,tone=0,alpha=1,scale=1){
      // Do not skip an invisible point. A blinking light still owns its
      // material coordinate and must not shift every following particle.
      reserve(n+1);
      const k=n++*stride,depth=1/(1-.063*z);
      const wave=Math.sin(10*x-8*y+phase+z*2),color=colors[tone];
      points[k+4]=cx+x*r*depth;
      points[k+5]=cy+y*r*depth;
      points[k+6]=size*scale*depth*(1+.077*wave);
      points[k+7]=Math.max(0,opacity*alpha*(.92+.15*z+.07*wave));
      points[k+8]=color[0];points[k+9]=color[1];points[k+10]=color[2];
    }
    const pen=painter.pen(dot);
    // Follow moving endpoints during a transition. The short filter is
    // strongest for sparse contour resampling and vanishes at full strength.
    let trails=new Float32Array(8192);
    function pack(dream,home,w,h,clock){
      const {entry,t,seed,now,echo,strength}=dream;
      // The standalone gallery has its captions outside the viewport.
      cx=w*.5;cy=dream.centered?h*.5:h*.5-28;
      r=dream.centered?Math.min(w/3.5,h/2.12):Math.min(w/3.7,(h-54)/2.16);
      size=entry.micro?Math.max(3.15,Math.min(6,r*.021)):Math.max(2.52,Math.min(6.4,r*.0185));
      opacity=entry.micro?1.08:entry.anthology?1.04:.92;
      phase=t*12+seed*2*Math.PI;
      n=0;
      entry.draw(pen,t,entry.v,seed,now,echo);
      // Blank beats within a story must not flash the resting sphere.
      if(!n)dot(0,0,0,0,0);
      const population=home.length/4;
      const count=strength===1?n:Math.max(population,n);
      reserve(count);
      if(trails.length<count*2){
        const grown=new Float32Array(count*4);grown.set(trails);trails=grown;
      }
      const dt=clock-previousTime;
      const smooth=previous===entry&&dt>0&&dt<.12&&strength<1?
        Math.exp(-dt/(.082*(1-strength))):0;
      for(let i=0;i<count;i++){
        const k=i*stride;
        // Surplus points converge along the contours. Dense scenes can
        // branch from a single home without brightening the sleeping orb.
        if(i>=n){
          // Neighbouring dots travel in ribbons toward successive contour
          // samples. Separate ribbons land at different parts of the scene.
          const offset=Math.floor(i/32)*.61803398875;
          const j=((Math.floor((offset%1)*n)+i%32)%n)*stride;
          for(let a=4;a<=10;a++)points[k+a]=points[j+a];
          points[k+7]=0;
        }
        const from=(i%population)*4;
        for(let a=0;a<4;a++)points[k+a]=home[from+a];
        points[k+11]=i<population?1:0;
        for(let a=0;a<2;a++){
          const index=k+4+a,at=2*i+a;
          if(smooth&&i<previousCount)points[index]+=(trails[at]-points[index])*smooth;
          trails[at]=points[index];
        }
      }
      previous=entry;previousCount=count;previousTime=clock;
      return {count,targets:n,points:points.subarray(0,count*stride)};
    }
    return {pack};
  }
  return Object.freeze({create,stride});
});
