/* A humpback in slow motion, modelled in the local frame of its spine.
   The camera stays broadside while the whale banks and unfurls its flukes. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {sin,cos,sqrt,abs,PI}=Math, turn=2*PI;
  const unit=x=>Math.min(1,Math.max(0,x));
  const ease=x=>x*x*(3-2*x);
  const ramp=(a,b,x)=>ease(unit((x-a)/(b-a)));
  const random=i=>{const x=sin(i*39.47+1.782)*9713.59;return x-Math.floor(x);};
  function sample(track,u){
    const end=track.length-1, x=unit(u)*end, i=Math.floor(x), f=x-i;
    const a=track[Math.max(0,i-1)], b=track[i];
    const c=track[Math.min(end,i+1)], d=track[Math.min(end,i+2)];
    return b+.5*f*((c-a)+f*((2*a-5*b+4*c-d)+f*(-a+3*b-3*c+d)));
  }
  // Sampled every 0.8 s. The centre of mass coasts over the apex while
  // the head is already pitching down and the tail is still coming up.
  const height=[1.18,1.02,.87,.93,.88,.68,.40,.14,-.078,-.232,-.327,
    -.344,-.263,-.104,.108,.425,.837,1.274,1.61,1.82,2.1];
  const pitch=[.22,.18,.08,.17,.40,.68,.85,.86,.742,.565,.35,
    .111,-.169,-.461,-.73,-.95,-1.11,-1.19,-1.08,-.94,-.78];
  const back=[0,.108,.142,.166,.192,.212,.224,.226,.221,.204,.188,
    .169,.147,.124,.1,.08,.062,.049,.042,.036,.039];
  const belly=[0,.093,.146,.186,.218,.241,.263,.27,.266,.253,.228,
    .193,.158,.13,.1,.082,.064,.05,.041,.032,.036];
  const sections=108, shoulder=36, ankle=sections;
  const spine=Array.from({length:sections+1},(_,i)=>{
    const s=i/sections;
    return {s,top:sample(back,s),bottom:sample(belly,s),x:0,y:0,cs:0,sn:0,roll:0};
  });
  const grains=Float32Array.from({length:4096},(_,i)=>random(i));
  const horizon=.48;
  function draw(p,t,v,seed){
    const time=t*16, phase=seed*turn, bank=.095+.245*sin((t-.37)*10);
    const centreX=2.67*(t-.493), centreY=sample(height,t), nose=sample(pitch,t);
    const length=1.92/sections;
    let x=0,y=0;
    for(let i=0;i<=sections;i++){
      const f=spine[i], s=f.s, flex=ramp(.43,1,s);
      const a=nose+(.46+.16*cos(11*t))*(s-.41)
        +flex*(.35*sin(26*t-6.7*s+1.4)-.27*ramp(.42,.63,t)+.36*ramp(.544,.625,t)*ramp(.75,.66,t));
      f.cs=cos(a); f.sn=sin(a);
      f.roll=bank+flex*(.71+.15*cos(17*t-4*s));
      f.x=x;f.y=y;
      x-=f.cs*length;y+=f.sn*length;
    }
    const ox=centreX-spine[45].x,oy=centreY-spine[45].y;
    for(const f of spine){f.x+=ox;f.y+=oy;}

    function dot(x,y,z,hue,light,size){
      if(abs(x)>=1.65||abs(y)>=.92||light<.012)return;
      const edge=ramp(1.65,1.56,abs(x))*ramp(.92,.865,abs(y));
      if(edge>0)p.dot(x,y,z,hue,unit(light)*edge,size);
    }
    function skin(x,y,z,hue,light,size){
      const water=ramp(horizon-.015,horizon+.235,y);
      dot(x+.014*water*sin(35*y+time*2.7),y,z,water>.45?1:hue,light*(1-.89*water),size);
    }
    const sea=(x,z)=>horizon+.131*z+.024*sin(4*x+time*1.22+z*1.7)
      +.013*cos(10*x-time*1.6+z*3)+.006*sin(21*x+time*2.5);
    // Long swell behind the whale. As it breaches, a detached, dim
    // reflection stretches over the front of the water.
    for(let row=0;row<8;row++){
      const z=-.85+.252*row;
      for(let j=0;j<176;j++){
        const g=grains[176*row+j], x=-1.64+j*.0187+.009*g+.017*sin(time+row);
        const light=.20+.34*g+.22*cos(7*x-time*1.82+row*.8);
        const crest=sea(x,z)+.026*(g-.5)+.11*Math.pow(row/7,6);
        const r=1-ramp(0,.38,abs(x-centreX+.25*sin(row*3+time)));
        dot(x,crest,z,row===3||g>.94?0:row%3?1:2,
          light*(row===3?1.21:.73)+.20*r, .74+.51*g);
      }
    }
    // Fins are tapered foils with a flexible wrist. Draw the far one
    // first and fade it behind the chest. Tubercles brighten the leading edge.
    function pectoral(side){
      const f=spine[shoulder], near=side===1;
      const sweep=(near ? .88 : .55)+.24*sin(13*t+side*1.08), angle=bank+.02;
      const stroke=(near ? .68 : .45)+.23*cos(17*t-1.1*side);
      for(let j=0;j<39;j++){
        const u=j/38, wave=sin(15*t-2.2*u+side);
        const aft=.11*u+sweep*.58*u*u;
        const drop=.048+(near ? .685 : .51)*u-.155*u*u+.059*wave*u;
        const span=side*(.209+stroke*.63*u);
        const width=.094*Math.pow(1-u,.54)*(1+.18*sin(u*7));
        const hump=.015*(1-u)*cos(18*PI*u);
        for(let k=0;k<8;k++){
          const w=k/3.5-1;
          const arm=aft+width*w*(1-.7*u)+(k===0?hump:0);
          const d=drop-width*w*u+.026*sin(PI*u)*(1-w*w);
          const n=d*cos(angle)-span*sin(angle), z=span*cos(angle)+d*sin(angle);
          skin(f.x-f.cs*arm+f.sn*n,f.y+f.sn*arm+f.cs*n,z,
            k===0||k===7?0:near?2:1,(near ? .88 : .51)*(.47+.53*abs(w))*ramp(.01,near ? .19 : .36,u),
            k===0?1.28:.83);
        }
      }
    }
    pectoral(-1);
    // Surface of the visible half of an elliptical body. Preserve the
    // characteristic lower jaw line and dark eye socket across the roll.
    for(let i=0;i<=sections;i++){
      const f=spine[i],s=f.s;
      const jaw=-.026+.026*cos(9*s), ventral=(f.bottom-f.top)*.5;
      const radius=(f.top+f.bottom)*.5;
      const ridges=ramp(.69,.44,s)*ramp(0,.08,s);
      for(let j=0;j<=21;j++){
        const noise=grains[22*i+j], a=PI*(j/21-.5)+.025*(noise-.5);
        const k=sin(a), front=cos(a), stripe=k*radius+ventral;
        const d=stripe+.006*ridges*sin(27*a-8*s)*ramp(0,.16,stripe);
        const z=front*radius*(.93+.1*cos(s*4.2));
        const local=d*cos(f.roll)+z*sin(f.roll);
        const lip=s<.293&&abs(local-jaw)<.022;
        const eye=s>.246&&s<.293&&abs(local+.028)<.043;
        const shine=.5+.5*sin(a*3+12*s-1.52*time);
        const edge=j===0||j===21;
        const alpha=edge ? .98 : (lip||eye ? .07 : (.38+.40*k*k+.14*shine)*(.68+.32*noise));
        const hue=edge?0:local>.067&&s<.56?2:shine>.90&&k<-.55?2:1;
        skin(f.x+f.sn*d,f.y+f.cs*d,z,hue,alpha,edge?1.18:.74+.32*noise);
      }
    }
    // Rorqual throat pleats run longitudinally and converge below
    // the flipper. The delicately raised upper lip carries a second arc.
    for(let groove=0;groove<7;groove++){
      const g=groove/6;
      for(let i=3;i<=58;i++){
        const f=spine[i],u=(i-3)/55, q=.28+g*.98+.38*u;
        const a=q-f.roll;
        const d=f.bottom*sin(a),z=f.bottom*.96*cos(a);
        skin(f.x+f.sn*d,f.y+f.cs*d,z,groove%3===1?2:0,
          (.66+.25*g)*ramp(1,.61,u)*ramp(0,.11,u),.89);
      }
    }
    for(let i=1;i<=32;i++){
      const f=spine[i],s=f.s;
      const d=-.026+.026*cos(9*s)-sin(f.roll)*f.top-.011;
      skin(f.x+f.sn*d,f.y+f.cs*d,.17,0,.95,1.08);
      if(i<24&&i%3===0)skin(f.x-f.top*f.sn,f.y-f.top*f.cs,.015,2,.89,1.68);
    }
    const eye=spine[29], depth=-.020-eye.top*sin(eye.roll);
    skin(eye.x+depth*eye.sn,eye.y+depth*eye.cs,.25,4,1,2.23);
    skin(eye.x+depth*eye.sn+.005,eye.y+depth*eye.cs-.004,.26,0,1,1.04);
    // Short hooked dorsal fin.
    for(let i=63;i<=77;i++){
      const u=(i-63)/14, f=spine[i], h=.12*Math.pow(u,1.7)*ramp(1,.86,u);
      for(let k=0;k<7;k++){
        const d=-f.top-h*k/6;
        skin(f.x+d*f.sn-.018*u,f.y+d*f.cs,-.05,k===6?0:1,k===6 ? .93 : .54,.93);
      }
    }
    pectoral(1);
    // The two lobes are swept back along the peduncle. Their scalloped
    // trailing edges form a deep notch at the centre and flex after the body.
    const tail=spine[ankle];
    for(const side of [-1,1]){
      for(let j=0;j<32;j++){
        const u=j/31, span=.435*u*side;
        const leading=-.103+.208*u*u+.036*u;
        const trailing=.054+.124*sin(PI*Math.pow(u,.63))+.087*u+.007*sin(47*u);
        const fold=tail.roll+.12*side*sin(14*t-2*u);
        for(let k=0;k<=9;k++){
          const w=k/9;
          const arm=leading+(trailing-leading)*w;
          const arc=.11*u*u*sin(19*t-3*u)-.058*sin(PI*w)*sin(PI*u);
          const d=arc*cos(fold)-span*sin(fold);
          const z=arc*sin(fold)+span*cos(fold);
          const rim=k===9||k===0;
          skin(tail.x-tail.cs*arm+tail.sn*d,tail.y+tail.sn*arm+tail.cs*d,z,
            rim?0:k>6?2:1,rim ? .98 : .48+.37*grains[j*10+k],rim?1.17:.88);
        }
      }
    }
    // Ballistic spray. Individual grains have fixed headings, release
    // delays and velocities, then fall back into the moving ocean.
    function spray(start,origin,duration,power,n){
      for(let i=0;i<n;i++){
        const g=grains[i+2000],h=grains[i+2550],q=grains[i+3100];
        const u=(t-start)/duration-.19*q;
        if(u<=0||u>=1)continue;
        const sign=i%2?-1:1;
        const dx=sign*(.13+.57*g)*power*u;
        const x=origin+dx+.11*(h-.5)+.15*q;
        const z=.12+.56*(q-.5)+.22*u;
        const y=sea(x,z)-4*u*(1-u)*power*(.09+.66*h*h)*(1-.34*g*g);
        const bright=ramp(0,.055,u)*ramp(1,.72,u);
        dot(x,y,z,i%5===0?2:i%3===0?1:0,bright*(.46+.5*h),.64+q*.95);
      }
    }
    function rings(start,origin,scale){
      const u=(t-start)/.33;
      if(u<0||u>1)return;
      for(let j=0;j<3;j++){
        const r=scale*(.13+.88*Math.sqrt(u))*(1-.2*j);
        for(let i=0;i<88;i++){
          const a=turn*i/88+phase*.12;
          const x=origin+cos(a)*r,z=.32+sin(a)*.42*r;
          dot(x,sea(x,z)+.049*sin(a)*r+.006*cos(a*7+time),z,
            j===0?0:2,ramp(0,.06,u)*ramp(1,.42,u)*(.28+.60*grains[i+j*88]),1.09);
        }
      }
    }
    spray(.201,-.18,.205,.73,270);
    spray(.326,-.73,.208,.68,165);
    spray(.65,1.03,.232,1.17,440);
    spray(.763,.38,.183,.77,260);
    rings(.186,-.23,1.07);
    rings(.654,.95,1.34);
    // A curved veil of beads detaches from the crest. A handful of
    // champagne glints travel over the blue surface before the plunge.
    for(let j=0;j<192;j++){
      const g=grains[1520+j],h=grains[1680+j],a=grains[1860+j];
      const u=(t-.328-.21*g)/.175;
      if(u<=0||u>=1)continue;
      const f=spine[12+Math.floor(g*89)];
      const x=f.x-.34*u-.17*h;
      const y=f.y-f.top+.007+1.035*u*u-.61*u*h;
      dot(x,y,a*.4,j%11?0:4,ramp(sea(x,a),sea(x,a)-.04,y)*ramp(0,.23,u)*ramp(1,.61,u)*(.53+.46*a),.68+.66*h);
    }
  }
  const chapters=[{name:'鲸跃',dreams:[
    ['把月光还给海','鲸背托起一片蓝光，胸鳍慢慢展开。它在最高处轻轻翻身，把一弯银色的水珠留给下一个浪头。']
  ],draw}];
  return {key:'whale',name:'鲸背上的月光',chapters};
});
