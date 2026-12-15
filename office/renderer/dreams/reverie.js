/* Brief stories at the edge of the sleeping sphere. Each path is a pure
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
  const arc=t=>ramp(0,.27,t)*ramp(1,.74,t);
  function segment(dot,a,b,n,tone,alpha,size=1.1){
    for(let i=0;i<n;i++){
      const u=i/n;
      dot(mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u),tone,alpha,size);
    }
  }

  function letter({dot},t,v,seed){
    const side=seed<.5?1:-1;
    function path(s){
      const go=ramp(.02,.42,s),back=ramp(.57,1,s);
      const pause=sin(PI*ramp(.37,.63,s));
      return [
        .39+.7*go-.61*back+.021*pause*sin(51*s),
        -.74+.34*go+.96*back-.13*sin(tau*go)+.031*pause*cos(50*s),
        .18*sin(tau*s)
      ];
    }
    const [x,y,z]=path(t);
    const angle=-.23+.64*ramp(.13,.34,t)+1.87*ramp(.47,.7,t)+.28*sin(12*t);
    const roll=.4*sin(11*t+seed)+1.16*sin(PI*ramp(.43,.69,t));
    function local(a,b,c){
      const dy=b*cos(roll)-c*sin(roll);
      return [side*(x+a*cos(angle)-dy*sin(angle)),y+a*sin(angle)+dy*cos(angle),z+c*cos(roll)+b*sin(roll)];
    }
    const nose=local(.237,0,0),fold=local(-.125,0,-.018),keel=local(-.13,.025,.057);
    for(const sign of [-1,1]){
      const corner=local(-.19,.148*sign,-.03);
      segment(dot,nose,corner,17,sign<0?1:0,.93,1.24);
      segment(dot,corner,fold,7,0,.79);
    }
    segment(dot,fold,nose,16,0,.94);
    segment(dot,keel,nose,13,1,.57,.88);
    dot(...nose,0,1,1.74);
    for(let i=1;i<=26;i++){
      const u=i/26,[a,b,c]=path(Math.max(0,t-u*.24));
      dot(side*(a+.049*u*sin(i*3.1)),b+.056*u*cos(i*3.7),c,1,.68*(1-u)*ramp(0,u*.24,t),1.26-.36*u);
    }
  }

  // Older colours surface first. With no observations the same wind
  // carries only a single neutral ribbon.
  function echoes({dot},t,v,seed,now,echo){
    const tones=echo?.length?echo.slice(-5):[0],n=tones.length;
    const count=Math.floor(155/(n+1));
    for(let j=0;j<=n;j++){
      const k=j===n?0:j/Math.max(1,n-1);
      const width=j===n?-.055:.033+.047*j;
      const phase=tau*seed+3*k;
      for(let i=0;i<count;i++){
        const u=i/count, s=t-.113*u-.21*k;
        const lift=ramp(-.08,.2,s)*ramp(.85,.6,s);
        const a=2.65+1.76*u+.35*sin(6*t+phase*.17);
        const r=.83+lift*(.27+width+.061*sin(8*u+phase-8*t));
        const knot=.5+.5*cos(8*u-15*s);
        dot(r*cos(a),(.56+.17*u)*r*sin(a),.18*sin(6*u+phase-4*t),
          j===n?0:tones[j],(.31+.58*knot)*(.25+.75*lift)*sin(PI*u)**.45,1+.35*knot);
      }
    }
  }

  function globe({dot},t,v,seed){
    const x=-.71-.296*arc(t),y=.13+.046*sin(tau*t),r=.331;
    for(let i=0;i<68;i++){
      const a=2.19+5.04*i/67;
      const gleam=Math.max(0,cos(a-4.18-.38*sin(8*t)))**12;
      dot(x+r*cos(a),y+r*sin(a),0,1,.49+.46*gleam,1.02+.47*gleam);
    }
    for(let i=0;i<21;i++){
      const a=tau*i/21;
      dot(x+.198*cos(a),y+.28+.032*sin(a),.17*sin(a),0,.68,1.08);
    }
    // The cursor blinks twice, lowers its point and falls asleep.
    const tilt=.54*ramp(.33,.77,t);
    const blink=1-.82*(sin(PI*ramp(.16,.32,t))**4+sin(PI*ramp(.37,.55,t))**4);
    const cursor=(a,b)=>[x+a*cos(tilt)-b*sin(tilt),y+.05+.075*ramp(.32,.8,t)+a*sin(tilt)+b*cos(tilt),.17];
    segment(dot,cursor(-.11,-.09),cursor(0,0),7,0,blink,1.44);
    segment(dot,cursor(0,0),cursor(-.11,.09),7,0,blink,1.44);
    segment(dot,cursor(.026,.088),cursor(.16,.088),7,2,blink,1.44);
    for(let i=0;i<48;i++){
      const z=2*noise(i+35)-1, width=(noise(i+101)-.5)*1.58;
      const fall=fract(noise(i)+t*(.72+.38*noise(i+71)));
      const height=Math.sqrt(1-width*width);
      const dx=r*width+.017*sin(13*t+seed+i*4);
      const dy=.301*height*(2*fall-1);
      dot(x+dx,y+dy,z*.22,0,(.47+.46*noise(92+i))*sin(PI*fall),.95+.42*noise(i+54));
    }
  }

  function rain({dot},t,v,seed){
    const x=.51+.331*arc(t),y=-.678-.116*arc(t);
    for(let i=0;i<23;i++){
      const u=fract(t*(1.38+.39*noise(i))+noise(i+12));
      const dx=.75*(noise(i+79)-.5),z=.21*cos(i+seed*tau);
      for(let j=0;j<3;j++){
        const q=Math.max(0,u-j*.048);
        dot(x+dx+.054*sin(tau*q+seed+i),y+.78*(1-q*q),z,1,
          (.94-.3*j)*ramp(0,.18,q)*ramp(1,.91,q),1.37-.2*j);
      }
      const splash=fract(u+.36);
      if(splash<.36){
        const a=splash/.36;
        for(const sign of [-1,1])dot(x+dx+.054*sin(seed+i)+sign*.092*a,
          y+.029*sin(a*PI),z,0,.76*sin(PI*a),1.31);
      }
    }
    // Inverted pool and a rippling reflection just beyond the surface.
    for(let i=0;i<50;i++){
      const a=tau*i/50;
      dot(x+.51*cos(a),y+.064*sin(a)+.01*sin(a*5+t*12),.27*sin(a),2,.72,1.22);
    }
    for(let i=0;i<34;i++){
      const a=PI*i/34;
      dot(x+.338*cos(a),y-.159*sin(a)*(.94+.1*sin(tau*t))+.012*sin(17*a+12*t),0,1,.56,1.15);
    }
  }

  function stairs({dot},t,v,seed){
    const steps=22, travel=steps*ramp(.02,.98,t),open=arc(t);
    const x=.38+.14*open,y=.46+.04*sin(6*t+seed);
    function point(s,d,dy){
      const a=tau*s/steps-.14;
      return [x+(.58+d)*cos(a),y+(.29+.44*d)*sin(a)+dy,.37*sin(a)];
    }
    for(let i=0;i<steps;i++){
      const behind=fract((travel-i)/steps)*steps;
      const glow=Math.exp(-behind*.42)*ramp(0,.57,behind);
      const far=point(i,.094,0),near=point(i,-.094,0);
      segment(dot,near,far,5,1,.46+.52*glow,1.05+.36*glow);
      segment(dot,far,point(i,.094,.058),2,0,.44+.46*glow);
    }
    for(let i=0;i<10;i++){
      const s=travel-i*.082;
      dot(...point(s,0,-.033-.09*sin(PI*s)**2),i?2:0,.96-i*.088,i?1.31:1.97);
    }
  }

  function hide({dot},t,v,seed){
    // A moving highlight searches one side of the rim while the three
    // wanderers move behind it and peek around the opposite edge.
    const look=.61*sin(10*t+seed)+PI*ramp(.31,.65,t);
    for(let j=0;j<38;j++){
      const u=j/37,a=look+(u-.5)*1.18;
      dot(.92*cos(a),.86*sin(a),.06,1,.69*sin(PI*u),1+.38*sin(PI*u));
    }
    for(let j=0;j<3;j++){
      const q=t-j*.032,spin=PI*(ramp(.13,.45,q)+ramp(.65,.946,q));
      const a=(j-1)*.29+.072*cos(16*q)+spin;
      const pop=ramp(.3,.49,q)*ramp(.72,.57,q);
      const r=.94+.224*pop+.04*sin(q*14+j);
      const z=.21-.73*sin(spin)**2;
      const light=.14+.86*ramp(-.49,.14,z);
      const x=r*cos(a),y=.773*sin(a);
      dot(x,y,z,0,light,1.92);
      for(let i=0;i<17;i++){
        const u=i/17,b=tau*u+7*q;
        const d=.063+.026*cos(4*b+5*q);
        dot(x+d*cos(b),y+d*sin(b),z,2,light*(.61+.32*cos(3*b)),1.14);
      }
      for(let i=1;i<9;i++){
        const dt=i*.016;
        dot(x+dt*sin(a)*1.4,y-dt*cos(a)*1.4,z,1,light*(1-i/9)*.64,1.12);
      }
    }
  }

  function lantern({dot},t,v,seed){
    const base=.676+.15*arc(t),sway=.034*sin(t*7+seed);
    function rail(q,x=0){
      return [base+.225*q+x,.62-.838*q,0];
    }
    for(const d of [-.067,.067])segment(dot,rail(0,d),rail(1,d),23,1,.56);
    for(let i=0;i<8;i++)segment(dot,rail(.05+.12*i,-.067),rail(.05+.12*i,.067),5,1,.62);
    const take=ramp(.38,.58,t),returning=ramp(.65,.84,t);
    const climb=.18+.714*ramp(.04,.38,t)-.726*take+.367*returning;
    const [x,y]=rail(climb);
    const reach=ramp(.23,.394,t)-take;
    const hand=[x+.155,y-.077-.137*reach,0];
    const hip=[x,y+.016,0],shoulder=[x+.026,y-.101,0];
    segment(dot,hip,shoulder,6,0,.91);
    for(let i=0;i<12;i++)dot(x+.035+.049*cos(tau*i/12),y-.149+.049*sin(tau*i/12),0,0,.94,1.18);
    segment(dot,shoulder,hand,6,0,.89);
    segment(dot,shoulder,[x-.062,y-.072,0],4,0,.84);
    for(const sign of [-1,1]){
      const step=.049*sign*sin(33*climb);
      segment(dot,hip,[x+.064*sign,y+.112+step,0],5,0,.87);
    }
    const lamp=ramp(.552,.672,t);
    const mx=mix(base+.342,hand[0]+sway,lamp),my=mix(-.477+.021*sin(6*t),hand[1]+.15,lamp);
    const glow=1-.89*sin(PI*ramp(.448,.694,t))**2;
    const lower=.193*take*(1-lamp);
    // Both inner and outer edges of the crescent become lantern ribs.
    for(const sign of [-1,1])for(let i=0;i<23;i++){
      const a=PI*i/23;
      const px=sign===1?.045-.205*sin(a):.045-.114*sin(a);
      const dx=mix(px,sign*.088*sin(a),lamp);
      const dy=-mix(.187,.105,lamp)*cos(a);
      dot(mx+dx,my+dy+lower,0,4,glow,1.27);
    }
    segment(dot,hand,[mx,my-.09,0],4,4,.86*lamp);
    segment(dot,[mx,my+.098,0],[mx+sway,my+.19,0],5,4,.91*lamp);
  }

  function reflection({dot},t,v,seed){
    const blink=sin(PI*ramp(.446,.595,t))**4;
    const open=arc(t);
    const y=.742+.094*open;
    const breath=.93+.07*sin(tau*t+seed);
    for(let i=0;i<67;i++){
      const u=i/66,x=(u-.5)*1.66;
      dot(x,y+.008*sin(x*12+7*t),-.1,2,sin(PI*u)**.53*(.49+.42*blink),1.08);
    }
    for(let j=0;j<2;j++){
      for(let i=0;i<54;i++){
        const a=tau*i/54+.52*t;
        const x=(.661-.113*j)*breath*cos(a);
        const height=(.114-.048*j)*breath*(1-.88*blink);
        const ripple=.011*sin(13*x+10*t)+.008*cos(19*x-9*t);
        dot(x,y+.021+height*sin(a)+ripple,.16*sin(a),j?0:1,
          (.63+.15*cos(3*a-3*t))*(1-.87*blink),1.18-.15*j);
      }
    }
  }

  function story(name,title,description,draw){
    return {name,dreams:[[title,description]],draw};
  }
  return {key:'reverie',name:'回忆与梦游',micro:true,chapters:[
    story('折痕','没寄出的信','纸飞机在光团边缘迟疑两拍，侧身折返，尾迹留下一行没写完的字。',letter),
    story('余音','白天的回声','几缕光依照白天活动的次序浮上外缘，先来的那一缕先睡去。',echoes),
    story('雪落无声','雪景球里的光标','光标在玻璃球里眨了两次眼，靠上积雪，静静睡着。',globe),
    story('天花板','向上的雨','雨滴朝高处坠落，在天花板积成一小汪水，倒映着轻晃的光弧。',rain),
    story('回环','走不完的楼梯','一粒光沿环形的台阶向上跳，绕了一圈又落回出发的那一级。',stairs),
    story('藏在背面','捉迷藏','三粒小光绕到背面，在另一侧探出头来，赶在目光追上之前溜走。',hide),
    story('提灯人','借走的月亮','小小的人爬上梯子摘下月牙，夜色一暗，再回来时手里提着灯笼。',lantern),
    story('池畔','先眨眼的倒影','浅水里的光团跟着呼吸，在水面合了一下眼，又悄悄跟上原来的节拍。',reflection)
  ]};
});
