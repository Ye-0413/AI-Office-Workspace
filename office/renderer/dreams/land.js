(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {sin,cos,exp,pow,sqrt,abs,PI}=Math, tau=2*PI;
  const fract=x=>x-Math.floor(x);
  const unit=x=>Math.min(1,Math.max(0,x));
  const bell=x=>exp(-x*x);
  const ease=x=>unit(x)**2*(3-2*unit(x));
  const ramp=(a,b,x)=>ease((x-a)/(b-a));
  const edge=(u,w=.1)=>ease(u/w)*ease((1-u)/w);
  // Each grain keeps its own coordinates, including through a change of wind.
  const grain=new Float32Array(8192);
  for(let i=0;i<grain.length;i++)grain[i]=fract(sin(i*31.724+8.41)*10453.789);
  const chapters=[
    {name:'云上山脊',dreams:[
      ['峰顶拆信','一道金线从山口向上游，依次照亮层层雪峰，最后藏进背坡。'],
      ['反折的远山','山脉在水平的雾线下长出倒影，远山不动，倒影却被水波轻轻揉皱。'],
      ['山谷让路','两列峰顶朝两侧让开，中间凹下一道宽阔的蓝色山口，再慢慢合拢。'],
      ['地层吐息','地底的呼吸经过三层山脊，前山起伏时最远处的峰还在沉睡。'],
      ['雪线漫游','细白的等高线从低谷攀至峰顶，剩下的一点积雪沿坡滑回谷底。'],
      ['山影错身','近处山体与遥远的雪峰反向移动，双峰在一瞬间叠成一根尖脊。'],
      ['起伏的琴键','一枚柔和的隆起从左推到右，沿途的小山头依次抬高，又安静地坐下。'],
      ['金色山隘','两座尖峰之间的鞍部亮起，沿着山的褶皱展开一条暖色小径。'],
      ['云海涨潮','几缕雾在山腰越积越厚，只留下峰尖，然后露出起伏的山脚。'],
      ['还给大地','高耸的主峰在两侧隆起时变矮，一整座山把重量分给群山。']
    ],draw(p,t,v,seed){
      const a=t*tau, drift=sin(a), breathe=.5-.5*cos(a), shift=seed*.6;
      for(let layer=0;layer<3;layer++){
        const z=layer*.46-.55, base=.06+layer*.235;
        for(let i=0;i<158;i++){
          const u=i/157,x=2.92*(u-.5);
          const q=x+.26*sin(layer*2.7+shift)+(v===5?(1-layer)*.33*drift:.023*drift);
          const gap=v===2?.13+.51*breathe:.45;
          const h=.36*bell((q+gap)*3.7)+.33*bell((q-gap)*4.6);
          const jag=.048*sin(17*q+layer)+.027*cos(32*q)+.013*sin(73*q+shift);
          let high=(v===2?0:.55)*Math.max(0,1-abs(q)*2.6);
          if(v===9)high*=1-.94*breathe;
          const y=base-(.11+jag+high+h*(v===9?.47+.67*breathe:.84)
            +(v===6?.18*bell(4*(x+1.4-2.8*t)):0)
            +(v===3?.094*sin(a*1.4-layer*1.7):.016*sin(a+q*2+layer)))*edge(u,.21);
          for(let j=0;j<6;j++){
            const k=j/5, xx=x+.075*k*sin(9*q);
            const yy=y+(.69-y)*k*.56;
            let shine=bell(11*(x-1.57*drift));
            if(v===7)shine=bell(16*(xx+.2*sin(8*yy+a)));
            if(v===4)shine=bell(15*(yy+.65*breathe-.16));
            const mist=v===8?1-.93*ramp(.41-.79*breathe,.62-.79*breathe,yy):1;
            const tone=shine>.54&&v!==4?4:j===0||v===4&&shine>.26?0:1;
            const alpha=(.17+.09*layer+.43*(1-k)**3+.18*shine)*edge(u)*mist;
            p.dot(xx,v===1?yy*.64-.34:yy*.93,z+k*.15,tone,alpha,1+.26*shine);
            if(v===1&&j<2)p.dot(xx+.03*sin(47*yy+a*1.8),.34-yy*.64,z,1,alpha*.64,.93);
          }
        }
      }
    }},
    {name:'河湾写意',dreams:[
      ['河流写下一个弯','一支弯曲的水道从地平线写到脚下，水流把明亮的笔锋带到近岸。'],
      ['双流借道','两道水在中游交换位置，交汇处过后，各自保留一半对方的流光。'],
      ['浅滩露脊','宽阔水面中央升起一条弯月般的浅滩，水珠分流，在下游重聚。'],
      ['倒回山里的河','一股逆流从眼前爬向远处，岸边水线仍然顺着原来的方向移动。'],
      ['三角洲的手指','一条细长的河到了近处，像张开手掌一样分成五股，伸进无形的海。'],
      ['追赶河心','两束亮点沿着同一条曲线前进，弯道里内侧那束水先一步抵达。'],
      ['河道改字','大河将一个宽阔的弯折成连续的小弯，河岸的虚线随之移位。'],
      ['河口吸气','临近观者的入海口先收窄再张开，涨水沿着两岸往远处推去。'],
      ['支流献礼','三条支流从山谷不同位置滑来，依次汇成一条明亮的主河道。'],
      ['镜面上的金缝','只留一道发光的河心，短短的横向波纹跟着它向两岸传开。']
    ],draw(p,t,v,seed){
      const a=t*tau, s=seed*2, n=v===4?5:v===8?3:v===1||v===2?2:1;
      const count=Math.ceil(26/n);
      for(let j=0;j<n;j++)for(let k=0;k<count;k++){
        const f=2*(k+.5)/count-1, bank=k===0||k===count-1;
        for(let i=0;i<90;i++){
          const r=(i+grain[k*90+i]*.7)/90;
          const q=bank?r:fract(r+t*(v===3?-1:1)*(1.08-.32*f*f));
          const z=q*1.45-.78,y=-.68+1.43*q;
          const phase=q*(v===6?10-4*cos(a):9)+s+.61*sin(a*.5);
          const path=(.16+.23*q)*sin(phase)+.08*sin(2*phase);
          let offset=0;
          if(v===1)offset=(j?1:-1)*.47*cos(4*q-a*.7);
          if(v===2)offset=(j?1:-1)*.38*bell(6*(q-.52))*(.56-.44*cos(a));
          if(v===4)offset=(j-2)*.4*ramp(.18,.94,q)*(.72-.28*cos(a));
          if(v===8)offset=(j-1)*.89*(1-ramp(.07,.63+.12*sin(a+3*j),q));
          let width=(.044+.28*q)/sqrt(n);
          if(v===7)width*=1+.76*sin(a*1.4+5*q);
          if(v===9)width*=.21+.95*(.5+.5*cos(q*91-a*3))**4;
          const x=path+offset+width*f+.008*sin(q*24+a+k);
          const glow=v===5?bell(15*(q-fract(1.4*t+.17*Math.sign(f)+.073*f)))
            :v===9?bell(7*f):.5+.5*sin(15*q-2*a+j*2.4);
          const alpha=(bank?.77:.23+.31*grain[123+i+k*90]+.32*glow)*edge(q,.08);
          p.dot(x,y+.006*cos(a+36*f+q*55),z,bank?2:glow>.78?4:1,alpha,bank?1.24:1);
        }
      }
    }},
    {name:'风塑沙海',dreams:[
      ['风在沙上签名','一道锐利的沙脊向前翻滚，细沙把背风面的轮廓写成一排细密的波纹。'],
      ['会走的月牙丘','两角细长的新月形沙丘沿着谷底缓缓前进，凹处兜住一片暗影。'],
      ['翻过沙梁','一束金色沙粒从坡底上行，越过脊线便散成低低的雾。'],
      ['双脊相拥','起伏的两条沙脊逐渐靠拢，合成一座高地，又从中间裂开。'],
      ['沙漠的指纹','风围着一点旋转，近处的平行细纹弯成一圈圈偏心的弧。'],
      ['风口决堤','一道沙墙的中央被风削低，细沙顺着新缺口向前流淌。'],
      ['沙丘换肩','左边的坡把高度交给右边，峰顶的亮线缓慢滑向另一侧。'],
      ['埋进条纹的涟漪','风压在坡面上留下一个圆，圆向外长，整座沙坡随之微微颤动。'],
      ['风停的地方','山坡一半的沙浪停住，静止的边界横穿沙海，另一边仍在移动。'],
      ['纵横风纹','两股斜风牵出交叉的砂纹，风向改变时，交点沿山脊排成一列。']
    ],draw(p,t,v,seed){
      const a=t*tau,s=seed*3;
      for(let j=0;j<24;j++)for(let i=0;i<127;i++){
        const u=i/126,x=(u-.5)*2.94,d=j/23;
        const y0=1.06*d-.31, r=sqrt(x*x+3.2*(d-.47)**2);
        const time=v===8?a*ramp(.64*sin(a)-.18,.64*sin(a)+.18,x):a;
        let ridge=.39+.18*sin(3*x+s+time*.49);
        if(v===1)ridge=.12+.47*t+.18*x*x;
        if(v===3)ridge=.28+.14*(1-cos(a))+.045*sin(6*x+time);
        const crest=bell((d-ridge)*6.4);
        const second=v===3?bell((d-.79+.22*(1-cos(a)))*7):0;
        const height=.35+(v===6?.22*sin(x*2+time):v===5?-.29*bell(5*x)*(.5-.5*cos(a)):0);
        let ripple=.054*sin(9*d+4*x+time*.67)+.025*sin(21*d-6*x+time);
        if(v===4)ripple=.14*cos(13*r-time+sin(3*x));
        if(v===7)ripple+=.10*cos(28*r-time*3)*bell((r-.87*t)*5);
        if(v===9)ripple+=.08*sin(17*d-9*x+time)*cos(8*x+time*.65);
        const y=y0-ripple-height*crest-.21*second;
        const sparkle=bell((x+.9-1.8*t)*6);
        const wind=v===2?crest*sparkle*grain[j*127+i]:0;
        p.dot(x+.11*wind,y*.93-.24*wind,d*1.45-.77,wind>.32?0:crest+second>.68?4:3,
          edge(u)*(.26+.4*crest+.16*d+.095*grain[j*127+i]),.84+.44*crest);
      }
    }},
    {name:'飞瀑入潭',dreams:[
      ['白绸落水','一道宽阔的瀑布从高处倾落，底部溅出的水雾在空中短暂停留。'],
      ['双瀑合声','两面水帘从彼此远离的崖头落下，脚下的涟漪渐渐套在一起。'],
      ['风把水搬走','侧风把瀑布的下摆带向一边，风势转弱，水帘垂直落回深潭。'],
      ['一线穿潭','宽瀑慢慢收成一束极亮的水线，撞在水面后化作层层扩散的圆。'],
      ['雾往上走','一串水珠从下落的瀑流里脱身，逆着水势浮回高处。'],
      ['悬空的台阶','瀑布落在半空的石台上，歇了片刻，又从低一级的崖边跳下。'],
      ['水帘开门','水帘的中央出现一个椭圆空洞，洞口渐大，随即被水滴重新缝合。'],
      ['波峰接力','一道亮纹缓慢穿过整幅水帘，触底的瞬间潭面起了一圈白浪。'],
      ['三股辫','三股细瀑前后交错，带着柔软的旋转落到同一个深潭。'],
      ['藏在岩背的泉','水流从崖壁一侧探出，先向前抛出长弧，再垂落成一排明亮的细线。']
    ],draw(p,t,v,seed){
      const a=t*tau+seed,n=v===1?2:v===8?3:1;
      for(let j=0;j<n;j++){
        const x0=v===1?(j-.5)*1.16:v===9?-.65:0;
        for(let i=0;i<Math.ceil(2100/n);i++){
          const q=fract(grain[i]+3*t+.05*j),h=q*q,f=grain[i+2420]*2-1;
          let x=x0+(.39-.16*q)*f/n;
          let y=-.71+1.22*h;
          let z=grain[i+4610]*.25+.28*q-.15;
          if(v===1)x-=x0*q*.59;
          if(v===2)x+=.79*sin(a*1.5-1.2*q)*h;
          if(v===3)x*=.58+.41*cos(a);
          if(v===4&&i%6===0){x+=.54*sin(4*q+a)*q;y=.51-1.21*q;}
          if(v===5){x+=.47*ramp(.49,.76,q)-.23;y=-.71+.59*(q<.52?(q/.52)**2:1+((q-.52)/.48)**2);}
          if(v===6)x+=Math.sign(f)*.39*bell(4*(h-.45))*(.5-.5*cos(a));
          if(v===8){x+=.32*cos(a*1.16-6*h+j*tau/3);z+=.28*sin(a*1.16-6*h+j*tau/3);}
          if(v===9)x+=1.12*q;
          const light=v===7?bell(12*(h-fract(2*t))):grain[i+2420];
          p.dot(x+.028*sin(13*h+a*2+8*f),y,z,light>.72?0:i%5?1:2,
            (.38+.46*light)*ramp(0,.08,q),.82+.29*q);
        }
      }
      for(let j=0;j<7;j++){
        const u=fract(t*1.7+j/7);
        p.ellipse(0,.55,1.21*u,.225*u,0,j%2?2:1,.67*edge(u,.34),.45);
      }
      for(let i=0;i<360;i++){
        const u=fract(t*3.7+grain[i]),r=grain[1212+i],phi=grain[2811+i]*tau;
        p.dot((.2+u*.86)*cos(phi),.56+.13*sin(phi)-r*.89*u*(1-u),.4+.37*sin(phi),
          0,.78*edge(u,.2),.63+.89*r);
      }
    }},
    {name:'风暴静眼',dreams:[
      ['旋涡里的静室','层层急云围出一处安静的圆眼，越往中心，云丝越密，转动越慢。'],
      ['两股风的握手','相邻的两团气旋反向盘旋，外缘的长云带在中间轻轻搭住。'],
      ['风眼闭合','风暴中间的空白慢慢合拢，几条尚未散尽的云丝又把它撑开。'],
      ['漏斗触地','平卧的旋风向下探出细长的尾巴，快碰到地面时悄悄缩回。'],
      ['云袖舒展','一道长长的云臂滑出旋涡，带着一串小涡旋回到外层。'],
      ['破开的云墙','旋转的云墙突然少了一段，远处的薄雾从缝隙穿进风眼。'],
      ['错层环流','高空的云向左转，低空的云向右转，交界处留下明亮的斜纹。'],
      ['旋风放慢脚步','风暴的旋臂逐渐松开，像散开的线圈那样摊平，又收回原处。'],
      ['孤独的气压波','风眼深处升起一圈白色的云墙，穿过螺旋，抵达外缘时变得很薄。'],
      ['远行的低压','风眼在椭圆轨迹上慢慢走动，外围的云层比它晚一步转身。']
    ],draw(p,t,v,seed){
      const a=t*tau,n=v===1?2:1;
      for(let j=0;j<n;j++)for(let i=0;i<3400/n;i++){
        const u=grain[i],b=grain[i+3500],q=i%5;
        const eye=v===2?.135+.12*cos(a):v===3?.045:.172;
        let r=eye+u*.78+.076*b;
        const w=v===7?4+3.1*cos(a):5.82;
        let theta=tau*q/5+seed+w*u+.31*(b-.5);
        theta+=v===6?(b>.55?1:-1)*a*.64:(j?-1:1)*a*(.47+u*.56);
        if(v===4&&q===3){theta-=2.1*u*u+.19*sin(u*48+a);r+=.27*u;}
        const tilt=v===3?.28:v===6?.45:.69;
        let x=1.16*r*cos(theta),y=tilt*r*sin(theta);
        let z=.55*r*sin(theta)+.23*b-.1;
        if(v===1){x=x*.55+.65*(2*j-1);y*=.71;}
        if(v===3){y-=.39;y+=(1-u)**3*(.81-.37*cos(a));x+=.25*sin(a+5*u)*(1-u);}
        if(v===6)y+=.2*(b>.55?1:-1);
        if(v===9){x+=.34*cos(a-1.7*u);y+=.13*sin(a-u*1.2);}
        const gap=v===5?ramp(.11,.33,abs(sin((theta-a*.73)*.5))):1;
        const light=v===8?bell(14*(u-fract(t*1.8))):.66*b;
        p.dot(x*.98,y*.94,z,light>.59?0:q%3?1:3,(.28+.59*light+.09*b)*gap*(1-.5*u),.9+.47*b);
      }
    }},
    {name:'雨落镜湖',dreams:[
      ['第一滴雨的回声','第一圈涟漪刚刚扩开，远处的小雨便一滴一滴地回答。'],
      ['风吹斜了雨','风从左侧走过，斜飞的细雨拐了个弯，最终垂直地落在水面。'],
      ['两岸轮流下雨','一阵雨暂时只落在左岸，下一阵越过湖心，去敲右岸的水。'],
      ['湖心的干岛','湖面中央留出一小片没被雨打湿的圆，过了一会儿雨又填满它。'],
      ['收起的水环','每一道水环都从外向内收紧，最后凝成一滴水，慢慢离开湖面。'],
      ['细雨踩过台阶','从远处开始，一排又一排的雨点落在水上，像看不见的脚步走向近岸。'],
      ['雨幕被拉开','湖的中间打开一道透明的竖缝，雨帘向两侧卷，复又遮住湖心。'],
      ['一滴带走一圈','大雨滴把湖面压出小坑，一颗明亮的水珠从圆心弹起，带起第二道波纹。'],
      ['淋湿的峡湾','雨只落在狭长曲折的水道里，涟漪排成一条蜿蜒的亮路。'],
      ['雾起时收雨','雨滴的尾巴愈来愈短，湖面最后几道余波缓缓消失在横过来的雾里。']
    ],draw(p,t,v,seed){
      const a=t*tau;
      for(let i=0;i<62;i++){
        const g=grain[i+48],d=grain[i+211],h=grain[i+414];
        const phase=fract(seed+2.38*t+(v===5?-.87*d+.043*g:h));
        const q=v===4?1-phase:phase;
        const y=.024+.61*d,z=d*1.42-.68;
        let x=(2*g-1)*1.14;
        if(v===3)x+=Math.sign(x)*.184*(.5-.5*cos(a))*bell((d-.48)*5);
        if(v===6)x+=(Math.sign(x)*1.24-x)*.47*(.5-.5*cos(a));
        if(v===8)x=.53*sin(8*d+seed)+.44*(g-.5);
        let weight=.58+.41*d;
        if(v===0)weight*=i?ramp(.13,.53,t):1;
        if(v===2)weight*=.19+.81*bell(1.47*(x-.96*sin(a)));
        if(v===9)weight*=1-.8*ramp(.25,.82,t);
        if(q<.48){
          const k=q/.48;
          const wind=v===1?.42*sin(a):.07*sin(a+g*2);
          for(let j=0;j<16;j++){
            const f=k-j*(v===9?.024*(1-t):.018);
            if(f<0)continue;
            p.dot(x+wind*(1-f),-.82+(.82+y)*f*f,z,j===0?0:1,
              weight*(1-j/16)*ease(k*6),j===0?1.4:.8);
          }
        }else{
          const k=(q-.48)/.52,r=(.13+.19*g)*sqrt(k)*(.79+.2*d);
          p.ellipse(x,y,r,.24*r,0,i%4?1:0,weight*edge(k,.27),z);
          if(v===7){
            p.dot(x,y-.69*k*(1-k),z,0,weight,1.9);
            p.ellipse(x,y,r*.52,r*.12,0,0,.55*edge(k),z);
          }
        }
      }
      for(let i=0;i<610;i++){
        const x=(2*grain[i+721]-1)*1.41,d=grain[i+1727];
        const y=.025+.64*d+.018*sin(7*x+a+d*13);
        const mist=v===9?ramp(.35,.9,t):0;
        p.dot(x,y-.28*mist,d-.4,1,.11+.3*grain[i]+mist*.14,.8);
      }
    }},
    {name:'六角初雪',dreams:[
      ['结晶第六步','一枚雪晶从中央往外写出六根晶骨，每根晶骨又长出对称的细枝。'],
      ['风替雪翻面','雪花沿着一根看不见的轴缓缓转过侧面，薄得只剩一条亮线。'],
      ['雪里藏雪','一枚小雪晶从大雪晶的空心里浮出来，贴着相反的方向转。'],
      ['冰针学会弯曲','六根冰针遇上柔和的侧风，一起弯成顺着风向旋转的弧。'],
      ['一片雪的降落','雪晶从画面上方飘下来，越近越清楚，最后在薄雾里轻轻扬起。'],
      ['冰桥合围','相邻晶枝之间逐渐长出小小的桥，六座桥接成一个镂空的六角环。'],
      ['雪晶融化顺序','六条晶臂从边缘依次融解，水滴向晶核滑动，重结成更小的一片雪。'],
      ['成双的雪','两枚大小不同的雪晶迎面飘过，擦肩时两枚晶尖短短接在一起。'],
      ['霜边的巡游','一束暖光绕着霜花走一圈，沿途每一根支脉依次亮到最细的末梢。'],
      ['藏起三根冰针','隔一根晶枝，便有一根缩短，雪花在六角与三角之间轻轻改变重心。']
    ],draw(p,t,v,seed){
      const a=t*tau,s=seed*1.3;
      for(let j=0;j<(v===2||v===7?2:1);j++){
        const turn=a*(j?-.29:.17)+s;
        const tilt=v===1?a*.64:.29*sin(a+s+2*j);
        const cx=v===7?(j?1:-1)*(.62+.14*cos(a)):v===4?.29*sin(1.5*a):0;
        const cy=v===4?.211*sin((t-.5)*4.1):v===7?(j?.16:-.16):0;
        const scale=v===7?(j?.59:.83):v===4?.61+.22*t:j?.41:.94;
        for(let k=0;k<6;k++){
          const axis=tau*k/6+turn;
          const reach=v===0?.49+.51*ramp(.05,.68,t):v===6?1-.62*bell(5*(t-.24-.087*k))
            :v===9?.8+.2*sin(a+k*PI):1;
          for(let i=0;i<290;i++){
            const branch=i<90?0:Math.floor((i-90)/40)+1;
            const side=i%2?1:-1;
            const u=branch?((i-90)%40)/39:i/89;
            const r=branch?.095+.125*branch:u*.814;
            const len=branch?.123+.037*(5-branch):0;
            const angle=axis+(v===3?.86*sin(a)*r:0);
            const open=v===5?.74+.48*(1-cos(a)):1.01;
            const dx=reach*scale*(r*cos(angle)+len*u*cos(angle+side*open));
            const dy=reach*scale*(r*sin(angle)+len*u*sin(angle+side*open));
            const shine=v===8?(.5+.5*cos(axis-a*1.31-u*.85))**9:0;
            p.dot(cx+dx*cos(tilt),cy+dy,dx*sin(tilt),shine>.54?4:branch?1:0,
              .48+.31*(1-u)+.21*shine,branch?.89:1.29);
          }
          if(v===5){
            const m=.49-.19*cos(a),r=.58;
            p.line(cx+r*cos(axis),cy+r*sin(axis),cx+r*cos(axis+PI*m/3),cy+r*sin(axis+PI*m/3),0,.88);
          }
        }
      }
      for(let i=0;i<210;i++){
        const u=fract(grain[i]+t*(.47+grain[i+400]*.74));
        p.dot((grain[i+240]-.5)*2.73+.12*sin(a+4*u),1.68*u-.84,
          grain[i+500]-.5,0,.65*edge(u),.65+grain[i+1351]*.64);
      }
    }},
    {name:'蓝冰洞廊',dreams:[
      ['从冰心穿过','一圈又一圈冰蓝的洞壁从远处迎上来，越过视野两侧，露出更深的洞口。'],
      ['向左拐的光','深处的亮口向左偏去，洞壁依次跟着偏转，像光穿过一根弯管。'],
      ['冰洞的脉搏','一层柔亮的脉冲由近及远穿过洞壁，经过的冰环依次向外舒张。'],
      ['深井倒映','半座冰拱门停在暗水上方，下面的倒影慢半拍才跟上冰壁的变化。'],
      ['裂成六面的蓝','圆滑的洞壁渐渐长出平直的棱面，下一刻棱角又被流水磨圆。'],
      ['冷光螺梯','一道青色细纹旋进冰层深处，擦过每道冰棱时短暂亮白。'],
      ['一滴走完长廊','冰顶悬着的一滴水向下传递亮光，最远处的冰壁最后才接到它。'],
      ['两层冰口之间','近处的冰环向左摇，远处的冰环向右摆，夹出一道窄窄的斜光。'],
      ['薄冰上下合拢','圆洞被来自上下两面的压力压成扁缝，松开时两壁弹起一层细波。'],
      ['冰川往事','冰层深处的纹路向后退去，一圈浅金色的老冰在深蓝中留下最后的余光。']
    ],draw(p,t,v,seed){
      const a=t*tau,s=seed*6;
      for(let j=0;j<23;j++){
        const q=fract((j+(v===9?-1:1)*t*3.72)/23);
        const k=.085+.915*q*q;
        const offset=v===1?.53*(1-k)*sin(a):v===7?.36*(2*k-1)*sin(a):.14*sin(4*q+s);
        const pulse=v===2?bell(6*(q-fract(2-1.39*t))):0;
        for(let i=0;i<138;i++){
          const phi=tau*i/138;
          const facet=.866/cos((phi+PI/6)%(PI/3)-PI/6);
          const ripple=.025*cos(11*phi+s+j*.19)+.037*sin(4*phi-q*6+a*.28);
          const r=k*(1+ripple+(v===4?(facet-1)*(.5-.5*cos(a)):0)+pulse*.12);
          let x=1.18*r*cos(phi)+offset;
          let y=.754*r*sin(phi);
          if(v===3&&y>0){x+=.065*sin(y*59+a*1.6);y*=.74;}
          if(v===8)y*=.62+.34*cos(a)+.05*sin(7*x+a);
          const highlight=v===5?(.5+.5*cos(phi+a*1.5+14*q))**21
            :v===6?bell(14*(sin(phi)+1-2*fract(t*1.6+q*.63))):v===9?bell(16*(q-1+t)):pulse;
          const alb=.24+.25*grain[138*j+i]+.17*q+.33*highlight;
          p.dot(x*.925,y*.944,q*1.53-.79,highlight>.64?(v===9?4:0):j%4?1:2,
            edge(q,.105)*alb*(v===3&&y>0?.61:1),.7+.53*q+.29*highlight);
        }
      }
    }},
    {name:'极地光幕',dreams:[
      ['帘影在呼吸','一幅极光在冻原上空呼吸，最下沿先弯起来，上方的青色丝线才徐徐跟随。'],
      ['交叉的缎带','两层不同高度的光带迎面游来，交叉的部分被染成一缕月白。'],
      ['垂向冰面的光','丝缕从天幕低处探向冰原，快接触冰面时，冰面已亮起一道细细的边。'],
      ['山谷间的褶皱','平展的光幕从中间起皱，细密的波褶向两侧传开，最后重新摊平。'],
      ['顶上的极冠','站到极光正下方，直立的帘丝在头顶汇拢成一圈偏心的冠。'],
      ['天幕往一侧卷','极光从左向右卷起，卷到最窄时，只留下一束弯折的青色光柱。'],
      ['一只看不见的手','一处小小的凹陷沿帘底游走，像有人从背面举起一角，再慢慢放低。'],
      ['余晖过境','一道暖白色的光沿着幕布上沿滑过，透出高处被照亮的层层薄雾。'],
      ['远处的应答','极光在远水里投下一个倒影，倒影比它晚一点亮，也晚一点熄灭。'],
      ['闪过无声的潮','天幕底部沿两个方向传来光波，波峰在半空相遇，再朝原来的方向退去。']
    ],draw(p,t,v,seed){
      const a=t*tau,s=seed*PI;
      for(let j=0;j<2;j++)for(let i=0;i<143;i++){
        const u=i/142,phase=u*7+s+a*(j&&v===1?-1:.76);
        const fold=sin(phase),crease=sin(phase*2.67+a*.23);
        const z=.34*fold+j*.36-.43;
        const life=v===3?.5-.5*cos(a):.41;
        const x=(u-.5)*2.76+.13*fold+.11*life*crease;
        let y=.034+.168*fold+.09*crease*life+(j-.5)*.23;
        if(v===2)y+=.28*bell(3*x)*(.5-.5*cos(a));
        if(v===6)y-=.27*bell(5*(x-2.38*t+1.19));
        const wave=v===9?bell(5*(abs(x)-abs(2*t-1))):.5+.5*cos(u*13-a);
        for(let k=0;k<11;k++){
          const f=(k+grain[i*11+k]*.48)/11;
          const length=.31+.15*grain[i+j*330]+.075*cos(phase*2+a);
          let px=x+f*.083*sin(phase+f),py=y-length*f;
          if(v===4){
            const az=tau*u+a*.23,r=.47+.12*fold+.085*j+.39*f;
            px=r*cos(az);py=.76*r*sin(az);
          }
          if(v===5)px=x*(.56+.42*cos(a))+.23*sin(7*y+f+a);
          if(v===8&&j===1)py=.34-.59*py;
          const alpha=edge(u)*(.88-.69*f)*(.63+.37*wave);
          const tone=v===7&&abs(u-t)<.11&&k>=6?0:k===0&&wave>.77?0:j?2:3;
          p.dot(px*.916,py*.824,z+.17*f,tone,alpha,.82+.48*(1-f));
        }
      }
      if(v!==4)for(let i=0;i<360;i++){
        const u=i/359,x=(u-.5)*2.94;
        const y=.52+.11*cos(4*x+s)+.044*sin(8*x)+.021*cos(17*x);
        p.dot(x,y,.26,2,edge(u)*(.21+.32*bell(x-.63*sin(a))),.85);
      }
    }},
    {name:'熔岩盆地',dreams:[
      ['岩层下的暖流','冷却的岩壳显出环形裂隙，温暖的光沿着一条裂缝游向盆地中央。'],
      ['醒来的火口湖','一汪平静的熔岩慢慢涨高，几道旧岩层被暖光逐层漫过。'],
      ['岩浆辫流','两股熔岩从盆地流下，贴着黑岩分开又重合，流动处留下紫色的暗边。'],
      ['冷热交界','熔岩从边缘开始冷却，一道发亮的界线向内收，留下冷硬的年层。'],
      ['裂谷舒展','一条细缝把岩台分开，深处透出暖意，两岸重新靠近时光缩回岩缝。'],
      ['岩台层叠','层层熔岩抬成阶梯状的岩台，暖色的细线逐级向下传递。'],
      ['从火口绕行','一束亮光沿火口的椭圆边缘往复巡行，照出岩石忽高忽低的背脊。'],
      ['褶皱里的余温','低矮的岩褶向同一个方向倾斜，先前藏着的金色纹理被依次翻出来。'],
      ['地底的双井','一座沉睡的火口分成两个更小的热泉，它们交替涨落，又合到一起。'],
      ['凝固的最后一刻','暖光在冷却的坡面越走越慢，最后凝成一条细细的深蓝岩脉。']
    ],draw(p,t,v,seed){
      const a=t*tau,s=seed*2;
      const n=v===8?2:1;
      for(let j=0;j<n;j++)for(let k=0;k<24;k++){
        const d=(k+.5)/24;
        const r=.08+.92*d;
        const w=v===5?Math.round(6*d)/6:d;
        const rim=bell(6.2*(w-.3));
        let y=.37-.39*rim-.265*(1-w);
        if(v===1)y-=.38*(.5-.5*cos(a))*bell(d*5);
        if(v===8)y+=.14*sin(a+j*PI)*bell(d*5);
        for(let i=0;i<134/n;i++){
          const angle=tau*i/(134/n),q=angle+s;
          const warp=.063*cos(5*q+d*4)+.027*sin(11*angle-d*4);
          let x=1.34*r*(1+warp)*cos(angle);
          let yy=y+.41*r*sin(angle)+.063*cos(6*q-d*7+a*.37)*r;
          if(v===4)x+=Math.sign(x)*.113*(.5-.5*cos(a));
          if(v===7)yy+=.056*sin(13*q-9*d+a);
          if(v===8)x=x*.58+.48*(j?1:-1)*(.5-.5*cos(a));
          let heat=bell(5*d)*(.74+.22*cos(a-8*d))+.27*rim;
          if(v===0)heat+=.71*bell(16*(d-fract(1-t)))*bell(2.5*sin(q*1.5+d*1.4));
          if(v===2||v===9)heat+=.82*bell(6*sin(2*q+.32*cos(17*d)-a*(v===9?1-t*.5:1)));
          if(v===3)heat+=.87*bell(13*(d-.8+.74*t));
          if(v===4)heat+=.73*bell(17*x-.9*sin(7*d));
          if(v===5)heat+=.77*bell(12*(w-fract(1.4*t)));
          if(v===6)heat+=rim*(.5+.5*sin(q+a*1.7))**9;
          if(v===7)heat+=.66*(.5+.5*sin(13*q-9*d+a))**7;
          heat=unit(heat)*(v===9?1-.84*t:1);
          p.dot(x,yy,.78*r*sin(angle),heat>.85?0:heat>.44?4:3,
            .24+.64*heat+.11*grain[k*134+i],.83+.62*heat);
        }
      }
    }}
  ];
  return {key:'land',name:'山河的呼吸',chapters};
});
