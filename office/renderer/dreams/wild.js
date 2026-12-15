/* Each animal has a local frame. Ellipsoids are sampled with a golden-angle
   spiral, so the same specks can breathe and turn without changing neighbours. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {sin,cos,PI,sqrt,abs,pow}=Math, tau=PI*2;
  const sides=[-1,1];
  const clamp=x=>Math.min(1,Math.max(0,x));
  const arc=t=>sin(PI*clamp(t));
  const fract=x=>x-Math.floor(x);
  const pulse=(t,a,b)=>arc((t-a)/(b-a))**2;
  function frame(p,x=0,y=0,k=1,r=0,z=0,flip=1){
    const c=cos(r)*k,s=sin(r)*k;
    return (u,v,d=0,h=0,a=1,w=1)=>p.dot(x+c*u*flip-s*v,y+s*u*flip+c*v,z+k*d,h,a,w);
  }
  function oval(f,x,y,w,h,r=0,tone=0,z=0,fill=0,alpha=.96){
    const c=cos(r),s=sin(r), n=Math.ceil(250*Math.max(w,h))+10;
    for(let i=0;i<n+fill;i++){
      const a=i<n?tau*i/n:i*2.39996323,depth=i<n?0:2*(i-n+.5)/fill-1;
      const rad=sqrt(1-depth*depth),u=w*cos(a)*rad,v=h*sin(a)*rad;
      f(x+u*c-v*s,y+u*s+v*c,z+depth*Math.min(w,h),tone,i<n?alpha:alpha*(.43+.29*depth),i<n?1.15:.86);
    }
  }
  function bez(f,x,y,a,b,c,d,u,v,h=0,z=0,alpha=.96,n=55){
    for(let i=0;i<n;i++){
      const t=i/(n-1),q=1-t;
      f(q*q*q*x+3*q*q*t*a+3*q*t*t*c+t*t*t*u,q*q*q*y+3*q*q*t*b+3*q*t*t*d+t*t*t*v,z,h,alpha);
    }
  }
  function gem(f,x,y,k=1,h=4,z=.23){
    for(let i=0;i<15;i++){
      const r=.009*k*sqrt(i);
      f(x+r*cos(i*2.4),y+r*sin(i*2.4),z,h,1-i/19,i?1.05:2.1);
    }
  }
  function meadow(f,u,v=.6){
    for(let i=0;i<30;i++){
      const x=i*.095-1.38,y=v+.065*sin(i*1.8),h=.065+.056*cos(7*i);
      for(let j=0;j<14;j++){
        const a=j/13;
        f(x+.08*sin(u+x)*a*a,y-h*a,-.25+.1*sin(i),2,.22+.42*a,.9);
      }
    }
  }
  function moth(p,t,v,seed){
    const a=t*tau,u=a*2+seed,q=pulse(t,.2,.77);
    const x=[.6*sin(a),.85*cos(a),0,.46*sin(2*a),.5*cos(a),0,.55*sin(a),.78*(2*t-1),0,.45*sin(3*a)][v];
    const y=[-.12*cos(2*a),.20*sin(a),.06,.16*sin(3*a),.19*cos(2*a),0,.2*sin(a),.13*cos(2*a),-.07,.21*cos(a)][v];
    const k=v===2?.47+.39*q:v===8?.7:.6;
    const f=frame(p,x,y,k,v===5?a:.36*sin(u)+(v===7?.68:0));
    const beat=sin(7*a+.62*sin(2*a)+seed),fold=.2+.78*(.5+.5*beat);
    oval(f,0,.01,.051,.43,0,0,0,94);
    oval(f,0,-.425,.075,.075,0,4,0,40);
    for(const side of sides){
      bez(f,0,-.46,side*.1,-.67,side*.3,-.6,side*.29,-.78,0);
      for(let j=0;j<2;j++){
        const phi=(v===4?1-q:1)*fold+.18*sin(a*2+side+j);
        for(let i=0;i<660;i++){
          const angle=(i%110)*tau/110, radius=i<110?1:sqrt(fract(i*.618033988));
          const dx=radius*cos(angle),dy=radius*sin(angle);
          const w=j?.43:.55,h=j?.35:.47;
          const l=w*(1+dx)+.036, b=(j?.3:-.31)+h*dy+(j?.18:-.29)*dx;
          const edge=i<110||radius>.94, rim=abs(radius-.8)<.035;
          const veins=sin(8*Math.atan2(b,l)+.55*l);
          const accent=abs(radius-.48-.16*sin(u+j+l*2))<.055;
          f(side*l*cos(phi),b,sin(phi)*l-.13*dy*dy,edge?0:accent||rim?4:v===6?2:3,
            edge||accent||rim?.98:.28+.49*veins**4,edge?1.28:1);
        }
      }
    }
    const world=frame(p);
    if(v===1||v===4||v===8)for(let i=0;i<7;i++){
      const b=i*tau/7+a*.12;
      oval(world,1.12*cos(b),.57*sin(b),.14,.038,b,2,-.4,11,.6);
    }
    if(v===0||v===3||v===6||v===7||v===9)for(let i=0;i<190;i++){
      const d=fract(i*.618+t),b=i*2.4;
      world(x-.41*d+.62*d*cos(b),y+.44*d*sin(b)+.08*sin(a*4+b),-.28,4,.75*(1-d),1.15);
    }
  }
  function fire(p,t,v,seed){
    const a=t*tau,f=frame(p);
    meadow(f,a,.69);
    for(let i=0;i<54;i++){
      const b=tau*i/54+seed+a*.72,k=sin(i*3.2),h=cos(3*b+a);
      const speed=.5+.5*sin(11*i+a*3),u=fract(t+i/54);
      let x,y;
      switch(v){
        case 0:x=1.17*cos(b);y=.39*sin(2*b);break;
        case 1:x=2.5*(u-.5);y=.35*sin(x*4+a)+.13*k;break;
        case 2:x=(.33+.79*u)*cos(4*b);y=.59*(1-2*u);break;
        case 3:x=.91*sin(b)**3;y=-.39*cos(b)+.19*cos(2*b)+.1*cos(3*b);break;
        case 4:x=.46*cos(2*b)+(i%2?.59:-.59);y=.45*sin(2*b);break;
        case 5:x=.96*cos(b)*cos(3*b);y=.64*sin(b)*cos(3*b);break;
        case 6:x=2.4*(fract(i*.618)-.5);y=.54-1.22*u;break;
        case 7:x=(1-.82*speed)*cos(b);y=.63*(1-.82*speed)*sin(b);break;
        case 8:x=1.28*sin(b);y=.25*cos(b)-.25*abs(x);break;
        default:x=.95*cos(b)*(.55+.42*h);y=.49*sin(b)*(.55+.42*h);
      }
      x+=.042*sin(5*a+i);y+=.05*cos(4*a+3*i);
      const z=.48*k,light=.58+.42*sin(2*b+a*3+i*.29);
      gem(f,x,y,.36+light,4,z);
      for(let j=0;j<14;j++){
        const r=.03+.028*light;
        f(x+r*cos(2.4*j),y+r*sin(2.4*j),z,2,.18+.35*light,.84);
      }
      if(i%6===0)for(const s of sides)oval(f,x+.025*s,y-.041,.042,.013,-s*(.6+.49*sin(13*a+i)),0,z,0,.67);
    }
  }
  function snail(p,t,v,seed){
    const a=t*tau,b=4*a+seed,wave=sin(b),q=arc(t),peek=pulse(t,.17,.84);
    const x=[1.12*t-.56,-.43,.18,0,-.41,.41,-.3,.5*cos(a),.23,.73*(t-.5)][v];
    const y=v===7?.08*sin(a):.08;
    const f=frame(p,x,y,.83,v===2?-.32*q:v===6?.22*wave:0,0,v===5?-1:1);
    const stretch=v===3?1-.8*peek:.91+.062*wave;
    const hx=.93*stretch,hy=.09-.19*(v===4||v===8?peek:0)+.045*sin(b-.7);
    const shell=v===1?.55+.12*q:.53;
    for(let i=0;i<1120;i++){
      const u=i/1120,angle=u*tau*3.2+a*(v===9?1:.05);
      const r=shell*sqrt(u);
      f(-.16+r*cos(angle),-.112+r*sin(angle),.45*sqrt(1-u),i%5===0?4:1,.93,1.12);
      if(i%3===0)f(-.16+r*cos(angle)*.91,-.112+r*sin(angle)*.91,-.19,3,.56);
    }
    oval(f,-.16,-.112,shell,shell,0,0,0,85);
    for(let i=0;i<500;i++){
      const u=i/500,dy=.036*sin(7*tau*u-b);
      f(-.94+(hx+1)*u,.53+.06*cos(u*tau)+dy*(i%7)/6,.045*cos(i),2,.79);
    }
    bez(f,-.98,.57,-.61,.42,-.56,.33,.38,.34,2,.02,.87,118);
    bez(f,.38,.34,hx-.12,.34,hx-.21,hy,hx,hy,2,.04,.99,91);
    bez(f,hx+.15,hy+.05,hx+.14,.34,hx+.09,.51,hx-.14,.56,2,.06,1,76);
    oval(f,hx,hy,.158,.117,.1,2,.1,80);
    for(const s of sides){
      const ex=hx+.16+s*.12+.045*sin(b+s),ey=hy-.35+s*.08+.035*cos(b+s);
      bez(f,hx+s*.05,hy-.05,hx+.14,hy-.19,ex-.04,ey+.04,ex,ey,0,.21);
      gem(f,ex,ey,.84);
    }
    for(let i=0;i<78;i++){
      const u=fract(i*.618+t*.4),angle=.3*i+a;
      if(v===4||v===5||v===8)f(hx+.18*cos(angle),hy-.48+.15*sin(angle),.24,4,.76);
      else f(-.77-.23*u,.52+.1*sin(angle),-.22,1,.83*(1-u));
    }
  }
  function rabbit(p,t,v,seed){
    const a=t*tau,q=pulse(t,.18,.82),b=a*3+seed;
    const rise=[arc(fract(3*t)),0,.13*sin(b),q,.5*q,0,0,.6*arc(fract(t*2)),0,.39*q][v];
    const f=frame(p,v===0?1.29*(t-.5):v===7?.4*sin(a):0,.22-.33*rise,.75,
      v===1?.28*q:v===8?-.22*sin(a):.04*sin(b));
    const bob=.023*cos(b);
    for(const side of sides){
      const tilt=.22*side+(v===1?.55*side*q:v===2?.36*sin(b+side):v===6?.7*q:.075*sin(b+side));
      const earY=-.69+bob+.14*abs(tilt);
      oval(f,.18*side+.31*sin(tilt),earY,.103,.356,tilt,0,-.1,108);
      oval(f,.18*side+.31*sin(tilt),earY,.058,.264,tilt,3,-.04,43);
    }
    oval(f,0,.213,.34,.365+.033*sin(a*2),0,1,-.04,265);
    oval(f,0,-.135+bob,.382,.309,0,0,.06,327);
    for(const s of sides){
      const raised=v===5?q:v===4?1-q:v===9?.72+.28*sin(b+s):0;
      oval(f,.21*s,.53-.23*rise,.158,.086,-.28*s+.38*rise,0,.11,51);
      oval(f,s*(.205+.132*raised),.21-.28*raised,.081,.145,s*(-.58+1.29*raised),0,.22,62);
      const blink=v===8?q:pulse(fract(3*t),.4,.51);
      oval(f,.157*s,-.154+bob,.037,.052-.05*blink,0,4,.33,12);
      for(let i=0;i<3;i++)bez(f,.13*s,-.034+.014*i,.24*s,-.07,.34*s,-.034,.47*s,-.11+.08*i,0,.32,.71,20);
    }
    gem(f,0,bob-.071,.76,4,.4);
    if(v===4||v===5||v===9){
      const y=.21-.49*q;
      oval(f,0,y,.107,.108,0,4,.42,46);
      if(v===4)for(const s of sides)oval(f,s*.052,y-.14,.066,.024,-s*.75,2,.42,14);
    }
    if(v===3||v===6||v===7)meadow(frame(p),a,.73);
  }
  function deer(p,t,v,seed){
    const a=t*tau,b=a*(v===0?4:2)+seed,q=arc(t),lift=v===3||v===8?pulse(t,.14,.83):v===0?.4*abs(sin(b)):0;
    const x=[t-.5,0,-.28,.55*(2*t-1),.29,-.39,.1,0,.34*cos(a),.22*sin(a)][v];
    const f=frame(p,x,.13-.17*lift,.68,v===7?.13*sin(a):-.095*lift,0,v===4?-1:1);
    const nod=v===1||v===4?.53*q:v===2?.18*sin(b):v===6?.4*pulse(t,.22,.72):.05*cos(b);
    const hx=.78+.23*nod,hy=-.62+nod;
    for(const s of sides){
      const step=v===0||v===3||v===8?.21*sin(b+s*PI/2):.03*s;
      for(const end of sides){
        const x0=.44*end+s*.038;
        const knee=x0+step+.123*end;
        const foot=x0+1.42*step+.23*lift*end;
        bez(f,x0,.15,x0,.27,knee,.27,knee,.48-.18*lift,s<0?1:0,.12*s,.93,48);
        bez(f,knee,.48-.18*lift,knee,.53-.24*lift,foot,.71-.29*lift,foot,.88-.34*lift,s<0?1:0,.12*s,.93,46);
      }
    }
    oval(f,0,0,.626,.253,-.04,1,0,376);
    oval(f,-.647,-.136,.136,.056,.62+.26*sin(b),0,0,36);
    bez(f,.28,-.21,.56,-.38,hx-.26,hy-.11,hx,hy,0,.02,1,87);
    bez(f,.5,.1,.68,0,hx-.06,hy+.12,hx+.09,hy+.08,1,.04,1,86);
    oval(f,hx,hy,.245,.123,.16+nod,0,.11,108);
    gem(f,hx+.045,hy-.024,.72,4,.26);
    for(const s of sides){
      oval(f,hx-.13,hy-.078+s*.05,.122,.047,.46+s*.33,1,.044*s,23);
      const grow=v===5?.2+.8*q:1;
      for(let i=0;i<4;i++){
        const x0=hx-.085-.114*i,y0=hy-.075-grow*(.072*i+.01*i*i);
        bez(f,x0,y0,x0-.041,y0,x0-.091,y0-.05*grow,x0-.114,y0-(.082+.02*i)*grow,4,s*.13,.98,24);
        const u=x0-.054+.09*s,yy=y0-(.145+.016*i+.06*sin(b+i))*grow;
        bez(f,x0,y0,x0-.05,y0-.05*grow,u,yy+.045,u,yy,4,s*.13,.83,23);
        if(v===2||v===7||v===9)gem(f,u,yy,.67+.23*sin(i+a),0,.17*s);
      }
    }
    for(let i=0;i<20;i++)gem(f,.38-.79*fract(.618*i),-.14+.18*fract(.41*i),.37,4,.225);
    if(v===1||v===4||v===6)meadow(frame(p),b,.77);
  }
  function cat(p,t,v,seed){
    const a=t*tau,q=pulse(t,.2,.82),b=a*2+seed;
    const curl=v===1||v===8?q:0,tilt=[.12*sin(a),-.29*q,.22*q,.04*sin(b),0,.28*sin(a),-.24*q,0,.21*q,0][v];
    const f=frame(p,v===5?.45*sin(a):-.06,.08,.86,tilt,0,v===9?-1:1);
    const h=-.28+.35*curl+.028*cos(b),side=v===2?q:0;
    oval(f,.08,.29,.385+.145*curl,.407-.103*curl,0,3,-.041,367);
    for(const s of sides){
      const paw=v===0||v===5||v===6?pulse(t,.16,.82)*(s===1?.94:.25):v===9?.3*(1+sin(b+s)):0;
      oval(f,-.067+.193*s+.18*paw,.554-.59*paw,.126,.09,-.55*paw,0,.2,64);
      bez(f,.12*s,.17,.22*s,.24,.19*s,.39-.6*paw,.19*s-.062+.18*paw,.55-.58*paw,0,.23,.84,59);
      const tipX=.31*s-.05+.13*side,tipY=h-.47+.09*cos(b+s);
      bez(f,.36*s-.05,h-.045,.4*s-.05,h-.21,tipX,tipY+.11,tipX,tipY,0,.01);
      bez(f,tipX,tipY,tipX-.13*s,tipY+.07,.16*s-.05,h-.23,.076*s-.05,h-.18,0,.01);
    }
    oval(f,-.05,h,.41,.318,0,0,.05,282);
    for(const s of sides){
      const blink=v===1||v===8?q:pulse(fract(2.5*t),.31,.48);
      oval(f,-.045+.16*s,h,.076,.049-.046*blink,-s*.12,2,.35,19);
      for(let i=0;i<3;i++)bez(f,-.06+.17*s,h+.101,-.04+.24*s,h+.1,-.05+.4*s,h+.03*i,-.05+.54*s,h+.01+.079*i,0,.34,.83,23);
    }
    gem(f,-.05,h+.064,.73,4,.4);
    const tx=.91-.35*q,ty=v===3?-.64+.28*sin(b):v===7?.45-.46*q:-.43+.12*sin(b);
    for(let j=0;j<6;j++)bez(f,.26,.49,1.14+j*.016,.83,.68+.36*sin(a)+.012*j,-.74+.43*curl,tx+j*.016,ty,3,.01*j,.62,117);
    if(v===0||v===4||v===6||v===7||v===9){
      const xx=v===4?.52*sin(2*a):.42+.32*cos(a),yy=v===7?.55-.78*q:-.25-.32*cos(2*a);
      gem(f,xx,yy,1.5,4,.46);oval(f,xx,yy,.081,.081,0,4,.44,15);
    }
  }
  function spider(p,t,v,seed){
    const a=tau*t,n=[8,9,12,11,8,7,10,9,6,13][v],angle=a*(v===1?.35:.03);
    const y=v===0?.455*cos(a):v===2?.27*sin(2*a):v===6?.37*(1-2*t):.063*sin(a*2);
    const f=frame(p);
    for(let i=0;i<n*120;i++){
      const u=(i%120)/120,k=Math.floor(i/120),r=.08+.9*u;
      const az=angle+tau*k/n;
      const ph=az+tau*fract(u*8)/n;
      const height=.71+.06*sin(a+2*k/n);
      const ripple=v===4?sin(31*u-4*a):v===8?sin(4*az+2*a):cos(7*az+a);
      f(1.25*r*cos(az),height*r*sin(az),-.21,1,.54,.86);
      if(i%2===0){
        const rr=(.12+.1*Math.floor(u*8))*(1-.063*sin(PI*fract(8*u)))+.028*ripple;
        f(1.25*rr*cos(ph),height*rr*sin(ph),-.19+.08*ripple,1,v===3?.4+.38*sin(u*9-a):.58,.95);
      }
    }
    if(v===3||v===5||v===7||v===9)for(let i=0;i<n;i++){
      const r=.18+.61*fract(t+i*.618),b=angle+i*tau/n;
      gem(f,1.25*r*cos(b),.73*r*sin(b),.93,4,-.14);
    }
    const x=v===5?.53*cos(a):v===7?.43*sin(2*a):0;
    bez(f,0,-.83,0,-.58,x,y-.45,x,y,0,.07,.73,91);
    const g=frame(p,x,y,.74,v===9?a:.15*sin(a+seed),.17);
    oval(g,0,-.078,.147,.196,0,3,0,105);
    oval(g,0,.132,.129,.109,0,0,.09,60);
    for(const s of sides){
      gem(g,s*.042,.145,.57,4);
      for(let i=0;i<4;i++){
        const dy=.21*i-.32,d=.08*sin(9*a+i*2+s);
        const x0=(.37-.039*i)*s;
        bez(g,.07*s,dy*.18,.22*s,dy,x0,dy+d,x0,dy+d,0,.015,.94,23);
        bez(g,x0,dy+d,.43*s,dy,.45*s,dy*1.36+d,.49*s,dy*1.41+d,0,.03,.97,24);
      }
    }
  }
  function fox(p,t,v,seed){
    const a=tau*t,q=pulse(t,.17,.86),b=3*a+seed;
    const leap=v===2||v===7?.31*q:v===1?.17*abs(sin(b)):0;
    const f=frame(p,v===1||v===2?.96*(t-.5):.08*cos(a),.1-leap,.78,.12*sin(a)+(v===4?.22*q:0),0,v===8?-1:1);
    const dy=v===0||v===5?.37*q:v===3?.14*sin(b):.06*cos(b);
    const tx=v===5?.61*q:0,ty=[.51,.19,-.16,-.35,.54,.56,.36*sin(b),-.33,.21,.6][v];
    for(let i=0;i<1080;i++){
      const u=i/1080,h=.21*pow(sin(PI*u),.72),az=i*2.4;
      const x=-.31-.9*sin(u*1.66)+tx*u,y=.15-.48*sin(u*PI)+ty*u+.121*u*sin(2*a+u*4);
      f(x+h*cos(az)*.6,y+h*sin(az),-.07+.15*cos(az),u>.74?0:4,.5+.43*abs(sin(az)),1.04);
    }
    oval(f,.02,.119,.541,.275,.02,4,0,316);
    const hx=.55-.14*q,hy=-.22+dy;
    for(const s of sides){
      const ear=hx+.195*s;
      bez(f,hx+.27*s,hy-.058,hx+.34*s,hy-.24,ear,hy-.39,ear,hy-.42,4,.08);
      bez(f,ear,hy-.42,hx+.088*s,hy-.27,hx+.11*s,hy-.164,hx+.045*s,hy-.112,0,.09);
      bez(f,hx+.304*s,hy,hx+.278*s,hy+.15,hx+.095*s,hy+.15,hx,hy+.315,0,.16);
      const stride=leap*.78*s+.05*sin(b+s);
      for(const e of sides)bez(f,.32*e+.03*s,.24,.38*e,.33,.38*e+stride,.51,.35*e+stride,.64-leap*.39,4,.15*s,.92,44);
      gem(f,hx+.135*s,hy+.037,.77,2,.22);
    }
    oval(f,hx,hy-.045,.299,.156,0,4,.12,154);
    gem(f,hx,hy+.294,.8,0,.28);
    if(v===0||v===4||v===6||v===8)meadow(frame(p),b,.7);
    if(v===3||v===7||v===9)for(let i=0;i<44;i++){
      const d=fract(i*.618+t);
      gem(f,1.37*cos(7*d+i),.7-1.43*d,.27+.32*arc(d),v===9?4:0,-.28);
    }
  }
  function hedgehog(p,t,v,seed){
    const a=tau*t,q=pulse(t,.21,.83),curl=v===0||v===7?q:v===9?.6+.38*cos(a):.06;
    const x=[.52*sin(a),-.34,.33,.5*(2*t-1),0,-.1,0,.76*sin(a),-.33,.62*cos(a)][v];
    const f=frame(p,x,.1,.83,v===7||v===9?curl*a:.065*sin(5*a+seed),0,v===2?-1:1);
    oval(f,0,.117,.64-.12*curl,.405+.11*curl,0,1,0,396);
    for(let i=0;i<112;i++){
      const k=i/111,az=PI*(.91+1.06*k)+curl*PI*(k-.36);
      const r=.13+.121*fract(i*.618)+.064*sin(7*k+a*3)+(v===4?.11*cos(18*k-a*4):0);
      for(let j=0;j<12;j++){
        const s=j/11;
        f((.59+r*s-.126*curl)*cos(az),.073+(.367+r*s+.09*curl)*sin(az),.17*cos(4*i),j===11?4:0,.42+.55*s,.99);
      }
    }
    const nx=.84-.46*curl,ny=.22-.16*curl;
    bez(f,.42,.08,.63,-.032,nx-.026,ny,nx,ny,1,.03);
    bez(f,nx,ny,nx,.24,.54,.44,.31,.41,0,.11);
    gem(f,nx,ny,.94);gem(f,nx-.19,ny-.084,.68,0);
    for(const s of sides)oval(f,.29*s,.536-.12*curl,.105,.043,.23*sin(5*a+s),0,.091,16);
    if(v===1||v===2||v===5||v===6||v===8){
      const n=v===6?4:v===8?3:1;
      for(let i=0;i<n;i++){
        const x0=v===1?.81*(1-q):.39*cos(a+i*2),y0=-.65+.11*cos(2*a+i);
        oval(f,x0,y0,.119,.113,0,v===2?2:4,.06,45);
        oval(f,x0+.052,y0-.136,.066,.026,-.7,2,.07,16);
      }
    }
    if(v===3||v===4)meadow(frame(p),a,.65);
  }
  function elephant(p,t,v,seed){
    const a=tau*t,q=pulse(t,.2,.79),b=2*a+seed;
    const f=frame(p,-.18+(v===3?.27*sin(a):0),0,.83,.04*sin(b),0,v===4?-1:1);
    oval(f,-.22,.02,.64,.495,-.043,1,-.06,510);
    for(const side of sides){
      for(const s of sides)oval(f,-.22+side*.35+.1*s,.45+.042*sin(4*a+s+side),.124,.32,.09*cos(4*a+s),s===1?0:1,s*.12,66);
    }
    bez(f,-.78,-.16,-1.02,-.095,-.86+.06*sin(b),.38,-1+.09*sin(b),.46,0,-.12);
    oval(f,.388,-.124,.396,.41,0,1,.087,350);
    const flap=.12*sin(3*a)+(v===8?.27*sin(7*a):0);
    oval(f,.16,-.115,.306+.36*flap,.433,-.33+flap,3,.36,246);
    oval(f,.15,-.117,.22+.31*flap,.348,-.33+flap,0,.37,32,.77);
    gem(f,.563,-.178,.83,0,.43);
    const wave=sin(a*2+.36),tx=[1.25,1.39,1.12,1.27,1.15,1.22,1.07,1.31,1.07,1.35][v];
    const ty=[.51-.93*q,.13+.35*wave,-.42+.17*wave,.35+.18*sin(4*a),.24-.74*q,-.07-.38*q,.45-.33*q,-.56,.32+.18*sin(b),-.07+.45*sin(a)][v];
    for(let j=0;j<10;j++){
      const k=.018*j;
      bez(f,.6+k,-.127,.71+k,.87,1.13+k,.72-.43*q,tx+k*.45,ty,j===0||j===9?0:1,.1+.03*sin(j),.59,101);
    }
    if(v===0||v===2||v===5||v===7||v===9)for(let i=0;i<124;i++){
      const d=fract(i*.618+1.6*t),r=.19*sin(i*2.4);
      f(tx+.04-d*(1.04+r),ty-.46*sin(PI*d)+d*(.21+r),.22*cos(i),v===7?4:2,.88*(1-d),1.25);
    }
    if(v===1||v===4||v===6)oval(f,tx+.02,ty-.148,.143,.142,0,4,.08,76);
  }
  const chapters=[
    {name:'镜蝶',draw:moth,dreams:[
      ['鳞粉小径','一只紫蝶左右探路，后翅筛落的金粉点出一条窄径。'],
      ['七枚叶舟','七片叶子围成椭圆，蝶沿叶缘巡游，偶尔合翅掠过空隙。'],
      ['飞近的眼斑','蝶从远处扑向镜头，翅上的金环先于它的身体抵达。'],
      ['打结的航线','蝶忽高忽低地穿过旧航迹，把落下的光尘绕成结。'],
      ['晒一页太阳','蝶落进叶轮，双翅缓缓摊平，让光沿翅脉漫过去。'],
      ['蝶的北极','触角指着看不见的北方，整只蝶在原地转完一周。'],
      ['薄荷邮差','青绿的翅膀搬运一小片金雾，往返两岸。'],
      ['借风横渡','蝶倾斜着身子穿过夜空，尾后的亮点渐次熄灭。'],
      ['花心来客','七片叶子缓转，蝶停在中央轻拍两对大小不同的翅。'],
      ['折返深巷','蝶接连三次转身，每次都惊起一撮闪亮的鳞粉。']
    ]},
    {name:'流萤',draw:fire,dreams:[
      ['萤火的八字','草尖上方有两股灯火交汇，彼此穿过，又回到原点。'],
      ['一阵亮风','金点排成柔软的波浪，从草野的一端传到另一端。'],
      ['丛林灯塔','萤火绕着一根透明的柱子盘升，到顶时只剩一圈微光。'],
      ['藏着的心跳','起初零散的小灯在半空描出一颗心，明暗如同脉搏。'],
      ['河两岸的问候','两圈萤光各自回旋，隔着一道窄窄的黑暗交换亮度。'],
      ['花还没开','虫群抢在黎明前，替草丛画出一朵六瓣花。'],
      ['反方向的雨','每一滴光都从草叶起飞，一直升到夜色深处。'],
      ['吸进一口夏天','一圈小灯收拢又散开，呼吸的空隙能看见透明的翅。'],
      ['拱桥无石','流萤把一座桥架在空中，来回照亮桥面的两条弧。'],
      ['捉迷藏的月亮','明亮的小队贴着暗处的小队绕圈，圆月的边沿忽然缺了几块。']
    ]},
    {name:'背着螺旋',draw:snail,dreams:[
      ['慢递星图','蜗牛横穿一小段黑夜，背上的星图比它走得更快。'],
      ['扩建一间房','蓝色螺壳慢慢撑大，最外一圈星点恰好够它再住一年。'],
      ['坡顶的风','蜗牛仰身向上爬，两根眼柄探向还没有铺好的路。'],
      ['小心敲门','触角和脑袋一起缩回螺壳，过了很久才试探着伸出来。'],
      ['吻一口露','蜗牛把脸伸向一团浮动的露光，眼睛几乎碰到水面。'],
      ['往左的春天','金色的花粉在左边聚拢，蜗牛转向它发亮的一侧。'],
      ['晃动的独木桥','脚底的波纹细细传过，螺壳随着看不见的桥面摇摆。'],
      ['绕过草茎','蜗牛沿狭长的椭圆绕一圈，银亮的足迹追上了触角。'],
      ['戴光环的旅人','一圈细碎的亮点悬在额前，蜗牛把它轻轻举高。'],
      ['发条休假','螺壳里的金线自行转完一圈，小小的主人只走了半步。']
    ]},
    {name:'月兔',draw:rabbit,dreams:[
      ['三跳过夜','兔子分三次跳过一块黑暗，每次在最高处收起后脚。'],
      ['耳朵做屋檐','长耳向两边放平，小兔歪过脑袋，仿佛躲一阵雨。'],
      ['错开一拍','两只耳朵轮流竖起，左耳刚听见的声音跑到了右耳。'],
      ['草浪上浮','草尖轻轻倾斜，兔子被一股气流托到半空，再缓缓降下。'],
      ['果子失重','一颗带叶子的金果从爪间浮起，兔子跟着它踮高了脚。'],
      ['两爪捧月','兔子慢慢举起两只前爪，怀里的月亮越过鼻尖。'],
      ['草尖广播','兔子立在草中听风，两只耳朵不约而同偏向一边。'],
      ['跨过自己的影子','兔子向一侧轻跃，再用第二跳回到草丛中央。'],
      ['睡着的胡须','小兔摇摇晃晃合上眼，六根胡须还在轻轻起伏。'],
      ['月亮接力','金色圆球悬在胸前，两只前爪轮流把它向上托。']
    ]},
    {name:'金枝鹿',draw:deer,dreams:[
      ['林隙轻跑','鹿穿过一道林隙，身上的光斑和交替迈出的长腿一起跳动。'],
      ['低头饮草露','金色鹿角顺着颈线向下倾，最细的分枝擦过草尖。'],
      ['枝头落星','鹿角每一处分叉都接住一颗小星，鹿轻轻点头试它们的重量。'],
      ['飞过一道溪','长腿向前后伸开，一头鹿在空中划出长长的弧。'],
      ['回望山下','鹿朝反方向俯下头，远处的草浪一路传到脚边。'],
      ['一季长角','鹿角从几小截金线长成两棵微型树，随后又缩回冬天。'],
      ['听见草根','鹿把耳朵降到草丛边，静等一道细波传过去。'],
      ['提灯过坡','坡面似乎在倾斜，角尖的灯盏跟着身体一颤一颤。'],
      ['月下换步','鹿迎着月光纵跃，悬空时前后蹄交换了落地次序。'],
      ['金屑迎风','鹿拂过一阵侧风，满角的光点像挂在树上的小果实。']
    ]},
    {name:'夜猫',draw:cat,dreams:[
      ['够不到的光球','猫抬起一只前爪，金球恰好从爪尖上方溜走。'],
      ['缩成逗号','猫闭眼沉下脑袋，背脊和尾巴慢慢卷成一个逗号。'],
      ['耳尖来信','一边耳尖竖起，另一边悄悄转向，猫把脸偏向来信处。'],
      ['尾笔蘸墨','猫尾上下摆动，在空气里写下一笔又一笔紫光。'],
      ['眼前的钟摆','光珠从眼前荡过两回，猫稳稳坐住，只偶尔眨眼。'],
      ['晃椅上的猫','猫随一把无形的椅子左右摇晃，爪子也伸出去保持平衡。'],
      ['捞一颗星','猫向侧面探出爪子，圆圆的星子从胡须下面滑过。'],
      ['尾尖短跑','光球贴着地面忽然上升，尾尖追着它跑了一小段。'],
      ['枕着半个月亮','猫睡得越来越沉，腮帮靠向肩膀，弯尾在身后守夜。'],
      ['左手的游戏','猫换个方向坐好，两只小爪交替拨弄一颗悬空的珠子。']
    ]},
    {name:'织夜者',draw:spider,dreams:[
      ['垂直电梯','八足小客沿一根银丝下降，在网底停留片刻又爬回来。'],
      ['旋转的阁楼','蛛网在背后转过一段角度，织网者始终悬在中央。'],
      ['十二根琴弦','蜘蛛上下弹动，十二根放射状的丝把震动传向边缘。'],
      ['露珠交班','一圈丝线暗下去，下一圈露珠沿着辐条接力亮起。'],
      ['网心落雨','一声看不见的雨滴落下，密密的涟漪从网心走向四周。'],
      ['偏心的天平','蜘蛛慢慢移向一侧，金色水珠从七条蛛丝上滑过。'],
      ['收回长线','长长的吊丝一点点缩短，八条腿交替勾住更高的网眼。'],
      ['横穿露场','蜘蛛左右巡查露珠，身后的悬丝被拉成不断变化的弧。'],
      ['六角帐篷','一张六边形的网被风撑起，成对的网面轮流鼓动。'],
      ['倒挂的舞步','蜘蛛在十三根长丝间翻身，围着自己的吊线转过一整圈。']
    ]},
    {name:'狐踪',draw:fox,dreams:[
      ['嗅到微光','狐狸把鼻尖探进草间，尾端那一撮白光留在身后。'],
      ['穿林小跑','一条金狐踏着轻快的小步赶路，蓬松的尾巴拖出波浪。'],
      ['一跃成弓','狐狸把身体弯成一道弓，长尾高高扬起，越过空地。'],
      ['雪粒入耳','白色微粒逆着重力上升，狐狸低头又抬头，想听清雪声。'],
      ['坡上回声','狐狸站在斜坡上调整重心，轻轻扫过草尖的尾巴压低了。'],
      ['藏鼻尖的围巾','狐狸把脸藏向前胸，尾尖从身后兜过来，蜷成一条围巾。'],
      ['草海打拍子','尾巴来回甩动，草叶随着尾风一排排弯下。'],
      ['穿过逆雪','狐狸从上升的银屑中跳起，半空的白尾几乎和雪融为一体。'],
      ['换一边守夜','狐狸朝左边的暮色守望，只有耳朵和尾尖还在活动。'],
      ['金雨照路','一场从地面升起的金雨穿过狐尾，像一群刚认路的灯。']
    ]},
    {name:'刺球漫游',draw:hedgehog,dreams:[
      ['把路藏起来','刺猬缩起脚，背上的细针合拢成半个球，片刻后又探出鼻子。'],
      ['第一颗野果','一颗圆果从远处移到背上，被几根细针稳稳接住。'],
      ['青果归途','刺猬背着一枚绿果向左转，头顶的小叶子轻轻摇晃。'],
      ['踏平草尖','小脚交替迈过草尖，背上的金针在脚步里颤动。'],
      ['一排排起立','一阵微风点过针背，细针从头到尾依次伸直。'],
      ['果核的摇篮','一枚小果沿着圆背晃来晃去，像睡在针尖上的摇篮。'],
      ['四颗小太阳','四颗亮果在空中错身而过，刺猬的背成了一条运输带。'],
      ['滚下小丘','小刺猬把头藏好，团身滚出一段弧线，又伸出脚来。'],
      ['把秋天背回家','三片果叶从针丛上方掠过，果子在不同高度轻轻相撞。'],
      ['松开的车轮','一只会滚动的刺球在途中伸开小脚，晃了晃又继续前进。']
    ]},
    {name:'象鼻喷泉',draw:elephant,dreams:[
      ['抬起一口泉','象鼻从脚边举到额前，向背后洒出一串青色的水点。'],
      ['金球摇篮','象鼻托住一颗金球，沿着柔软的波浪来回升降。'],
      ['泼一弯月牙','高高卷起的长鼻划过半空，水线留下薄薄的月牙。'],
      ['慢步过桥','象的四脚错开落下，长鼻和短尾在桥面两头摆动。'],
      ['举起西边的太阳','大象朝左站好，把鼻尖上的圆日一点点抬上天空。'],
      ['耳边的清凉','一股青泉越过额头，巨大的耳朵跟着水声扇动。'],
      ['小心递出','象鼻贴近地面，把球向上送出一点，又小心接住。'],
      ['黄金细雨','大象向高处喷出金粉，光点越过头顶，悄悄落到背后。'],
      ['两阵耳风','大耳朵像两把折扇快速开合，鼻尖迟了一拍才跟着摇摆。'],
      ['起伏的喷泉','象鼻缓缓上下荡动，喷出的每一列水珠都落在不同高度。']
    ]}
  ];
  return {key:'wild',name:'万物轻眠',chapters};
});
