/* Short studies in light and granular motion. Time is normalized to the
   encounter, except for the sundial which follows the real minute hand. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {sin,cos,PI,sqrt,abs,exp}=Math, tau=2*PI;
  const fraction=x=>x-Math.floor(x);
  const noise=i=>fraction(sin(71.33*i+17.48)*36788.27);
  function ease(a,b,x){
    const u=Math.max(0,Math.min(1,(x-a)/(b-a)));
    return u*u*(3-2*u);
  }
  const mix=(a,b,u)=>a+(b-a)*u;

  function sundial(p,t,v,seed,now){
    const sweep=2.7*(1-ease(.05,.73,t));
    const angle=tau*(now%3600000)/3600000-sweep;
    const rise=.4+.6*ease(.01,.24,t)*ease(.98,.81,t);
    // The suspended dial has a scalloped rim. Its near lip sits below
    // the scale, with a travelling glint aligned to the tip of the shadow.
    for(let i=0;i<180;i++){
      const a=i*tau/180, x=sin(a),y=-cos(a);
      const h=1+.021*sin(6*a+seed*tau-5*t);
      p.dot(1.28*x*h,.08+.57*y*h,.32*y,1,.38+.18*sin(3*a-6*t),1.06);
      if(i%2===0)p.dot(1.28*x*h,.16+.57*y*h,.32*y,2,.15+.4*ease(-.25,1,y),.94);
    }
    for(let i=0;i<60;i++){
      const a=i*tau/60, major=i%5===0;
      const glint=Math.pow(.5+.5*cos(a-angle),96);
      for(let j=0;j<(major?4:1);j++){
        p.dot((1.15-.045*j)*sin(a),.08-(.496-.024*j)*cos(a),-.25*cos(a),major?0:2,
          (major?.56:.36)+.4*glint,(major?1.24:1.05)+.34*glint);
      }
    }
    for(let i=1;i<=29;i++){
      const s=i/29;
      p.dot(0,.08-s*.996*rise,.04,0,rise*(.61+.36*s),1.21);
      p.dot(1.1*s*sin(angle),.08-.47*s*cos(angle),-.25*s*cos(angle),2,.64,1.13);
    }
    for(let i=0;i<49;i++){
      const s=.26+.75*noise(i), z=noise(i+200);
      const a=angle-(.09+.68*z)*(1-ease(.39,.82,t))-.13*z+.03*sin(16*t+i+seed*tau);
      p.dot(1.12*s*sin(a),.08-.47*s*cos(a),-.25*s*cos(a),1,.43+.41*z,.91+.41*z);
    }
  }

  function dandelion(p,t,v,seed){
    // A pair of bending stems frames the airborne seeds. Their crowns
    // track the same breeze as the detached parachutes.
    for(const side of [-1,1]){
      const lean=.095*sin(6*t+side+seed*tau);
      for(let i=0;i<40;i++){
        const u=i/39;
        p.dot(side*(.96-.19*sin(PI*u))+lean*u,.87-.96*u,.05,2,.39+.31*u,1.12);
      }
      for(let i=0;i<21;i++){
        const a=tau*i/21, r=.189+.033*cos(3*a+6*t);
        const alpha=.44+.36*(side===1?t:1-t);
        for(let j=1;j<=3;j++){
          p.dot(side*.96+lean+cos(a)*r*j/3,-.09+sin(a)*r*j/3,
            -.19,0,alpha*j/3,j===3?1.24:.88);
        }
      }
    }
    for(let i=0;i<12;i++){
      const h=i/11,w=fraction(i*.618+.13*seed),q=ease(.28*h,.73+.27*h,t);
      const a=PI*q, gust=sin(a), curl=tau*(q+.29*w);
      const x=-(.57+.24*h)*cos(a)+.29*cos(i*2.4)+.16*gust*cos(curl);
      const y=.38*(w-.5)-gust*(.13+.35*h+.09*sin(curl));
      const lean=.38*cos(14*t+4*h+seed*tau)+.39*gust;
      const dx=sin(lean),dy=-cos(lean),scale=1.15+.42*w;
      const alpha=.27+.67*gust;
      for(let j=0;j<5;j++){
        const r=.024*j*scale;
        p.dot(x+r*dx,y+r*dy,.43*w,2,alpha,j===0?1.45:.87);
      }
      for(let j=-3;j<=3;j++){
        const theta=lean+j*.44;
        for(let k=1;k<=2;k++)p.dot(x+scale*(.096*dx+.034*k*sin(theta)),y+scale*(.096*dy-.034*k*cos(theta)),
          .43*w,0,k===2?alpha:alpha*.5,k===2?1.25:.88);
      }
    }
  }

  function frost(p,t,v,seed){
    // Each arm supplies one drop. The six destinations are offset in
    // depth and time to keep the beads separate as they fall.
    for(let i=0;i<6;i++){
      const a=(i+.5)*PI/3+.19*sin(5*t+seed*tau), c=cos(a),s=sin(a);
      const melt=ease(.43+.017*i,.60+.017*i,t);
      const fall=ease(.52+.034*i,.87+.045*i,t);
      const target=[.72,.18,-.61,-1.04,-.23,1.08][i];
      const dropX=mix(c*.7,target,ease(.4,.8,t));
      const dropY=mix(.48*s-.23,.38-.16*abs(c),fall*fall);
      function grain(u,side,j){
        const frozen=ease(.01+.2*u,.21+.23*u,t);
        const r=.9*u+.06*(1-frozen);
        const d=side+.06*sin(8*t+13*j)*(1-frozen);
        const theta=tau*j/26;
        const x=mix(c*r-s*d,dropX+.105*cos(theta)*(1+.36*sin(theta)),melt);
        const y=mix(s*r+c*d,dropY+.139*sin(theta),melt);
        const alpha=(.24+.66*frozen)*(j<26?1:1-melt);
        p.dot(x,y,.17*cos(theta),j<26?0:2,alpha,1.13+.08*melt);
      }
      for(let j=0;j<26;j++)grain((j+1)/26,0,j);
      for(let k=0;k<3;k++)for(let j=1;j<=5;j++){
        const u=.25+.23*k+.021*j;
        grain(u,.031*j,26+j);
        grain(u,-.031*j,31+j);
      }
    }
    for(let j=0;j<103;j++){
      const u=j/102,a=u*tau;
      p.dot(1.32*cos(a),.49+.12*sin(a)+.026*sin(12*a-19*t),.27*sin(a),2,
        .62*ease(.52,.76,t),1.08);
    }
  }

  function hourglass(p,t,v,seed){
    const angle=PI*ease(.71,.99,t)+.035*sin(tau*t+seed*tau);
    const c=cos(angle),s=sin(angle);
    function grain(x,y,z,tone,alpha,size){
      p.dot(c*x-s*y,s*x+c*y,z,tone,alpha,size);
    }
    for(const side of [-1,1]){
      for(let j=-32;j<=32;j++){
        const h=j/32;
        grain(side*(.026+.395*Math.pow(abs(sin(h*1.5)),1.62)),.738*h,0,1,.82,1.12);
        grain(side*.54,.77*h,-.14,1,.28+.15*cos(7*h+t*8),.95);
      }
      for(let j=0;j<73;j++){
        const a=tau*j/73;
        grain(.555*cos(a),.777*side+.063*sin(a),.32*sin(a),0,.59+.24*sin(a),1.12);
      }
    }
    for(let i=0;i<64;i++){
      const u=i/63, x=2*noise(i+38)-1;
      const q=t-.47*u;
      const feed=ease(.01,.103,q),drain=ease(.103,.252,q);
      const spill=ease(.235,.3,q+.026*sin(24*u));
      const base=.696-.31*sqrt(u)*(1-.78*abs(x));
      const dx=mix(.346*x*u,0,feed)+.35*x*sqrt(u)*spill;
      const dy=mix(-.16-.52*u,0,feed)+mix(base-.056*abs(x),base,spill)*drain*drain;
      grain(dx,dy,.12*sin(14*i),2,.78+.13*sin(i+11*t),1.23);
    }
  }

  function chladni(p,t,v,seed){
    const order=ease(.02,.28,t)*ease(.98,.75,t);
    for(let i=0;i<238;i++){
      const a=tau*i/238,turn=a+.32*t+.43*seed;
      const change=ease(.29,.69,t+.033*cos(3*a));
      const node=mix(cos(4*a),cos(7*a),change);
      const scatter=(1-order)*(.19*noise(i)-.095);
      const r=.656+.23*node+scatter+.012*sin(38*t+3*a);
      const z=.22*sin(2*turn)*order;
      p.dot(r*cos(turn),r*sin(turn),z,i%4?2:0,.36+.49*order,1.14+.26*node);
      // The next nodal curve has the opposite phase. Where the modes
      // meet the tiny clearances open and close with the amplitude.
      const inner=.57-.192*node-.68*scatter+.018*cos(21*t+7*a);
      p.dot(inner*cos(turn),inner*sin(turn),-z,1,.32+.38*order,1.13-.18*node);
      if(i%4===0){
        const core=.165+.074*node;
        p.dot(core*cos(turn),core*sin(turn),.35,0,.47+.24*order,1.06);
      }
    }
  }

  function fireflies(p,t,v,seed){
    const coherence=ease(.07,.63,t)*ease(.97,.77,t);
    // Two clouds weave through each other above a few windbent reeds.
    for(let i=0;i<16;i++){
      const x=2.58*(i/15-.5),h=.13+.37*noise(i+44);
      for(let j=0;j<12;j++){
        const u=j/11;
        p.dot(x+u*u*(.10+.08*sin(3*x+t*7)),.87+.036*cos(9*x)-u*h,
          -.15,2,.18+.3*u,.85+.36*u);
      }
    }
    for(let i=0;i<73;i++){
      const a=tau*(i/73+seed)+.099*sin(5*t+i);
      const r=.67+.28*noise(i+127)+.126*sin(PI*t);
      const x=1.21*r*cos(a)+.062*sin(i*21+t*12)+.022*cos(21*t+i);
      const y=-.14+.622*r*sin(2*a+seed+.6*t)+.074*cos(5*i+t*9)+.019*sin(19*t-i);
      const phase=.88*(noise(i)-.5)+.62*t*(noise(i+5)-.5);
      const flash=Math.pow(.5+.5*cos(tau*(4.6*(t-.69)+phase*(1-coherence))),5);
      p.dot(x,y,.4*sin(7*a+t),4,.36+.64*flash,1.22+.76*flash);
      for(let j=1;j<=3;j++){
        p.dot(x-.032*j*sin(a),y+.025*j*cos(a),.22,0,(.23+.43*flash)*(1-j*.25),1.1-j*.08);
      }
    }
  }

  function marineSnow(p,t,v,seed){
    // Two bent currents remain visible when the snow crosses the rim.
    for(const side of [-1,1]){
      for(let i=0;i<83;i++){
        const u=i/82,a=PI*u;
        const x=side*(.32+1.02*sin(a)+.082*sin(7*a+t*8));
        p.dot(x,.837*cos(a),.23*sin(a),1,.24+.28*sin(a),1.13);
      }
    }
    for(let i=0;i<178;i++){
      const lane=2*noise(i)-1,side=lane<0?-1:1;
      const q=fraction(t*(.71+.32*noise(i+91))+i*.618034);
      // A nearly linear descent in the current, then a slower turn into
      // the outer upwelling. The top and bottom have zero vertical speed.
      const fall=ease(0,.65,q),lift=ease(.65,1,q);
      const y=.919*(2*(fall-lift)-1);
      const wake=sin(PI*lift);
      const x=mix(.98*lane,1.17*side,wake)+.06*sin(8*y+4*seed+i)+.04*cos(16*q+i)*sin(PI*q);
      const rim=Math.hypot(.82*x,y)-.861,light=exp(-89*rim*rim);
      const z=.39*sin(i*32.13);
      p.dot(x,y,z,2,.35+.62*light,1.09+.5*light);
      p.dot(x-.013*side,y-.028,z,0,.5*light,.94);
    }
  }

  function eclipse(p,t,v,seed){
    const offset=1.88*sin(PI*(t-.5)),total=exp(-14*offset*offset);
    for(let i=0;i<207;i++){
      const a=tau*i/207+.19*seed;
      const x=.791*cos(a),y=.791*sin(a);
      const ray=ease(.812,.933,Math.hypot(x-offset,y));
      const valley=Math.pow(.5+.5*cos(7*a+.22*sin(9*a)),16);
      const bead=total*valley*(.86+.14*sin(73*t+13*a));
      p.dot(x,y,.05*cos(4*a+t*6),0,.085+.69*ray+.91*bead,1.13+.77*bead);
      // The brightest beads send narrow radial streamers through the
      // corona. Their reflection spreads horizontally across the lens.
      const flare=.06+.34*ray+.57*bead;
      const r=.861+.052*sin(15*a-8*t)+.03*cos(8*a);
      p.dot(r*cos(a),r*sin(a),.04,2,flare,1.02+.31*bead);
      if(i%2===0){
        const tail=.925+.049*cos(17*a+7*t);
        p.dot((tail+.42*abs(cos(a)))*cos(a),tail*sin(a),.07,1,flare*.71,.99+.47*bead);
      }
    }
  }

  function study(title,description,draw){
    return {name:title,dreams:[[title,description]],draw};
  }
  return {key:'physics',name:'光影与自然',micro:true,chapters:[
    study('日晷潮汐','细针从光中升起，一道携着细沙的影子停在此刻的分钟上。',sundial),
    study('蒲公英风眼','十二把小伞从迎风面松开，绕过一股上升的气流，在另一边收拢。',dandelion),
    study('冰晶与融滴','六枝薄霜沿晶格向外舒展，枝尖凝成水珠，依次坠回光团。',frost),
    study('沙漏安息角','一线细沙从窄喉落下，坡顶微微滑动，最后一粒落稳时天地翻转。',hourglass),
    study('克拉尼驻波','散沙循着看不见的节线站定，四瓣光纹慢慢让位给七瓣。',chladni),
    study('萤火异步同频','漫游的暖光各自明灭，忽然共用了一次心跳，随后各自飞远。',fireflies),
    study('深海雪微光','微雪沉过蓝色深海，在触到光晕时一闪，沿两侧的暗流重新上浮。',marineSnow),
    study('贝利珠蚀环','暗月掠过细环，只有几束光穿过月缘的山谷，短暂串成一条珠链。',eclipse)
  ]};
});
