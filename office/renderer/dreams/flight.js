/* Airborne dreams. Each craft is drawn in its own moving reference frame.
   The same indexed samples stay attached to cloth, wood and air throughout. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {sin,cos,PI,abs,sqrt,min,max}=Math, tau=2*PI;
  const pulse=a=>.5-.5*cos(a), wrap=x=>x-Math.floor(x), mix=(a,b,u)=>a+(b-a)*u;
  function frame(p,x=0,y=0,s=1,roll=0,z=0,mirror=1){
    const a=s*cos(roll), b=s*sin(roll);
    // Smaller background craft need fewer highlights. Retain the same
    // samples even as a craft crosses the frame or changes apparent size.
    const density=z<=-.36 ? .46 : z<-.15 ? .61 : 1;
    let sample=0;
    return (u,v,d=0,tone=0,alpha=.8,size=1)=>{
      if(density<1 && (sample=wrap(sample+.618034))>density)return;
      const X=x+mirror*(a*u-b*v),Y=y+b*u+a*v;
      const edge=min(1,(1.645-abs(X))*16,(.915-abs(Y))*22);
      if(edge>0)p.dot(X,Y,max(-.98,min(.98,z+s*d)),tone,min(1,max(0,alpha*edge)),size);
    };
  }
  function line(q,x,y,X,Y,c=0,n=38,d=0,alpha=.84){
    for(let i=0;i<n;i++){
      const u=i/(n-1);
      q(mix(x,X,u),mix(y,Y,u),d,c,alpha);
    }
  }
  function ring(q,x,y,r,h,c=0,n=64,d=0,alpha=.82){
    for(let i=0;i<n;i++){
      const a=tau*i/n;
      q(x+r*cos(a),y+h*sin(a),d+.045*sin(a),c,alpha,i%8===0?1.23:.88);
    }
  }
  function box(q,x,y,w,h,c=0,n=22,d=0){
    for(const k of [-1,1]){
      line(q,x-w,y+k*h,x+w,y+k*h,c,n,d);
      line(q,x+k*w,y-h,x+k*w,y+h,c,n,d);
    }
  }
  function wake(q,a,x,y,span,bend,c=1,count=4){
    for(let j=0;j<count;j++)for(let i=0;i<105;i++){
      const u=i/104, f=a-7*u+j*.48;
      q(x-span*u,y+bend*u*sin(f)+.027*(j-(count-1)/2),.14*cos(f),i%12?c:0,.85*(1-u**3),.84+.35*pulse(f));
    }
  }
  function curl(q,x,y,r,a,turns,c=4){
    for(let i=0;i<210;i++){
      const u=i/209, theta=a+tau*turns*u;
      q(x+r*u*cos(theta),y+r*u*sin(theta),.16*sin(theta),i%10?c:0,.88,1.3-.58*u);
    }
  }
  function shower(q,x,y,a,spread,rise,c=4){
    for(let i=0;i<140;i++){
      const u=wrap(a/tau+i*.61803);
      q(x+spread*u*sin(i*13.2+2*u),y+rise*u,.19*cos(i),c,.84*sin(PI*u),.74+.8*pulse(i));
    }
  }
  function glider(q,a,bank,c=1){
    // Triangular wings hinged about the long central crease.
    for(const k of [-1,1]){
      const theta=bank+k*.32;
      for(let j=0;j<10;j++)for(let i=0;i<56;i++){
        const u=i/55,v=j/9,w=.72*k*u*v;
        const x=.84-u*(1.32+.39*v), y=-.08+.15*u+w*cos(theta);
        q(x,y,.08+w*sin(theta),j===9||j===0?0:c,j===9?.98:.52+.14*cos(a+u*6),j===9?1.28:.88);
      }
      line(q,-.48,.07,-.67,.25,c,28);
    }
    line(q,-.67,.25,.84,-.08,0,78,.18);
    q(.84,-.08,.1,4,1,2.3);
  }
  function kite(q,a,v,c=1){
    const w=.45+.045*cos(a);
    for(const k of [-1,1]){
      for(let i=0;i<66;i++){
        const u=i/65,l=u<.4?u/.4:(1-u)/.6;
        for(let j=0;j<7;j++){
          const f=j/6, z=l*(.13*(1-f*f)+.042*sin(u*8-a)*f);
          q(k*w*f*l,-.58+u*1.12,z,j===0||j===6?0:c,j===6?.95:.6);
        }
      }
      line(q,0,-.132,k*w,-.132,0,36,.06);
    }
    const strands=v===4?5:v===1?2:1;
    for(let j=0;j<strands;j++)for(let i=0;i<125;i++){
      const u=i/124,k=j-(strands-1)/2,b=12*u-a*.91;
      const x=.17*u*sin(b)+k*.22*u-(v===2?.84:.45)*u,y=.54+.73*u+.07*u*cos(b);
      q(x,y,.09*sin(b),j%2?c:4);
      if(i%23===12)for(let n=-5;n<=5;n++){
        q(x+n*.012,y+.006*n*cos(b),.05,0,.9,1.14);
        q(x+n*.012,y-.006*n,.05,4);
      }
    }
  }
  function balloon(q,a,v,c=1){
    const swell=1+.033*cos(a);
    for(let j=0;j<26;j++)for(let i=0;i<58;i++){
      const b=tau*j/26+a*.083,u=i/57;
      const r=(.54*sin(PI*u)**.68*(1-.44*u)+.066*u)*swell;
      const d=sin(b), y=-.74+1.11*u;
      q(r*cos(b),y,r*d,j%3?c:0,.61+.28*d,.82+.26*(j%3===0));
    }
    for(const k of [-1,1]){
      line(q,k*.14,.32,k*.082,.55,4,24);
      line(q,k*.052,.35,k*.06,.55,4,19);
    }
    box(q,0,.625,.106,.076,0,17);
    for(let i=0;i<46;i++){
      const u=i/45;
      q(.022*cos(i*2.4)*(1-u),.52-u*(.125+.054*sin(a*4)),.05,4,.88,1.36);
    }
    if(v===3||v===8)for(let j=0;j<3;j++)
      ring(q,0,-.28+.125*sin(a+j*.4),.46+.028*j,.071,4,96,.25,.68);
    if(v===6)for(let i=0;i<135;i++){
      const u=i/134;
      q(.104*sin(u*16-a),.69+u*.41,.04,4);
    }
  }
  function blimp(q,a,c=1){
    for(let j=0;j<18;j++)for(let i=0;i<78;i++){
      const u=i/77, b=tau*j/18+a*.095,r=.37*sin(PI*u)**.57*(.8+.31*u);
      q(-1.02+2*u,-.06+r*cos(b),r*sin(b),j%6?c:0,.57+.32*sin(b),.92);
    }
    for(const k of [-1,1]){
      line(q,-.98,-.06,-1.13,k*.43-.06,0,38);
      line(q,-1.13,k*.43-.06,-.89,k*.42-.06,c,19);
      line(q,-.89,k*.42-.06,-.61,k*.19-.06,c,27);
      line(q,k*.22,.255,k*.17,.36,4,13);
    }
    box(q,0,.435,.22,.075,0,24,.07);
    for(let j=-2;j<=2;j++)ring(q,j*.074,.432,.015,.02,4,12,.1);
    for(let k=0;k<53;k++){
      const u=k/52-.5;
      q(-1.06,-.06+.51*u*cos(6*a),.51*u*sin(6*a),4,.84);
    }
  }
  function canopy(q,a,v,c=1){
    for(let i=0;i<106;i++){
      const x=i/105*2-1, bend=x*x*(.48+.061*sin(a));
      const y=-.54+bend+.023*cos(PI*11*x+a*.3);
      for(let j=0;j<9;j++){
        const u=j/8;
        q(x*(1-.07*u),y+u*(.19-.04*x*x),.19*sin(PI*u)+.17*x*x,j%8?c:0,j%8?.58:.96);
      }
      if(i%15===0)line(q,.93*x,y+.16,.1*x,.405,0,44,.04,.57);
    }
    ring(q,0,.397,.06,.058,4,28,.1);
    line(q,-.15,.34,0,.55,0,22);
    line(q,.15,.34,0,.55,0,22);
    line(q,0,.55,0,.687,c,20);
    for(const k of [-1,1]){
      line(q,0,.687,.15*k,.743,4,18);
      line(q,.15*k,.743,.2*k,.716,4,10);
    }
    if(v===3||v===7)for(const k of [-1,1]){
      for(let i=0;i<125;i++){
        const u=i/124;
        q(k*(1+u*.63),-.06+.38*u+.12*sin(u*12-a)*u,.15*cos(u*7),4);
      }
    }
  }
  function mill(q,a,blades=4,c=1){
    for(const k of [-1,1]){
      line(q,k*.16,-.13,k*.3,.78,0,67);
      line(q,k*.24,-.1,0,-.44,c,35);
    }
    line(q,-.3,.78,.3,.78,c);
    box(q,0,.64,.076,.14,4,18);
    ring(q,0,.286,.069,.069,4,32);
    for(let i=0;i<145;i++){
      const u=i/144;
      q((.16+.14*u)*sin(u*10*PI),-.08+.84*u,.03,c,.43);
    }
    for(let k=0;k<blades;k++){
      const b=a+tau*k/blades;
      for(let i=0;i<49;i++)for(let j=0;j<6;j++){
        const u=i/48, r=.04+.629*u, h=.17*j/5*min(1,u*4);
        q(r*cos(b)-h*sin(b),-.155+r*sin(b)+h*cos(b),.184+.08*u*j/5,
          j===0||j===5?0:i%8===0?4:c,j===0||i%8===0?.95:.54);
      }
    }
    ring(q,0,-.155,.069,.069,4,42,.26);
  }
  function chopper(q,a,c=1){
    for(let i=0;i<13;i++)for(let j=0;j<62;j++){
      const b=tau*i/13, g=PI*j/61;
      q(.29+.495*cos(g),.105+.316*sin(g)*cos(b),.29*sin(g)*sin(b),i%4?c:0,.69+.26*sin(b));
    }
    line(q,.42,-.19,.53,.197,0,38,.29);
    line(q,.49,.19,.765,.1,4,24,.25);
    line(q,-.922,-.05,-.1,.235,c,50);
    line(q,-.922,-.05,-.148,-.006,0,52);
    ring(q,-.895,-.084,.161,.16,0,60);
    line(q,.02,.34,.02,.508,0,16);
    line(q,.55,.34,.55,.508,0,16);
    line(q,-.147,.508,.717,.508,4,50);
    line(q,.717,.508,.787,.42,4,14);
    line(q,.23,-.15,.23,-.38,0,18);
    for(let j=0;j<4;j++){
      const b=a+j*PI/2;
      for(let i=0;i<64;i++){
        const u=i/63;
        q(.23+.88*cos(b)*u,-.38+.08*sin(b)*u-.032*u*u,.6*sin(b)*u,0,.92,1.2);
        q(.23+.88*cos(b+.08)*u,-.38+.08*sin(b+.08)*u-.032*u*u,.6*sin(b+.08)*u,c);
        q(-.895+.147*cos(-b)*u,-.084+.147*sin(-b)*u,.1,4,.57,.76);
      }
    }
  }
  function plume(q,a,v,c=1){
    for(let j=0;j<84;j++){
      const u=j/83, x=1.88*u-.94, y=.115*sin(PI*u*1.7+.5*sin(a));
      q(x,y,.12,0,1,1.46);
      if(u<.12)continue;
      for(const k of [-1,1])for(let i=1;i<=13;i++){
        const f=i/13, r=.384*sin(PI*(u-.12)/.88)**.84*(k===1?.8:1);
        const gap=(j%19<2?.75:1)*r;
        const z=.16*f*sin(6*u-a);
        const flutter=.056*sin(a-8*u)*f+z*.46;
        const lift=v===1||v===4?pulse(a)*f**3*.28:0;
        q(x+gap*f*.61+.075*f*f,y+k*gap*f+flutter-lift,.1+z,i===13?0:j%6?c:4,.61+.22*f,.87);
      }
    }
    line(q,-1.12,.02,-.94,.115*sin(.5*sin(a)),4,23);
  }
  function biplane(q,a,c=1){
    for(let i=0;i<74;i++){
      const u=i/73,r=.044+u*.145;
      for(let j=0;j<10;j++){
        const b=tau*j/10;
        q(-.93+u*1.62,.055+r*sin(b),r*cos(b),j%4?c:0,.66);
      }
    }
    line(q,-.91,.05,-.94,-.27,0);
    line(q,-.94,-.27,-.745,-.22,0,22);
    line(q,-.745,-.22,-.6,.025,0,26);
    for(let k=0;k<2;k++){
      const y=-.292+k*.5;
      for(let j=0;j<8;j++)for(let i=0;i<45;i++){
        const u=i/44*2-1,f=j/7;
        q(.179+.502*u-.41*f,y+.096*u-.06*f,.5*u,j===0||j===7?0:c,.67+.19*u);
      }
    }
    for(let k=-1;k<=1;k++)line(q,.37*k,-.32+.067*k,.37*k,.186+.067*k,4,35,.29);
    for(const k of [-1,1]){
      line(q,.21,.19,.21+k*.183,.405,0,23);
      ring(q,.21+k*.183,.43,.081,.081,4,36,.11);
    }
    for(let i=0;i<66;i++){
      const u=i/65*2-1;
      q(.749,.055+.396*u*cos(a*7),.396*u*sin(a*7),4,.94,1.35);
    }
  }
  function gondola(q,a,c=1){
    for(const k of [-1,1]){
      line(q,k*.32,-.43,k*.422,-.29,0,22);
      line(q,k*.422,-.29,k*.36,.308,0,52);
      line(q,k*.36,.308,k*.27,.393,0,20);
      line(q,k*.15,-.43,0,-.616,4,26);
      ring(q,k*.054,-.64,.048,.048,0,26);
    }
    line(q,-.32,-.43,.32,-.43,4,55);
    line(q,-.27,.393,.27,.393,c,52);
    for(let j=-1;j<=1;j++)box(q,j*.25,-.114,.105,.167,0,21,.094);
    for(let j=0;j<10;j++)for(let i=0;i<51;i++){
      const f=i/50*2-1;
      q(f*(.37-j*.008),.097+j*.025,.137*(1-f*f),j%3?c:4,.63+.21*cos(a+f*4));
    }
    for(let j=-1;j<=1;j++)ring(q,.244*j,-.11+.032*cos(a+j),.036,.036,4,17,.1);
  }
  const chapters=[
    {name:'纸飞机',dreams:[
      ['折痕藏潮','纸飞机顺着一道起伏的潮线滑行，翼尖擦出的细浪沿折痕跑向机尾。'],
      ['镜子里的信使','两架飞机隔着一线水银相迎，倒影先一步掠过水面。'],
      ['邮戳有个洞','金色邮戳在空中翻转，信纸把自己折成尖头，从圆心穿过去。'],
      ['螺旋降落场','一条卷起的跑道慢慢松开，纸飞机沿最外一圈侧身降落。'],
      ['三折寄远','两架袖珍飞机从主翼附近滑出，在机尾排成三角信封。'],
      ['白纸侧身','纸翼向观众翻转，宽大的三角薄成一根横过空中的针。'],
      ['回形针返航','飞机贴着半透明的长环绕一圈，尾端在转弯时扫过自己留下的线。'],
      ['沿途掉落的标点','每次机首轻抬，折角都会漏下几颗金色标点，落在半途就熄灭。'],
      ['展开的航海图','一束曲线从机尾向左右展开，纸飞机领着地图里弯曲的河流前进。'],
      ['风的隧道口','三层蓝色入口依次收紧又打开，飞机迎着圆环慢慢变大。']
    ],draw(p,t,v,seed){
      const a=t*tau+seed*.28, f=frame(p);
      let x=.62*sin(a),y=.12*sin(2*a),s=.83,r=.14*cos(2*a),bank=.76+.24*cos(a);
      switch(v){
        case 0: wake(f,a*2,1.39,.36,2.79,.19,1,3);break;
        case 1: y=-.32;s=.55;line(f,-1.42,0,1.42,0,1,184);
          glider(frame(p,-.61*sin(a+.25),.32,.53,-r,-.26,-1),a,.78);break;
        case 2: x=2.09*(t-.5);ring(f,.32,0,.127+.14*pulse(a),.65,4,185);break;
        case 3: x=.66*cos(a);y=.36*sin(a);s=.61;r=.5*cos(a);curl(f,0,0,.64,a,2.4+.5*sin(a));break;
        case 4: x=.45;y=0;s=.72;for(const k of [-1,1])glider(frame(p,-.5-.33*pulse(a),k*(.19+.27*pulse(a)),.37,k*r,-.24),a,.78);break;
        case 5: bank=.12+1.43*pulse(a);x=.18*cos(a);s=1;break;
        case 6: x=.95*cos(a);y=.42*sin(a);s=.58;r=Math.atan2(.42*cos(a),-.95*sin(a));ring(f,0,0,.95,.42,1,245);break;
        case 7: y=-.19+.09*sin(3*a);r=.31*cos(3*a);shower(f,x-.44,y+.15,2*a,.41,.73);break;
        case 8: x=.45+.29*sin(a);s=.87;wake(f,a,.05,y,1.52,.34,1,7);break;
        case 9: x=0;s=.43+.59*pulse(a);for(let j=0;j<3;j++){
          const u=wrap(t+j/3);ring(f,0,0,.36+u,.16+u*.53,1,138,-.52+u*.4,.58*sin(PI*u));
        }break;
      }
      const q=frame(p,x,y,s,r);
      glider(q,a,bank);
      if(v===0||v===2||v===5||v===7)wake(q,2*a,-.57,.075,1.35,.16,4,2);
    }},
    {name:'风筝',dreams:[
      ['线轴放长夏天','菱形风筝逐渐升到线轴上方，影子始终停留在最后一个绳结里。'],
      ['双尾的暗号','两条绸带向相反的方向解开，交叉的地方正好亮起蝴蝶结。'],
      ['横着走的风','风把菱角压向一边，长尾贴着左下角画出一把弯钩。'],
      ['两座山传话','两只风筝朝中央鞠躬，拉线在谷底会合。'],
      ['锦扇开屏','五条打结的细尾同时散开，风从扇骨之间一根根通过。'],
      ['线上的升降机','几粒光沿紧绷的长线往返，抵达风筝时闪成一枚小环。'],
      ['奔跑的影子','一只小风筝在远处追赶，偶尔从大风筝的背后探头。'],
      ['风眼打个盹','风筝探向一团缓慢旋转的风，等风眼松开才摆正身子。'],
      ['尾结装满花籽','每一枚尾结抖落些许金光，它们却顺着风往上飘。'],
      ['牧风人','三只风筝被同一只手牵住，在不同的高度轮流拉紧线。']
    ],draw(p,t,v,seed){
      const a=t*tau+seed*.19,f=frame(p);
      let x=.34*sin(a),y=-.29+.069*cos(2*a),s=.78,r=.26*sin(a);
      switch(v){
        case 0: x=.39;y=.08-.46*pulse(a);s=.6;ring(f,-.99,.66,.106,.108,4);break;
        case 1: r=.5*cos(a);s=.76;break;
        case 2: x=.23+.4*sin(a);r=.66+.08*sin(2*a);s=.71;break;
        case 3: x=.83-.32*pulse(a);s=.58;r=-.34*pulse(a);kite(frame(p,-x,y,s,-r),a,0,4);line(f,-x,y,0,.84,1,96);break;
        case 4: r=.14*sin(a*2);s=.82;break;
        case 5: x=.65;for(let j=0;j<6;j++){
          const u=pulse(a+j*.47);ring(f,mix(-.99,x,u),mix(.66,y,u),.024,.024,4,12,.3);
        }break;
        case 6: kite(frame(p,x+.8*cos(a),.08+.25*sin(a),.38,-r,-.4),a,0,4);break;
        case 7: x=.59+.18*sin(a);curl(f,-.59,-.11,.52,1.7*a,2.65+.47*cos(a),1);r=.51*sin(a);break;
        case 8: y=-.12;s=.65;shower(f,x-.22,.54,a*2,.54,-1.17);break;
        case 9: x=0;s=.48;y=-.41;for(const k of [-1,1]){
          const h=-.17+.21*sin(a+k);kite(frame(p,k*.86,h,.47,k*.24,-.21),a+k,0,4);
          line(f,k*.86,h,0,.84,0,84);
        }break;
      }
      line(f,x,y,v===3||v===9?0:-.99,v===3||v===9?.84:.66,1,124,-.12,.6);
      kite(frame(p,x,y,s,r),2*a,v);
    }},
    {name:'热气球',dreams:[
      ['起飞前的一口气','吊篮贴着一条细线停稳，球囊鼓起时整座篮子便越过了线。'],
      ['结伴漂流的灯','两只不同大小的气球错开高度，一前一后分享同一阵微风。'],
      ['给高处寄花粉','吊篮撒下一把光点，花粉被下方的气流托成一只倒立的漏斗。'],
      ['赤道松动了','球囊上的三圈金线滑到腰间，像会呼吸的腰带上下游动。'],
      ['气球集市散场','小气球从两旁悄悄离开，只剩最大的那只替它们留着灯。'],
      ['把河流装进篮子','弯曲的蓝丝从远处一路追上吊篮，随着上升被拉得越来越细。'],
      ['篮底的发条','一根柔软的短弹簧从篮底伸出来，气球落下时又悄悄压回去。'],
      ['反重力沙漏','球囊经过一道窄门，原本下坠的金砂沿门框往上流。'],
      ['失重的戒指','远处的大环渐渐侧立，恰好和球面游动的三道细圈排成一线。'],
      ['收拢灯芯','远处的气球慢慢来到眼前，细小的火焰变成整幅梦里最亮的点。']
    ],draw(p,t,v,seed){
      const a=t*tau+seed*.23,f=frame(p);
      let x=.24*sin(a),y=.09*sin(2*a),s=.96,r=.069*cos(a);
      switch(v){
        case 0: y=.22-.46*pulse(a);s=.74;line(f,-1.24,.739,1.24,.739,1,163);break;
        case 1: x=-.42;balloon(frame(p,.61+.14*sin(a),.21*cos(a),.55,-r,-.36),a+2,0,4);break;
        case 2: s=.76;y=-.27;shower(f,x,.26,3*a,.56,.55);break;
        case 3: r=.18*cos(a);break;
        case 4: s=.74;for(const k of [-1,1])balloon(frame(p,k*(.51+.77*pulse(a)),.29*sin(a+k),.36,r,-.39),a+k,0,4);break;
        case 5: x=.49;y=-.19;s=.82;wake(f,a*2,x,y+.54,1.98,.22);break;
        case 6: s=.68+.13*pulse(a);y=.08-.26*pulse(a);break;
        case 7: x=1.38*(t-.5);s=.67;ring(f,0,0,.33,.81,0,174);shower(f,0,.72,2*a,.42,-1.45);break;
        case 8: ring(f,0,-.25,.95,.1+.37*pulse(a),1,208,-.43);r=.24*sin(a);break;
        case 9: s=.38+.71*pulse(a);x=.89*cos(a*.5);y=-.12+.11*sin(a);break;
      }
      balloon(frame(p,x,y,s,r),a,v);
    }},
    {name:'飞艇',dreams:[
      ['空港值夜人','一根系缆牵住飞艇的鼻尖，船身在泊位上轻轻仰头。'],
      ['舷窗里的长河','五扇舷窗漂在水上，水下另有五颗倒过来的灯随波浮沉。'],
      ['逆风送达','细长的风线擦过船腹向后飘，飞艇却一点点向前挪。'],
      ['远航者的同行证','另一艘小艇从舷窗下方经过，在前方稍等片刻才继续走。'],
      ['螺旋口袋','尾部螺旋桨拧出一团小涡，渐渐卷成了圆鼓鼓的口袋。'],
      ['来自岸边的系绳','吊舱下的两根缆索松开又绷紧，合出一个会伸缩的三角。'],
      ['不要惊醒下面的灯','飞艇平稳地越过一排高低不同的光柱，最高的那根正好碰到吊舱。'],
      ['舱门撒糖','布满蓝线的气囊在空中摇晃，舱门里的金色小点撒成一片扇面。'],
      ['从书脊驶过','飞艇一点点穿过两根弧形书脊，船尾最后一根亮线才离开纸面。'],
      ['鼻尖吹泡泡','三个透明的信号泡从鼻尖轮流鼓起，沿斜线向左上方漂去。']
    ],draw(p,t,v,seed){
      const a=t*tau+seed*.12,f=frame(p);
      let x=.39*sin(a),y=.084*cos(a),r=.09*sin(2*a),s=.94;
      switch(v){
        case 0: x=.19;r=.17*sin(a);line(f,1.31,.78,x+.92,y-.06+.92*sin(r),4,72);line(f,1.31,.78,1.31,.29,0,38);break;
        case 1: y=-.15;s=.82;wake(f,a,1.5,.48,3,.143,1,3);
          for(let j=-2;j<=2;j++)ring(f,x+j*.064,.64+.04*sin(a+j),.019,.045,4,14);break;
        case 2: x=t*1.04-.52;wake(f,2*a,.14,.29,1.68,.084,1,4);break;
        case 3: y=-.26;s=.77;blimp(frame(p,.97*sin(a-.7),.41,.44,-r,-.36),a,4);break;
        case 4: x=.39;curl(f,x-1.28,y,.23+.17*pulse(a),-3*a,2.25);break;
        case 5: y=-.15;s=.79;for(const k of [-1,1])line(f,x+.17*k,y+.37,.38*k,.79,4,60);break;
        case 6: y=-.22;s=.82;for(let j=-12;j<=12;j++)line(f,j*.114,.79,j*.114,.44+.24*cos(j*.45-a),4,37,-.2,.54);break;
        case 7: y=-.17;shower(f,x,y+.45,a*2,.42,.56);break;
        case 8: x=(t-.5)*1.75;s=.72;for(const k of [-1,1])ring(f,k*.51,0,.18,.76,1,152);break;
        case 9: x=-.34;for(let j=0;j<3;j++){
          const u=wrap(t*1.3+j/3),b=.032+.12*u;
          ring(f,x+.92-.4*u,y-.06-.59*u,b,b,4,52,.28,sin(u*PI));
        }break;
      }
      blimp(frame(p,x,y,s,r),a);
    }},
    {name:'滑翔伞',dreams:[
      ['伞骨练习曲','拱形伞面被风逐格充满，下方一双脚轻轻前后晃荡。'],
      ['悬崖留白','伞沿掠过一截断开的山脊，缺口刚好够小小的乘客穿过。'],
      ['伞中还有一把伞','另一把小伞从拱顶下探出来，两个人像在空中对看。'],
      ['风袖的笔迹','两根伞绳向远处延长，沿途写下两道弯曲的金线。'],
      ['睡在上升气流里','几股轻亮的微粒穿过脚下，伞身像摇篮一样越荡越高。'],
      ['峡谷慢舞','两把小伞在左右两岸之间缓慢对倾，在最靠近的一刻齐齐转向。'],
      ['在跑道上踮脚','伞面倾斜，小人轻点地面，脚边荡开两圈细长的波。'],
      ['沿山腰转弯','滑翔伞侧身贴着弧形坡道，飘带扫出比坡道更长的一道弯。'],
      ['风绳结成的梯子','有节奏的细线在伞绳前逐层亮起，好像有人正沿风向上攀爬。'],
      ['向远处借一小片蓝','小伞从画面一角起飞，逐渐占满视野，又把天空还给远方。']
    ],draw(p,t,v,seed){
      const a=t*tau+seed*.21,f=frame(p);
      let x=.31*sin(a),y=.05*sin(2*a),s=.94,r=.18*sin(a);
      switch(v){
        case 0: r=.34*sin(a);break;
        case 1: s=.78;y=-.12;for(const k of [-1,1])line(f,k*1.43,.06,k*.35,.7,1,116);break;
        case 2: s=1.12;r=.06*sin(a);canopy(frame(p,.14*cos(a),.12,.31,-r,-.35),a,0,4);break;
        case 3: s=.77;x=.13*cos(a);break;
        case 4: y=.14-.39*pulse(a);s=.82;shower(f,x,.82,a*2,.78,-1.42,1);break;
        case 5: x=.96-.38*pulse(a);s=.54;r=.34*cos(a);canopy(frame(p,-x,-y,s,-r),a,0,4);break;
        case 6: s=.74;y=.095-.33*pulse(a);for(let j=0;j<2;j++)ring(f,x,.69,.2+.28*pulse(a+j),.045,1,84);break;
        case 7: s=.67;r=.53*sin(a);ring(f,0,.83,1.56,.51,1,270,-.41);break;
        case 8: for(let j=0;j<7;j++){
          const u=wrap(t+j/7);line(f,x-u*.35,.44-u*.7,x+u*.35,.44-u*.7,4,25,.24,sin(PI*u));
        }break;
        case 9: x=.87*cos(a);s=.36+.68*pulse(a);y=-.19+.23*pulse(a);break;
      }
      canopy(frame(p,x,y,s,r),a,v);
    }},
    {name:'风车',dreams:[
      ['磨一袋清风','叶片舀起一阵看不见的风，金色的细屑便从小门前漏下来。'],
      ['半山上的邻居','两架风车分立在坡道两端，大叶片转一圈，小叶片已经赶上了它。'],
      ['三角的秘密','三片翼叶绕着圆窗前的轴转动，叶尖在半空勾出一只圆规走过的痕迹。'],
      ['六封轮流拆的信','六片短帆接力迎风，每一次经过屋顶都短暂停顿一下。'],
      ['风逆着河走','河流向右弯曲，磨坊的翼叶却向左转，好像要把整条河卷回去。'],
      ['尾巴上的小磨坊','风车拖出一尺宽的飘带，转轴的影子藏进飘带深处。'],
      ['转身听风','楼身向一旁倾斜，叶片跟着一次次换向，在两侧空隙里摆渡。'],
      ['小屋抖掉的露水','翼尖洒出一簇簇蓝点，最高的几滴越过屋脊才落下。'],
      ['纸田里的风车群','一架风车后方冒出两架小风车，三副叶片依次追上风。'],
      ['磨盘留下年轮','磨坊的影子长出不断扩大的同心圆，最后一圈恰好擦过窗台。']
    ],draw(p,t,v,seed){
      const a=t*tau+seed*.3,f=frame(p);
      let x=0,y=.033*cos(a),s=.94,r=0,b=1.85*a,n=4;
      switch(v){
        case 0: x=-.26;y=-.08;s=.84;shower(f,x,.51,a*2,.49,.34);break;
        case 1: x=-.52;s=.83;mill(frame(p,.72,.16,.59,0,-.25),3.17*a,4,4);line(f,-1.3,.69,1.35,.59,1,157);break;
        case 2: n=3;ring(f,0,y-.146,.643,.643,1,230,-.12,.58);break;
        case 3: n=6;b=a-.15*sin(6*a);break;
        case 4: b=-1.42*a;y=-.11;s=.82;wake(f,2*a,1.43,.62,2.87,.132,1,4);break;
        case 5: x=.53;s=.83;wake(f,2*a,.53,y-.13,1.96,.29,4,6);break;
        case 6: r=.29*sin(a);b=2.5*sin(a);s=.88;break;
        case 7: shower(f,.53*cos(b),-.15+.52*sin(b),3*a,.59,.72,1);break;
        case 8: s=.76;for(const k of [-1,1])mill(frame(p,k*.94,.256,.46,0,-.41),a*(2.46+k*.3),3,4);break;
        case 9: for(let j=0;j<4;j++){
          const u=wrap(t+j/4);ring(f,0,.422,u*1.46,u*.29,4,154,-.14,.7*sin(u*PI));
        }break;
      }
      mill(frame(p,x,y,s,r),b,n);
    }},
    {name:'直升机',dreams:[
      ['停在风里','机身悬停，底下三圈气流让看不见的停机坪慢慢显形。'],
      ['把影子吊起来','一枚发光的方盒系在机腹下，绳子收短时方盒跟着离开地面。'],
      ['低空梳水','旋翼在空中拨开水纹，第一道蓝线分成一把整齐的细梳。'],
      ['风中摘果','一根软索探向一串金亮的圆果，最靠近的一颗被带向高处。'],
      ['靠近的回声','机首朝向同一个空隙的两架飞机隔空悬停，旋翼先后转动。'],
      ['圆窗吹出的风','驾驶室前方冒出三只细圈，飞机的点头动作把它们依次推远。'],
      ['尾桨上的陀螺','小小的尾桨转出蓝色旋涡，转弯时旋涡在身后拖出一条线。'],
      ['降落在弹簧上','起落架接近一圈金色弹簧，后者压扁又把机身轻轻弹回。'],
      ['屋顶送来的风','机身横穿细密上升的粒子，机尾扬起的那一束逐渐分散。'],
      ['小心碰头','飞行器侧身从一道倾斜的窄门前滑过，主桨掠过最高的门框。']
    ],draw(p,t,v,seed){
      const a=tau*t+seed*.22,f=frame(p);
      let x=.36*sin(a),y=-.12+.084*cos(2*a),s=.92,r=.068*sin(2*a);
      switch(v){
        case 0: y=-.18+.18*cos(a);for(let j=0;j<3;j++){
          const u=wrap(2*t+j/3);ring(f,x,.52+.18*u,.3+.69*u,.089,1,116,0,.83*sin(PI*u));
        }break;
        case 1: y=-.39;s=.72;{
          const h=.67-.41*pulse(a);line(f,x+.19,-.04,x+.18,h-.095,4,48);
          box(f,x+.18,h,.13,.095,0);
        }break;
        case 2: y=-.21;x=1.55*(t-.5);s=.75;wake(f,2*a,1.47,.54,2.89,.141,1,6);break;
        case 3: x=.1;y=-.36;s=.67;for(let j=-3;j<=3;j++){
          const h=.66+.04*cos(j)-(!j?.46*pulse(a):0);
          ring(f,.21+j*.221,h,.068,.073,4,31);if(!j)line(f,.21,-.12,.21,h,0,54);
        }break;
        case 4: x=-.82+.21*pulse(a);s=.62;chopper(frame(p,-x,-y,s,-r,-.23,-1),a+.11,4);break;
        case 5: x=-.39;for(let j=0;j<3;j++){
          const u=wrap(t+j/3);ring(f,.35+u,y+.14,.054+u*.136,.063+.33*u,4,78,.18,sin(PI*u));
        }break;
        case 6: x=.37;curl(f,-.46,y-.07,.35,-4*a,3,1);wake(f,a,-.58,y-.05,.94,.12,4,2);break;
        case 7: s=.69;y=-.38+.44*pulse(a);for(let j=0;j<5;j++)ring(f,x+.12,mix(y+.37,.764,j/4),.319,.035,4,84);break;
        case 8: shower(f,-.74,.77,2*a,.46,-1.49,1);x=.62*cos(a);r=.17*sin(a);break;
        case 9: x=1.61*(t-.5);r=.234*sin(a);s=.75;line(f,-.46,.72,-.28,-.65,0,92);line(f,-.28,-.65,.52,-.54,4,58);break;
      }
      chopper(frame(p,x,y,s,r),a*2);
    }},
    {name:'羽毛',dreams:[
      ['一支羽毛的入睡仪式','羽轴一点点横过来，最后几根绒毛还在各自打着小小的哈欠。'],
      ['笔锋蘸过风','羽梢蘸了几粒金光，柔软的羽片向上翻起，在身后留下弯弯的墨迹。'],
      ['失重的书签','细羽在两条平行的蓝线之间滑动，转到斜角又轻轻折返。'],
      ['掉进软漩涡','羽毛斜斜地飘近螺旋，最细的柄尖先触到中心，整片羽毛随之转向。'],
      ['羽枝长出倒影','两侧羽枝像潮水般起伏，松开的绒毛沿着羽轴向上游。'],
      ['平衡木的两端','两片小羽毛隔着一个圆点一同倾斜，轮流触碰下方的细线。'],
      ['卷走一页乐谱','羽毛越过一束颤动的细线，两边的羽枝渐渐跟上同样的节奏。'],
      ['笔尖画个圆','羽柄绕着一枚小环旋转，每经过一次，环上就多出一道柔和的回声。'],
      ['最轻的跷跷板','羽轴落在小圆环上，两端交替升降，原本松散的羽片慢慢靠拢。'],
      ['留一根在远处','一片较小的羽毛斜着飘远，另一片停在原处反复想起它的方向。']
    ],draw(p,t,v,seed){
      const a=tau*t+seed*.17,f=frame(p);
      let x=.17*sin(a),y=.15*cos(a),s=.92,r=.31*sin(a);
      switch(v){
        case 0: r=-.71+.62*pulse(a);y=.41*(t-.5);break;
        case 1: x=.48;r=-.45+.095*cos(a);s=.81;wake(f,2*a,-.34,.45+y,1.06,.16,4,2);break;
        case 2: for(const k of [-1,1])line(f,-1.27,.63*k,1.27,.63*k,1,175,-.25);s=.73;x=.57*sin(a);break;
        case 3: x=.33;r=.68*cos(a);s=.76;curl(f,-.42,0,.62,a,3.5,1);break;
        case 4: shower(f,x,.29,a,.44,-.84);r=.12*sin(a);break;
        case 5: x=-.73;s=.54;y=.26*sin(a);plume(frame(p,-x,-y,s,r,-.24),a+1,0,4);ring(f,0,0,.044,.044,4,28);line(f,-1.42,.48,1.42,.48,1,158);break;
        case 6: y=-.13;wake(f,2*a,1.38,.26,2.78,.16,1,5);break;
        case 7: r=a;s=.38;x=.64*cos(a);y=.64*sin(a);for(let j=0;j<3;j++)ring(f,0,0,.218+.06*j,.218+.06*j,4,81,0,.85-.16*j);break;
        case 8: x=0;y=-.08;r=.56*sin(2*a);ring(f,0,.215,.211,.211,1,98);break;
        case 9: s=.68;y=.23;r=-.28+.11*sin(a);plume(frame(p,.74*cos(a*.5),-.36,.49-.19*t,.36*sin(a),-.4),a,0,4);break;
      }
      plume(frame(p,x,y,s,r),2*a,v);
    }},
    {name:'双翼机',dreams:[
      ['复写一阵风','两层机翼各带出一道细线，像同一句话在纸上留下的双份笔迹。'],
      ['轮子记得的地面','轮胎刚刚掠过地面，一串空心圆便从跑道边缘依次滚出来。'],
      ['蓝色套环赛','飞机穿过两道一大一小的蓝环，机身侧倾时恰好露出金色支架。'],
      ['与旧相片并肩','一架缩小的双翼机在远处保持队形，主机转弯时它总会晚一点。'],
      ['机尾的问号','飞机抬头绕过一条弯曲的光带，尾流自己卷成一枚微小的问号。'],
      ['机鼻绣一朵花','螺旋桨朝外甩出花瓣状的细丝，飞机短暂停在花心旁。'],
      ['棉线绕飞场','飞机沿扁长的椭圆飞行，身后的细线缠成一个柔软的跑道。'],
      ['掠过绸缎','机轮沿着起伏的蓝色绸面飞行，整幅绸缎都跟着向下凹陷。'],
      ['两次相遇','两架金蓝色双翼机隔着不同高度对飞，擦身后还各自回头一次。'],
      ['带走最后一束灯','双翼机慢慢爬升，起落架下的碎光则缓缓降回原处。']
    ],draw(p,t,v,seed){
      const a=tau*t+seed*.24,f=frame(p);
      let x=.43*sin(a),y=.12*cos(2*a),s=.93,r=.16*sin(a);
      switch(v){
        case 0: x=.47;for(const k of [-1,1])wake(f,a*2,.12,y+k*.21,1.57,.084,1,2);break;
        case 1: y=.129-.26*pulse(a);s=.77;line(f,-1.4,.56,1.4,.56,1,180);
          for(let j=0;j<6;j++)ring(f,-1.32+1.34*wrap(t+j/6),.46,.078,.078,4,32);break;
        case 2: x=1.68*(t-.5);s=.78;for(const k of [-1,1])ring(f,k*.45,0,.179,.61+.13*k,1,155);break;
        case 3: y=.235;s=.76;biplane(frame(p,.52*sin(a-.52),-.31,.46,.16*sin(a-.5),-.37),a,4);break;
        case 4: x=.55;r=-.29+.08*sin(a);curl(f,-.71,y,.31,2*a,1.33);f(-.72,y+.45,.03,4,1,2.3);break;
        case 5: x=-.47;for(let i=0;i<313;i++){
          const u=tau*i/313,h=.43*cos(3*u+a);f(.47+h*cos(u),y+h*sin(u),.13*sin(u),4,.79);
        }break;
        case 6: x=.93*cos(a);y=.4*sin(a);s=.55;r=Math.atan2(.4*cos(a),-.93*sin(a));ring(f,0,0,.93,.4,1,210);break;
        case 7: y=-.115+.08*sin(a);wake(f,a*2,1.4,.44,2.8,.17,1,5);break;
        case 8: x=.94*sin(a);y=-.28;s=.55;biplane(frame(p,-x,.29,s,-r,-.34,-1),a+.56,4);break;
        case 9: x=1.43*(t-.5);r=-.32;y=-.57*(t-.5);shower(f,x-.02,y+.29,a*2,.41,.7);break;
      }
      biplane(frame(p,x,y,s,r),a);
    }},
    {name:'高空缆车',dreams:[
      ['山谷的秋千','车厢顺着一道松弛的索道滑到最低处，接着又摇晃着爬上另一端。'],
      ['过站不停车','车窗掠过高高的支架，金色的窗光沿横梁移动了一小段。'],
      ['两车相遇时','两道钢索在画面中央交叉，大小两节车厢在不同深度打了个照面。'],
      ['谷底来信','吊厢慢慢向下滑，一道圆环从谷底升起，恰巧套住一扇窗。'],
      ['风向指示器','车轮停在原处，整个车厢却随着风摆向了另一边。'],
      ['车窗飘出来的梦','一串细点穿过窗框向上漂，汇入缆绳后又散到半空里。'],
      ['曲折的归路','光点在缆车下方排成折返的窄路，一节车厢沿着高处的捷径悄悄经过。'],
      ['把峡谷缝起来','抵达对岸的车厢拖出一串金色针脚，将两条细绳缝在一起。'],
      ['听见车轮说话','每次车轮滑过缆索的小结，轮轴旁就漾出一环微小的涟漪。'],
      ['三个窗口的远行','缆车从远山慢慢来到眼前，窗里三盏小灯逐一露出清晰的轮廓。']
    ],draw(p,t,v,seed){
      const a=tau*t+seed*.15,f=frame(p),u=pulse(a);
      const cable=x=>-.65+.24*(1-x*x/2.5)+(v===3?.16*x:0);
      let x=(t-.5)*2.04,s=.86,r=.079*sin(2*a);
      for(const k of [-1,1])for(let i=0;i<202;i++){
        const h=i/201*3.1-1.55;
        f(h,cable(h)+.025*k,-.06,1,.68);
      }
      switch(v){
        case 0: x=-1.12+2.24*u;r=.16*sin(2*a);break;
        case 1: for(const k of [-1,1])line(f,.13+.24*k,.78,.13,-.55,1,92,-.36);
          line(f,-.175,-.49,.446,-.49,4,52,-.31);break;
        case 2: for(let i=0;i<174;i++){
          const h=i/173*2.96-1.48;f(h,-.42-.18*h,-.46,4);
        }
          gondola(frame(p,-x,-.16+.18*x,.41,-r,-.54),a,4);break;
        case 3: ring(f,x,.7-u*.66,.147,.148,4,76,.27);break;
        case 4: x=0;r=.42*sin(2*a);wake(f,2*a,1.45,.16,2.93,.23,1,3);break;
        case 5: shower(f,x,cable(x)+.48,a*2,.34,-.85);break;
        case 6: for(let j=0;j<5;j++)line(f,j%2?-1.04:1.04,.43+.08*j,j%2?1.04:-1.04,.51+.08*j,1,122,-.35,.59);break;
        case 7: for(let i=0;i<240;i++){
          const h=mix(-1.4,x,i/239);f(h,cable(h)+.047*sin(h*58),.12,4,.83);
        }break;
        case 8: for(let j=-3;j<=3;j++){
          const h=j*.33,b=min(1,abs(x-h)*3);
          ring(f,h,cable(h),.034+.105*b,.034+.105*b,4,45,.23,1-b*.92);
        }break;
        case 9: s=.39+.63*u;x=.96*cos(a);break;
      }
      // Keep the hanging point on the cable as the cabin swings.
      gondola(frame(p,x-.64*s*sin(r),cable(x)+.64*s*cos(r),s,r),a);
    }}
  ];
  return {key:'flight',name:'风的邮局',chapters};
});
