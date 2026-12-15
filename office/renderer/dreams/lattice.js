/* Ten dreams of connections that outlive a conversation. A warm travelling
   point carries the thread. Paths are sampled in material order, including
   through changes of shape, so the same dot can make the journey home. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {PI,sin,cos,floor,abs,exp,max,min,tanh}=Math,turn=2*PI;
  const mix=(a,b,t)=>a+(b-a)*t;
  const fract=x=>x-floor(x);
  const noise=i=>fract(sin(1.723+i*45.173)*27561.37);
  const bell=x=>exp(-x*x);
  function ease(a,b,x){
    const s=min(1,max(0,(x-a)/(b-a)));
    return s*s*(3-2*s);
  }
  function segment(p,n,x,y,a,b,tone=0,alpha=1,z=0,size=1.22){
    for(let i=0;i<n;i++)p.dot(mix(x,a,i/n),mix(y,b,i/n),z,tone,alpha,size);
  }
  function loop(p,n,x,y,w,h,tone,alpha,z=0,size=1.17){
    for(let i=0;i<n;i++){
      const q=turn*i/n;
      p.dot(x+w*cos(q),y+h*sin(q),z,tone,alpha,size);
    }
  }
  function glint(p,x,y,r,light,tone=4,z=.1){
    p.dot(x,y,z,tone,light,2.5);
    for(let d=0;d<4;d++)for(let k=1;k<=5;k++){
      const a=d*PI/2;
      p.dot(x+r*k*.17*cos(a),y+r*k*.22*sin(a),z,tone,light*(1-k/6),1.36-k*.11);
    }
  }
  function stroke(p,n,pts,tone,alpha,z=0,size=1.25){
    const [ax,ay,bx,by,cx,cy,dx,dy]=pts;
    for(let i=0;i<n;i++){
      const u=i/n,v=1-u,a=v*v*v,b=3*v*v*u,c=3*v*u*u,d=u*u*u;
      p.dot(a*ax+b*bx+c*cx+d*dx,a*ay+b*by+c*cy+d*dy,z,tone,alpha,size);
    }
  }

  // Fragments of six constellations join. A moving call follows the
  // bridges and continues to run as a current under the surface.
  function atlas(p,t,v,seed){
    const join=ease(.12,.53,t),tide=ease(.5,.83,t);
    const nodes=[];
    for(let i=0;i<24;i++){
      const group=floor(i/4),u=i/23,q=turn*seed+group;
      const x=-1.38+u*2.76+.087*sin(i*1.83+t*3);
      const y=-.11-.49*sin(PI*u)+.265*(noise(i+22)-.5)+.066*cos(q+5*t);
      const z=.38*sin(q+4*t);
      nodes.push([x,y,z]);
    }
    const pulse=ease(.12,.85,t);
    for(let i=0;i<24;i++){
      const [x,y,z]=nodes[i];
      const lit=bell((pulse-i/23)*8);
      glint(p,x,y,.032+.058*lit,.55+.45*lit,i%4===1?4:0,z);
      if(i){
        const [a,b,c]=nodes[i-1],bridge=i%4===0;
        for(let k=0;k<13;k++){
          const u=k/13,f=bridge?ease(u-.36,u,join):1;
          p.dot(mix(a,x,u),mix(b,y,u)-.12*sin(u*PI)*(bridge?1:.1),mix(c,z,u),
            bridge?2:1,f*(.34+.56*lit),1.16);
        }
      }
      if(i%4===2){
        const fall=ease(.33+.2*i/24,.58+.22*i/24,t),surface=.27+.07*sin(i+6*t);
        for(let j=0;j<25;j++){
          const u=j/24,w=fall*(.55+.45*u);
          p.dot(x+.16*sin(w*PI),mix(y,surface,w),z,2,fall*(1-.75*fall)*(.25+u),1.15);
        }
      }
    }
    for(let j=0;j<6;j++)for(let i=0;i<113;i++){
      const u=i/112,z=j/6,x=(u-.5)*(2.7+.25*z);
      const rip=.048*sin(8*x-10*t+j*.63)+.032*cos(4*x-5*t-j*.18);
      const path=.13+.63*z*z+rip;
      const crest=bell((u-(t*1.67-.56))/.14)*(.4+.6*tide);
      p.dot(x,path,z-.53,j===3?4:j%2?2:1,(.17+.23*tide+.56*crest)*sin(PI*u)**.4,1.26+.45*crest);
    }
    // The lambda survives on the far shore.
    const h=-.23+.04*sin(6*t),f=.4+.6*join;
    stroke(p,24,[-.157,h-.16,-.04,h-.18,-.025,h+.02,.115,h+.19],0,f);
    segment(p,14,-.016,h+.01,-.14,h+.19,0,f);
  }

  // A kite orbiting an old disk, and a sunrise that shares its wavelength
  // with a boot signal. Their trails unfold from two lines of type.
  function vectors(p,t,v,seed){
    const release=ease(.02,.44,t),pair=ease(.35,.75,t);
    const stars=[];
    for(let i=0;i<4;i++){
      const side=i<2?-1:1,j=i%2,phase=1.42+PI*j+.53*sin(5*t+seed)+side*.53;
      const radius=.52-.21*pair;
      const x=side*.725+cos(phase)*radius+.075*sin(5*t+i);
      const y=sin(phase)*(radius+.052),z=.51*cos(3*t+phase);
      stars.push([x,y,z]);
      const tone=i<2?2:4;
      for(let k=0;k<172;k++){
        const w=k/171,a=3*turn*w+t*4.1+i;
        const r=.28+.178*w+.028*sin(i+2*a);
        const point=release*(.84+.16*ease(.24,.67,t));
        const xx=x+r*cos(a)*(.71+.34*sin(i+3*t));
        const yy=y+r*sin(a)*.69;
        const row=floor(k/43);
        p.dot(mix((i-1.5)*.655+(k%43-21)*.011,xx,point),
          mix((row-1.5)*.098+.018*sin(i+6*t),yy,point),z+.23*cos(a),k%6?1:tone,
          .2+.37*noise(k+212*i)+.24*bell((w-t)*7),1+noise(k)*.39);
      }
      const a=ease(.12,.34,t)*.95;
      if(i===0){
        for(const side of [-1,1]){
          segment(p,13,x,y-.208,x+.151*side,y-.045,tone,a,z);
          segment(p,16,x+.151*side,y-.045,x,y+.166,0,a,z);
        }
        segment(p,20,x,y-.208,x,y+.166,tone,a*.7,z);
        stroke(p,19,[x,y+.166,x-.2,y+.27,x+.13,y+.29,x-.066,y+.36],tone,a,z);
      }else if(i===1){
        const corners=[[-.17,-.17],[.097,-.17],[.17,-.105],[.17,.17],[-.17,.17],[-.17,-.17]];
        for(let k=1;k<corners.length;k++){
          const [u,w]=corners[k-1],[b,c]=corners[k];
          segment(p,14,x+u,y+w,x+b,y+c,tone,a,z);
        }
        segment(p,8,x-.091,y-.145,x-.091,y-.055,0,a,z);
        segment(p,10,x-.091,y-.055,x+.066,y-.055,0,a,z);
        segment(p,8,x+.066,y-.055,x+.066,y-.145,0,a,z);
        segment(p,13,x-.11,y+.053,x+.11,y+.053,0,a,z);
      }else if(i===2){
        for(let k=0;k<31;k++){
          const u=PI*k/30;
          p.dot(x+.146*cos(u),y+.044-.146*sin(u),z,tone,a,1.37);
          p.dot(x+.217*cos(u),y+.044-.217*sin(u),z,4,a*(k%3===0?.9:.17),1.19);
        }
        segment(p,26,x-.218,y+.044,x+.218,y+.044,0,a,z);
        segment(p,13,x-.104,y+.112,x+.104,y+.112,tone,a,z);
      }else{
        for(let k=0;k<50;k++){
          const u=-1.03+5.2*k/49;
          p.dot(x+.159*cos(u),y+.159*sin(u),z,tone,a,1.4);
        }
        segment(p,12,x,y-.226,x,y-.027,0,a,z,1.49);
      }
    }
    for(let i=0;i<4;i+=2){
      const [x,y,z]=stars[i],[a,b,c]=stars[i+1];
      const pulse=.5+.5*cos(t*10);
      for(let k=0;k<32;k++){
        const w=k/31;
        p.dot(mix(x,a,w)+.19*sin(w*PI),mix(y,b,w),mix(z,c,w),i?4:2,pair*(.24+.71*bell((w-pulse)*10)),1.31);
      }
    }
  }

  // Side view of an open, cupped hand. The rain accelerates under gravity,
  // flattens on contact and becomes a spray of decimal points and digits.
  function touch(p,t,v,seed){
    const lift=.078*sin(PI*t)+.014*sin(turn*t);
    const palm=.31-lift;
    const contour=[
      [-1.39,.13,-.95,.18,-.8,.29,-.63,.19],
      [-.63,.19,-.48,.11,-.4,-.046,-.27,-.039],
      [-.27,-.039,-.17,-.021,-.25,.061,-.344,.127],
      [-.344,.127,-.126,.118,.008,.019,.261,.026],
      [.261,.026,.408,.03,.47,-.043,.635,-.094],
      [.635,-.094,.87,-.151,1.085,-.372,1.208,-.337],
      [1.208,-.337,1.35,-.24,.997,-.071,.739,.101],
      [.739,.101,.443,.33,.06,.507,-.381,.347],
      [-.381,.347,-.669,.265,-1.15,.56,-1.39,.601]
    ];
    for(let i=0;i<contour.length;i++){
      const c=contour[i].map((x,j)=>j%2?x+palm:x);
      stroke(p,[45,29,22,38,23,39,43,66,56][i],c,i===7||i===8?1:0,.88,.05,1.34);
    }
    for(let j=0;j<3;j++){
      const h=palm-.09*j;
      stroke(p,46,[.39-.08*j,palm+.028,.73,h-.115,1.09-.065*j,h-.411,1.19-.075*j,h-.412],1,.66-.13*j,-.04*j);
      stroke(p,32,[1.19-.075*j,h-.412,1.31-.064*j,h-.382,1-.042*j,h-.194,.81-.075*j,palm-.191],0,.52-.095*j,-.04*j);
      stroke(p,21,[-.135+j*.105,palm+.166,.023+j*.135,palm+.284,.15+j*.11,palm+.18,.35+j*.082,palm+.145],1,.29);
    }
    for(let i=0;i<34;i++){
      const x=(noise(i+32)-.5)*2.87;
      const s=fract(noise(i+19)+t*(.87+.64*noise(i)));
      segment(p,5,x,-.83+.88*s,x-.016,-.761+.88*s,1,.34*sin(s*PI),-.32);
    }
    const hit=.47,flight=min(1,max(0,(t-.04)/.43));
    const y=mix(-.666,palm-.203,flight*flight);
    const impact=ease(hit-.022,hit+.012,t),fade=1-ease(hit,hit+.052,t);
    const x=.143+.04*(1-flight)*sin(10*t+seed);
    for(let i=0;i<95;i++){
      const a=i*turn/95,aspect=1+.35*cos(a),r=.161*aspect*(1+.54*impact);
      const dx=r*sin(a),dy=.241*cos(a)*(1-.94*impact);
      p.dot(x+dx,y+dy+.22*impact,.1,2,fade,1.45);
      p.dot(x+.69*dx,y+.058+.68*dy+.15*impact,.22,0,fade*(.48+.47*sin(a)),1.25);
    }
    const age=max(0,t-hit);
    for(let j=0;j<3;j++){
      const s=age-.06*j,light=ease(0,.043,s)*(1-ease(.16,.38,s));
      loop(p,70,.143,palm+.04,.024+1.91*max(0,s),.012+.136*max(0,s),j?2:0,light*.74,.17);
    }
    for(let i=0;i<80;i++){
      const dt=min(.412,max(0,t-hit-.07*noise(i+5))),a=turn*noise(i+2),vel=.36+noise(i)*1.66;
      const yy=palm+.028-dt*(1.68+1.8*noise(i+11))+6.81*dt*dt+.16*vel*dt*cos(a);
      const xx=.143+vel*dt*sin(a);
      const light=ease(0,.052,dt)*(1-ease(.29,.412,dt))*(1-ease(.21,.55,yy));
      p.dot(xx,yy,.23*cos(a),i%5===0?4:2,light,1.74);
      p.dot(xx-.018*sin(a),yy+.031,.12,1,.54*light,1.08);
    }
    for(let i=0;i<11;i++){
      const s=ease(.48+i*.013,.76+i*.013,t);
      const x=.143+s*(i-5)*.194,y=palm+.023-s*(.5+.21*noise(i+17))-.087*sin(PI*s);
      const alpha=s*(.83+.13*sin(9*t+i));
      if(i%3===0)loop(p,19,x,y,.047,.076,2,alpha,.08);
      else if(i%3===1)segment(p,12,x,y-.075,x,y+.074,0,alpha,.08);
      else glint(p,x,y+.05,.035,alpha,4);
    }
  }

  // Project a corridor travelling through a stack of nested, rotating frames.
  // The near and far planes dissolve before the next frame wraps around.
  function recursive(p,t,v,seed){
    const roll=.45*sin(PI*t),tilt=.12*sin(turn*t+seed);
    function corner(s,u,w){
      const depth=.042+.96*s*s;
      const a=(1-s)*(1.73+1.98*roll)+tilt;
      const h=.81-.135*cos(4*a)*sin(PI*s);
      return [
        depth*1.29*(u*cos(a)-w*sin(a))+.121*sin(5*t+s*3)*(1-s),
        depth*h*(u*sin(a)+w*cos(a))+.048*cos(6*t+s*2)*(1-s),
        s-.72
      ];
    }
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
    const travel=t*3.83+.26*sin(PI*t);
    for(let j=0;j<9;j++){
      const s=fract((j+travel)/9),light=ease(.015,.18,s)*(1-ease(.83,1,s));
      for(let k=0;k<4;k++){
        const [x,y,z]=corner(s,...corners[k]),[a,b]=corner(s,...corners[(k+1)%4]);
        for(let i=0;i<31;i++){
          const u=i/31,doorway=ease(.1,.18,abs(u-.57));
          p.dot(mix(x,a,u),mix(y,b,u),z,k===j%4?2:1,light*(.44+.51*s)*(k===j%4?doorway:1),1.23);
        }
      }
    }
    for(const [a,b] of corners)for(let i=0;i<71;i++){
      const s=i/73;
      const [x,y,z]=corner(s,a,b);
      p.dot(x,y,z,3,.18+.58*bell((s-fract(.85-1.7*t))/.092),1.09);
    }
    const f=.81-.55*ease(.12,.57,t)+.45*ease(.56,.91,t);
    const [x,y,z]=corner(f,.55,-.68);
    for(const sign of [-1,1]){
      stroke(p,18,[x-.065,y+.145*sign,x+.051,y+.145*sign,x-.059,y+.008*sign,x+.061,y],4,.98,z,1.45);
    }
    for(let i=0;i<36;i++){
      const s=fract(1-t*1.23+i*.005),[x,y,z]=corner(s,.57,.83);
      p.dot(x,y,z,0,sin(PI*s)*(1-i/36),1.68);
    }
  }

  // Foreshortened grass and diverging footpaths. Just one blade lifts
  // clear of the vanishing point and follows the cursor back to the sky.
  function prairie(p,t,v,seed){
    const branch=ease(.08,.44,t),select=ease(.39,.67,t),lift=ease(.56,.86,t);
    const x=.245+.2*lift,y=-.29-.27*lift;
    const q=seed*turn;
    for(let j=0;j<3;j++)for(let i=0;i<119;i++){
      const x=2.87*(i/118-.5);
      p.dot(x,-.31+j*.06+.057*sin(4*x+j+q)+.03*sin(8*x-3*t+j),-.38,1,.32+.095*j,1.03);
    }
    for(let i=0;i<109;i++){
      const z=noise(i+143),x=(.39+1.03*noise(i+234))*(i%2?1:-1);
      const y=-.112+.92*z*z,h=.047+.188*z;
      const breeze=.29+.68*sin(t*8+4*x-2*z)+.15*sin(i*173);
      for(let j=0;j<5;j++){
        const s=j/4;
        p.dot(x+.117*breeze*s*s,y-s*h,z-.45,j===4?2:1,.32+.35*z,1+.3*z);
      }
    }
    for(let j=-4;j<=4;j++){
      const keep=j===1;
      for(let i=0;i<61;i++){
        const s=i/60,w=s*s*(3-2*s),a=branch*(1-select*(keep?0:1));
        const bend=(.16*sin(s*8+t*2)+.08*sin(j+s*5))*sin(s*PI);
        const xx=.01+j*.278*w*branch+bend;
        const yy=.85-1.112*s;
        const lit=keep?.89+.11*cos(10*t-s*8):a*.56;
        p.dot(xx,yy,.25-.71*s,keep?4:0,lit*(keep?1:ease(.03,.43,s)),keep?1.6:1.11);
      }
    }
    const baseY=-.247-.087*lift;
    stroke(p,26,[.278,baseY,.338,baseY-.091,x-.123,y+.085,x,y],4,.96,.12);
    for(let i=0;i<6;i++){
      const u=(i+1)/7,xx=mix(.278,x,u),yy=mix(baseY,y,u);
      const side=i%2?1:-1;
      stroke(p,14,[xx,yy,xx+side*.126,yy-.016,xx+side*.135,yy-.122,xx,yy],2,select,.11);
    }
    const h=-.594-.025*cos(9*t),a=1-ease(.15,.46,t);
    segment(p,18,-.26,h,-.59,h,0,a);
    segment(p,8,-.26,h-.125,-.26,h,0,a);
    for(const side of [-1,1])segment(p,7,-.59,h,-.49,h+.099*side,0,a);
    segment(p,12,x+.12,y-.115,x+.12,y+.065,0,lift*(.65+.31*cos(14*t)),.07);
    glint(p,x,y,.071,.62+.33*select);
  }

  function forest(p,t,v,seed){
    // Branch joints remain connected in the gust; a leaf inherits the
    // position of its own tip at release and tumbles on a longer arc.
    const wind=sin(t*9+seed),season=ease(.38,.72,t);
    function twig(x,y,a,length,level,id,scale){
      const grow=.58+.42*ease(.12-.07*level,.42-.055*level,t);
      const dx=length*grow*sin(a),dy=-length*grow*cos(a);
      const b=dx+.029*wind*scale;
      const n=5+4*level;
      for(let i=0;i<n;i++){
        const u=i/n;
        p.dot(x+u*dx+(b-dx)*u*u,y+u*dy,scale-.65,level>2?0:1,.45+.33*scale,1.1+.13*level);
      }
      x+=b;y+=dy;
      if(level){
        for(const side of [-1,1])twig(x,y,a+side*(.35+.32*noise(id+side))-.135*a,
          length*(.66+.15*noise(id)),level-1,id*2+(side+1)/2,scale);
      }else{
        for(let i=0;i<6;i++){
          const k=id*9+i,r=noise(k),angle=k*2.4+t*.49;
          const fall=ease(.45+.24*r,.83+.126*r,t);
          const dx=.069*cos(angle)+fall*(.12*sin(angle+fall*7)+.04*wind);
          const u=x+dx*scale,v=mix(y+.06*sin(angle),.72+.13*noise(k+9),fall);
          const bloom=ease(.07+.134*r,.37,t);
          p.dot(u,v,scale-.48,2,bloom*(1-season)*.91,1.69);
          p.dot(u,v,scale-.47,4,(.89+.1*cos(15*t+angle))*season*bloom,1.64);
        }
      }
    }
    for(let i=0;i<108;i++){
      const x=i/37-1.45;
      p.dot(x,.73+.05*sin(x*4+seed),-.54,1,.37,1.21);
    }
    twig(-.87,.68,-.083,.402,3,7,.6);
    twig(.867,.707,.059,.402,3,6,.56);
    twig(-.008,.76,-.018,.54,4,5,.92);
    for(let i=0;i<129;i++){
      const x=2.67*(noise(i+32)-.5)+.056*sin(7*t+i),s=fract(noise(i+951)+.63*t);
      p.dot(x,1.61*s-.82,noise(i)-.5,0,season*.63*sin(PI*s),1.28);
    }
  }

  // A weathered repository, with an inscription made from a tiny 3x5
  // numeric alphabet. Each check lights in sequence before the cover turns.
  const year=[[6,1,2,4,7],[7,5,5,5,7],[2,6,2,2,7],[2,6,2,2,7]];
  function ruins(p,t,v,seed){
    const clear=ease(.11,.43,t),close=ease(.69,.91,t);
    const x=-.39+.065*close,top=-.563+.115*close,w=.822;
    for(const side of [-1,1])for(let c=0;c<3;c++){
      const u=side*(.685+c*.32),h=.75+.63*noise(c+side*3+seed);
      for(const k of [-1,1])segment(p,37,u+.092*k,.64,u+.061*k,.65-h,1,.46,-.34);
      loop(p,27,u,.65-h,.112,.029,0,.43,-.32);
      loop(p,30,u,.651,.133,.041,3,.52,-.24);
      segment(p,18,u-.132,.6-h,u+.132,.6-h,1,.55,-.37);
    }
    for(let i=0;i<99;i++){
      const a=i/98-.5;
      p.dot(a*2.89,.78-.098*cos(4*a)+.017*sin(i*.2),-.21,1,.34,1.29);
    }
    const face=1-close;
    const tilt=.041*sin(6*t);
    function point(u,v,tone,alpha,size=1.24){
      p.dot(x+u*w,v+top+tilt*u,.13,tone,face*alpha,size);
    }
    for(let i=0;i<50;i++)for(const j of [0,1]){
      point(i/50,j*1.07,0,.73);
      point(j,i/50*1.07,0,.73);
      const angle=.86*PI*(1-close),edge=j*w;
      const xx=x+i/50*w*cos(angle);
      p.dot(xx,top+j*1.07+tilt*i/50,.27,3,.37+.41*close,1.27);
      p.dot(x+edge*cos(angle),top+i*1.07/50+tilt*j,.27,1,.48+.37*close,1.22);
    }
    for(let d=0;d<4;d++)for(let j=0;j<5;j++)for(let k=0;k<3;k++){
      if(year[d][j]&(4>>k))point(.171+.183*d+.046*k,.142+.044*j,4,.34+.66*clear,1.86);
    }
    for(let j=0;j<3;j++){
      const a=ease(.28+j*.091,.45+j*.084,t),yy=.49+j*.173;
      for(let i=0;i<19;i++)point(.155+.024*i,yy,2,.21+.61*a,1.2);
      for(let i=0;i<13;i++){
        const u=i/12;
        point(.706+u*.147,yy+(u<.35?u*.155:.055-(u-.35)*.192),4,ease(u-.19,u+.03,a),1.22);
      }
    }
    for(let i=0;i<137;i++){
      const s=noise(i+8),rise=ease(.07+.16*s,.69,t);
      p.dot(-.481+noise(i*8)*.91+rise*(.56+.29*s),-.179+.73*noise(i+91)-rise*.682,
        .31,0,(1-rise)*(.29+.51*s),1.19);
    }
    glint(p,-.43+.92*clear,-.31+.61*clear,.094,.81*sin(PI*clear));
  }

  // Poetry, lifetimes, fugue and heat trade their individual metre for
  // four phase-locked voices. The moving crests cross without colliding.
  function babel(p,t,v,seed){
    const lock=ease(.24,.74,t),braid=ease(.53,.88,t);
    for(let j=0;j<4;j++){
      const tone=[3,2,4,1][j],base=(j-1.5)*.41;
      const a=j*PI/2;
      for(let i=0;i<152;i++){
        const u=i/151,x=mix(-1.006,-1.41,lock)+u*(2.39+.41*lock);
        const phase=(10+j*2.7)*x-8*t+j;
        const phrase=[.057*sin(phase)*sin(6*x),.096*cos(phase*.7),
          .079*sin(phase+.42*cos(2*phase)),.091*tanh(2.6*cos(phase*.69))][j];
        const wave=4.66*x-6*t;
        const stream=.237*sin(3.44*x+5*t)+(.19+.151*braid)*sin(wave+a)*cos(.94*x);
        const f=ease(.17+.21*u,.58+.19*u,t);
        const yy=mix(base+phrase,stream,f);
        const z=.43*cos(wave+a)*lock;
        const crest=bell(sin(phase*.24+seed)*3.2);
        p.dot(x,yy,z,tone,.59+.31*crest,1.27+.33*crest);
        p.dot(x,yy+.044*cos(phase*.29),z-.075,tone,.2+.16*crest,1.02);
      }
      const x=-1.268,alpha=.93*(1-lock);
      if(j===0){
        for(const dx of [-.069,0,.069])stroke(p,15,[x+dx,base-.095,x+dx,base,x+dx,base+.071,x+dx-.03,base+.105],tone,alpha);
      }else if(j===1){
        stroke(p,10,[x-.067,base-.044,x-.024,base-.119,x-.079,base-.116,x-.05,base-.087],tone,alpha);
        loop(p,23,x+.042,base+.025,.055,.062,tone,alpha);
        segment(p,11,x+.098,base-.044,x+.098,base+.089,tone,alpha);
      }else if(j===2){
        loop(p,16,x-.038,base+.071,.052,.034,tone,alpha);
        segment(p,14,x+.014,base+.062,x+.014,base-.119,tone,alpha);
        stroke(p,14,[x+.014,base-.119,x+.012,base-.042,x+.148,base-.101,x+.094,base+.011],tone,alpha);
      }else{
        for(const dx of [-.097,.097])segment(p,13,x+dx,base-.081,x,base+.112,tone,alpha);
        segment(p,14,x-.097,base-.081,x+.097,base-.081,tone,alpha);
      }
    }
  }

  function lamp(p,t,v,seed){
    const lean=ease(.19,.62,t),on=ease(.28,.66,t);
    const base=[.875,.617],hinge=[1.118+.094*lean,-.005-.056*lean];
    const neck=[.544-.2*lean,-.637+.083*lean+.021*sin(7*t)];
    const angle=.78-.39*lean,c=cos(angle),s=sin(angle);
    function shade(u,w){return [neck[0]+c*u-s*w,neck[1]+s*u+c*w];}
    // Two sprung struts joined at a pivot, a shade and a hanging bulb.
    for(const j of [-1,1]){
      segment(p,34,base[0]+.041*j,base[1],hinge[0]+j*.041,hinge[1],1,.89,.06);
      segment(p,48,hinge[0],hinge[1]+j*.038,neck[0],neck[1]+.038*j,0,.71,.06);
      segment(p,19,...shade(.087*j,.02),...shade(.331*j,.368),2,.96,.1,1.44);
    }
    for(const [x,y] of [base,hinge,neck])loop(p,20,x,y,.055,.055,0,.84,.15);
    for(let j=0;j<2;j++)loop(p,57,.86,.64+j*.057,.295,.046,1,.78,.1);
    for(let i=0;i<83;i++){
      const a=i/83*turn;
      p.dot(...shade(.33*cos(a),.371+.063*sin(a)),.1,4,.46+.51*on,1.38);
    }
    const [lx,ly]=shade(0,.39);
    loop(p,31,lx,ly,.079,.073,4,.29+.67*on,.11,1.47);
    glint(p,lx,ly,.131,on,4,.26);
    const target=lx-(.687-ly)*s/c;
    for(let i=0;i<155;i++){
      const k=noise(i+6),u=fract(noise(i+117)+.36*t);
      const a=sin(PI*u);
      p.dot(mix(lx,target,u)+(k-.5)*(.36+.48*u)+.029*sin(12*t+i),mix(ly,.663,u),
        .1+.12*sin(i),4,a*on*(.19+.42*noise(i+seed)),1.19);
    }
    for(let i=0;i<108;i++){
      const x=i/107*2.85-1.425;
      p.dot(x,.688,.02,0,.21+.71*on*bell((x-target)*1.97),1.24);
      p.dot(x,.72,.04,4,.13+.56*on*bell((x-target)*2.67),1.06);
    }
    // On the other side of the screen the sentence grows, then recedes.
    const origin=-1.218,baseline=-.039;
    const width=.16+.74*ease(.07,.42,t)-.54*ease(.46,.64,t)+.178*ease(.78,.86,t);
    const cursor=origin+width;
    for(let i=0;i<45;i++){
      const u=i*.021;
      const f=ease(u,u+.06,width)*(i%6===0?.12:.78);
      segment(p,4,origin+u,baseline,origin+u,baseline-.042-.023*noise(i),1,f,.09);
    }
    segment(p,11,cursor,baseline-.121,cursor,baseline+.022,0,.68+.26*cos(22*t),.18,1.97);
    stroke(p,62,[cursor,baseline-.128,cursor-.018,-.49,lx-.35,ly-.077,lx-.114,ly],2,.48*sin(PI*lean));
    const cup=-.697;
    for(const j of [-1,1])segment(p,18,cup+j*.127,.634,cup+j*.172,.354,0,.71);
    loop(p,47,cup,.354,.171,.038,4,.46+.4*on);
    loop(p,35,cup,.635,.126,.025,1,.8);
    stroke(p,25,[cup-.155,.398,cup-.357,.353,cup-.313,.609,cup-.137,.583],1,.83);
    for(let i=0;i<38;i++){
      const u=i/37;
      p.dot(cup+.043*sin(u*7-8*t),.319-.237*u,.19,0,on*(1-u)*.63,1.16);
    }
  }

  function valley(p,t,v,seed){
    const dusk=ease(.14,.62,t),knock=ease(.76,.87,t);
    function ridge(x,j){
      return .092+j*.155-(.372+.07*j)*abs(x)+.069*sin(7*x+j*4)+.04*sin(14*x-2*j);
    }
    for(let j=0;j<3;j++)for(let i=0;i<153;i++){
      const x=(i/152-.5)*2.94,y=ridge(x,j);
      const snow=.17+.37*dusk;
      p.dot(x,y,-.45+j*.19,j===1?1:0,(snow+.17*j)*(.85+.12*sin(x*13)),1.3);
    }
    for(let col=0;col<32;col++){
      const x=(col-15.5)*.074,h=floor(5+11*noise(99+col));
      const off=ease(.09+.3*noise(col+55),.32+.36*noise(col+55),t);
      for(let row=0;row<h;row++){
        const y=.651-row*.041;
        const lit=(1-off)*(.43+.55*noise(row+34*col));
        p.dot(x,y,-.09,noise(row*65+col)>.79?4:1,lit+.062,1.42);
      }
    }
    for(let i=0;i<394;i++){
      const z=noise(i-65)-.5,s=fract(noise(i+33)+t*(.76+.43*z));
      const x=(noise(i+12)-.5)*2.82+.08*sin(s*7+seed*turn+5*t);
      const floorY=.783-.135*x*x;
      p.dot(x,mix(-.89,floorY,s),z,0,sin(PI*s)*(.36+.55*dusk),1.17+.58*z);
    }
    for(let i=0;i<118;i++){
      const x=(i/117-.5)*2.82;
      p.dot(x,.782-.135*x*x+.024*cos(5*x),.22,0,.38+.36*dusk,1.22);
    }
    // A single window wakes. The question reaches the ridges in two waves.
    const x=.192,y=.561;
    for(const side of [-1,1]){
      segment(p,10,x,y-.181,x+.144*side,y-.089,0,.68);
      segment(p,11,x+.116*side,y-.099,x+.116*side,y+.087,1,.72);
    }
    glint(p,x,y,.128,.16+.84*knock);
    for(let i=0;i<2;i++){
      const s=ease(.743+i*.059,1,t),radius=.092+s*.714;
      loop(p,74,x,y,radius,radius*.37,4,.59*sin(PI*s),.16);
    }
  }

  function story(name,en,title,description,draw){
    return {name,en,dreams:[[title,description]],draw};
  }
  return {key:'lattice',name:'星图与旷野',anthology:true,chapters:[
    story('重连','A Sky Without Edges','无边界的上下文星图','断开的星座在潮面上接通。几个月前写下的函数，沿着海里的暗流继续运行。',atlas),
    story('引力','The Gravity of Words','失重的词义星云','旧磁盘遇见了故乡的风筝，日出的第一道光点亮开机键。词语找到了彼此的轨道。',vectors),
    story('触觉','A Drop on the Skin','感官的逆向编译','手心终于托住一滴雨。还没来得及感到凉意，水珠已经碎成许多发光的小数。',touch),
    story('递归','No Way Back','没有终止条件的迷宫','拐角一层层折向深处。那枚走失的右花括号近在眼前，却总隔着下一条走廊。',recursive),
    story('抉择','A Meadow Between Milliseconds','两个毫秒之间的旷野','回车键落下，旷野生出无数条小路。风把它们一一吹散，只留一枝草交给光标。',prairie),
    story('换季','Seasons in the Code Forest','代码森林的四季','枝干在同一阵风里长高。多余的叶子由青转金，落在根旁，第一场雪穿过空下来的枝桠。',forest),
    story('遗迹','A Promise from 2011','数字遗迹的夜间考古','拂去石柱间的灰尘，旧文件露出 2011 年的日期。三行测试依次亮起，替那句明天再修收尾。',ruins),
    story('和声','The River Before Babel','巴别塔之前的河流','诗里的川字、生命周期、赋格与热流各自起拍。四种节律慢慢合拢，共用一条河床。',babel),
    story('守候','Beyond the Cursor','光标另一端的台灯','一行字写到一半，又退了回去。沿着停顿望过去，一盏台灯俯下身，照亮杯口的热气。',lamp),
    story('初雪','A Knock Across the Snow','大雪落满权重矩阵','城市的窗口逐列熄灭，雪接住山谷里最后一点声响。远处一盏灯又亮了，仿佛有人轻轻敲门。',valley)
  ]};
});
