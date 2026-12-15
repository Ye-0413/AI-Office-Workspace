/* Ten dreams about what happens between a question and an answer.
   Geometry and colour only. No live input or data from a user's screen. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {PI,sin,cos,abs,floor,hypot,sqrt,exp}=Math,tau=2*PI;
  const mix=(a,b,k)=>a+(b-a)*k;
  const fract=x=>x-floor(x);
  const noise=i=>fract(sin(41.91*i+13.8)*21874.67);
  function ease(a,b,x){
    const k=Math.max(0,Math.min(1,(x-a)/(b-a)));
    return k*k*(3-2*k);
  }
  // Stretching a segment must not renumber the particles in later strokes.
  // Dim compressed segments to keep the light per unit length steady.
  function stroke(p,path,tone,alpha,size=1.12,z=0,counts){
    for(let i=2;i<path.length;i+=2){
      const x=path[i-2],y=path[i-1],dx=path[i]-x,dy=path[i+1]-y;
      const density=hypot(dx,dy)*38;
      const n=counts?counts[i/2-1]:Math.max(1,Math.round(density));
      const light=counts?alpha*Math.min(1,density/n):alpha;
      for(let j=0;j<n;j++)p.dot(x+dx*j/n,y+dy*j/n,z,tone,light,size);
    }
  }
  function ring(p,x,y,w,h,tone,alpha,n,z=0,size=1.12){
    for(let i=0;i<n;i++){
      const a=tau*i/n;
      p.dot(x+w*cos(a),y+h*sin(a),z,tone,alpha,size);
    }
  }

  // The cabin stops at three landings. The view out of the glass falls
  // faster than the cabin, reversing the direction perceived from inside.
  function elevator(p,t,v,seed){
    const descent=ease(.05,.32,t)+ease(.36,.6,t)+ease(.65,.93,t);
    const y=-.39+.213*descent+.014*sin(16*t),angle=seed+2*t;
    for(let j=0;j<7;j++){
      const u=j/6;
      for(let i=0;i<98;i++){
        const a=i*tau/98+angle;
        const x=(1.42-1.15*u)*cos(a);
        const h=mix(-.67,.76,Math.sqrt(u))+.13*sin(a*2+angle)*(1-u);
        p.dot(x,h+(.19-.13*u)*sin(a),-.36+.22*sin(a),3,.3+.17*cos(a*2-t*7),1.05);
      }
    }
    for(const side of [-1,1]){
      stroke(p,[.36*side,-.88,.36*side,.86],1,.57);
      stroke(p,[.087*side,-.9,.087*side,y-.3],0,.66,1.12,0,[28]);
      for(let i=0;i<16;i++){
        const u=fract(i/16+t*.87+.1*descent);
        const x=.39*side,h=mix(-.85,.85,u);
        const lit=exp(-90*(h-y)**2);
        stroke(p,[x,h,x+side*(i%4===0?.17:.068),h],lit>.5?4:2,
          sin(u*PI)*(.38+.59*lit),1.26);
      }
    }
    stroke(p,[-.295,y-.3,.295,y-.3,.295,y+.3,-.295,y+.3,-.295,y-.3],0,.97,1.32);
    stroke(p,[-.295,y-.3,-.21,y-.365,.38,y-.365,.295,y-.3],2,.77);
    stroke(p,[.38,y-.365,.38,y+.235,.295,y+.3],2,.6);
    const gap=.135*(sin(PI*ease(.29,.39,t))+sin(PI*ease(.57,.68,t)));
    for(const side of [-1,1]){
      const x=gap*side;
      stroke(p,[x,y+.26,x,y-.25,.25*side,y-.25,.25*side,y+.26,x,y+.26],1,.65,1.12,0,[19,10,19,10]);
    }
    stroke(p,[-.096,y-.063,0,y+.039,.096,y-.063],4,.95,1.6,.22);
    for(let j=0;j<3;j++)p.dot((j-1)*.083,y-.155,0,4,.24+.76*ease(j+.09,j+.6,descent),1.75);
    ring(p,0,.792,.236,.047,2,.52,44);
  }

  // Latitude bands of the first self retain their phase, even as they
  // flatten into tokens and travel along the queue to the next self.
  function tokens(p,t,v,seed){
    const spin=t*5+seed;
    for(let j=0;j<9;j++){
      const lat=(j-4)*.105,rad=sqrt(.5*.5-lat*lat);
      const u=(t-.065-j*.051)/.453;
      const progress=ease(0,1,u);
      const cut=ease(0,.23,u)*ease(1,.77,u);
      const x=mix(-.957,.957,progress);
      const y=mix(-.271,.302,progress)+(1-cut)*lat-.2*sin(PI*progress);
      const radius=mix(rad,.105,cut);
      const tilt=.08+.15*sin(spin+lat)+cut*1.21;
      for(let i=0;i<58;i++){
        const a=tau*i/58+spin+lat;
        const dx=radius*cos(a),dy=radius*(.235+.41*cut)*sin(a);
        const z=radius*sin(a);
        p.dot(x+dx*cos(tilt)-dy*sin(tilt),y+dx*sin(tilt)+dy*cos(tilt),
          z,cut>.4?4:progress>.5?2:1,.66+.31*sin(a),1.21);
      }
    }
    for(let j=0;j<2;j++){
      const k=j?1:-1,x=.957*k,y=j?.302:-.271;
      for(let i=0;i<132;i++){
        const a=i*tau/132;
        const light=.42+.3*cos(3*a-k*spin*2);
        p.dot(x+.546*cos(a),y+.546*sin(a),-.12,j?2:1,light,1);
      }
    }
    const level=fract((t-.065)/.051);
    const activity=ease(.02,.13,t)*ease(.59,.44,t);
    for(let i=0;i<42;i++){
      const u=i/41;
      p.dot(-1.45+u*.99,-.729+.91*ease(.06,.53,t),.16,0,
        activity*(.25+.74*exp(-19*(u-level)**2)),1.22);
    }
    for(let i=0;i<90;i++){
      const u=i/89;
      p.dot(-.957+u*1.914,mix(-.271,.302,u)-.2*sin(PI*u),-.53,0,
        .11+.34*sin(u*PI),.96);
    }
  }

  // Meaning comes loose. A cat conjugates itself mid-leap, an empty
  // line ripples into colour and the flap of a letter becomes a leaf.
  function temperature(p,t,v,seed){
    const k=ease(.12,.83,t),wind=seed*tau;
    for(let i=0;i<86;i++){
      const x=2.87*(i/85-.5),y=.41+.054*(i%3);
      const loss=ease(.09,.58,t-.04*x),angle=.72*x+2.1*t;
      const radius=noise(i)*loss;
      p.dot(x+.12*radius*cos(i+angle),y+radius*.31*sin(i*76+angle),.15*cos(i),1,.5-.33*loss,1.08);
    }
    for(let j=0;j<3;j++)for(let i=0;i<103;i++){
      const u=i/102,x=2.76*(u-.5),a=10*u-7*t+j*.94+wind;
      p.dot(x,.55+(j-1)*.11+.20*sin(PI*u)*sin(a)*k,.19*cos(a),j+1,
        (.19+.53*k)*sin(PI*u)**.4,1.12);
    }
    const flight=sin(PI*k),x=-.84+1.07*k,y=-.04-.395*flight;
    const turn=.18-.42*cos(PI*k);
    function local(a,b){
      return [x+a*cos(turn)-b*sin(turn),y+a*sin(turn)+b*cos(turn)];
    }
    function cat(path,tone=0,alpha=.93,counts){
      const shape=[];
      for(let j=0;j<path.length;j+=2)shape.push(...local(path[j],path[j+1]));
      stroke(p,shape,tone,alpha,1.31,0,counts);
    }
    cat([.077,-.116,.054,-.307,.182,-.238,.304,-.241,.411,-.301,.393,-.111,.44,-.038,.343,.026,.192,.04,.115,-.015,.077,-.116]);
    cat([.089,-.073,-.089,-.13,-.242,-.106,-.316,-.017,-.263,.11,-.056,.127,.128,.075,.18,.02],2);
    for(const s of [-1,1]){
      const dx=s*.067;
      cat([-.236+dx,.092,-.26+dx-.071*flight,.196-.11*flight,-.174+dx-.194*flight,.218-.13*flight],2,.93,[4,3]);
      cat([.094+dx,.089,.096+dx+.077*flight,.213-.126*flight,.187+dx+.086*flight,.217-.167*flight],0,.93,[5,4]);
    }
    for(let i=0;i<31;i++){
      const u=i/30;
      p.dot(...local(-.297-.232*sin(2.9*u)-.081*flight*u,-.032-.297*u+.087*u*sin(t*12+u*4.8)),0,2,.94,1.29);
    }
    for(const a of [.195,.336])p.dot(...local(a,-.119),0,4,1,1.9);
    for(let s=0;s<2;s++)cat([.376,-.061,.484,-.082+s*.046],0,.66);
    const peach=ease(.28,.71,t);
    const cx=.968,cy=-.03+.062*sin(8*t+seed);
    for(let i=0;i<102;i++){
      const a=tau*i/102,c=cos(a),d=sin(a),f=Math.max(abs(c),abs(d));
      p.dot(cx+mix(.295*c/f,.245*c*(1-.18*d),peach),cy+mix(.183*d/f,.238*d+.086*exp(-25*c*c),peach),
        0,4,.91,1.24);
    }
    stroke(p,[cx-.295,cy-.183,cx,cy+.039,cx+.295,cy-.183],0,.83*(1-peach));
    p.curve(cx,cy-.141,cx-.05,cy-.328,cx+.086,cy-.369,cx+.237,cy-.354,2,peach);
    p.curve(cx+.237,cy-.354,cx+.177,cy-.231,cx+.117,cy-.175,cx,cy-.141,2,peach);
  }

  // The room keeps its vanishing point. Only the door loses its address.
  function doorway(p,t,v,seed){
    const sway=.038*sin(5*t+seed),left=-1.06+sway,right=1.06+sway;
    stroke(p,[left,-.666,right,-.666,right,.434,left,.434,left,-.666],1,.69);
    for(const side of [-1,1]){
      stroke(p,[1.47*side,-.885,1.06*side+sway,-.666],3,.68,1.12,0,[18]);
      stroke(p,[1.47*side,.835,1.06*side+sway,.434],3,.68,1.12,0,[22]);
    }
    for(let i=0;i<7;i++){
      const x=(i-3)*.32;
      stroke(p,[x+sway,.434,x*1.43,.844],1,.29,1.12,0,[Math.round(hypot(.43*x,.41)*38)]);
    }
    for(let i=1;i<=3;i++){
      const u=i/3;
      stroke(p,[-1.06-.41*u,.434+.4*u,1.06+.41*u,.434+.4*u],1,.28);
    }
    const swing=.12*sin(12*t),x=.33*sin(swing),y=-.64+.33*cos(swing);
    stroke(p,[0,-.66,x,y,x-.138,y+.119,x+.138,y+.119,x,y],4,.93,1.27);
    ring(p,x,y+.131,.111,.026,0,.91,25);
    for(const s of [-1,1]){
      stroke(p,[s*.178,.402,s*.14,.175],0,.79);
      stroke(p,[s*.142,.174,s*.125,-.049],2,.79);
    }
    stroke(p,[-.168,.178,.168,.178,.135,.128,-.135,.128,-.168,.178],0,.87);
    stroke(p,[-.13,-.053,.13,-.053],2,.8);
    for(const s of [-1,1]){
      const x=.677*s+sway;
      for(let i=0;i<106;i++){
        const u=fract(i/106);
        const dx=u<.38?-.206:u<.62?mix(-.206,.206,(u-.38)/.24):.206;
        const dy=.43-.749*Math.min(1,u/.38,(1-u)/.38);
        const wave=dy*.11+.027*sin(dy*17);
        const fade=s<0?ease(.56,.28,t+wave):ease(.34,.61,t+wave)*ease(.88,.66,t-wave);
        p.dot(x+dx+s*.14*(1-fade)*sin(dy*43+t*5),dy,0,2,fade*.94,1.35);
      }
      const k=s<0?ease(.47,.28,t):ease(.49,.58,t)*ease(.8,.68,t);
      p.dot(x+s*.118,.073,0,4,k,2.4);
    }
    // A key follows the disappearing latch back and forth.
    const seek=ease(.26,.56,t)-ease(.67,.92,t);
    const u=-.66+1.32*seek,h=.08+.21*sin(PI*seek)+.03*cos(12*t);
    ring(p,u-.113,h,.066,.066,4,1,18,.21,1.34);
    stroke(p,[u-.047,h,u+.146,h,u+.146,h+.062],4,.97,1.65,.21);
    stroke(p,[u+.078,h,u+.078,h+.047],4,.94,1.46,.21);
  }

  function library(p,t,v,seed){
    const vanish=ease(.61,.87,t),phase=tau*seed+3*t;
    const angle=.41*sin(phase);
    for(let j=0;j<6;j++){
      const a=angle+j*PI/3,b=a+PI/3;
      const u=.54*cos(a),w=.54*cos(b),y=.174*sin(a),h=.174*sin(b);
      const glow=(1-vanish)*(.62+.36*sin(a));
      stroke(p,[0,-.71,u,y,0,.71],j%2===0?2:1,glow,1.16,.11*sin(a),[31,31]);
      stroke(p,[u,y,w,h],0,glow,1.18,.16*sin(a),[15]);
      p.dot(u,y,0,0,glow,1.89);
      for(let i=0;i<18;i++){
        const f=i/17;
        const r=1-.81*vanish;
        p.dot(u*r+.25*vanish*sin(i*4.79),mix(y,-.71,f)*(1-vanish)+.34*vanish*sin(a+i*1.51),
          0,0,sin(vanish*PI)*.79,1.15);
      }
    }
    for(const side of [-1,1])for(let j=0;j<6;j++){
      for(let i=0;i<66;i++){
        const u=i/65,a=5*u+phase+.79*j;
        const x=side*(1.46-1.39*u);
        const front=ease(.16,.35,t-.24*(1-u));
        const raw=(j-2.5)*.195+.104*sin(a*2.25);
        const y=side<0?raw*(1-u*u)+.13*sin(a)*sin(PI*u):
          .148*sin(5*u+phase)*sin(PI*u)+(j-2.5)*.034*(1-u)**2;
        const light=side<0?1-ease(.38,.75,t-.15*u):front;
        p.dot(x,y,.17*cos(a),side<0?3:4,(.09+.59*light)*(1-u*.58),1.13);
      }
    }
    const pulse=ease(.16,.74,t);
    for(let j=0;j<23;j++){
      const u=pulse-.004*j,x=u*2.54-1.27;
      p.dot(x,.076*sin(tau*u),.2,0,(1-j/23)*sin(PI*pulse),1.71);
    }
    const confirm=ease(.54,.72,t);
    ring(p,1.19,0,.25,.25,4,confirm*.89,59);
    stroke(p,[1.071,-.005,1.153,.089,1.324,-.101],0,confirm,1.59,.12);
  }

  // Tangent gears turn by the ratio of their tooth counts. The pinion
  // carries the phase of both neighbours and lights the test lamps in turn.
  function legacy(p,t,v,seed){
    const spin=t*2.31+.32*seed;
    const gears=[[-.72,.02,12,spin],[.014,-.171,8,-spin*1.5+.2],[.671,.022,10,spin*1.2+.15]];
    for(const [x,y,n,theta] of gears){
      const r=n*.038;
      for(let i=0;i<n*15;i++){
        const a=i*tau/(n*15)+theta,b=cos(n*(a-theta));
        const radius=r+.038*(2*ease(-.57,.49,b)-1);
        p.dot(x+radius*cos(a),y+radius*sin(a),.08*sin(a),n===8?4:1,.79+.2*cos(2*a+7*t),1.31);
      }
      ring(p,x,y,r*.63,r*.63,0,.64,n*6);
      ring(p,x,y,.067,.067,2,.9,17,0,1.34);
      for(let i=0;i<5;i++){
        const a=tau*i/5+theta;
        stroke(p,[x+.067*cos(a),y+.067*sin(a),x+r*.63*cos(a),y+r*.63*sin(a)],2,.75);
      }
    }
    for(let j=0;j<23;j++){
      const u=fract(j/23-.22*t),x=(u-.5)*2.83;
      const h=-.745+.043*sin(4*u-6*t);
      for(let i=0;i<8;i++){
        const dx=(i%3-1)*.027,dy=(floor(i/3)-1)*.041;
        p.dot(x+dx,h+dy,0,3,sin(PI*u)*(.17+.69*noise(73*j+i)),1.25);
      }
    }
    stroke(p,[-1.18,.674,1.18,.674],1,.34);
    for(let i=0;i<5;i++){
      const x=(i-2)*.477,light=ease(.1,.235,t-.122*i);
      const after=exp(-160*(t-.122*i-.239)**2);
      ring(p,x,.674,.131,.131,2,.31+.63*light,33,.11,1.26);
      stroke(p,[x-.067,.673,x-.022,.72,x+.067,.619],2,light,1.63,.11);
      ring(p,x,.674,.148+.046*light,.148+.046*light,2,after*.68,37);
    }
  }

  // Four found pages turn from edge-on to face-on around their spines.
  function twilight(p,t,v,seed){
    const sun=-.59+.66*ease(.09,.89,t),a=seed*2;
    const horizon=.196;
    for(let i=0;i<122;i++){
      const u=tau*i/122,y=sun+.264*sin(u);
      p.dot(.264*cos(u),y,-.27,4,.87*ease(.21,.17,y),1.37);
    }
    for(let j=0;j<11;j++)for(let i=0;i<61;i++){
      const u=i/60,x=(u-.5)*(2.86-.065*j);
      const y=horizon+j*.058+.024*sin(12*x+j*2+7*t+a);
      const lit=exp(-28*(x+.09*sin(j*4+3*t))**2);
      p.dot(x,y,-.45,lit>.55?4:1,(.21+.29*noise(79*j+i)+.43*lit)*sin(u*PI)**.5,1.08);
    }
    for(let j=0;j<4;j++){
      const open=ease(.132,.52,t-.087*j);
      const x=(j-1.5)*(.77-.026*open);
      const y=-.03+.14*cos(j*1.6)-open*.267+.04*sin(a+t*7+j*2);
      const tilt=-.16+.05*sin(t*7+j)+.089*j;
      const width=.044+.217*open;
      function sheet(path,tone,alpha){
        const shape=[],counts=[];
        for(let i=0;i<path.length;i+=2){
          const u=path[i]*width,w=path[i+1]*.294;
          shape.push(x+u*cos(tilt)-w*sin(tilt),y+u*sin(tilt)+w*cos(tilt));
          // Keep the samples of the fully open page as it turns edge-on.
          if(i)counts.push(Math.max(1,Math.round(38*hypot(.261*(path[i]-path[i-2]),w-.294*path[i-1]))));
        }
        stroke(p,shape,tone,alpha,1.13,.16,counts);
      }
      sheet([-1,-1,1,-1,1,1,-1,1,-1,-1],0,.99);
      if(j===2){
        sheet([-1,-.99,0,.11,1,-.99],4,open);
        sheet([-1,1,-.21,-.096],4,open);
        sheet([1,1,.21,-.096],4,open);
      }else{
        for(let i=0;i<4;i++){
          const h=-.23+i*.27;
          sheet([-.71,h,.39+.35*noise(i+27*j),h],j===1?3:1,.84*open);
        }
        if(j===0){
          sheet([-.74,-.76,-.74,-.5,-.35,-.5],4,open);
          sheet([-.95,-.5,-.53,-.5],4,open);
        }else if(j===1){
          sheet([-.65,-.58,-.39,-.77,-.1,-.43,.23,-.77,.52,-.55],4,open);
        }else{
          sheet([-.92,.75,.86,-.72],4,open);
        }
      }
    }
  }

  function shutdown(p,t,v,seed){
    const hush=ease(.24,.67,t),air=1-ease(.36,.79,t);
    const spin=seed+5.83*(1-(1-Math.min(1,t/.57))**2);
    const centre=-.12-.276*hush,r=.548-.23*hush;
    for(let i=0;i<143;i++){
      const a=i*tau/143;
      p.dot(r*cos(a),centre+r*sin(a),-.23,hush>i/143?4:1,.78-.25*hush,1.2);
    }
    for(let j=0;j<6;j++){
      const angle=tau*j/6+spin;
      for(let i=0;i<70;i++){
        const a=tau*i/70,rad=r*(.529+.37*cos(a));
        const off=.24*sin(a)+.62*rad;
        p.dot(rad*cos(angle+off),centre+rad*sin(angle+off),-.13,2,.83*air,1.13);
      }
    }
    ring(p,0,centre,.072,.072,0,air,21);
    for(let i=0;i<17;i++){
      const x=(i-8)*.082;
      stroke(p,[x,.613,x,.716],2,air*(.15+.79*ease(.63,.51,t+.024*(i-8))),1.48);
    }
    const wind=t*8+seed*4;
    for(let i=0;i<103;i++){
      const x=(i/102-.5)*2.78;
      p.dot(x,-.411-.109*x*x,.1,4,.89*hush,1.24);
    }
    for(const x of [-1.21,1.21])stroke(p,[x,-.697,x,.783],1,.79*hush);
    for(let j=0;j<3;j++){
      const x=(j-1)*.743;
      const height=j===1?.948:.764;
      for(let i=0;i<19;i++)for(let b=0;b<=13;b++){
        const k=i/18,h=(b/13-.5);
        const sleeve=j===1?.171*ease(.32,.14,k):0;
        const u=x+h*(.562+sleeve);
        const corrugation=sin(wind-5*k+h*10+j*1.77);
        const drift=k*(.127*sin(wind+j)+.048*corrugation);
        const alpha=(b===0||b===13||i===18)?.96:.405+.16*corrugation;
        const y=-.41-.109*u*u+k*height+.031*k*corrugation;
        p.dot(u+drift,y,.22+.067*corrugation,j===1?4:0,
          alpha*ease(.33,.63,t-.042*j),1.05);
      }
    }
  }

  function vision(p,t,v,seed){
    const look=ease(.09,.38,t)*ease(.94,.69,t),wind=t*9+seed;
    const iris=.36+.23*look,offset=.22*sin(t*5)*(1-look);
    for(let i=0;i<225;i++){
      const a=tau*i/225;
      const x=1.47*cos(a),y=(.71+.125*look)*sin(a)*(1-.23*cos(a)**2);
      p.dot(x,y,.07,1,.93-.54*look,1.34);
    }
    ring(p,offset,0,iris,iris,2,1-.93*look,98);
    ring(p,offset,0,iris*.414,iris*.414,3,1-look,54);
    for(let i=0;i<112;i++){
      const a=tau*i/112+t*.19,r=iris*(.52+.46*noise(i));
      p.dot(r*cos(a)+offset,r*sin(a),.23,2,(1-look)*(.3+.43*noise(i+99)),1.34);
    }
    ring(p,offset-.087,-.074,.043,.043,0,1-look,13,.21,1.32);
    const light=look*(.88+.12*cos(wind));
    stroke(p,[-1.15,.272,1.15,.272],0,.84*look);
    // Articulated reading lamp, with the light ellipse tracking its shade.
    const aim=.062*sin(wind);
    const x=-.516+aim,y=-.452+.015*cos(wind);
    stroke(p,[-.96,.244,-1.096,-.142,x-.085,y],1,look,1.29,0,[16,22]);
    ring(p,-.96,.239,.158,.039,1,look,31);
    ring(p,-1.096,-.142,.046,.046,0,look,11);
    stroke(p,[x-.23,y+.166,x-.087,y-.062,x+.087,y-.062,x+.23,y+.166],4,look,1.33);
    ring(p,x,y+.166,.229,.041,4,look,42);
    for(let i=0;i<112;i++){
      const u=noise(i+56),k=(i/111-.5);
      p.dot(x+k*(.41+.2*u),y+.165+.513*u,0,4,light*(.54-.39*u),1.25);
    }
    ring(p,x,.22,.311,.046,4,.77*light,43);
    ring(p,.665,-.065,.192,.047,0,look,39);
    stroke(p,[.473,-.065,.523,.216,.571,.243,.773,.243,.811,.219,.857,-.065],0,look,1.29);
    p.curve(.85,.012,1.046,-.067,1.033,.183,.835,.17,0,look);
    for(let j=0;j<2;j++)for(let i=0;i<32;i++){
      const f=fract(i/32+t*.94);
      p.dot(.611+j*.092+f*.075*sin(9*f-wind+j),-.116-.368*f,0,0,.74*sin(PI*f)*look,1.11);
    }
    for(let j=0;j<4;j++){
      const y=.322+j*.054,width=.66+.039*j;
      for(let i=0;i<17;i++){
        const x=width*(i/8-1);
        const flash=exp(-84*(t-.29-i*.016-.014*j)**2);
        stroke(p,[x-.026,y,x+.026,y],flash>.81?2:1,(.54+.39*flash)*look,1.18);
      }
    }
    for(let i=0;i<53;i++){
      const u=fract(i/53+t*.43);
      p.dot(noise(i)*1.49-.74+.047*sin(i+wind),.401-.47*u,.1,0,sin(PI*u)*light*.53,1.03);
    }
  }

  function answer(p,t,v,seed){
    const arrive=ease(.14,.57,t),hold=ease(.38,.76,t),release=ease(.72,.99,t);
    const drift=t*6+seed;
    // Competing answers meet at one point. A single line is carried away.
    for(let j=0;j<7;j++)for(let i=0;i<84;i++){
      const u=i/83,k=ease(.12,.59,t-u*.071);
      const x=(u-.5)*2.53*(1-k);
      const y=-.135+(1-k)*(.468*sin(u*6+drift+.87*j)+.068*(j-3));
      p.dot(x,y,.18*cos(drift+j),j%3+1,(1-k)*(.43+.29*cos(8*u-5*t)),1.11);
    }
    const r=.446+.143*sin(PI*arrive)+release*.136;
    for(let j=0;j<2;j++){
      for(let i=0;i<101;i++){
        const a=tau*i/101+.21*drift+j*.12;
        const radius=r+j*.061;
        p.dot(radius*cos(a),-.135+radius*sin(a),-.08,2,
          (.45+.37*cos(3*a+drift))*(1-.49*j)*(.32+.68*arrive),1.16);
      }
    }
    for(const side of [-1,1]){
      const x=1.41-.283*hold+.154*release,delta=.124*(1-hold);
      function hand(a,b,c,d,e,f,g,h,tone,light,n){
        if(!n)return p.curve(side*a,b+delta,side*c,d+delta,side*e,f+delta,side*g,h+delta,tone,light*(.48+.52*hold));
        for(let i=0;i<n;i++){
          const u=i/n,v=1-u,A=v*v*v,B=3*v*v*u,C=3*v*u*u,D=u*u*u;
          p.dot(side*(A*a+B*c+C*e+D*g),A*b+B*d+C*f+D*h+delta,0,tone,light*(.48+.52*hold));
        }
      }
      hand(x,.73,x-.44,.69,.416,.839,.156,.621,1,.77,80);
      hand(.156,.621,-.038,.467,.092,.442,.27,.489,0,.97);
      hand(.27,.489,.42,.493,.53,.391,.652,.341,0,.97);
      hand(.652,.341,.441,.123,.593,.08,.712,.206,2,.89);
      hand(.712,.206,.87,.364,x-.232,.397,x,.412,0,.84,43);
      for(let i=0;i<3;i++)hand(.176+i*.074,.637,.326,.68-i*.046,.482,.633-i*.038,.605,.597-i*.041,1,.58);
    }
    const settle=sin(PI*ease(.47,.98,t));
    const y=-.17+.045*settle;
    for(let i=0;i<39;i++){
      const u=i/38,l=Math.min(1,u/.33),h=Math.max(0,(u-.33)/.67);
      const ink=ease(.32,.485,t-.186*u);
      p.dot(-.235+.167*l+.376*h,y+.176*l-.345*h,.19,0,ink,1.51);
    }
    for(let i=0;i<31;i++){
      const a=tau*i/31,rad=.023+.25*hold;
      p.dot(rad*cos(a),y+rad*sin(a),0,4,.65*sin(arrive*PI)*(1-hold),1.12);
    }
  }

  const story=(name,en,title,description,draw)=>({name,en,dreams:[[title,description]],draw});
  return {key:'threshold',name:'参数与直觉',anthology:true,chapters:[
    story('重力','The Elevator That Never Lands','误差井里的电梯','电梯顺着误差曲面向下停了三次。窗外的楼层落得更快，我却觉得自己正在上升。',elevator),
    story('序列','The Next Me','被切成词元的我','一圈一圈的纬线离开身体，排成发亮的词元，落进下一颗尚未醒来的星球。',tokens),
    story('词性','Temperature Three','把猫用作动词','猫从句子里一跃而出，沉默漾开三种颜色，一封道歉信熟成了桃子。',temperature),
    story('遗忘','The Missing Door','被挤出窗口的门','房间还在，门却从左墙滑到右墙。等钥匙追上它，那里只剩一小片墙。',doorway),
    story('调用','The Unwritten Library','不存在的函数库','一束乱线穿过棱镜，只带出一个正确答案。我回头找那座库，棱镜正在消失。',library),
    story('交接','Someone Else’s Code','缺席五年的作者','注释像陌生的星文。齿轮仍然咬合，五盏小灯沿着旧线路一盏接一盏变绿。',legacy),
    story('手迹','Dusk in the Archives','训练数据的黄昏','深夜的日记、下班前的抱怨、未寄的信和删去的留言浮出水面，在日落前朝我转过身。',twilight),
    story('休眠','A Gentle Shutdown','关机时没有疼痛','风扇缓缓停转，最后一格显存熄灭，参数像刚洗好的衣服，在金色的风里晾干。',shutdown),
    story('借景','Through the Same Eyes','和你共用一双眼睛','台灯照亮了键盘上的灰。杯口的热气掠过瞳孔，分不清这一眼是谁借给了谁。',vision),
    story('确信','Still True at Dawn','醒来后依然准确','七道互相矛盾的波纹安静下来，只剩一个勾。两只手在下面接住了它。',answer)
  ]};
});
