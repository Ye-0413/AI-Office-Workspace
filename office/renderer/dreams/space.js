/* Orbital sketches. Positions are sampled from material coordinates so
   the same flecks stay attached to a moving arm, shell or arc. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {cos,sin,sqrt,abs,PI}=Math, tau=2*PI;
  const frac=x=>x-Math.floor(x);
  const clamp=x=>Math.min(1,Math.max(0,x));
  function ease(x){x=clamp(x);return x*x*(3-2*x);}
  const dust=Array.from({length:3200},(_,i)=>{
    const n=i+1;
    return [frac(.618033989*n),frac(.754877666*n),frac(.414213562*n),frac(.569840291*n)];
  });
  function star(p,x,y,z,r,c,time,n=140,light=1){
    for(let i=0;i<n;i++){
      const [a,b,d]=dust[i],u=a*tau+time,lat=2*b-1,h=sqrt(1-lat*lat);
      const k=r*(.18+.82*d);
      p.dot(x+k*h*cos(u),y+k*lat,z+k*h*sin(u),d<.43?0:c,light*(.92-.57*d+.06*sin(3*u)),1.5-.71*d);
    }
  }
  function sky(p,t,seed,c=1){
    for(let i=0;i<94;i++){
      const [a,b,d,e]=dust[i+53],h=tau*(seed+e)+4*t;
      p.dot((a-.5)*3.08+.032*sin(h),1.64*(b-.5)+.025*cos(h),-.82+d*.45,i%4?c:0,.31+.18*cos(h),.64+.73*e);
    }
  }
  const chapters=[
    {name:'月面潮汐',dreams:[
      ['从银钩到镜子','细如指甲的月牙慢慢长满，弧上暗藏的环形山一圈圈露出来。'],
      ['潮水借月','月牙低悬，三道浪线上升迎它，接住一抹摇碎的倒影。'],
      ['背面的雪原','月球向左滚，藏在夜半球的六座冰坑依次翻到亮面。'],
      ['月亮的耳坠','一粒小卫星拖着弯曲的银链，从月亮上沿荡到下方。'],
      ['分给你一半','两弯背向的月牙各自转身，一边渐盈，另一边把光还给夜空。'],
      ['把晨昏线缝好','弧状的明暗交界上长出细密金针，从南极沿边缘缝到北极。'],
      ['缺口见星','一颗带光晕的小星星从月牙的凹面露头，慢慢漂出缺口。'],
      ['一月有五夜','五颗小月亮排成浅浅的弧，每一颗依次接过满月的光。'],
      ['月蚀松开','一枚无声的圆影斜过月面，月缘剩下的一根光丝重新织满圆盘。'],
      ['落下的珍珠','圆月的下缘松开，银白的小珠陆续坠下，又被微弱的引力托起。']
    ],draw(p,t,v,s){
      const a=tau*t,n=v===4?2:v===7?5:1;
      sky(p,t,s);
      for(let j=0;j<n;j++){
        const x=n===2?1.18*(j-.5):n===5?.58*(j-2):v===6?-.34:0;
        const y=n===5?-.28*cos((j-2)*.82):v===1?-.26:v===9?-.17:0;
        const r=n===5?.232:n===2?.46:v===1||v===9?.49:.592;
        const phase=[2.72*(1-ease(t)),1.87+.38*cos(a),1.3*cos(a),.68,2.31*cos(PI*t+j*PI),1.52+.72*cos(a),2.14+.22*sin(a),2.6*sin((t-.5)*3.3-(j-2)*.6),.22,.5][v];
        const co=cos(phase),si=sin(phase),count=n===5?472:n===2?1100:2150;
        for(let i=0;i<count;i++){
          const [u,d,h]=dust[i],q=tau*u+t*(v===2?4:1.2),b=d*2-1,l=sqrt(1-b*b);
          const dx=cos(q)*l,dz=sin(q)*l;
          const light=clamp((dz*co-dx*si)*6+.36),front=clamp(8*dz);
          const shadow=v===8?ease((Math.hypot(dx-3.7*(t-.5),b-.51*(t-.5))-.83)*18):1;
          const drop=v===9&&b>.62?.11*(1+sin(a*1.45+h*4))*(b-.62)*6:0;
          p.dot(x+r*dx,y+r*b+drop,r*dz,h>.47?0:1,front*(.13+.81*light*shadow),.76+.71*h);
        }
        p.ellipse(x,y,r,r,0,1,.46);
        if(v===5)for(let i=0;i<144;i++){
          const f=i/143,q=PI*(.5-f),glow=Math.exp(-120*(f-t)*(f-t));
          p.dot(x+r*(-co*cos(q)),y+r*sin(q),r*si*cos(q),4,.4+.6*glow,1+1.3*glow);
        }
        if(v===2||v===0)for(let i=0;i<6;i++){
          const lat=.58*sin(1.9*i),lon=t*(v===2?4:1.2)+2.42*i,rr=r*(.058+.048*dust[i][0]);
          p.ellipse(x+cos(lon)*r*sqrt(1-lat*lat),y+r*lat,rr*abs(sin(lon)),rr,0,0,clamp(sin(lon)*2)*.76,r*sin(lon));
        }
      }
      if(v===1)for(let i=0;i<500;i++){
        const x=(i%100-50)/38,l=Math.floor(i/100),q=x*9+a+l;
        p.dot(x,.34+l*.09+.036*sin(q)-.063*sin(PI*t),.2,l===1?0:1,.41+.53*Math.exp(-8*x*x));
      }
      if(v===3)for(let i=0;i<114;i++){
        const q=3.9+3.72*t-i*.012;
        p.dot(.765*cos(q),.742*sin(q),.23,0,1-i/114);
        if(i===0)star(p,.765*cos(q),.742*sin(q),.23,.064,1,a);
      }
      if(v===6)star(p,.05+1.09*t,-.21*sin(PI*t),.14,.137,4,a,318);
      if(v===9)for(let i=0;i<164;i++){
        const [f,b,h]=dust[i],q=frac(t+f);
        p.dot((h-.5)*.74,.24+.59*sin(PI*q),b*.2,1,sin(PI*q),.66+h*.94);
      }
    }},
    {name:'冰核与长尾',dreams:[
      ['绕过蓝火','彗星擦过一颗蓝色恒星，尾巴晚半拍才跟着拐弯。'],
      ['剪开的缎带','原本笔直的尾迹从中央裂开，弯成一对张开的剪刀。'],
      ['冰核分家','一颗明亮的冰核分成两颗，各自拉着一条尾巴朝相反的纬度游去。'],
      ['星风逆吹','彗星往右漂，细长的尾巴被看不见的风从左下掀向左上。'],
      ['擦亮天际','一束极低的星光擦着弯曲的地平线走，在接近地面的那一刻抛起细沙。'],
      ['相逢只一瞬','两颗彗星沿相反的斜线穿过，尾迹在画面中央打了一个交叉。'],
      ['编成麻花的离子','两条颜色不同的窄尾在冰核身后上下翻飞，绞出一段细辫。'],
      ['把轨道走成水滴','彗星绕一条又长又窄的椭圆跑一圈，身后的光把去路和归路接起来。'],
      ['星际远足队','一群碎冰从左侧陆续出发，越小的那几颗越爱掉队。'],
      ['回望故乡','彗星穿过镜头前方，尾巴从一根长针变成朝我们张开的扇面。']
    ],draw(p,t,v,s){
      const n=v===8?5:v===2||v===5?2:1,a=tau*t;
      function track(f,j){
        const x=1.93*(f-.42),q=tau*(f-.5);
        if(v===0)return [x,-.38+.94*(f-.52)**2,.18*sin(q)];
        if(v===2)return [x,(j?1:-1)*.48*ease((f-.23)*1.7),.09*j];
        if(v===4)return [x,.16-.72*(f-.54)**2,.08];
        if(v===5)return [(j?1:-1)*1.94*(f-.5),.81*(f-.5),j*.24];
        if(v===7)return [1.1*cos(q),.51*sin(q),.52*cos(q)];
        if(v===8)return [x-.115*j,.245*(j-2)+.1*sin(q+j),.1*j];
        return [x,-.19*sin(q),.13*sin(q*2)];
      }
      sky(p,t,s);
      if(v===0)star(p,0,.19,0,.265,1,a,560);
      if(v===4){
        p.curve(-1.48,.68,-.47,.24,.47,.24,1.48,.68,1,.8);
        for(let i=0;i<170;i++){
          const [u,d]=dust[i],f=frac(t+u);
          p.dot((d-.5)*1.6,.36-.21*sin(PI*f),.16,4,sin(PI*f)*sin(PI*t));
        }
      }
      for(let j=0;j<n;j++){
        const [x,y,z]=track(t,j),small=n===5;
        star(p,x,y,z,small?.074:.124,1,a,small?96:280);
        const length=small?.39:v===7?.29:.63;
        for(let i=0;i<1820/n;i++){
          const [u,d,b,h]=dust[i],f=frac(u+.53*t),side=i%2?1:-1;
          const [xx,yy,zz]=track(t-f*length,j);
          const plume=v===1?side*f*.25*(1-cos(PI*t)):v===3?.56*f*cos(PI*t):v===6?.16*sin(f*12-a)*side:v===9?.66*f*(2*d-1)*t:0;
          const w=(small?.058:.12)*(.32+f);
          const spread=v===6?.52:1;
          const px=xx+w*(h-.5),py=yy+plume+w*(d-.5)*spread;
          const fall=ease((1.59-abs(px))*6)*ease((.89-abs(py))*8);
          if(fall>0)p.dot(px,py,zz+w*(b-.5),side>0?1:v===6?3:0,(1-f*.88)*fall,.65+.54*h);
        }
      }
    }},
    {name:'行星唱片',dreams:[
      ['唱针慢慢降落','一粒白光沿着星环滑行，从最外圈慢慢读到最里面。'],
      ['翻到另一面','圆环缓缓翻身，经过侧面时收成横贯行星的一根金线。'],
      ['薄冰的涟漪','一枚小月亮掠过环面，薄冰般的星环往外传出一道起伏。'],
      ['缺席的一节车厢','密实的土星环上出现一块缺口，两颗碎石在缺口两端并肩行驶。'],
      ['夜航灯塔','行星沉在夜色里，亮光沿两圈轨道反向巡游，偶尔隔着一条暗沟相遇。'],
      ['拧开瓶盖','三层薄环拧出不同的角度，最后重新盖回行星的赤道。'],
      ['沙漏赤道','一小撮金砂从高处落下，触及星环的瞬间散成圆弧。'],
      ['极轨短途车','竖直的极轨越过赤道，悬着一颗沿轨道上下奔跑的小卫星。'],
      ['星环生了枝丫','平整的轨道抽出三瓣浪头，浪头沿圆周依次掠过晨昏线。'],
      ['让出一片天空','行星向左滑，环上的碎冰留在原地，片刻后才追上它。']
    ],draw(p,t,v,s){
      sky(p,t,s,4);
      const a=t*tau,x=v===9?-.34*sin(PI*t):0,ox=v===9?-.29*sin(PI*t)*ease(2*t-.4):0;
      const tilt=v===1?.55*cos(PI*t):.31,spin=-.24+.083*sin(a);
      for(let i=0;i<1160;i++){
        const [u,d,b]=dust[i],lat=2*d-1,r=.416*sqrt(1-lat*lat),q=tau*u+a*.41;
        p.dot(x+r*cos(q),lat*.416,r*sin(q),sin(lat*17+q*.1)>.22?4:1,(v===4?.3:.7)*(.62+.34*sin(q)),.8+.54*b);
      }
      p.ellipse(x,0,.416,.416,0,0,.42);
      for(let i=0;i<1710;i++){
        const [u,b,h,d]=dust[i],j=i%3,r=.575+j*.219+b*.121,q=tau*u+a*(j===1?-.66:.82);
        const angle=spin+(v===5?(j-1)*.42*sin(PI*t):0);
        const wave=v===2?.11*cos(16*r-2*a):v===8?.158*sin(3*q+a):0;
        const dx=r*cos(q),dy=r*sin(q)*tilt+wave;
        const xx=dx*cos(angle)-dy*sin(angle),yy=dy*cos(angle)+dx*sin(angle);
        const missing=v===3&&cos(q-a)>.865;
        const alpha=sin(q)<0&&Math.hypot(xx+ox-x,yy)<.418?.09:1;
        const lamp=v===4?.28+.72*Math.pow(.5+.5*cos(q-a*(j===1?-1:1)),12):1;
        p.dot(ox+xx,yy,.72*r*sin(q),j===1?1:4,missing?0:alpha*lamp*(.52+.46*d),.7+.64*h);
      }
      if(v===0||v===2||v===3){
        for(let j=0;j<(v===3?2:1);j++){
          const q=v===3?a+(j?.529:-.529):a*1.42,r=v===0?1.1-.51*t:.91;
          const dx=r*cos(q),dy=r*sin(q)*tilt;
          star(p,dx*cos(spin)-dy*sin(spin),dy*cos(spin)+dx*sin(spin),.64*sin(q),.059,4,a,82);
        }
      }
      if(v===6)for(let i=0;i<250;i++){
        const [u,b,h]=dust[i],q=frac(u+1.9*t),f=clamp((q-.63)/.37);
        p.dot(.79-.54*f,.99*Math.min(q,.63)-.82+.4*f*(b-.2),.2+.41*f,4,.8-.5*f,.62+h*.58);
      }
      if(v===7){
        p.ellipse(0,0,.206,.814,.095,1,.71);
        star(p,.206*cos(a)-.076*sin(a),.814*sin(a),.42*cos(a),.057,0,a,95);
      }
    }},
    {name:'脉冲灯塔',dreams:[
      ['听见北极','蓝色恒星的两极各长出一束锥形光，一束靠近镜头，另一束渐渐远去。'],
      ['沉默的音叉','一道窄光在两极各分出两支，它们安静地颤动，又贴合在一起。'],
      ['磁场晒衣绳','成对的弧线从恒星两肩撑开，几颗亮珠沿磁力线缓缓滑回。'],
      ['把心跳送出去','光束顶端依次生出三圈薄波，沿各自的方向越走越远。'],
      ['横躺的信使','一颗横卧的脉冲星把两缕光伸向两侧，光尖像芦苇一样低头。'],
      ['极光围巾','一根长丝螺旋缠上两束光，在靠近恒星时绕得越来越密。'],
      ['两极的风铃','两列不等距的亮珠悬在星球上下，最外一颗摆动幅度最大。'],
      ['航道扫过海湾','脉冲星的轴缓缓转过半周，扫亮弧形航道上的一串微粒。'],
      ['留声机喇叭','恒星两边吹出成对的喇叭口，两端从扁圆慢慢张开。'],
      ['极点交换信件','两团光沿着倾斜的轴线对向行进，穿过星核后在另一端展开。']
    ],draw(p,t,v,s){
      const a=tau*t,rot=v===4?PI/2+.16*sin(a):v===7?PI*t:-.54+.24*sin(a);
      const cs=cos(rot),sn=sin(rot);
      const axis=(x,y,z,c,l,size)=>p.dot(x*cs-y*sn,x*sn+y*cs,z,c,l,size);
      sky(p,t,s,3);
      star(p,0,0,.02,.187+.025*sin(a*2),1,a,480);
      for(let i=0;i<1480;i++){
        const [u,b,d,h]=dust[i],f=frac(u+t),pole=i%2?1:-1,side=i%4<2?-1:1;
        const q=tau*b+a+5*f,r=(v===8?.37*f*f:.04+.105*f)*(.65+.34*h);
        const offset=v===1?side*f*.21*sin(t*PI):v===4?.15*sin(a+3*f)*f:v===5?.13*sin(a+17*f):v===6?f*.19*cos(a+pole):0;
        let y=.125+f*(v===4?1.12:.624);
        if(v===6)y=.15+.57*Math.floor(f*7)/6+.036*d;
        const x=offset+r*cos(q),z=r*sin(q)+pole*f*.26*sin(a);
        const bright=v===9?.24+.76*Math.exp(-90*(f-abs(2*t-1))**2):.43+.45*d;
        axis(x,pole*y,z,pole>0?1:3,bright,1.04-.36*f+.4*h);
      }
      for(let pole=-1;pole<=1;pole+=2)for(let j=0;j<4;j++){
        for(let i=0;i<96;i++){
          const f=i/95,q=PI*f,h=.18+.088*j;
          if(v===3||v===8){
            const d=frac(t+j*.25),r=(v===8?.25:.15)*d+.084;
            axis(cos(2*q)*r,pole*(.14+.62*d),r*sin(2*q),0,(1-d)*.86);
          }else{
            const r=h*(v===2?1.48:1);
            const glow=Math.exp(-150*(f-frac(t+j*.27))**2);
            axis(pole*r*sin(q)**2,(.15+r*sin(q))*cos(q),.18*sin(q),j===2?0:3,(v===2?.54:.28)+.38*glow,.73+.84*glow);
          }
        }
      }
      if(v===7)for(let i=0;i<300;i++){
        const q=tau*i/300,h=Math.pow(abs(sin(q-rot)),18);
        p.dot(.828*cos(q),.828*sin(q),0,0,.2+.8*h,.75+h);
      }
    }},
    {name:'双星牵引',dreams:[
      ['把光分你一半','相距很远的两颗星彼此靠拢，较大的那颗沿着狭窄的星桥送出一部分外衣。'],
      ['天鹅绒结','牵住双星的光线忽然松开，在两个重心之间挽出一枚横卧的八字结。'],
      ['擦肩的雪团','一金一蓝的星球沿着狭长的轨道相向穿行，重叠那一刻只留下一个轮廓。'],
      ['双人溜冰','两颗小星牵着手转身，沿来路各自留下一道弯弯的冰痕。'],
      ['一条会弯的桥','双星之间的细桥受潮汐拉扯弓起，几颗珍珠被弹到桥外。'],
      ['摇篮里的新星','两颗星停在两端，轻荡的星桥正中慢慢凝出一颗新的小星。'],
      ['红巨人松口气','暖星外壳蓬起，迎面的冷星被裹进一层细密的纱。'],
      ['过境的客人','一颗小石头从两颗大星之间穿过，把原本平直的光带扯出一枚凹痕。'],
      ['一束光的接力','一小团白光在两颗星之间来回传递，每到一端都会荡出一圈光晕。'],
      ['沿岸双城','双星越分越远，中间的星桥在正中断开，剩余的光落回各自的港湾。']
    ],draw(p,t,v,s){
      sky(p,t,s,1);
      const a=tau*t,q=v===2?PI*(t-.5):v===3?a:.19*sin(a),c=cos(q),d=sin(q);
      const r=v===0?1-.52*ease(t):v===3?.52:v===9?.44+.54*ease(t):.677;
      const project=(x,y,z)=>v===2?[x*d,y+x*.15*c,z+x*.78*c]:[x*c-y*d,y*c+x*d,z];
      for(let j=-1;j<=1;j+=2){
        const [x,y,z]=project(j*r,0,0),rr=v===0?.235+j*.118*(2*t-1):v===6&&j<0?.23+.32*sin(PI*t):.214;
        star(p,x,y,z,rr,j<0?4:1,a,558);
        p.ellipse(x,y,rr,rr,0,j<0?4:1,.75,z);
        if(v===8)p.ellipse(x,y,.215+.21*frac(2*t),.215+.21*frac(2*t),0,0,.66*(1-frac(2*t)),z);
      }
      for(let i=0;i<910;i++){
        const [u,b,h,e]=dust[i],f=frac(u+t*1.21),k=2*f-1,l=tau*f;
        let x=k*r,y=.066*sin(l+a),z=0;
        if(v===1){x=.99*cos(l);y=.39*sin(2*l);z=.24*sin(l);}
        if(v===3){const j=i%2?1:-1;x=j*r*cos(f*3);y=-j*r*sin(f*3);}
        if(v===4)y=-(1-k*k)*(.32+.17*sin(a))+(i%7===0?.32*sin(3*l+a):0);
        if(v===5)y=(1-k*k)*.31*cos(a);
        if(v===7)y=(1-k*k)*.34*sin(a)*Math.exp(-12*k*k);
        if(v===9)x+=Math.sign(k)*.31*(1-abs(k))*ease(2*t-.48);
        const g=v===8?Math.exp(-51*(k+cos(a))**2):v===3?1-f:.65;
        const pt=project(x,y+(b-.5)*(.091+.08*g),z+.095*(e-.5));
        p.dot(...pt,i%5===0?0:h<.5?4:1,.26+.7*g,.68+.66*h);
      }
      if(v===5)star(p,-.058*sin(2*a),.31*cos(a),.17,.114*ease(t*1.6),0,a,144,ease(t*1.6));
      if(v===7)star(p,.135*sin(a),1.52*(t-.5),.32,.092,0,a,140);
    }},
    {name:'旋臂星海',dreams:[
      ['两只星海贝壳','两条蓝色旋臂从明亮的中心卷开，边缘带着一层稀薄的紫尘。'],
      ['掉进勺子的糖','一颗伴星在漩涡外侧打转，一勺细碎的星光被它拖走。'],
      ['银河收伞','星盘正对镜头缓缓转到侧面，旋臂收成一把纤长的折伞。'],
      ['缠住门闩','核球两端伸出一根亮杠，四道旋臂依次勾住它的两端。'],
      ['潮汐长发','一侧的旋臂被看不见的引力拉长，梳出一绺长长的尾发。'],
      ['反着走的街区','内圈和外圈沿着相反的方向转动，擦出一条细白的分界。'],
      ['星城的夜车','一串密集亮点沿着最弯的旋臂出发，一路把周围的暗星点亮。'],
      ['一次侧身拥抱','两座小星系从斜对角相遇，把外侧的星尘织进同一片光里。'],
      ['漩涡中央的湖','星云从中心向外退去，空出一汪圆形的黑湖，湖岸浮起银边。'],
      ['扭动的唱盘','旋臂在远端上下起伏，像一张弯曲的唱盘，每转一圈换一次波峰。']
    ],draw(p,t,v,s){
      const a=tau*t,n=v===7?2:1,arms=[2,3,4,4,2,5,3,2,4,3][v];
      sky(p,t,s,3);
      for(let j=0;j<n;j++){
        const cx=n===1?0:(j?1:-1)*(.94-.57*ease(t)),cy=n===1?0:(j?1:-1)*.16*cos(PI*t);
        const radius=n===1?1.015:.59,flat=v===2?.1+.67*(1-ease(t)):v===9?.45:.62;
        for(let i=0;i<2230/n;i++){
          const [u,b,h,e]=dust[i],f=sqrt(u),r=radius*(v===8?.39*ease(t)+(.98-.39*ease(t))*f:f);
          const arm=i%arms,angle=tau*arm/arms;
          const q=angle+(j?-1:1)*(f*4.83+.12*(b-.5)+a*(v===5?(f>.67?.38:-.42):.35));
          let x=r*cos(q),y=r*sin(q)*flat;
          if(v===1&&arm===0){x+=.29*f*f*sin(PI*t);y+=.18*f*f*cos(a);}
          if(v===3){x=.78*x+.38*Math.sign(cos(angle+.4));y*=.91;}
          if(v===4)x+=.43*Math.max(0,x)**2*sin(PI*t);
          if(v===9)y+=.29*f*f*cos(2*q+a);
          const spread=(h-.5)*(.04+.22*e);
          const l=v===6&&arm===1?Math.exp(-154*(f-t)**2):0;
          const c=v===5&&abs(f-.67)<.019||l>.24?0:arm%2?1:3;
          p.dot(cx+x+spread,cy+y+.12*(b-.5),.49*r*sin(q)+spread,c,.4+.42*h+.18*l,.62+h*.56+l*.71);
        }
        if(v===8)p.ellipse(0,0,.396*ease(t),.246*ease(t),0,0,.83);
        else star(p,cx,cy,.02,radius*.205,1,a,318);
        if(v===1)star(p,1.185+.1*cos(a),-.45*sin(a),.2,.12,3,a,163);
        if(v===3)for(let i=0;i<328;i++)p.dot((dust[i][0]-.5)*.91,(dust[i][1]-.5)*.094,0,0,.67);
      }
    }},
    {name:'引力透镜',dreams:[
      ['一颗星的四个地址','正对镜头的星光被分成四枚亮点，沿一圈几乎看不见的圆环滑行。'],
      ['合拢的眼睛','两条对望的银弧从上下探出，逐渐围成一圈完整的光。'],
      ['夜空的放大镜','放大镜向右挪动，星光在接近镜缘时被扯成长丝，又在身后缩回去。'],
      ['借一对耳朵','圆环两侧鼓起两枚尖耳朵，一枚小光点沿耳尖跳到对面。'],
      ['回声成双','一个微小的亮源沿镜缘滑行，对面的倒影慢了半步。'],
      ['天幕被按了一下','规则的点阵向中心凹下去，最靠近圆心的经纬线弯成圆弧。'],
      ['融化的手镯','两圈同心星光向彼此倾斜，相交的地方汇起两颗亮珠。'],
      ['镜中三叶草','一滴从远处来的光被拉成长弧，圆弧绕着中心勾出三叶轮廓。'],
      ['镜片旋开','细光环沿半径剥成数层，像镜片内部的纹路向外展开。'],
      ['碎成糖粒的月环','一圈均匀的月白光在转动中聚成一串圆珠，最终留下十个会呼吸的亮点。']
    ],draw(p,t,v,s){
      const a=tau*t,cx=v===2?1.24*(t-.5):0;
      for(let i=0;i<676;i++){
        const [u,b,h]=dust[i];
        const x=v===5?(i%26-12.5)*.112:2.65*(u-.5),y=v===5?(Math.floor(i/26)-12.5)*.054:1.4*(b-.5);
        const r=Math.hypot(x-cx,y),k=1+.072*(v===5?sin(PI*t):1)/(r*r+.016);
        p.dot(cx+(x-cx)*k,y*k,-.38,1,.21+.44*h,.69+.28*b);
      }
      for(let i=0;i<1430;i++){
        const [u,b,h,e]=dust[i],q=u*tau+a*.33,side=i%2?1:-1;
        let r=.526+.049*(b-.5),l=.29+.37*h;
        if(v===0)l=.18+.82*Math.pow(abs(cos(2*q-a)),14);
        if(v===1)l=ease(6*(abs(sin(q))-.87+ease(t)));
        if(v===2)l=.23+.7*Math.pow(abs(cos(q-.41*a)),6);
        if(v===3)r+=.18*Math.pow(abs(cos(q)),9)*sin(PI*t);
        if(v===4)l=.2+.8*Math.pow(.5+.5*side*cos(q-a+(side>0?0:.33)),23);
        if(v===5)r*=.35+.65*sin(PI*t);
        if(v===6)r+=side*.16*cos(q+a);
        if(v===7)r+=.165*cos(3*q+a)*ease(t*1.45);
        if(v===8)r+=(i%5-2)*.102*sin(PI*t);
        if(v===9)l=1-ease(t*1.52)*(.94-.9*Math.pow(abs(cos(5*q-a)),9));
        p.dot(cx+r*cos(q),r*sin(q),.24*(e-.5),h>.7?0:1,l,.73+.87*l);
      }
      if(v===0||v===6||v===9){
        const n=v===0?4:v===6?2:10;
        for(let i=0;i<n;i++){
          const q=tau*i/n+(v===0?a/2:v===6?PI/2-a:a/5);
          star(p,.526*cos(q),.526*sin(q),.13,.079+.02*sin(a+i),0,a,76,v===9?ease(1.5*t):1);
        }
      }
      if(v===3)star(p,.636*cos(a),.48*sin(a),.19,.092,0,a,108);
    }},
    {name:'星云摇篮',dreams:[
      ['一只光做的蝴蝶','两片温柔的紫雾对称展开，中央露出一颗细小的新星。'],
      ['孵化的蛋壳','偏心的椭圆壳上裂开一道月白缝，里面的星团从缝隙挤出来。'],
      ['两朵相遇的云','两团缓慢盘旋的星云靠在一起，在接合处点亮几颗小恒星。'],
      ['向外吐出的气泡','小气泡从星云深处沿着弯曲的通道升高，越接近边缘越透明。'],
      ['星尘的手指','一只紫色手掌向上探出三根细长的指尖，指尖各自捧着一颗星。'],
      ['银河的棉线轴','纤长的星云在两端向内卷，腰间缠起一束细密的发光线圈。'],
      ['一朵倒开的花','星云一层层向里折，花瓣缩成一团，亮点却从花心飞向远处。'],
      ['发亮的矿脉','雾气裂成狭长的两岸，蜿蜒的青色亮脉缓缓行过谷底。'],
      ['把风装进瓶子','气体从底部扭进瓶颈，最细的一股钻出瓶口盘成小旋涡。'],
      ['薄壳上的露水','球面上分散的星尘渐渐聚成七滴露水，在各自的位置安静起伏。']
    ],draw(p,t,v,s){
      sky(p,t,s,3);
      const a=tau*t;
      for(let i=0;i<2350;i++){
        const [u,b,h,d]=dust[i],j=i%2?1:-1,l=2*b-1,q=u*tau+.36*a;
        let r=.53+.18*(h-.5)+.045*sin(q*5+a),x=r*cos(q),y=r*sin(q),z=(d-.5)*.44;
        if(v===0){x=j*(.12+.95*b)*(.61+.37*sin(PI*t));y=(.07+.56*b)*cos(q)+.092*sin(a+l*4);z+=.29*b*sin(q);}
        if(v===1){x*=1.35;y+=Math.sign(y)*.16*sin(PI*t);z*=.5;}
        if(v===2){x+=j*(.92-.83*ease(t));y*=.76;}
        if(v===3){x*=1.29;y*=.85;z+=.18*cos(q);}
        if(v===4){y=.34-.98*b+.13*h;x=(i%3-1)*(.35+.22*b)+.13*cos(q)+.17*sin(b*3+a);}
        if(v===5){x=l*1.03;y=(.13+.43*l*l)*sin(q+l*6)+.15*(d-.5);z+=.31*cos(q+l*6);}
        if(v===6){r=(.53+.21*cos(6*q))*(1-.69*ease(t));x=r*cos(q)+z*.18;y=r*sin(q)+.09*(h-.5);}
        if(v===7){x=1.17*l;y=.21*sin(l*4+a)+j*(.098+.41*h*h);}
        if(v===8){y=.72*l;x=(.37+.22*sin(l*3))*cos(q+4*l)+.18*sin(a+l*4);z+=.32*sin(q+4*l);}
        if(v===9){const f=ease(1.47*t);const theta=i%7*tau/7+a*.13;x=x*(1-f)+f*(.55*cos(theta)+.116*cos(q));y=y*(1-f)+f*(.55*sin(theta)+.116*sin(q));}
        p.dot(x,y,z,i%8===0?0:j>0?3:2,.27+.57*d,.61+.84*h);
      }
      if(v===4)for(let i=-1;i<=1;i++)star(p,i*.57+.17*sin(3+a),-.623,.12,.075,0,a,93);
      if(v===3)for(let i=0;i<7;i++){
        const f=frac(t+i/7);
        p.ellipse(.37*sin(f*5+i),.37-1.09*f,.052+.124*f,.052+.124*f,0,0,1-f);
      }
      if(v===7)for(let i=0;i<260;i++)p.dot(2.32*(i/260-.5),.21*sin((i/260-.5)*8+a),.1,2,.9);
      if(v===5)for(let i=0;i<340;i++)p.dot(.83*(i/340-.5),.22*cos(i*.148+a),.23*sin(i*.148+a),0,.78);
      if(v===8)star(p,.18*sin(a-4),-.69,0,.13,2,a,166);
      if(v===1||v===6||v===2)for(let i=0;i<7;i++){
        const q=tau*i/7+a*.11,r=v===6?.76*t:.24*ease(t);
        star(p,r*cos(q),r*sin(q),.27,.064,0,a,79,ease(t*1.42));
      }
      if(v===0||v===9)star(p,0,0,.12,.132,0,a,135);
    }},
    {name:'天球星图',dreams:[
      ['北斗盛满了夜','七颗星组成的长柄勺慢慢倾斜，把一小碗星屑倒进夜空。'],
      ['北天的折扇','五颗亮星拉成折线，褶皱里各冒出一支越来越长的扇骨。'],
      ['穿过猎户腰间','三颗亮星斜跨一座沙漏，一小群微粒沿着腰带向右远行。'],
      ['连接两岸的桥','星图从两端依次点亮，最后一段在画面正中接成拱桥。'],
      ['拴住一颗远星','一条亮线将六颗近星系在一颗远星上，整座星座像风筝一样摇摆。'],
      ['南方的十字路口','四颗亮星沿十字的四端上下伸缩，两列星光在中央交错。'],
      ['落在赤道上的琴','一架小竖琴悬在星图中央，流星轻触琴弦，波纹向两端传去。'],
      ['船帆折向北','船身由长短不一的星线拼接而成，帆尖被星风缓缓推向另一侧。'],
      ['迷路的小熊','长尾星座绕着北极星慢慢转身，最末一颗迟疑片刻才跟上。'],
      ['写给夜空的信封','四条星线拉开一个小信封，三角形的封口向上翻起，放走一颗小星星。']
    ],draw(p,t,v,s){
      const a=tau*t;
      sky(p,t,s);
      const maps=[
        [[-.99,-.37],[-.68,-.35],[-.41,-.21],[-.12,-.09],[.07,.37],[.65,.43],[.88,-.02]],
        [[-1,-.25],[-.47,.12],[0,-.4],[.48,.14],[1,-.21]],
        [[-.54,-.61],[.51,-.54],[.23,-.065],[0,0],[-.23,.065],[-.43,.52],[.64,.58]],
        Array.from({length:9},(_,i)=>[(i-4)*.277,.32-.76*sin(i*PI/8)]),
        [[-.55,.27],[-.81,.01],[-.48,-.25],[-.19,-.07],[.17,-.21],[.43,-.08],[.96,-.61]],
        [[0,-.61],[0,.67],[-.53,0],[.54,0]],
        [[-.58,-.35],[-.42,.52],[.42,.52],[.61,-.52],[.14,-.31],[-.31,-.46]],
        [[-.89,.18],[-.58,.44],[.59,.44],[.87,.18],[0,.18],[0,-.71],[.64,.08]],
        [[-.75,.2],[-.39,.17],[-.12,.31],[.07,.1],[.43,.18],[.5,.49],[.22,.59]],
        [[-.78,-.36],[.78,-.36],[.78,.36],[-.78,.36],[0,.19-.88*ease(t*1.52)]]
      ];
      const angle=v===0?-.32+.61*ease(t):v===8?a*.63:.087*sin(a);
      const list=maps[v].map(([x,y],i)=>{
        let q=angle;
        if(v===8&&i===0)q-=.35*sin(PI*t);
        if(v===1)y+=.19*(i%2?1:-1)*sin(PI*t);
        if(v===4){x+=.11*cos(a+i*.44);y+=.1*sin(a+i*.4);}
        if(v===5){x*=1+.24*sin(a);y*=1-.19*sin(a);}
        if(v===7&&i===5)x=.23*cos(a);
        return [x*cos(q)-y*sin(q),x*sin(q)+y*cos(q),.09*sin(a+i)];
      });
      let links=list.slice(1).map((_,i)=>[i,i+1]);
      if(v===0||v===8)links.push([3,6]);
      if(v===2)links.push([0,4],[2,6]);
      if(v===5)links=[[0,1],[2,3]];
      if(v===6)links.push([0,5]);
      if(v===7)links.push([0,4],[4,6]);
      if(v===9)links=[[0,1],[1,2],[2,3],[3,0],[0,4],[1,4],[2,3]];
      const path=(x,y,u,w,alpha)=>p.line(x,y,u,w,1,alpha,0);
      links.forEach(([i,j],k)=>{
        const [x,y]=list[i],[u,w]=list[j];
        const weight=v===3?ease(6*t-Math.min(k,7-k)):1;
        path(x,y,u,w,.68*weight);
      });
      list.forEach(([x,y,z],i)=>star(p,x,y,z,.075+.022*sin(a+i),4,a,136));
      if(v===1)for(const [x,y] of list)path(x,y,0,.55,.37+ease(t)*.35);
      if(v===6)for(let i=0;i<8;i++){
        const x=i*.112-.394;
        p.curve(x,-.38,x+.11*sin(2*a+i),-.14,x,.23,x,.48,4,.64);
      }
      if(v===0||v===2||v===5)for(let i=0;i<300;i++){
        const [u,h,d]=dust[i],f=frac(u+t);
        const x=v===0?.36+.72*f+(h-.5)*.3:v===5&&i%2?0:f-.5;
        const y=v===0?.17+.58*f*f:v===5?(i%2?f-.5:0):-.29*x;
        p.dot(x+.035*(h-.5),y+.056*(d-.5),.15,0,.7*sin(PI*f));
      }
      if(v===8)star(p,0,0,0,.127,0,a,160);
      if(v===9)star(p,.4*ease(t),.11-.88*ease(t),.1,.066,4,a,97);
    }},
    {name:'暗心光盘',dreams:[
      ['光绕过黑夜','一条金色薄盘从黑暗圆心的背面拱起，在另一侧落回水平线。'],
      ['穿针引线','细金线沿着吸积盘旋进圆心，最后一截在边缘停了一会儿。'],
      ['折叠余晖','远侧盘面弯成一张不断收窄的弓，近侧盘面仍然平静。'],
      ['最慢的旅人','一小团白光沿着内缘绕行，每绕过黑暗的一侧就被拉得更长。'],
      ['双层日冕','黑暗圆心外生出两道明亮的光边，间距随吸积盘的起伏而收放。'],
      ['夜空举起两根丝线','一对细长的蓝色喷流从黑暗的上下两端缓慢扬起，尖端向两边轻弯。'],
      ['坠向天边的雨','远处的星点向内落去，在接近黑暗圆盘时忽然改道，滑向远方。'],
      ['向左歪的帽檐','黑暗圆心稳稳地留在原地，吸积盘先后向左右倾斜，露出明暗不同的两面。'],
      ['丢失一角的星河','吸积盘外圈出现一道豁口，豁口内侧卷起金色的细丝，逐渐补回缺失的一角。'],
      ['从夜里醒来','黑暗中心一点点收缩，长盘变成暖色的同心光圈，最里面藏着一粒白光。']
    ],draw(p,t,v,s){
      const a=tau*t,r=v===9?.34-.27*ease(t):.335,rot=v===7?.43*cos(a):-.126;
      const cs=cos(rot),sn=sin(rot);
      sky(p,t,s,4);
      for(let i=0;i<2210;i++){
        const [u,b,d,h]=dust[i],q=u*tau+a*(1.28-b*.69),radius=r+.061+.86*b;
        let x=radius*cos(q),y=radius*sin(q)*.214;
        if(v===9)y+=.37*radius*sin(q)*ease(t);
        const bend=Math.sqrt(Math.max(0,1-(x/(r+.128))**2));
        if(y<0)y-=.335*bend*(v===2?.75+.22*sin(a):1);
        y+=.069*(h-.5);
        const edge=ease((Math.hypot(x,y)-r)*70);
        const gap=v===8&&cos(q-a)>.79&&b>.36+.65*ease(t)?0:1;
        const intensity=clamp(.82-.47*b+.17*cos(q)+.16*d);
        p.dot(cs*x-sn*y,sn*x+cs*y,.6*sin(q),d>.82?0:4,intensity*edge*gap,.78+.59*d);
      }
      p.ellipse(0,0,r+.006,r+.006,0,0,.82);
      if(v===4){
        const h=r+.074+.043*cos(a);
        p.ellipse(0,0,h,h,0,4,.87);
      }
      if(v===1||v===3||v===6||v===8){
        for(let i=0;i<460;i++){
          const [u,b,h]=dust[i],f=frac(u+t*.92);
          const q=v===1?f*17+a:v===3?a*1.43-u*(.5+3*t):v===8?a+(b-.5)*1.33:tau*b+.91*f;
          const k=r+.04+(v===1?.48*(1-f):v===3?.045*h:v===8?.54*u:.42*abs(2*f-1));
          p.dot(k*cos(q),k*sin(q)*(v===8?.33:1),.07,0,v===3?1-u:.64,.73+.45*b);
        }
      }
      if(v===5)for(let i=0;i<485;i++){
        const [u,b,h]=dust[i],f=frac(u+t*1.62),pole=i%2?1:-1;
        p.dot(pole*(.12*f+.06*sin(a+f*4))+.11*f*(h-.5),pole*(r+.52*f),.22*b,1,1-.82*f,.63+.79*b);
      }
      if(v===9)star(p,0,0,.31,.116,0,a,145,ease(2*t-.91));
    }}
  ];
  return {key:'space',name:'星海的背面',chapters};
});
