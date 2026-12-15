(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const bursts=[[-.06,0,-.27,.59,4], [.115,-.93,-.12,.51,2],[.205,.84,-.23,.55,3],
    [.355,-.51,-.4,.45,1],[.405,.47,.02,.53,4],[.545,-.95,-.26,.54,3],
    [.575,.92,-.27,.56,2],[.616,0,-.25,.71,4]];
  function draw(p,t,v,seed){
    for(const [index,[at,x,y,size,tone]] of bursts.entries()){
      const age=(t-at)*12;
      if(age<0||age>4.62)continue;
      const tilt=.14*Math.sin(seed*35+index);
      for(let i=0;i<140;i++){
        const q=age-.78*i/140;
        if(q<0||q>.97)continue;
        const h=1-(1-q/.97)**2;
        p.dot(x+tilt*(1-h)+.021*Math.sin(i*1.71)*i/140,.79+(y-.79)*h,0,i%5===0?0:tone,(1-i/140)*.9,1.35-i/210);
      }
      const dt=age-.97;
      if(dt<=0)continue;
      // Distribute moving sparks on a sphere. Each leaves four progressively
      // cooler positions along its own decelerating, gravity-curved path.
      for(let i=0;i<195;i++){
        const phi=i*2.399963+seed*11, lat=(i+.5)/97.5-1;
        const radius=Math.sqrt(1-lat*lat);
        const speed=size*(.83+.14*Math.cos(i*91.4)+.06*Math.sin(i*5.1));
        const vx=Math.cos(phi)*radius,vy=Math.sin(phi)*radius;
        const lifetime=2.46+.92*Math.cos(i*.72+seed*2);
        for(let j=0;j<5;j++){
          const s=dt-.041*j;
          if(s<0||s>lifetime)continue;
          const r=speed*(1-Math.exp(-2.14*s));
          const light=(1-j*.184)*Math.min(1,(lifetime-s)*.91);
          const height=y+r*vy+.096*s*s;
          const fade=Math.max(0,Math.min(1,(.8-height)*8,(height+.94)*10));
          p.dot(x+r*vx+tilt*s*.08,height,r*lat,
            s<.15||i%11===0?0:tone,light*fade,(1.38-.14*j)*(.92+.08*Math.sin(s*6+i)));
        }
      }
    }
    for(let i=0;i<440;i++){
      const x=(i/440-.5)*3.1;
      p.dot(x,.76+.025*Math.sin(x*12-t*18)+.02*Math.sin(84*i+t*5),0,i%4===0?3:1,.38,.84);
    }
  }
  return {key:'fireworks',name:'时间的潮汐',chapters:[{name:'整点',dreams:[
    ['给新的一小时','几粒光沿不同的抛物线升空，依次开成金色、碧色和紫色的花。细小的余烬随重力垂落，水面又恢复平静。']
  ],draw}]};
});
