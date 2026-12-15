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
    const rise=ease(.01,.24,t)*ease(.98,.81,t);
    for(let i=0;i<60;i++){
      const a=i*tau/60, major=i%5===0;
      const glint=Math.pow(.5+.5*cos(a-angle),96);
      p.dot(1.13*sin(a),.12-.43*cos(a),-.25*cos(a),major?0:2,
        (major?.56:.21)+.4*glint,(major?1.24:.91)+.34*glint);
    }
    for(let i=1;i<=22;i++){
      const s=i/22;
      p.dot(0,.12-s*.8*rise,.04,0,rise*(.61+.36*s),1.21);
      p.dot(1.1*s*sin(angle),.12-.42*s*cos(angle),-.25*s*cos(angle),2,.64,1.13);
    }
    for(let i=0;i<49;i++){
      const s=.26+.75*noise(i), z=noise(i+200);
      const a=angle-(.09+.68*z)*(1-ease(.39,.82,t))-.13*z+.03*sin(16*t+i+seed*tau);
      p.dot(1.12*s*sin(a),.12-.43*s*cos(a),-.25*s*cos(a),1,.43+.41*z,.91+.41*z);
    }
  }

  function dandelion(p,t,v,seed){
    for(let i=0;i<12;i++){
      const h=noise(i+23),w=noise(i+66),q=ease(.23*h,.79+.21*h,t);
      const a=PI*q, gust=sin(a), curl=tau*(q+.29*w);
      const x=-.82*cos(a)+gust*(.15*cos(curl)+.23*(h-.5));
      const y=.34*(w-.5)-gust*(.34+.35*h+.115*sin(curl));
      const lean=.38*cos(14*t+4*h+seed*tau)+.39*gust;
      const dx=sin(lean),dy=-cos(lean),scale=.81+.31*w;
      const alpha=.48+.37*gust;
      for(let j=0;j<4;j++){
        const r=.029*j*scale;
        p.dot(x+r*dx,y+r*dy,.43*w,2,alpha,j===0?1.45:.87);
      }
      for(let j=-3;j<=3;j++){
        const theta=lean+j*.44;
        p.dot(x+scale*(.086*dx+.053*sin(theta)),y+scale*(.086*dy-.053*cos(theta)),
          .43*w,0,alpha,1.05);
      }
    }
  }

  function frost(p,t,v,seed){
    // Each arm supplies one drop. As the bonds give way the outer grains
    // follow the accelerating drop, the rest fade along the crystal.
    for(let i=0;i<6;i++){
      const a=i*PI/3+.16*sin(5*t+seed*tau), c=cos(a),s=sin(a);
      const melt=ease(.47+.018*i,.63+.018*i,t);
      const fall=ease(.56+.017*i,.93+.011*i,t);
      const dropX=.54*c*(1-.32*fall)+.14*s*fall;
      const dropY=mix(.46*s,.79-.18*abs(c),fall*fall);
      function grain(u,side,j){
        const frozen=ease(.01+.2*u,.21+.23*u,t);
        const r=.7*u+.18*(1-frozen);
        const d=side+.06*sin(8*t+13*j)*(1-frozen);
        const theta=tau*j/10;
        const x=mix(c*r-s*d,dropX+.047*cos(theta),melt);
        const y=mix(s*r+c*d,dropY+.058*sin(theta),melt);
        const alpha=(.16+.79*frozen)*(j<10?1:1-melt);
        p.dot(x,y,.17*cos(theta),j<10?0:2,alpha,1.16+.21*melt);
      }
      for(let j=0;j<12;j++)grain((j+1)/12,0,j);
      for(let k=0;k<2;k++)for(let j=1;j<=4;j++){
        const u=.35+.26*k+.034*j;
        grain(u,.04*j,12+j);
        grain(u,-.04*j,16+j);
      }
    }
  }

  function hourglass(p,t,v,seed){
    const angle=PI*ease(.69,.99,t)+.035*sin(tau*t+seed*tau);
    const c=cos(angle),s=sin(angle);
    function grain(x,y,z,tone,alpha,size){
      p.dot(c*x-s*y,s*x+c*y,z,tone,alpha,size);
    }
    for(const side of [-1,1]){
      for(let j=-18;j<=18;j++){
        const h=j/18;
        grain(side*(.025+.39*Math.pow(abs(sin(h*1.5)),1.62)),.67*h,0,1,.66,1.02);
      }
      for(let j=-8;j<=8;j++)grain(j*.045,.69*side,0,0,.78,1.17);
    }
    for(let i=0;i<64;i++){
      const u=i/63, x=2*noise(i+38)-1;
      const q=t-.47*u;
      const feed=ease(.01,.103,q),drain=ease(.103,.252,q);
      const spill=ease(.235,.3,q+.026*sin(24*u));
      const base=.635-.27*sqrt(u)*(1-.78*abs(x));
      const dx=mix(.31*x*u,0,feed)+.32*x*sqrt(u)*spill;
      const dy=mix(-.14-.475*u,0,feed)+mix(base-.056*abs(x),base,spill)*drain*drain;
      grain(dx,dy,.12*sin(14*i),2,.78+.13*sin(i+11*t),1.23);
    }
  }

  function chladni(p,t,v,seed){
    const order=ease(.02,.28,t)*ease(.98,.75,t);
    for(let i=0;i<168;i++){
      const a=tau*i/168,turn=a+.32*t+.43*seed;
      const change=ease(.29,.69,t+.033*cos(3*a));
      const node=mix(cos(4*a),cos(7*a),change);
      const scatter=(1-order)*(.24*noise(i)-.12);
      const r=.635+.229*node+scatter+.012*sin(38*t+3*a);
      const z=.22*sin(2*turn)*order;
      p.dot(r*cos(turn),r*sin(turn),z,i%4?2:0,.36+.49*order,1.14+.26*node);
    }
  }

  function fireflies(p,t,v,seed){
    const coherence=ease(.07,.63,t)*ease(.97,.77,t);
    for(let i=0;i<56;i++){
      const a=tau*(i/56+seed)+.077*sin(5*t+i);
      const r=.74+.29*noise(i+127)+.17*sin(PI*t);
      const x=r*cos(a)+.062*sin(i*21+t*12)+.022*cos(21*t+i);
      const y=.719*r*sin(a)+.074*cos(5*i+t*9)+.019*sin(19*t-i);
      const phase=.88*(noise(i)-.5)+.62*t*(noise(i+5)-.5);
      const flash=Math.pow(.5+.5*cos(tau*(4.6*(t-.69)+phase*(1-coherence))),5);
      p.dot(x,y,.4*sin(7*a+t),4,.31+.66*flash,1.09+.74*flash);
      p.dot(x-.029*sin(a),y+.029*cos(a),.22,0,.49*flash,1);
    }
  }

  function marineSnow(p,t,v,seed){
    for(let i=0;i<83;i++){
      const lane=2*noise(i)-1,side=lane<0?-1:1;
      const q=fraction(t*(.71+.32*noise(i+91))+i*.618034);
      // A nearly linear descent in the current, then a slower turn into
      // the outer upwelling. The top and bottom have zero vertical speed.
      const fall=ease(0,.65,q),lift=ease(.65,1,q);
      const y=.919*(2*(fall-lift)-1);
      const wake=sin(PI*lift);
      const x=mix(.76*lane,.99*side,wake)+.06*sin(8*y+4*seed+i)+.04*cos(16*q+i)*sin(PI*q);
      const rim=Math.hypot(x,y)-.868,light=exp(-89*rim*rim);
      const z=.39*sin(i*32.13);
      p.dot(x,y,z,2,.35+.62*light,1.09+.5*light);
      p.dot(x-.013*side,y-.028,z,0,.5*light,.94);
    }
  }

  function eclipse(p,t,v,seed){
    const offset=1.93*sin(PI*(t-.5)),total=exp(-32*offset*offset);
    for(let i=0;i<146;i++){
      const a=tau*i/146+.19*seed;
      const x=.933*cos(a),y=.933*sin(a);
      const ray=ease(.94,1.05,Math.hypot(x-offset,y));
      const valley=Math.pow(.5+.5*cos(7*a+.22*sin(9*a)),16);
      const bead=total*valley*(.86+.14*sin(73*t+13*a));
      p.dot(x,y,.05*cos(4*a+t*6),0,.065+.69*ray+.93*bead,1.08+.77*bead);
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
