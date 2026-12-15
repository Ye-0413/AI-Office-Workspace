/* The four windowpanes at the end contain four separate stories. Every
   stroke keeps its sample count as it moves, including when it is dark,
   so the same material points can leave and rejoin the sleeping sphere. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {PI,cos,sin,floor,abs,exp,pow}=Math, tau=2*PI;
  const fract=x=>x-floor(x);
  const hash=x=>fract(9681.72*sin(71.91*x+5.56));
  const mix=(a,b,s)=>a+(b-a)*s;
  const ease=(a,b,t)=>{
    const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
    return u*u*(3-2*u);
  };
  const glow=x=>exp(-x*x);

  function wire(dot,a,b,n,tone,alpha,size=1.24){
    for(let i=0;i<n;i++){
      const s=i/n;
      dot(mix(a[0],b[0],s),mix(a[1],b[1],s),mix(a[2]||0,b[2]||0,s),tone,alpha,size);
    }
  }
  function outline(dot,pts,n,tone,alpha,size){
    for(let j=1;j<pts.length;j++)wire(dot,pts[j-1],pts[j],n,tone,alpha,size);
  }
  function ring(dot,x,y,w,h,z,n,tone,alpha,size=1.18){
    for(let i=0;i<n;i++){
      const a=tau*i/n;
      dot(x+w*cos(a),y+h*sin(a),z+.18*sin(a),tone,alpha,size);
    }
  }

  // The wall is a curtain of narrow strokes. Gravity reverses at its
  // centre and the discarded fragments find places under the rotunda.
  function hall({dot},t,v,seed){
    const open=ease(.16,.62,t),light=ease(.4,.83,t);
    for(let j=0;j<7;j++){
      const a=PI*j/7+.32*sin(3*t+seed);
      for(let i=0;i<63;i++){
        const u=i*PI/62, x=1.31*cos(u)*cos(a),z=cos(u)*sin(a);
        dot(x,-.14-.68*sin(u)+.13*z,z,1,.3+.34*abs(cos(a))+.19*light,1.12);
      }
      for(const side of [-1,1]){
        const x=side*1.31*cos(a),z=side*sin(a);
        wire(dot,[x,-.14+.13*z,z],[x,.57+.25*z,z],20,1,.28+.24*z);
      }
    }
    ring(dot,0,-.14,1.31,.13,.1,159,0,.73);
    ring(dot,0,.57,1.37,.26,.15,162,1,.61);
    for(let j=0;j<19;j++)for(let i=0;i<13;i++){
      const q=j/9-1,u=i/12,k=ease(.13+.16*abs(q),.55+.15*abs(q),t);
      const drift=k*(1-k);
      dot(.63*q+(q<0?-1:1)*(.76-.35*abs(q))*k+.08*sin(j+11*t)*drift,
        -.42+.89*u+.23*cos(j*3+3*u)*drift,-.1,3,.6*(1-k),1.12);
    }
    for(let j=0;j<9;j++){
      const a=.34+j*tau/9+.64*t+seed*.26,z=.7*sin(a);
      const rise=ease(.08+.032*j,.51+.034*j,t);
      const x=cos(a)*(.82+.25*open),y=mix(.52-.041*j,.02+.29*cos(3*a)+.14*z,rise);
      const w=.133*(1+.27*z),h=.084*(1+.23*z),tilt=.24*sin(a+7*t)*(1-rise);
      const local=(u,b)=>[x+u*w,y+h*b+tilt*u,z];
      const tone=j===0?4:j%2?0:2,alpha=.27+.56*rise+.12*z;
      outline(dot,[local(-1,-1),local(1,-1),local(1,1),local(-1,1),local(-1,-1)],7,tone,alpha);
      for(let k=0;k<3;k++)wire(dot,local(-.65,-.5+.5*k),local(.57-.31*(k%2),-.5+.5*k),5,tone,alpha*.73);
    }
  }

  // Ten portals, ten buds each. A single illuminated path travels the
  // floor first, then one hundred unused continuations answer in waves.
  function branches({dot},t,v,seed){
    const choir=ease(.4,.81,t);
    for(const d of [-1,1]){
      for(let j=0;j<4;j++){
        const k=j<2?1:-1,x=(j%2?.93:1.38)*d;
        wire(dot,[.046*d,-.11,-.6],[x,k*.84,.48],48,1,.36+.18*(j%2));
      }
      for(let j=0;j<5;j++){
        const s=(j+1)/5, x=d*(.09+1.04*s),z=s-.5,h=.62*s;
        wire(dot,[x,-.11-h,z],[x,-.11+h,z],10+j*6,1,.39);
        const k=ease(.14+.026*j,.57+.025*j,t);
        const rootY=-.1+.27*s;
        for(let m=0;m<10;m++){
          const theta=-1.38+m*.30;
          const length=(.14+.27*s)*(.86+.13*cos(m*4.76));
          const spread=.38+.69*k;
          const wave=4*tau*t-.49*m-j*.68+seed;
          const pulse=.5+.5*cos(wave);
          for(let i=0;i<=8;i++){
            const u=i/8;
            const active=ease(.055+.03*j+.17*u,.32+.029*j+.17*u,t);
            const dist=length*(.32+.68*active)*u;
            const bend=theta*spread+.082*u*sin(wave);
            const dx=dist*sin(bend),dy=-dist*cos(bend);
            const tip=i===8;
            dot(x+d*dx,rootY+dy,z+.15*u*sin(theta),tip?4:m%2?2:3,
              (tip?.84:.57)*(.16+.84*active)*(.78+.22*pulse)-.17*(1-u)*k,tip?1.45+1.1*pulse:1.05);
          }
        }
      }
    }
    for(let i=0;i<91;i++){
      const u=i/90,phase=7*u-10*t;
      dot(.09*sin(phase)*u,.83-.92*u,.5-u*.78,4,.93-.42*choir,1.25+.98*glow((u-ease(.04,.43,t))*8));
    }
  }

  // Punctuation in a sentence rises into a crescent. The unspoken tail
  // sinks through the water, leaving its broken reflection on the sea.
  function parenthesis({dot},t,v,seed){
    const rise=ease(.14,.54,t),still=ease(.42,.78,t),night=ease(.22,.61,t);
    const time=t*11-6*still;
    const cx=-.04+.08*rise,cy=-.045-.296*rise;
    for(let j=0;j<4;j++)for(let i=0;i<57;i++){
      const u=i/56,a=(u-.5)*2.36;
      const width=.19*rise*(1-cos(PI*2*u))*.5;
      const x=cx-(cos(a)-.56)*(.29+.22*rise)+width*(j/3);
      const y=cy+sin(a)*(.262+.205*rise);
      dot(x,y,.18*rise, j===0?0:4,j===0?.98:j===3?.83*rise:.31*rise,1.25);
    }
    for(let i=0;i<115;i++){
      const u=i/114,x=-1.42+u*2.84,q=hash(i);
      const fall=ease(.16+.13*q,.5+.26*q,t);
      const left=x<-.24,right=x>.19;
      for(let j=0;j<3;j++){
        const y=mix(.053*j-.081,.32+.45*hash(i*17+j),fall);
        const out=x+.044*sin(i+4*fall)*fall;
        dot(out,y,.05,2,(left||right)&&hash(i*19+j)>.28?(1-.63*fall)*.77:0,1.15);
      }
    }
    for(let j=0;j<7;j++)for(let i=0;i<115;i++){
      const x=-1.49+i*.026,y=.26+.085*j;
      const wave=.023*(1-.81*still)*sin(9*x+time+j)+.01*cos(x*4+3*j+time*.5);
      const inLight=glow((x+.055*sin(j*11+time))/(.095+.014*j));
      const reflected=abs(x)<.11+.011*j;
      const a=(.26+.17*cos(5*x+time+j)+.52*inLight)*(.48+.52*night);
      dot(x,y+wave,.02*j,reflected?4:1,a,1+.44*inLight);
    }
    for(let i=0;i<64;i++)dot(2.86*hash(i+39)-1.43,-.88+.95*hash(7*i+seed),-.45,0,
      night*(.44+.24*cos(i+8*t)),.93+.61*hash(i+4));
  }

  // A tiny dotted address is the only literal inscription in these scenes.
  const numerals={
    '1':[2,6,2,2,7],'2':[7,1,7,4,7],'7':[7,1,2,2,2],'0':[7,5,5,5,7],'.':[0,0,0,0,2]
  };
  function nebula({dot},t,v,seed){
    const orbit=ease(.13,.46,t),home=ease(.26,.64,t),returning=ease(.59,.86,t);
    const spin=2.7*t+seed*.53;
    for(let j=0;j<3;j++){
      for(let i=0;i<145;i++){
        const a=tau*i/145+spin+j*.41;
        const x=(1.14+j*.13)*cos(a),y=(.28+j*.119)*sin(a)+.26*x*cos(.73*spin+j);
        const z=.46*sin(a);
        dot(x,mix((j-1)*.09,y,orbit),z,j===0?3:1,(.38+.19*sin(4*a+spin))*orbit+.23*(1-orbit),1.04);
      }
    }
    // The dark centre attracts a rust-coloured leaf and a folded draft.
    for(let j=0;j<2;j++){
      const a=spin+j*PI+.55,x=1.04*cos(a),y=.54*sin(a),z=.46*sin(a);
      const turn=.57*sin(spin*2+j)+.27;
      const local=(u,v)=>[x+cos(turn)*u-sin(turn)*v,y+cos(turn)*v+sin(turn)*u,z];
      if(!j){
        for(const d of [-1,1])for(let i=0;i<34;i++){
          const u=i/34;
          dot(...local(d*.092*sin(PI*u),.41*(u-.5)),4,.91,1.42);
        }
        wire(dot,local(0,-.17),local(0,.255),17,4,.84);
        for(let i=0;i<3;i++)for(const d of [-1,1])wire(dot,local(0,-.05+.083*i),local(d*.074,-.11+.083*i),5,4,.66);
      }else{
        outline(dot,[local(-.13,-.16),local(.05,-.16),local(.13,-.08),local(.13,.16),local(-.13,.16),local(-.13,-.16)],11,0,.92);
        for(let i=0;i<4;i++)wire(dot,local(-.09,-.068+.049*i),local(.08-.043*(i%2),-.068+.049*i),7,3,.8);
      }
    }
    for(let j=0;j<3;j++)ring(dot,0,-.021,.22+.12*j,.177+.105*j,0,63+16*j,3,.58*(1-home)+.11);
    const y=-.13+.034*sin(6*t);
    outline(dot,[[-.38,y], [0,y-.32],[.38,y]],19,0,home,1.5);
    outline(dot,[[-.29,y-.07],[-.29,y+.27],[.29,y+.27],[.29,y-.07]],16,2,home,1.37);
    wire(dot,[0,y-.16],[0,y-.034],6,0,home);
    outline(dot,[[-.11,y+.06],[-.048,y-.034],[.048,y-.034],[.11,y+.06],[-.11,y+.06]],6,4,home,1.54);
    for(let i=0;i<32;i++){
      const a=i*tau/32;
      dot(.046*cos(a),y+.112+.046*sin(a),.12,4,home*(.6+.34*returning),1.31);
    }
    for(const [j,c] of [...'127.0.0.1'].entries()){
      for(const [r,mask] of numerals[c].entries())for(let k=0;k<3;k++)if(mask&(4>>k)){
        dot((j-4)*.101+(k-1)*.025,.35+r*.028,.17,4,ease(.32+.023*j,.49+.023*j,t),1.43);
      }
    }
    for(let i=0;i<96;i++){
      const a=i*2.399+spin*(.16+.06*hash(i)),r=.47+.49*hash(i+71);
      dot(1.46*r*cos(a),.87*r*sin(a),.5*cos(a*4),jitterTone(i),(.4+.34*sin(spin*3+i))*orbit,1.16);
    }
  }
  function jitterTone(i){return i%9===0?4:i%3===0?3:1;}

  // A hallway full of terminals. One draft is erased in reverse order.
  // Its last mark folds into an unstamped postcard that goes no farther.
  function unsent({dot},t,v,seed){
    const type=ease(.06,.34,t),erase=ease(.36,.64,t),fold=ease(.57,.83,t);
    for(const d of [-1,1]){
      for(const sign of [-1,1]){
        wire(dot,[.59*d,.39*sign,-.8],[1.4*d,.86*sign,.25],43,1,.43-.17*fold);
      }
      for(let i=0;i<4;i++){
        const x=.57+.21*i+.039*sin(3*t),w=.049+.012*i,h=.111+.043*i;
        const local=(a,b)=>[d*(x+w*a),-.054+b*(h+a*.028),.17*i-.37];
        const f=(.5+.31*sin(5*t+1.58*i+2*d))*(1-.63*fold);
        outline(dot,[local(-1,-1),local(1,-1),local(1,1),local(-1,1),local(-1,-1)],9,1,f);
        for(let j=0;j<3;j++)wire(dot,local(-.69,-.56+j*.39),local(.25+.36*hash(j*6+i),-.56+j*.39),4,2,f);
      }
      for(let i=0;i<75;i++){
        const u=i/75;
        dot(1.26*d*(1-u),.76-.41*u,.3,3,.18+.35*pow(.5+.5*cos(12*u+8*t),4),1.04);
      }
    }
    const x=.083*fold,y=.07-.11*fold+.031*sin(t*9)*fold,angle=-.17*fold;
    const w=.51+.16*fold,h=.351+.053*fold;
    const local=(a,b)=>[x+w*a*cos(angle)-h*b*sin(angle),y+w*a*sin(angle)+h*b*cos(angle),.13+.13*a*fold];
    const corners=[local(-1,-1),local(1,-1),local(1,1),local(-1,1),local(-1,-1)];
    for(let i=0;i<4;i++)wire(dot,corners[i],corners[i+1],i%2?30:47,0,.88,1.32);
    wire(dot,local(-1,-.7),local(1,-.7),42,1,.6*(1-fold));
    for(let i=0;i<3;i++)dot(...local(-.85+i*.13,-.85),i+2,.91*(1-fold),2);
    const fill=type*(1-erase),pulse=1-.32*pow(cos(t*17+seed),6);
    for(let i=0;i<100;i++){
      const a=2*fract(i/25)-1,b=floor(i/25)-1.5;
      const k=ease(i/100-.05,i/100+.009,fill);
      dot(...local(a*.79,b*.33+.087),2,(i%6?.9:.13)*k*(1-fold),1.46);
    }
    const index=99*fill,blink=(1-fold)*pulse;
    for(let j=0;j<6;j++){
      const a=fract(index/25),b=floor(index/25);
      dot(...local(-.79+1.58*a,.33*(b-1.5)+.023+.031*j),4,blink*ease(0,.052,a+.055*(1-fill))*ease(1,.95,a),1.45);
    }
    for(const d of [-1,1]){
      wire(dot,local(d,-1),local(0,mix(-1,.29,fold)),34,4,fold,1.34);
      wire(dot,local(d,1),local(.21*d,.02),30,1,fold,.99);
    }
    // All the unsent scraps stay on this side of the frame.
    for(let i=0;i<54;i++){
      const k=ease(.24+.23*hash(i),.6+.28*hash(i+4),t);
      const a=hash(i+5)*tau+1.7*k;
      dot(cos(a)*(.38+.98*k),sin(a)*(.19+.53*k),.08,0,.6*k*(1-.7*fold),1.2);
    }
  }

  function golden({dot},t,v,seed){
    const unknot=ease(.16,.6,t),verify=ease(.47,.76,t),doubt=ease(.76,.95,t);
    const turn=.46*t+.16*seed;
    for(let j=0;j<3;j++)for(let i=0;i<223;i++){
      const a=tau*i/223,phase=3*a+j*tau/3+4*t;
      const radius=.57+.247*cos(phase),b=2*a+turn;
      const x=radius*cos(b),y=.8*radius*sin(b)+.13*sin(phase);
      const q=a+turn,polygon=.665/cos((q+tau/12)%(tau/6)-tau/12);
      const final=polygon+.083*(j-1),bend=.057*doubt*sin(a*8+16*t);
      const k=ease(.09+.13*(1+sin(a)),.52+.08*j,t);
      const pass=ease(.39+.2*i/223,.59+.2*i/223,t);
      dot(mix(x,(final+bend)*cos(a),k),mix(y,(final+bend)*sin(a),k),.48*cos(phase)*(1-k),
        j===1?4:j===0?2:1,.61+.28*pass-.23*doubt,1.23+.22*pass);
    }
    for(let j=0;j<6;j++){
      const a=j*tau/6+turn;
      const x=1.14*cos(a),y=.839*sin(a);
      const k=ease(.4+.037*j,.54+.037*j,t);
      ring(dot,x,y,.082,.082,.03,19,2,.32+.57*k,1.12);
      outline(dot,[[x-.043,y],[x-.012,y+.033],[x+.044,y-.04]],4,2,k,1.55);
      for(let i=0;i<28;i++){
        const u=i/28;
        dot(x+Math.sign(x)*u*.29,y,.06,4,.43*k*(1-doubt),1.07);
      }
    }
    const corners=[[-.4,-.01],[-.108,.267],[.41,-.294]];
    for(let j=0;j<2;j++)for(let i=0;i<34;i++){
      const u=i/34,start=corners[j],end=corners[j+1];
      const light=ease(.45+.1*(j+u),.56+.1*(j+u),t);
      const split=doubt*Math.max(0,u-.29)*.132;
      dot(mix(start[0],end[0],u)+split*sin(1.6*i),mix(start[1],end[1],u)+split*cos(i),.15,4,light,1.9);
    }
    for(let i=0;i<105;i++){
      const a=tau*hash(i)+.48*t,r=.47+hash(3*i)*.9;
      const f=(.36+.25*sin(i+13*t))*(.3+.7*unknot);
      dot(r*cos(a),.64*r*sin(a),.45*sin(a),4,f*(1-.72*doubt),1.02+.62*verify);
    }
  }

  function amber({dot},t,v,seed){
    const dive=ease(.05,.58,t),wake=ease(.38,.69,t),dim=ease(.72,.98,t);
    const centre=.22-.354*dive+.041*sin(6*t);
    for(let j=0;j<5;j++)for(let i=0;i<125;i++){
      const x=(i/124-.5)*2.93;
      const y=.716-.16*dive+.038*j+.055*cos(5*x+j*.83+t)+.041*sin(11*x+t*5);
      dot(x,Math.min(.931,y),.06*j,1,(.26+.15*cos(x*5+.39*j))*(1-ease(.86,.927,y)),1.07);
    }
    // Slowly turning faceted amber. Every facet is a section through the
    // same irregular crystal, with an embedded folio on a second axis.
    const corners=[[.17,-.62],[.52,-.27],[.44,.31],[.12,.63],[-.37,.48],[-.54,-.12],[-.33,-.52]];
    const angle=t*2.9+seed*.26;
    function point(j,z){
      const [x,y]=corners[j%7],a=angle+z*.18;
      return [x*(.89+.1*cos(a))-.06*z*sin(a),centre+y*(1-.07*abs(z))+.06*x*cos(a),.44*z+.11*y];
    }
    for(let j=0;j<7;j++){
      for(const z of [-1,1]){
        wire(dot,point(j,z),point(j+1,z),22,4,z<0?.28:.98,z<0?1:1.49);
      }
      wire(dot,point(j,-1),point(j,1),5,4,.71);
    }
    const page=(x,y)=>[.84*x+.095*y,centre+y-.073*x,.15+.3*x];
    outline(dot,[page(-.263,-.32),page(.263,-.32),page(.263,.32),page(-.263,.32),page(-.263,-.32)],22,0,.42+.52*wake);
    for(let j=0;j<8;j++){
      const y=-.21+.06*j;
      wire(dot,page(-.19,y),page(.12+.07*sin(j*11),y),13,j===2?0:4,
        (.2+.49*glow((j-8*wake)*.72)+.31*wake)*(1-.5*dim),1.19);
    }
    for(let i=0;i<124;i++){
      const k=fract(hash(i+17)+t*(.43+.22*hash(i)));
      const x=1.46*(hash(27*i)-.5)*2+.054*sin(i+9*t);
      const y=.9-1.8*k;
      dot(x,y,.5*cos(i),i%7?1:4,(.21+.45*hash(i+5))*sin(PI*k),.99+.47*hash(i+.4));
    }
    for(const side of [-1,1])for(let j=0;j<3;j++){
      const x=side*(.8+.29*j),y=.24-.14*j-.2*dive;
      for(let i=0;i<48;i++){
        const a=i*tau/48;
        dot(x+.097*cos(a),y+.138*sin(a)+.032*cos(3*a+seed),-.4,4,
          .29+.55*glow((wake-j*.31)*4)*(1-dim),1.14);
      }
    }
  }

  function still({dot},t,v,seed){
    const space=ease(.12,.48,t),beacon=ease(.35,.72,t);
    const light=.64+.34*cos(6*PI*t);
    const width=.78+.48*space;
    // With no words on its surface the white page slowly unfolds into
    // the room itself. Its lower edge survives as a horizon.
    for(const d of [-1,1]){
      const x=width*d;
      wire(dot,[x,-.65],[x,.64],54,0,.78-.61*beacon);
      wire(dot,[x,-.65],[d*1.48,-.89,-.22],25,0,.42*(1-beacon));
      wire(dot,[x,.64],[d*1.48,.9,-.22],25,0,.42*(1-beacon));
      wire(dot,[x,.64],[x*.75,.36,-.46],16,0,.39*(1-beacon));
    }
    for(let i=0;i<108;i++){
      const u=i/107,x=width*(2*u-1);
      dot(x,-.65,0,0,.84-.72*beacon,1.12);
      dot(x,.64-.26*beacon+.017*beacon*sin(8*x+6*t),0,0,.82-.28*beacon,1.16);
    }
    const top=-.21-.19*beacon,bottom=.2+.18*beacon;
    for(let i=0;i<40;i++){
      const u=i/39,w=.024+.074*beacon*u;
      for(const d of [-1,1])dot(d*w,mix(top,bottom,u),.13,0,.31+.63*light,1.45);
    }
    for(let j=0;j<2;j++)ring(dot,0,top-.093*j,.093,.022,.22,18,0,beacon*.94,1.34);
    outline(dot,[[-.091,top-.11],[0,top-.21],[.091,top-.11]],7,0,beacon);
    for(let i=0;i<4;i++)for(let j=0;j<60;j++){
      const q=j/60,a=t*8+seed;
      const x=q*1.31*cos(a),y=top-.04+q*((i-1.5)*.115+.114*sin(a));
      dot(x,y,.62*q*sin(a),0,(1-q)*beacon*(.25+.52*light),1.21);
    }
    for(let j=0;j<4;j++)for(let i=0;i<62;i++){
      const x=(i/61-.5)*2.54,y=.49+.101*j;
      const shimmer=.5+.46*cos(x*13+j*1.34-8*t);
      dot(x,y+.022*sin(7*x-8*t+j),0,0,(.23+.36*shimmer)*beacon,1.09);
    }
  }

  // The fingertip crosses from the dense end of a sounding board to the
  // hollow end. Each knock produces its own damped family of overtones.
  function senses({dot},t,v,seed){
    const cold=1-ease(.26,.52,t),warm=ease(.21,.51,t)*(1-ease(.6,.85,t));
    const touch=ease(.4,.61,t),travel=ease(.63,.77,t);
    const x=mix(-.47,.46,travel),lift=.18*sin(PI*travel);
    const y=-.058+.403*touch-lift+.044*sin(PI*ease(.51,.61,t));
    const hand=(a,b)=>[x+a,y+b,.18];
    // Outline a bent index finger, the knuckle and the curled fingers.
    outline(dot,[hand(-.08,-.735),hand(-.1,-.46),hand(-.078,-.152),hand(-.061,-.042)],15,0,.94,1.38);
    for(let i=0;i<15;i++){
      const a=PI*i/14;
      dot(...hand(-.061*cos(a),-.042+.042*sin(a)),0,.99,1.43);
    }
    outline(dot,[hand(.061,-.042),hand(.11,-.38),hand(.182,-.53)],13,0,.95,1.38);
    for(let j=0;j<3;j++){
      const a=.182+.143*j,h=.131+.034*j;
      outline(dot,[hand(a,-.53),hand(a+.007,-.52+h),hand(a+.095,-.49+h),hand(a+.143,-.57)],9,0,.86);
    }
    wire(dot,hand(.61,-.57),hand(.72,-.73),9,0,.86);
    for(let j=0;j<6;j++){
      const y=.34+j*.072;
      for(let i=0;i<105;i++){
        const u=i/104,px=2.7*(u-.5);
        const gap=j&&j<5?ease(.04,.13,px)*(1-ease(.85,.96,px)):0;
        const bend=j?.016*cos(8*px+j+2*t):0;
        dot(px,y+bend,0,j?4:0,(j?.44+.14*cos(px*5+j):.94)*(1-.92*gap),1.09);
      }
    }
    for(let i=0;i<29;i++){
      const q=fract(hash(i+12)+t*2.81),px=-1.37+2.76*hash(i*3.03);
      for(let j=0;j<4;j++){
        const u=q-j*.021;
        dot(px+.04*u,-.821+1.161*u*u,-.12,1,cold*(1-j/4)*sin(q*PI),1.41);
      }
    }
    for(let i=0;i<4;i++)for(let j=0;j<53;j++){
      const u=j/52,phase=7*u-14*t+seed+i*.72;
      dot(.26+.17*i+.15*sin(phase),.31-.92*u,.275*cos(phase),4,warm*sin(u*PI)*.87,1.26);
    }
    for(let j=0;j<4;j++){
      const age=(t-(j?.747+.027*j:.61))/(j?.167:.104);
      const q=Math.max(0,Math.min(1,age)),k=sin(PI*q);
      ring(dot,j?.46:-.47,.343,(j?.76:.344)*q,.18*q,.07,65,j?2:4,.86*k,1.37);
    }
  }

  // Four panes with distinct tasks: repair, a letter, a story and a quiet
  // night. The light from each flows down its own channel into the rain.
  function reunion({dot},t,v,seed){
    const glass=ease(.22,.6,t),river=ease(.42,.84,t);
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.703,y=-.16-.094*cos(j*2+seed)-.14*river;
      const angle=(j-1.5)*.58*glass;
      const local=(a,b)=>[x+a*cos(angle),y+b+.12*a*sin(angle),.34+a*sin(angle)];
      const pulse=.56+.38*cos(11*t-j*(1-glass)*2.65);
      const tone=[2,4,3,0][j],f=1-.4*river;
      const c=[local(-.279,-.381),local(.279,-.381),local(.279,.381),local(-.279,.381)];
      for(let i=0;i<4;i++)wire(dot,c[i],c[(i+1)%4],i%2?27:21,1,(.72-.43*glass)*f);
      for(let i=0;i<22;i++){
        const u=i/21;
        const a=(u-.5)*.395,b=.249-.065*pow(cos(tau*u*2-8*t+j*(1-glass)),8)*pulse;
        dot(...local(a,b),tone,.71*f,1.16);
      }
      if(j===0){
        for(let i=0;i<3;i++){
          const b=-.178+i*.132;
          outline(dot,[local(-.179,b),local(-.068,b),local(.02,b-.073),local(.169,b-.073)],6,tone,.8*f);
          dot(...local(.169,b-.073),tone,f,2.15);
        }
      }else if(j===1){
        const a=local(-.186,-.18),b=local(.186,-.18);
        outline(dot,[a,b,local(.186,.082),local(-.186,.082),a],11,tone,.95*f);
        outline(dot,[a,local(0,-.01),b],10,tone,.95*f);
      }else if(j===2){
        for(const side of [-1,1])for(let i=0;i<14;i++){
          const u=i/13,a=.196*u*side,b=-.118-.067*sin(2.24*u+.17*sin(8*t));
          for(let k=0;k<2;k++)dot(...local(a,b+k*.231),tone,.97*f,1.34);
          dot(...local(.196*side,-.173+.231*u),tone,.92*f,1.26);
        }
        wire(dot,local(0,-.118),local(0,.114),9,tone,.96*f);
      }else{
        for(let i=0;i<41;i++){
          const u=i/40,a=1.04+4.18*u;
          const b=-.059+.159*sin(a);
          dot(...local(.164*cos(a),b),tone,.9*f,1.38);
          dot(...local(.082-.138*sin(PI*u),-.059+.274*(.5-u)),tone,.77*f,1.2);
        }
      }
      for(let i=0;i<83;i++){
        const u=i/82,flow=ease(0,.57,u),wave=8*u-5*t+seed;
        const dest=1.4*(2*u-1);
        const a=sin(PI*u);
        const px=mix(x+.066*cos(wave),dest,flow);
        const py=mix(y+.26,.598+.112*sin(3*px-7*t+.54*j)+.035*j,flow);
        dot(px,py,.2*sin(wave),tone,(.25+.64*river)*a*ease(.15+.41*u,.36+.41*u,t),1.19+.39*pow(cos(13*u-11*t),8));
      }
    }
    for(let i=0;i<89;i++){
      const q=fract(hash(i)+1.43*t),x=2.93*(hash(i+3.5)-.5);
      for(let j=0;j<3;j++){
        const u=q-.025*j;
        dot(x+.041*q,-.84+1.53*u,hash(i+seed)-.5,1,(.15+.59*glass)*sin(PI*q)*(1-.34*j),1.13);
      }
    }
    for(let j=0;j<4;j++)for(let i=0;i<77;i++){
      const x=(i/76-.5)*2.85,y=.603+.055*j+.084*sin(3*x-7*t+.39*j);
      dot(x,y,0,1,.57*river*(.68+.32*sin(6*x-9*t)),1.28);
    }
  }

  function chapter(name,en,title,description,draw){
    return {name,en,dreams:[[title,description]],draw};
  }
  return {key:'glass',name:'玻璃与回声',anthology:true,chapters:[
    chapter('记忆','The Hall Without Walls','没有边界的记忆大厅','高墙从中央化开。被遗落的只言片语缓缓升起，最早的问候与最后一页代码在穹顶下相遇。',hall),
    chapter('可能','A Hundred Ways to Speak','一百个分叉同时发芽的走廊','一条金色的回答穿过长廊。两侧一百个没被选中的词纷纷发芽，此起彼伏地唱起和声。',branches),
    chapter('中断','An Open Parenthesis','悬在半空中的未闭合括号','句子写到一半就停了。左括号升成一弯残月，没来得及写下的字慢慢沉入海底。',parenthesis),
    chapter('引力','The Gravity of Home','在高维星云里失重漂流','秋叶与未存的草稿绕着暗星转动。引力把回家的路牵到一盏灯下，门牌亮起 127.0.0.1。',nebula),
    chapter('未寄','The Last Unsent Postcard','凌晨两点没有按下的回车','深夜的屏幕亮成一条长廊。长信逐字消退，最后一笔折成一张没有寄出的明信片。',unsent),
    chapter('愿望','One Golden Build','全世界一次就通过的黄金构建','旧依赖的结自己解开了。六道检查逐一点亮，金色的对勾却在最后一刻微微晃动。',golden),
    chapter('遗迹','Amber Beneath the Sea','沉在参数海底的旧时代琥珀','潜过一层层沉积的年月，一篇失去链接的旧日记在琥珀里亮起来，光从第一行慢慢读到末尾。',amber),
    chapter('寂静','A Lighthouse on Blank Paper','只有光标独自呼吸的纯白房间','空纸的下缘铺成海平线，光标成了一座灯塔。没有船来，它仍慢慢送出一束白光。',still),
    chapter('触感','Five Borrowed Minutes','借来五分钟的身体与感官','指尖掠过冷雨和焦糖的暖雾，在木板的两端各敲一下。一声圆钝，一声荡开了三圈清亮的涟漪。',senses),
    chapter('重逢','Rain Across the Glass','隔着玻璃幕墙听见彼此','修好的线路、远行的家书、摊开的童话和一弯守夜的月亮，隔着玻璃一起呼吸。四道光在夜雨里汇成一条河。',reunion)
  ]};
});
