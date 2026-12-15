/* Small, reusable point sprites. All geometry, articulation and perspective
   come from the scene at the current instant. There are no source images. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreamPainter=factory();
})(globalThis,function(){
  'use strict';
  const tau=Math.PI*2;
  const colors={
    ice:['#e4f6ff','#62acff','#43efe0','#ba99ff','#ffcf84'],
    ember:['#fff3dc','#91beff','#8defd7','#f6a3ca','#ffae56'],
    ink:['#182a44','#27599e','#007578','#6641a1','#985019']
  };
  function sprite(color){
    const tile=document.createElement('canvas');
    tile.width=tile.height=32;
    const g=tile.getContext('2d'),gradient=g.createRadialGradient(16,16,0,16,16,16);
    for(const [r,a] of [[0,'ff'],[.29,'ff'],[.425,'b0'],[.54,'14'],[1,'00']])gradient.addColorStop(r,color+a);
    g.fillStyle=gradient;g.fillRect(0,0,32,32);
    return tile;
  }
  function pen(dot){
    function line(x1,y1,x2,y2,tone=0,alpha=1,z=0){
      const dx=x2-x1,dy=y2-y1,n=Math.max(1,Math.ceil(66*Math.hypot(dx,dy)));
      for(let i=0;i<n;i++)dot(x1+dx*i/n,y1+dy*i/n,z,tone,alpha);
    }
    function ellipse(x,y,rx,ry,angle=0,tone=0,alpha=1,z=0){
      const c=Math.cos(angle),s=Math.sin(angle);
      const n=Math.max(6,Math.ceil(66*tau*Math.sqrt((rx*rx+ry*ry)*.5)));
      for(let i=0;i<n;i++){
        const dx=rx*Math.cos(i*tau/n),dy=ry*Math.sin(i*tau/n);
        dot(x+dx*c-dy*s,y+dx*s+dy*c,z,tone,alpha);
      }
    }
    function curve(ax,ay,bx,by,cx,cy,dx,dy,tone=0,alpha=1,z=0){
      const bound=Math.hypot(bx-ax,by-ay)+Math.hypot(cx-bx,cy-by)+Math.hypot(dx-cx,dy-cy);
      const n=Math.max(2,Math.ceil(33*(bound+Math.hypot(dx-ax,dy-ay))));
      for(let i=0;i<n;i++){
        const u=i/n,v=1-u,a=v*v*v,b=3*v*v*u,c=3*v*u*u,d=u*u*u;
        dot(a*ax+b*bx+c*cx+d*dx,a*ay+b*by+c*cy+d*dy,z,tone,alpha);
      }
    }
    return {dot,line,curve,ellipse};
  }
  function create(canvas){
    const ctx=canvas.getContext('2d');
    const sprites={};
    let width,height,centerX,centerY,radius,opacity,drift,size,field,turn;
    function dot(x,y,z=0,tone=0,alpha=1,scale=1){
      if(alpha<.012)return;
      const depth=1/(1-.063*z);
      const wave=Math.sin(10*x-8*y+turn+z*2);
      if(drift>0){
        // Local regions peel away together. Depend on position, never on
        // the number of points in a changing contour.
        const a=3.4*x+4.5*y+turn*.4+z,ring=.66+.21*wave;
        x+=(ring*Math.cos(a)-x)*drift;
        y+=(ring*Math.sin(a)-y)*drift;
      }
      const d=size*scale*depth*(1+.077*wave);
      ctx.globalAlpha=Math.min(1,opacity*alpha*(.92+.15*z+.07*wave));
      ctx.drawImage(field[tone],centerX+x*radius*depth-d*.5,centerY+y*radius*depth-d*.5,d,d);
    }
    const p=pen(dot);
    function resize(w,h,dpr){
      width=w;height=h;
      const scale=Math.min(2,dpr,Math.sqrt(3700000/(w*h)));
      canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
      ctx.setTransform(scale,0,0,scale,0,0);
    }
    function clear(){ctx.clearRect(0,0,width,height);}
    function draw(entry,t,seed,palette,now,cx,cy,r,strength=1,overlay=false,echo){
      if(!overlay)clear();
      if(strength<=0)return;
      field=sprites[palette]??=colors[palette].map(sprite);
      centerX=cx;centerY=cy;radius=r;drift=1-strength;turn=t*12+seed*tau;
      size=entry.micro?Math.max(3.8,Math.min(7,r*.026)):Math.max(3.15,Math.min(8,r*.023));
      opacity=strength*(entry.micro?1.18:palette==='ink'?.84:.92);
      ctx.globalCompositeOperation=palette==='ink'?'source-over':'lighter';
      entry.draw(p,t,entry.v,seed,now,echo);
    }
    return {draw,clear,resize};
  }
  return Object.freeze({create,pen});
});
