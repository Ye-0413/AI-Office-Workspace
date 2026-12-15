/* Brief stories drawn across the entire stage. Each path is a pure
   function of local story time, so interrupted performances can coast home. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {PI,sin,cos,floor}=Math, tau=PI*2;
  const mix=(a,b,k)=>a+(b-a)*k;
  const fract=x=>x-floor(x);
  const noise=i=>fract(sin(17.71*i+.39)*8713.147);
  function ramp(a,b,t){
    const k=Math.max(0,Math.min(1,(t-a)/(b-a)));
    return k*k*(3-2*k);
  }
  function segment(dot,a,b,n,tone,alpha,size=1.1){
    for(let i=0;i<n;i++){
      const u=i/n;
      dot(mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u),tone,alpha,size);
    }
  }

  function letter({dot},t,v,seed){
    const side=seed<.5?1:-1;
    function path(s){
      const go=ramp(-.07,.42,s),back=ramp(.57,1.07,s);
      const pause=sin(PI*ramp(.37,.63,s));
      return [
        -.78+1.48*go-1.45*back+.031*pause*sin(51*s),
        .16-.37*go+.50*back-.14*sin(PI*go)+.052*pause*cos(50*s),
        .22*sin(tau*s)
      ];
    }
    const [x,y,z]=path(t);
    const heading=s=>-.45+.72*ramp(.1,.39,s)+2.59*ramp(.47,.74,s)+.14*sin(12*s);
    const angle=heading(t),roll=.39*sin(11*t+seed)+.76*sin(PI*ramp(.43,.69,t));
    function local(a,b,c){
      const dy=b*cos(roll)-c*sin(roll);
      return [side*(x+a*cos(angle)-dy*sin(angle)),y+a*sin(angle)+dy*cos(angle),z+c*cos(roll)+b*sin(roll)];
    }
    const nose=local(.565,0,0),fold=local(-.235,0,-.018),keel=local(-.34,.117,.139);
    for(const sign of [-1,1]){
      const corner=local(-.461,.37*sign,-.061);
      segment(dot,nose,corner,44,sign<0?1:0,.93,1.24);
      segment(dot,corner,fold,18,0,.79);
      const inner=local(-.286,.088*sign,-.021);
      segment(dot,inner,local(.146,.043*sign,0),17,1,.47,.98);
    }
    segment(dot,fold,nose,33,0,.94);
    segment(dot,keel,nose,36,1,.71,1.02);
    segment(dot,fold,keel,8,1,.69);
    dot(...nose,0,1,1.74);
    for(let i=1;i<=62;i++){
      const u=i/62,s=t-u*.38,[a,b,c]=path(s);
      const drift=.09*u*sin(i*3.1)+.024*cos(i*5+8*t);
      dot(side*(a-.29*cos(heading(s))+drift),b-.29*sin(heading(s))+.12*u*cos(i*3.7),c,
        2,.74*(1-u)*ramp(-.09,.13,s),1.36-.33*u);
    }
  }

  // Older colours surface first. With no observations the same wind
  // carries only neutral threads.
  function echoes({dot},t,v,seed,now,echo){
    const tones=echo?.length?echo.slice(-5):[0],n=tones.length;
    const threads=Math.ceil(5/n);
    for(let j=0;j<n;j++){
      const k=j/Math.max(1,n-1),phase=tau*seed+3*k;
      for(let l=0;l<threads;l++){
        const strand=(j*threads+l)/(threads*n-1)-.5;
        for(let i=0;i<65;i++){
          const u=i/64,s=t-.109*u-.216*k;
          const lift=ramp(-.12,.21,s)*ramp(.93,.53,s);
          const a=6*u-5.8*t+phase;
          const w=.28+.23*lift;
          const x=2.75*(u-.5);
          const y=w*sin(a+strand*2.46)+strand*.56+.103*sin(12*u+7*t+phase);
          const z=.31*cos(a+strand*2.46);
          const knot=.5+.5*cos(9*u-15*s+strand);
          dot(x,y,z,tones[j],(.48+.51*knot)*(.43+.57*lift)*sin(PI*u)**.46,1.09+.42*knot);
        }
      }
    }
  }

  function globe({dot},t,v,seed){
    const y=-.106+.018*sin(tau*t),r=.766;
    for(let i=0;i<154;i++){
      const a=2.19+5.04*i/153;
      const gleam=Math.max(0,cos(a-4.18-.38*sin(8*t)))**12;
      dot(r*cos(a),y+r*sin(a),0,1,.56+.42*gleam,1.06+.43*gleam);
    }
    for(let j=0;j<2;j++){
      const w=.452+.113*j;
      for(let i=0;i<68;i++){
        const a=tau*i/68;
        dot(w*cos(a),y+.623+j*.214+.068*sin(a),.24*sin(a),j?1:0,.71,1.13);
      }
    }
    for(const sign of [-1,1]){
      segment(dot,[.452*sign,y+.623,0],[.565*sign,y+.837,0],9,1,.68);
    }
    // The cursor blinks twice, lowers its point and falls asleep.
    const tilt=.49*ramp(.33,.77,t);
    const blink=1-.82*(sin(PI*ramp(.16,.32,t))**4+sin(PI*ramp(.37,.55,t))**4);
    const cursor=(a,b)=>[a*cos(tilt)-b*sin(tilt),y+.036+.16*ramp(.32,.8,t)+a*sin(tilt)+b*cos(tilt),.17];
    segment(dot,cursor(-.304,-.201),cursor(-.043,0),15,0,blink,1.52);
    segment(dot,cursor(-.043,0),cursor(-.304,.201),15,0,blink,1.52);
    segment(dot,cursor(.012,.201),cursor(.298,.201),13,2,blink,1.52);
    for(let i=0;i<122;i++){
      const z=2*noise(i+35)-1,width=(noise(i+101)-.5)*1.68;
      const fall=fract(noise(i)+t*(.72+.38*noise(i+71)));
      const height=Math.sqrt(1-width*width);
      const dx=r*width+.036*sin(13*t+seed+i*4);
      const dy=.667*height*(2*fall-1);
      dot(dx,y+dy,z*.44,0,(.43+.43*noise(92+i))*sin(PI*fall),.95+.5*noise(i+54));
    }
    for(let i=0;i<31;i++){
      const a=3.38+.94*i/30+.07*sin(5*t);
      dot(.694*cos(a),y+.694*sin(a),.26,0,.72*sin(PI*i/30),1.27);
    }
  }

  function rain({dot},t,v,seed){
    const y=-.46+.032*sin(7*t);
    for(let i=0;i<55;i++){
      const u=fract(t*(1.38+.39*noise(i))+noise(i+12));
      const dx=2.07*(noise(i+79)-.5),z=.24*cos(i+seed*tau);
      for(let j=0;j<4;j++){
        const q=Math.max(0,u-j*.031);
        dot(dx+.092*sin(tau*q+seed+i),y+1.34*(1-q*q),z,1,
          (.97-.22*j)*ramp(0,.18,q)*ramp(1,.91,q),1.44-.16*j);
      }
      const splash=fract(u+.36);
      if(splash<.36){
        const a=splash/.36;
        for(const sign of [-1,1])dot(dx+.092*sin(seed+i)+sign*.16*a,
          y+.089*sin(a*PI),z,0,.76*sin(PI*a),1.31);
      }
    }
    // Inverted pool and a rippling reflection just beyond the surface.
    for(let i=0;i<132;i++){
      const a=tau*i/132;
      dot(1.19*cos(a),y+.119*sin(a)+.029*sin(a*5+t*12),.27*sin(a),2,.72,1.22);
    }
    for(let i=0;i<72;i++){
      const a=PI*i/72;
      dot(.721*cos(a),y-.382*sin(a)*(.94+.1*sin(tau*t))+.026*sin(17*a+12*t),0,1,.77,1.15);
    }
  }

  function stairs({dot},t,v,seed){
    const steps=22,travel=steps*ramp(.02,.98,t);
    function point(s,d,dy){
      const a=tau*s/steps-.14+.13*sin(4*t+seed);
      return [(1.047+d)*cos(a),(.505+.44*d)*sin(a)+dy+.111*sin(2*a),.57*sin(a)];
    }
    for(let i=0;i<steps;i++){
      const behind=fract((travel-i)/steps)*steps;
      const glow=Math.exp(-behind*.42)*ramp(0,.57,behind);
      const far=point(i,.187,0),near=point(i,-.187,0);
      segment(dot,near,far,12,1,.51+.48*glow,1.05+.36*glow);
      segment(dot,far,point(i,.187,.107),4,0,.45+.46*glow);
      segment(dot,near,point(i,-.187,.107),4,1,.43+.46*glow);
    }
    for(let i=0;i<16;i++){
      const s=travel-i*.076;
      dot(...point(s,0,-.049-.154*sin(PI*s)**2),i?2:0,.99-i*.056,i?1.36:2.06);
    }
  }

  function hide({dot},t,v,seed){
    // A pair of little eyes looks around from a floating mask. The
    // wanderers travel behind it and peer around the far edge.
    const look=.64*cos(7*t+seed);
    for(const sign of [-1,1]){
      for(let i=0;i<78;i++){
        const a=tau*i/78;
        dot(.344*sign+.292*cos(a),.018+.411*sin(a),.064,1,.62+.22*cos(a+look),1.18);
      }
      const x=.344*sign+.22*look,y=.092*sin(11*t+seed);
      for(let j=0;j<26;j++){
        const a=tau*j/26;
        dot(x+.09*cos(a),y+.118*sin(a),.16,0,.91,1.27);
      }
      dot(x-.046,y-.044,.16,0,1,1.88);
    }
    for(let j=0;j<3;j++){
      const q=t-j*.032,spin=PI*(ramp(.13,.45,q)+ramp(.65,.946,q));
      const a=(j-1)*.43+.072*cos(16*q)+spin;
      const pop=ramp(.3,.49,q)*ramp(.72,.57,q);
      const r=.952+.219*pop+.045*sin(q*14+j);
      const z=.21-.73*sin(spin)**2;
      const light=.39+.61*ramp(-.49,.14,z);
      const x=r*cos(a),y=.772*sin(a);
      dot(x,y,z,0,light,1.97);
      for(let i=0;i<28;i++){
        const u=i/28,b=tau*u+7*q;
        const d=.113+.04*cos(4*b+5*q);
        dot(x+d*cos(b),y+d*sin(b),z,2,light*(.72+.27*cos(3*b)),1.19);
      }
      for(let i=1;i<13;i++){
        const dt=i*.023;
        dot(x+dt*sin(a)*.87,y-dt*cos(a)*.87,z,1,light*(1-i/13)*.66,1.12);
      }
    }
  }

  function lantern({dot},t,v,seed){
    const sway=.07*sin(t*7+seed);
    function rail(q,x=0){
      return [-.569+.524*q+x,.806-1.267*q,0];
    }
    for(const d of [-.137,.137])segment(dot,rail(0,d),rail(1,d),51,1,.71);
    for(let i=0;i<9;i++)segment(dot,rail(.047+.11*i,-.137),rail(.047+.11*i,.137),10,1,.59);
    const take=ramp(.38,.58,t),returning=ramp(.65,.84,t);
    const climb=.18+.714*ramp(.04,.38,t)-.726*take+.367*returning;
    const [x,y]=rail(climb);
    const reach=ramp(.23,.394,t)-take;
    const hand=[x+.357,y-.159-.233*reach,0];
    const hip=[x,y+.016,0],shoulder=[x+.064,y-.186,0];
    segment(dot,hip,shoulder,10,0,.95,1.32);
    for(let i=0;i<24;i++)dot(x+.084+.095*cos(tau*i/24),y-.303+.095*sin(tau*i/24),0,0,.94,1.26);
    segment(dot,shoulder,hand,12,0,.93,1.31);
    segment(dot,shoulder,[x-.093,y-.139,0],7,0,.89,1.26);
    for(const sign of [-1,1]){
      const step=.083*sign*sin(33*climb);
      segment(dot,hip,[x+.115*sign,y+.178+step,0],10,0,.94,1.25);
    }
    const lamp=ramp(.552,.672,t);
    const mx=mix(.485,hand[0]+sway,lamp),my=mix(-.565+.027*sin(6*t),hand[1]+.262,lamp);
    const glow=1-.89*sin(PI*ramp(.448,.694,t))**2;
    const lower=.342*take*(1-lamp);
    // Both inner and outer edges of the crescent become lantern ribs.
    for(const sign of [-1,1])for(let i=0;i<43;i++){
      const a=PI*i/43;
      const px=sign===1?.095-.349*sin(a):.095-.197*sin(a);
      const dx=mix(px,sign*.161*sin(a),lamp);
      const dy=-mix(.332,.184,lamp)*cos(a);
      dot(mx+dx,my+dy+lower,0,4,glow,1.27);
    }
    segment(dot,hand,[mx,my-.166,0],6,4,.86*lamp);
    segment(dot,[mx,my+.185,0],[mx+sway,my+.296,0],6,4,.91*lamp);
    for(let i=0;i<42;i++){
      const s=noise(i);
      dot((i%2?1:-1)*(.765+.51*s),1.49*(noise(i+66)-.57),0,1,
        (.41+.33*sin(8*t+i*2.5))*glow,1.09+.26*noise(i+7));
    }
  }

  function reflection({dot},t,v,seed){
    const blink=sin(PI*ramp(.446,.595,t))**4;
    const breath=.93+.07*sin(tau*t+seed);
    for(let i=0;i<93;i++){
      const u=i/92,x=(u-.5)*2.52;
      dot(x,.021*sin(x*12+7*t),-.1,2,sin(PI*u)**.53*(.49+.42*blink),1.08);
    }
    // Upper and lower eyes share a gaze. Only the reflected eyelids close.
    for(const side of [-1,1]){
      const water=side===1;
      const open=water?1-.93*blink:1;
      const brightness=water?.75-.26*blink:.95;
      function eye(x,dy,tone,alpha){
        const ripple=water?.026*sin(13*x+10*t)+.018*cos(19*x-9*t):0;
        dot(x,side*(.445+dy*open)+ripple,.16,tone,alpha*brightness,1.21);
      }
      for(let j=0;j<120;j++){
        const a=tau*j/120;
        eye(.867*breath*cos(a),.32*breath*sin(a)*Math.abs(sin(a))**.51,1,.94);
      }
      for(let i=0;i<54;i++){
        const a=tau*i/54+.52*t;
        eye(.174*cos(a)+.205*sin(5*t),.174*sin(a),0,open*(.81+.16*cos(3*a-3*t)));
      }
      for(let i=0;i<21;i++){
        const a=tau*i/21;
        eye(.067*cos(a)+.205*sin(5*t),.067*sin(a),2,open);
      }
    }
  }

  function story(name,title,description,draw){
    return {name,dreams:[[title,description]],draw};
  }
  return {key:'reverie',name:'回忆与梦游',micro:true,chapters:[
    story('折痕','没寄出的信','纸飞机在半空迟疑两拍，侧身折返，尾迹留下一行没写完的字。',letter),
    story('余音','白天的回声','几缕光依照白天活动的次序漾起波纹，先来的那一缕先睡去。',echoes),
    story('雪落无声','雪景球里的光标','光标在玻璃球里眨了两次眼，靠上积雪，静静睡着。',globe),
    story('天花板','向上的雨','雨滴朝高处坠落，在天花板积成一小汪水，倒映着轻晃的光弧。',rain),
    story('回环','走不完的楼梯','一粒光沿环形的台阶向上跳，绕了一圈又落回出发的那一级。',stairs),
    story('藏在背面','捉迷藏','三粒小光绕到背面，在另一侧探出头来，赶在目光追上之前溜走。',hide),
    story('提灯人','借走的月亮','小小的人爬上梯子摘下月牙，夜色一暗，再回来时手里提着灯笼。',lantern),
    story('池畔','先眨眼的倒影','浅水里的倒影跟着呼吸，在水面合了一下眼，又悄悄跟上原来的节拍。',reflection)
  ]};
});
