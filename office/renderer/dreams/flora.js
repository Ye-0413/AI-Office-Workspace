(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {sin,cos,sqrt,PI,abs,pow}=Math, tau=PI*2, golden=2.3999632297;
  const lerp=(a,b,u)=>a+(b-a)*u;
  const unit=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>unit(x)**2*(3-2*unit(x));
  const fract=x=>x-Math.floor(x);
  const rnd=k=>fract(sin(k*12.9898+5.38)*43758.5453);
  // Compress the tips of long, wind-blown stems gently near the edge of the field.
  function frame(p){
    return (x,y,z=0,c=0,a=1,r=1)=>{
      if(abs(x)>1.4)x=Math.sign(x)*(1.4+.24*Math.tanh((abs(x)-1.4)/.24));
      if(abs(y)>.78)y=Math.sign(y)*(.78+.135*Math.tanh((abs(y)-.78)/.135));
      p.dot(x,y,z/(1+.18*abs(z)),c,unit(a),Math.max(.55,Math.min(2.4,r)));
    };
  }
  function loop(d,x,y,rx,ry,z,c,a,n=88,phase=0){
    for(let i=0;i<n;i++){
      const u=tau*i/n+phase;
      d(x+rx*cos(u),y+ry*sin(u),z+.08*sin(u),c,a,.9);
    }
  }
  // Two opposing seams and a glint down the midrib.
  function leaf(d,x,y,z,angle,len,width,c,twist=0,n=11){
    const ca=cos(angle),sa=sin(angle);
    for(let i=0;i<=n;i++){
      const u=i/n,h=sin(PI*u),s=len*u;
      for(let side=-1;side<=1;side++){
        const w=width*h*(side+.7*twist);
        d(x+s*ca-w*sa,y+s*sa+w*ca,z+twist*s*.38+h*.04,side?c:0,side?.78:.4,side?1:.79);
      }
    }
  }
  function flower(d,x,y,z,r,c,spin,n=5){
    for(let i=0;i<n*5;i++){
      const a=spin+tau*i/(n*5),s=r*(.68+.28*cos(i*tau/5));
      d(x+cos(a)*s,y+sin(a)*s,z+.04*sin(a),c,.92,1.04);
    }
    d(x,y,z+.05,0,1,1.9);
  }

  function dandelion(p,t,v,seed){
    const d=frame(p),w=t*tau,s=tau*seed;
    const x0=-.32+.073*sin(s+1.4*w),y0=-.19+.021*sin(w);
    for(let j=0;j<90;j++){
      const u=j/89,x=x0+.18*u+.046*sin(3*u),y=y0+1.06*u;
      d(x,y,-.18,2,.89,1.2);
      d(x+.018,y,-.21,1,.53,.9);
    }
    for(let i=0;i<4;i++)leaf(d,-.14,.66+i*.053,-.23,i%2?-2.77:-.54,.36+i*.064,.045,2,sin(i+w*.7),24);
    for(let i=0;i<124;i++){
      const a=i*golden+w*.27+s,h=(i+.5)/62-1,r=sqrt(1-h*h);
      const dx=cos(a)*r,dy=h,dz=sin(a)*r;
      const m=rnd(i+1),n=rnd(i+17),q=smooth((t-.09-.39*n)/.45);
      const l=.396+.038*m+.019*sin(w*2+a),ax=x0+l*dx,ay=y0+l*dy;
      let x=ax,y=ay,z=dz*.44,angle=Math.atan2(dy,dx);
      if(i%3!==0){
        const theta=m*tau,u=theta+q*tau;
        let X,Y;
        switch(v){
          case 0:X=.96+.55*dx;Y=-.31+.38*h+.14*sin(u);break;
          case 1:X=.56+.49*cos(u);Y=-.16+.47*sin(u);break;
          case 2:X=1.26-h*h*.86;Y=.38+.2*sin(w+theta);break;
          case 3:X=.58+.45*sin(u);Y=-.2+.28*sin(2*u);break;
          case 4:X=-.31+1.52*dx;Y=.65-.9*dx*dx+.04*sin(u);break;
          case 5:X=.74+.36*dx;Y=-.08+.36*dy;break;
          case 6:X=.29+1.14*cos(theta);Y=-.08-.57*abs(sin(theta));break;
          case 7:X=.88-.38*cos(2*theta);Y=.48*sin(theta)-.06;break;
          case 8:X=.6+.7*dx;Y=.11+.17*cos(theta*5+w)+.1*h;break;
          default:X=x0+dx*l;Y=y0+dy*l;
        }
        x=lerp(ax,X,q)+sin(PI*q)*(.75+.21*sin(2*u));
        y=lerp(ay,Y,q)-sin(PI*q)*(.41+.12*cos(u));
        z+=sin(PI*q)*.36;
        angle=lerp(angle,-1.3+.43*sin(w+theta),sin(PI*q)+(v===9?0:.47*q));
      }
      const flying=i%3!==0?q:0;
      for(let j=0;j<9;j++){
        const b=j/8;
        d(lerp(x0,ax,b),lerp(y0,ay,b),.36*dz*b,1,.57*(1-flying),.79);
      }
      for(let j=-5;j<=5;j++){
        const u=j*.20,ca=cos(angle+u),sa=sin(angle+u);
        d(x+.048*ca,y+.048*sa,z+.014*u,abs(j)<2?0:1,.91,1.08);
      }
      for(let j=0;j<4;j++)d(x-.017*j*cos(angle),y-.017*j*sin(angle),z,2,.84,1);
    }
  }

  function tree(p,t,v,seed){
    const d=frame(p),w=t*tau,phase=seed*tau,breath=sin(w+phase);
    const lean=[.13,.66,-.53,0,.19,-.16,.05,.31,-.09,.04][v];
    const fall=smooth((t-.28)/.6);
    function branch(x,y,z,a,len,k,id){
      const m=rnd(id),f=4-k,age= v===0?.55+.45*smooth(t*2.7-f*.36):1;
      const gust=.06*sin(w*1.31+phase+f*.48+x*2)+(v===1?.12*breath:0);
      const end=a+gust+.21*sin(id*7+w*.52)*age;
      const n=k===4?26:6+k*2;
      const thick=.006+.0031*k*k;
      const ex=x+len*age*cos(end),ey=y+len*age*sin(end),ez=z+len*.52*(m-.5);
      for(let i=0;i<n;i++){
        const u=i/n,bow=sin(u*PI)*len*(.13-.22*m), xx=lerp(x,ex,u)-bow*sin(a),yy=lerp(y,ey,u)+bow*cos(a);
        const count=k>=3?5:2;
        for(let j=0;j<count;j++){
          const h=tau*j/count+.57*u;
          d(xx+sin(a)*thick*cos(h),yy-cos(a)*thick*cos(h),lerp(z,ez,u)+thick*sin(h),j?2:0,j?.76:.62,.94);
        }
      }
      if(k>0){
        const spread=v===3?.34:v===5?.94:.73;
        for(let i=-1;i<=1;i++){
          const angle=end+spread*i+.24*(rnd(id*3+i)-.5);
          const bend=v===2?.19*f:v===4?-.11*f:0;
          branch(ex,ey,ez,angle+.11*lean+bend,len*(.66+.07*rnd(id*4+i)),k-1,id*3+i+1);
        }
      }else{
        let u=ex,r=ey,theta=phase+tau*m+w;
        const f=smooth((fall-m*.44)*1.83);
        switch(v){
          case 1:u+=f*.6;r+=f*.21;break;
          case 2:r+=f*.19;break;
          case 3:u+=.065*sin(theta);r-=.46*f;break;
          case 4:r=lerp(r,.63+.14*m,f);u+=sin(theta)*f*.27;break;
          case 5:u+=.17*sin(4*theta)*f;r+=.15*cos(2*theta)*f;break;
          case 6:r=lerp(r,-.25+.34*sin(theta),f);u=lerp(u,.81*cos(theta),f);break;
          case 7:u=lerp(u,-u,sin(w*.5)**4);break;
          case 8:r=lerp(r,-.55-.092*cos(u*11),f);break;
          case 9:r+=.3*sin(w+m*1.8)**6;break;
        }
        const size=.023+.018*sin(theta)*sin(theta);
        if(id%5===0)flower(d,u,r,ez,size*1.4,4,theta);
        else leaf(d,u,r,ez,theta,size*1.8,size*.44,2,m-.5,3);
      }
    }
    branch(-lean*.36,.68,0,-PI/2+lean*.43,.48,4,2);
    for(let i=0;i<5;i++)loop(d,-lean*.3,.72+i*.021,.78-i*.11,.044,-.12,2,.52,68,w*.1);
  }

  function fern(p,t,v,seed){
    const d=frame(p),w=t*tau;
    const amount=[2,3,2,4,3,2,3,2,3,2][v];
    for(let j=0;j<amount;j++){
      const f=j/(amount-1),m=f*2-1,side=j%2?1:-1;
      const pulse=.5+.5*sin(w+seed*2+f*3);
      const lift=smooth((t-f*.19)*1.59);
      let turn=1.72*(1-lift)+.43,lean=.55*m,spin=side;
      switch(v){
        case 1:turn=.25+2.3*pulse;break;
        case 2:lean=-.74*m;spin=-side;break;
        case 3:lean=m*1.15;turn=.86+.22*pulse;break;
        case 4:turn=1.8*lift+.27;break;
        case 5:lean=side*(1.05-.74*lift);spin=-side;break;
        case 6:lean+=.42*sin(w*2-f*3);break;
        case 7:turn=1.4+.48*cos(w*1.3);lean=side*.82;break;
        case 8:turn=.4+.45*sin(w+f*tau);spin=1;break;
        case 9:lean=.24*m+.45*sin(w+f*PI);turn=1.65*pulse;break;
      }
      let x=m*.26,y=.77;
      const len=1.36+.11*cos(f*3+w*.4);
      for(let i=0;i<=110;i++){
        const u=i/110,theta=-1.57+lean+.22*sin(u*4+w*.72+f)+spin*turn*4.8*u**4;
        x+=cos(theta)*len/110;y+=sin(theta)*len/110;
        const z=.25*sin(PI*u+f*2);
        d(x,y,z,0,.92,1.35);
        d(x+.013,y,z-.022,2,.74,1.14);
        if(i%5===0&&i>9){
          const size=(.032+.21*sin(PI*u)**.8)*(amount>3?.75:1);
          for(const sign of [-1,1]){
            const fold=v===9?.7*sin(w*2+u*4):.22*cos(4*u+w+f);
            leaf(d,x,y,z,theta+sign*(1.16+fold),size,.134*size,2,sign*(pulse-.5),amount===4?3:amount===3?5:7);
          }
        }
      }
      for(let i=0;i<56;i++){
        const u=i/55,r=.082*(1-u),a=spin*tau*1.25*u+w*.32;
        d(x+r*cos(a),y+r*sin(a),.2,4,.88,1.2);
      }
    }
  }

  function lotus(p,t,v,seed){
    const d=frame(p),w=t*tau,s=seed*tau,base=.33+.033*sin(w+s);
    const tide=.5-.5*cos(w);
    for(let ring=0;ring<3;ring++){
      const count=13-3*ring;
      for(let i=0;i<count;i++){
        const a=tau*i/count+ring*1.44+s*.3+.07*sin(w)+(v===2?w*(ring%2?.32:-.26):0);
        let open=.55+.3*tide;
        switch(v){
          case 0:open=smooth(2*t-ring*.42);break;
          case 1:open=.98-smooth(1.9*t+.21*ring-.56);break;
          case 3:open=.61+.39*sin(w*1.46-a);break;
          case 4:open=i%2?.27+.72*tide:.96-.61*tide;break;
          case 5:open=.5+.47*sin(w+ring*1.46);break;
          case 6:open=.94-.78*tide;break;
          case 7:open=.45+.43*sin(3*a+w);break;
          case 8:open=.68+.25*cos(PI*ring+w*2);break;
          case 9:open=.31+.69*tide;break;
        }
        const len=(1.12-.25*ring)*(.31+.69*open);
        const height=.41+.14*ring+.41*(1-open);
        const drop=v===9&&ring===0?smooth((t-.46)*2.5):0;
        const x0=drop*cos(a)*.63;
        for(let k=0;k<19;k++){
          const u=k/18,r=.038+len*u,wide=.216*sin(PI*u)**.83;
          for(let j=-2;j<=2;j++){
            const f=j/2,x=r*cos(a)-wide*f*sin(a),z=r*sin(a)+wide*f*cos(a);
            const y=base+.27*z-height*(u**1.62-.11*f*f*sin(PI*u));
            d(x+x0,lerp(y,base+.18*z,drop),z*.64,j===0?4:abs(j)===2?0:3,abs(j)===2?.85:.56,1.03);
          }
        }
      }
    }
    const lift=v===6?.7*tide:v===8?.34*tide:.11;
    for(let i=0;i<120;i++){
      const a=i*golden+w,r=sqrt(i/120)*.14;
      d(r*cos(a),base-.2-lift+.48*r*sin(a),r*sin(a),4,1,1.47);
    }
    for(let i=0;i<4;i++){
      const k=fract(i/4+t*(v===8?1.4:.62));
      loop(d,0,base+.11,.44+1.09*k,.052+.2*k,-.28,3,.76*(1-k),110,s);
    }
  }

  function mushrooms(p,t,v,seed){
    const d=frame(p),w=t*tau;
    const count=[3,2,5,3,1,4,2,3,5,2][v],q=.5-.5*cos(w);
    for(let j=0;j<count;j++){
      const f=count===1?.5:j/(count-1),m=2*f-1,s=seed*tau+f*2;
      const scale=(1.07-.46*abs(m))*(v===2?.57+.54*smooth(t*2-f):1);
      const base=.55+.095*cos(2.8*m),x=m*(count===2?.55:.95),z=-.14*abs(m);
      const h=(.92+.12*sin(s+w)+(v===7?.23*sin(2*w-f*7):0))*scale;
      const bend=.095*sin(s+w)+(v===1?-.31*m*q:v===6?.27*m*q:0);
      const X=x+bend,Y=base-h;
      const stalk=count>3?16:25;
      for(let i=0;i<stalk;i++){
        const u=i/(stalk-1);
        for(let k=0;k<8;k++){
          const a=tau*k/8,r=(.064+.05*(1-u)**3)*scale;
          d(x+bend*u*u+r*cos(a),base-h*u,z+r*sin(a),1,.58+.29*cos(a),1);
        }
      }
      const radius=(count>3?.445:.55)*scale*(v===5?.6+.55*q:1);
      const ribs=count>3?17:30;
      for(let k=0;k<ribs;k++){
        const a=tau*k/ribs+w*.22;
        for(let i=0;i<18;i++){
          const u=i/17,r=radius*sin(u*1.78);
          const height=radius*(v===4?.41+.44*q:.68);
          const slope=(v===3?.41*sin(w+f):.11*sin(s+w))*r*cos(a);
          const y=Y-height*cos(1.78*u)+.27*r*sin(a)+slope;
          d(X+r*cos(a),y,z+r*sin(a),i>14?0:k%4?3:1,.73+.16*cos(a),i===17?1.32:1);
          if(i%4===0)d(X+r*cos(a),Y+.16*r+.27*r*sin(a)+slope,z+r*sin(a),0,.48,.89);
        }
      }
      for(let i=0;i<88;i++){
        const u=fract(t*.88+rnd(i+2)),a=i*golden+s;
        let dx=radius*cos(a)*.79,dy=-.16+.72*u;
        switch(v){
          case 0:dy=-.13-.54*u;dx+=.16*sin(a+w);break;
          case 1:dx+=-m*.38*u;break;
          case 2:dy*=.58;break;
          case 3:dx+=u*.6*sin(w);break;
          case 4:dx=cos(a+w)*(.4+.37*u);dy=.37*sin(a+w);break;
          case 5:dx*=1.32;dy=.34-.24*sin(a*3+w);break;
          case 6:dx+=m*.45*u;dy-=u*.52;break;
          case 7:dy-=.52*sin(u*PI);break;
          case 8:dy=.57-.54*u;dx+=.35*sin(u*PI+a);break;
          case 9:dx=radius*cos(u*9+s);dy=u*.69;break;
        }
        d(X+dx,Y+dy,z+.35*sin(a),0,sin(PI*u),1.48);
      }
    }
  }
  function vines(p,t,v,seed){
    const d=frame(p),w=t*tau,s=seed*tau,pulse=.5-.5*cos(w);
    const count=v===4?3:2;
    for(let k=0;k<count;k++){
      const side=k?1:-1;
      for(let i=0;i<208;i++){
        const u=i/207,phi=tau*u,a=phi*2+w*.62+s+tau*k/count;
        let x=.34*sin(a),y=.76-1.5*u,z=.31*cos(a);
        switch(v){
          case 0:x+=side*.54*(1-u);break;
          case 1:x+=side*.45*u;break;
          case 2:x=1.25*(2*u-1);y=.28*sin(a)+.14*sin(phi+w);break;
          case 3:x=side*(1.04-.56*u**2);y=.64-1.19*sin(phi/3)+.17*sin(a);break;
          case 4:x*=1+.45*sin(w+phi);break;
          case 5:x=.96*cos(phi)+.13*sin(a);y=.57*sin(phi)+.13*cos(a);break;
          case 6:x+=.57*sin(phi+w);break;
          case 7:x=side*.82*sin(phi);y=.57*cos(2*phi+side*pulse);break;
          case 8:x+=side*.32*cos(w+u*5);y*=.81;break;
          case 9:x+=side*(.74-.55*pulse);break;
        }
        d(x,y,z,2,.88,1.24);
        d(x+.02,y+.02,z-.08,1,.55);
        if(i%13===0){
          const q=cos(a*2-w),angle=v===5?phi:side*(i%2?1:-1)*.76-.89;
          if(i%39===0)flower(d,x,y,z,.048+.036*q*q,0,w+u*5);
          else leaf(d,x,y,z,angle,.16+.075*q,.045,2,q,10);
        }
        d(x-.032*cos(a),y+.041*sin(a),z+.1,0,.37+.63*pow(.5+.5*cos(phi-w*1.63),6),1.11);
      }
    }
  }

  function bamboo(p,t,v,seed){
    const d=frame(p),w=t*tau,q=.5-.5*cos(w),count=v===3?6:v===9?2:4;
    for(let k=0;k<count;k++){
      const f=k/(count-1),m=2*f-1,s=m+seed*tau;
      const base=m*(v===2?.33:.74),z=.25*sin(s*5);
      const h=(1.59-.41*m*m+.07*cos(s*7))*(v===0?.61+.39*smooth(2*t-f):1);
      let tilt=.16*m+.11*sin(w+s);
      switch(v){
        case 1:tilt+=.56*q;break;
        case 2:tilt+=.72*m*q;break;
        case 3:tilt+=.31*sin(w*2-7*f);break;
        case 4:tilt-=.68*m*q;break;
        case 5:tilt-=.42*cos(w+s);break;
        case 6:tilt+=.36*cos(k*PI+w);break;
        case 7:tilt-=.39*q;break;
        case 8:tilt+=.17*sin(s*5+2*w);break;
        case 9:tilt-=.87*m*q;break;
      }
      for(let i=0;i<=100;i++){
        const u=i/100,x=base+tilt*u*u,y=.83-u*h,r=.042-.022*u;
        for(let b=-1;b<=1;b+=count===6?2:1)d(x+r*b,y,z+.05*cos(1.4*b),b===1?0:2,b?.85:.48,1.05);
        if(i%20===0){
          loop(d,x,y,r*1.22,.016,z+.02,0,.8,17);
          if(i>=40){
            const side=(i/20+k)%2?1:-1;
            const a=-1.48+side*(.84+.32*sin(s+w+u));
            const X=x+.22*cos(a),Y=y+.22*sin(a);
            for(let j=0;j<11;j++)d(lerp(x,X,j/10),lerp(y,Y,j/10),z,2,.79);
            for(let b=-1;b<=1;b++)leaf(d,X,Y,z,a+b*.63+side*.31,.19+.044*b,.024,2,.76*sin(w+u*2+b),count===6?3:8);
          }
        }
        if(i<49){
          const a=rnd(1+i+k*50),u=fract(t*(v===7?1.55:.55)+a),dx=(rnd(i+k*33)-.5)*.8;
          d(base+dx+.15*sin(a*7+w),v===8?.82-1.64*u:1.64*u-.82,z+.14,1,.81*sin(u*PI),1.1);
        }
      }
    }
  }

  function sunflower(p,t,v,seed){
    const d=frame(p),w=t*tau,s=seed*tau,q=.5-.5*cos(w);
    const x0=.16*sin(w+s),y0=-.11+.049*cos(w);
    const tilt=v===2?cos(w*.81):v===8?.88*cos(w+s):.3*sin(w);
    const pitch=.2*sin(w+s),ct=cos(tilt),st=sin(tilt);
    const disc=(x,y,z,c,a,size)=>d(x0+x*ct-z*st,y0+y*cos(pitch)-z*sin(pitch),x*st+z*ct,c,a,size);
    for(let i=0;i<112;i++){
      const u=i/111;d(lerp(x0,.026,u),y0+1.06*u,-.37,2,.91,1.52);
    }
    leaf(d,0,.77,-.31,-.48,.7,.116,2,.32,28);
    leaf(d,0,.67,-.31,-2.82,.81,.12,2,-.35,30);
    for(let j=0;j<34;j++){
      const a=tau*j/34+s+w*(v===5?.64:.09);
      const open=v===0?smooth(t*2-.55*rnd(j)):v===3?.5+.5*sin(a*2-w):v===6?1-q:v===7?.5+.42*sin(j*PI+w):.93;
      for(let i=0;i<15;i++){
        const u=i/14,r=.342+u*(.09+.27*open),width=.081*sin(PI*u);
        for(let h=-1;h<=1;h++){
          const x=r*cos(a)+width*h*sin(a),y=r*sin(a)-width*h*cos(a);
          disc(x,y,.34*u*(1-open)+.053*sin(3*u+a+w),h===0?0:4,h===0?.52:.85,1.08);
        }
      }
    }
    for(let i=0;i<548;i++){
      const f=sqrt(i/548),a=i*golden+s+.22*w,u=smooth(2*t-f);
      let r=.39*f,x=cos(a)*r,y=sin(a)*r,z=.19*(1-f*f);
      switch(v){
        case 1:x*=1+.53*q;y*=1+.53*q;break;
        case 4:x+=.74*u;y+=.32*u*u;z+=.17*sin(u*PI);break;
        case 5:x=r*cos(a+1.76*q*f);y=r*sin(a+1.76*q*f);break;
        case 6:z+=.49*q*f;break;
        case 7:r*=1+.18*cos(a*7+w);x=r*cos(a);y=r*sin(a);break;
        case 8:z+=.21*sin(a*4+w*2)*q;break;
        case 9:x=lerp(x,r*1.58*cos(a*3),q);y=lerp(y,r*1.58*sin(a*2),q);break;
      }
      disc(x,y,z,i%4?4:0,.78+.21*cos(12*f-w),1.33);
    }
  }

  function cactus(p,t,v,seed){
    const d=frame(p),w=t*tau,s=seed*tau,q=.5-.5*cos(w);
    const count=v===4?5:3;
    for(let k=0;k<count;k++){
      const sign=k%2?1:-1,f=(k+1)>>1;
      const height=k===0?1.45:.59+.09*sign+.13*f;
      const rise=v===0?.55+.45*smooth(t*2-k*.36):1;
      const base=k===0?.69:.46-.23*(f-1);
      const side=k===0?0:sign*(.56*f+.08*sin(s+w+k));
      const rock=v===1?.28*sin(w):v===8?.27*sin(w+k):0;
      const arm=u=>{
        const bend=v===5?1-.41*q:1;
        const x=side*smooth(3*u)*bend+rock*u;
        const y=base-height*rise*(k?u*u:u);
        return [x,y];
      };
      const size=k?.127:.184;
      const rows=count>3?30:43,columns=count>3?13:16;
      for(let i=0;i<=rows;i++){
        const u=i/rows,[x,y]=arm(u),r=size*sqrt(unit((1-u)*6))*(v===3?1+.25*sin(w-u*6):1);
        const a0=v===6?w*.74*u:.3*sin(s+w);
        for(let j=0;j<columns;j++){
          const a=tau*j/columns+a0;
          const xx=x+r*cos(a),z=r*sin(a);
          d(xx,y,z,j%4?2:0,.63+.27*sin(a),1.03);
          if((i+j)%9===0)d(xx+.036*cos(a),y-.023,z+.025,0,.87,.86);
        }
      }
      const [x,y]=arm(1);
      const aperture=v===2?smooth(t*2-k*.33):v===9?1-q:.63+.31*sin(w+k);
      for(let j=0;j<3;j++)flower(d,x,y-.055,.12+j*.01,(.043+.075*aperture)*(1-j*.26),j===2?0:4,w*.43+j*.28,7);
      for(let i=0;i<60;i++){
        const a=i*golden+w,m=fract(t+rnd(i+k*70)),r=v===7?.65*m:.14*m;
        d(x+r*cos(a),y-.09-.24*m+.15*sin(a)*m,.2,4,sin(m*PI),1.22);
      }
    }
    for(let j=0;j<4;j++)loop(d,0,.72+.034*j,1.15-.14*j,.051,-.24,4,.48,96);
  }

  function ginkgo(p,t,v,seed){
    const d=frame(p),w=t*tau,q=.5-.5*cos(w),phase=seed*tau;
    const count=v===2?2:v===7?3:1;
    for(let k=0;k<count;k++){
      const size=count===1?1:count===2?.71:.56;
      const offset=(k-(count-1)/2)*(count===2?1.18:.86);
      const fall=v===3?.58*(t-.5):0;
      const roll=v===4?w*.86:v===9?1.3*q:.17*sin(w+phase+k);
      const tilt=v===1?1.41*sin(w+phase):v===7?.84*sin(k+w):.33*cos(w);
      const rib=(x,y,z,c,a,r)=>{
        const xx=x*cos(tilt)-z*sin(tilt);
        d(offset+size*(xx*cos(roll)-y*sin(roll)),fall+size*(xx*sin(roll)+y*cos(roll)),size*(z*cos(tilt)+x*sin(tilt)),c,a,r);
      };
      for(let i=0;i<84;i++){
        const u=i/83;rib(.14*u*u,.31+.48*u,0,2,.96,1.32);
      }
      const ribs=[0,74,62,48][count],samples=[0,28,23,19][count];
      for(let i=0;i<=ribs;i++){
        const f=i*2/ribs-1,theta=(v===0?.33+.97*smooth(1.46*t):v===5?1.35-.91*q:1.28)*f;
        const notch=.24*Math.exp(-abs(f)*23);
        const edge=.97-notch+.04*cos(33*theta+w)+.13*abs(f);
        for(let j=0;j<=samples;j++){
          const u=j/samples,r=.031+u*edge;
          const bend=v===8?.23*sin(w+r*5):.07*sin(w+f*4);
          const radius=v===6?r+.18*pow(.5+.5*cos(3*theta-w),8)*u:r;
          const x=sin(theta)*radius,y=.36-cos(theta)*radius,z=bend*u+.055*sin(11*theta)*u;
          rib(x,y,z,j===samples?0:i%5?4:2,j===samples?.98:.41+.4*sin(u*11-w)**2,j===samples?1.4:.95);
        }
      }
      for(let j=0;j<92;j++){
        const a=j*golden+phase,r=.74*fract(j*.18+t);
        rib(r*sin(a),.36-r*cos(a),.13,0,.74*sin(PI*r/.74),1.21);
      }
    }
  }

  const chapters=[
    {name:'蒲公英',draw:dandelion,dreams:[
      ['风的另一岸','白绒球朝右上方送出一捧小伞。风停时，它们在半空搭出一座浮岛。'],
      ['围住一枚月亮','小伞沿圆弧先后离开花托，给一块空白镶上发光的边。'],
      ['河口收信','绒毛越过一道暗流，在低处拐弯，顺着看不见的河湾搁浅。'],
      ['绕不过你的八字','两串种子在同一处相遇，错肩后各绕半圈，又向彼此飞去。'],
      ['风里的吊床','种子两头高举，腰间慢慢垂下来。最轻的一颗躺在弧底。'],
      ['第二个春天','半朵蒲公英飞走，在远处结回一颗更小的绒球。老花托还留着白边。'],
      ['撑起天空','一拨小伞接力向上，把夜空从中间顶成一道拱门。'],
      ['漏斗里的风','小伞收成细腰，底部的绒毛却倒着拐出去，像一只翻身的沙漏。'],
      ['浅滩的脚印','种子贴着水面颠簸，波峰从前排一路传到还没落下的最后一颗。'],
      ['寄给昨天','一阵风把小伞吹远，半途又改了主意。每一顶小伞都找回原来的位置。']
    ]},
    {name:'树的年轮',draw:tree,dreams:[
      ['一粒春雷','树干先醒，一层层细枝随后舒展，最远的梢头亮起小花。'],
      ['顺风搬家','树冠向一侧倾去，花叶先走了一步，枝杈还在原地向它们挥手。'],
      ['倚水听鱼','低枝把金色小花垂到水边。树影微微抬头，像听见了鱼吐泡。'],
      ['林梢的浮力','细瘦的树沿着月光往上长，树顶的花朵轻得离开了枝头。'],
      ['落叶给根的信','叶子绕过细枝，左右摇着落下，在根边铺出一个新的年轮。'],
      ['分岔的风','每个枝杈把风一分为二，整树星点各自画出不同的短弧。'],
      ['树上长出天体','树梢忽然失去重量，花朵连成椭圆轨道，绕着裸露的枝骨游动。'],
      ['树冠换座','左边和右边的叶子从细枝间穿过去，悄悄看了一眼对面的风景。'],
      ['一字雁书','花叶离开高低错落的树冠，在空中排成一行有起伏的短句。'],
      ['慢半拍的果实','同一棵树上的光果依次低头、回弹，最后一颗总比第一颗慢一点。']
    ]},
    {name:'蕨的卷轴',draw:fern,dreams:[
      ['青色问号','两根卷紧的蕨芽慢慢舒开，只有顶端还留着两个小小的问号。'],
      ['三声哈欠','三根嫩芽轮流把头藏进叶子里，再从另一侧探出来。'],
      ['借过一下','两枝新蕨向内弯曲，叶片交错穿行，卷尖各自朝外打开。'],
      ['小扇铺开','四根蕨叶从同一丛根向四周伸去，叶齿在空中排成扇骨。'],
      ['把清晨卷好','细小羽片从根部逐级靠拢，长叶梢把最后一滴晨光卷进怀里。'],
      ['迟到的碰面','两根蕨从遥远的两侧慢慢靠近，快碰上时又害羞地蜷回一点。'],
      ['风走过绿琴','风从第一根叶脉滑到第三根，卷曲的叶尖把节拍轻轻弹回来。'],
      ['双螺旋庭院','两圈金色嫩尖嵌在向外倾斜的羽叶上，像一扇缓缓转开的铁艺门。'],
      ['同朝一片海','三株蕨的卷尖突然朝向同一边，远看仿佛接连三重青浪。'],
      ['睡意从脚底来','下面的羽片先收拢，上面的叶片还在摇晃。两株蕨交替进入梦乡。']
    ]},
    {name:'池心莲',draw:lotus,dreams:[
      ['三层黎明','外层莲瓣先碰到水，内层再慢慢展开，最后让出一盏金色莲心。'],
      ['夜把杯子收起','花瓣自外而内竖起，把还在发亮的莲心装进一只细口杯。'],
      ['水上齿轮','三层莲瓣朝不同方向转动，每逢尖端错开，水面就多出一道光缝。'],
      ['一瓣传一瓣','一朵莲花绕着自己打了一个哈欠，花瓣沿圆周逐片起伏。'],
      ['隔席相望','奇数朵瓣尖抬头，偶数朵贴近水面。下一口气它们交换位置。'],
      ['回声住在花里','低伏的波从外瓣走向内瓣，绕过莲心，又从另一圈冒出来。'],
      ['托起太阳','莲瓣收窄，把一粒粒金粉组成的小太阳托出水面。'],
      ['三角风涡','三股看不见的风压低三处花瓣，凹下去的地方沿池面缓缓移动。'],
      ['水下有人敲门','池面接连泛起小圆环，花心微微跳起，像在回应从水下传来的敲门声。'],
      ['小船各自远行','最外圈莲瓣离开花托，放平身体，变成一圈往远处漂的小船。']
    ]},
    {name:'伞下微光',draw:mushrooms,dreams:[
      ['孢子不下雨','三把小伞撑开，伞下的微光却往天上飘，逐渐越过菌盖。'],
      ['伞沿私语','两顶菌盖向彼此倾斜，伞沿下交换的金粉刚好连起一条细线。'],
      ['雨后点名','五株小蘑菇按高矮依次站起来，伞褶漏出一滴滴微蓝的光。'],
      ['斜雨借宿','菌盖转向风来的方向，细小光点顺着斜坡滑走，留下一片无雨的影子。'],
      ['伞顶的小行星','一株大蘑菇把伞慢慢鼓圆，飞散的孢子被牵引成一条环形小路。'],
      ['开伞练习','四把伞同时放宽边缘，伞底垂下的光带却各自起了褶皱。'],
      ['分头去旅行','小蘑菇向两侧探身，孢子沿着相反的方向越飘越远。'],
      ['鼓点藏在土里','三顶蘑菇轮番长高又蹲下，孢子从伞沿弹起一道道弧线。'],
      ['溪底花灯','藏在苔藓里的光点往上浮，在高低错落的菌褶间找到落脚处。'],
      ['两座旋梯','一束束光从菌褶出发，沿着菌柄外围盘旋，慢慢走回泥土。']
    ]},
    {name:'牵藤',draw:vines,dreams:[
      ['合写一个结','两条藤从不同的根出发，往上走，交织成一条发光的辫子。'],
      ['岔路有花','缠在一起的藤到了半空分头长，转弯处各自留下几朵白花。'],
      ['绿河横渡','藤蔓放平身子从左往右蜿蜒，两股花浪相遇时互相穿过。'],
      ['门框刚发芽','两条藤从地面竖起，藤尖沿弧线向内靠，弯成一扇生长中的门。'],
      ['三股绳的呼吸','第三条藤从两股藤之间穿出，绳结一阵松一阵紧。'],
      ['绿冠绕月','藤蔓绕着空心的月亮长满一圈，白花沿着晃动的枝叶漂流。'],
      ['侧身穿过水草','一根无形手指拨动藤条，长长的弯从梢头缓慢滑到底部。'],
      ['蝴蝶结发芽','藤叶在空中交叠成两边对称的结，收紧片刻，又向外鼓成翅膀。'],
      ['捉迷藏的节','两根藤同步移向中线，叶结短暂地藏到彼此身后，又重新分开。'],
      ['跨过小沟','分居两岸的藤把中段伸向彼此，借力打了个结，然后松手。']
    ]},
    {name:'竹影',draw:bamboo,dreams:[
      ['拔节的声音','竹节一段接一段地抬升，最末一段忽然抖出几支尖叶。'],
      ['借风弯腰','竹林同向低头，浮尘从直立的空隙穿过，竹梢再慢慢站直。'],
      ['青扇出鞘','细竹从挤在一起的根部向两边打开，顶端的竹叶成了一把扇子。'],
      ['穿林而过','六竿竹依次让路，最后一竿弯下时，第一竿已经恢复了安静。'],
      ['藏雨的屋脊','最外面的两根竹弯向中间，叶片叠起一片小小的屋顶。'],
      ['背着月亮走','整片竹林朝月光的反方向倾斜，叶梢却还依依不舍地摇摆。'],
      ['织席的竹','相邻的两竿竹往相反的方向探身，交错成一张会呼吸的席子。'],
      ['一窗夜雨','光雨在竹间落成略斜的薄幕，竹梢往回弹起时露出更深的夜色。'],
      ['露珠回到云上','竹叶旁的露珠自下而上浮起，沿着竹节一层层回到高处。'],
      ['拱桥只有一瞬','两竿竹把梢头搭在一起，让一颗光点通过。片刻以后桥就消失了。']
    ]},
    {name:'向日葵',draw:sunflower,dreams:[
      ['把日出别在衣襟','花盘先亮，外圈的花瓣陆续往外翻，露出螺旋排列的种子。'],
      ['种子膨胀的午后','每一粒葵籽都向外围挪了一小步，金色花盘像一口鼓起来的气。'],
      ['追到背面去','向日葵追着光慢慢转过脸，最薄的时候只剩一道发亮的弧。'],
      ['接力伸懒腰','两波相隔半圈的涟漪沿花瓣跑过，把花缘拉成柔软的椭圆。'],
      ['逃跑的葵籽','种子从花心开始一层层松动，整幅螺旋轻轻滑出花盘。'],
      ['两只看不见的手','花缘慢慢转动，花心的螺线却越拧越紧。松手时金点原路退回。'],
      ['收住一阵阳光','花瓣向内合拢时，种子的外圈隆起，在花盘里围成一只小碗。'],
      ['七瓣藏在里面','外圈花瓣交替收放，种子悄悄排出一朵七角的小花。'],
      ['风吹皱太阳','花盘向侧面倾斜，金色葵籽在纵深里起伏，像被风吹皱的湖面。'],
      ['太阳解开辫子','螺旋种子暂时散成一张交织的曲线网，片刻又缠回原来的秩序。']
    ]},
    {name:'沙丘上的花',draw:cactus,dreams:[
      ['沙底冒出的手','仙人掌先伸直身体，再一左一右举起两只短手，指尖还顶着小花。'],
      ['慢慢摇的绿船','沙纹没有动，仙人掌却像站在船上，带着满身细刺左右摇晃。'],
      ['等了很久的花','主茎上的金花先开，两只侧臂耐心地等着各自的那一刻。'],
      ['一口水走多远','一圈微微鼓起的绿色从根部经过棱脊，沿弯曲的手臂传到花下。'],
      ['沙漠合唱队','两侧又探出新的枝条，五朵花高低错落，轮流张开小嘴。'],
      ['收回远方','两只伸开的手臂慢慢向内弯，花朵靠近了，枝头却始终没有碰上。'],
      ['刺尖的螺纹','一排排细刺绕着绿色枝干转，从根到顶拧出微亮的螺旋。'],
      ['夜里的香气','花粉浮成淡金色的小云，向远处飘开，薄得只剩下几颗亮点。'],
      ['各自的节拍','主茎刚向左偏，侧臂已经往右摆。三朵花绕着不同的圆心点头。'],
      ['正午睡去','沙地发亮，三朵金花缩成针尖。凉意回来时，它们又重新舒展。']
    ]},
    {name:'银杏扇',draw:ginkgo,dreams:[
      ['展开秋天','一束细金线从叶柄顶端分开，慢慢撑成有一道缺口的扇面。'],
      ['薄如一口气','银杏叶缓缓侧身，叶脉压成一缕细光，再从另一面展开。'],
      ['两片小耳朵','两片扇叶并排立起，向风来的方向微微转动，像在听一声很远的铃。'],
      ['落到手心之前','一片大叶子在下降途中轻轻翻滚，小小的亮点沿着叶脉向上跑。'],
      ['秋风的小陀螺','叶柄在半空画了一圈，扇缘拖着深浅不一的光纹回到上方。'],
      ['把金扇合上','外侧的叶脉往中间靠拢，折痕逐渐加深，秋天收成一根细签。'],
      ['有人沿扇缘走过','叶缘有一小段向外隆起，沿着金色边线走到另一头，随后平息。'],
      ['一枝三季','三片扇叶前后错开，轮流露出正面，像有人在翻三页薄薄的秋天。'],
      ['叶脉里的潮汐','一道横波从叶柄推向扇缘，细金线一排排弯曲，又一排排拉直。'],
      ['给风行礼','叶面向一侧缓缓低垂，几颗光点先抬头，随后整片叶子跟着站起。']
    ]}
  ];
  return {key:'flora',name:'植物的梦游',chapters};
});
