/* A silent score. Each chapter uses the same material points throughout
   a phrase, including its echoes and the decay after a pluck or a strike. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {sin,cos,PI,abs,exp,sqrt,pow}=Math, tau=PI*2;
  const wrap=x=>x-Math.floor(x);
  const pulse=x=>pow(.5+.5*cos(tau*x),8);
  const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
  const gauss=x=>exp(-x*x);
  function bead(p,x,y,z,color,r=.031,a=1){
    for(let i=0;i<16;i++){
      const h=i/8-1, u=i*2.4, d=r*sqrt(1-h*h);
      p.dot(x+d*cos(u),y+h*r,z+d*sin(u),i%6?color:0,a,1.24);
    }
  }
  // Excitation is separate from the instrument so that the decay is visible
  // in the string, key travel or air column even after the crest has left.
  function voice(x,t,v){
    const a=t*tau;
    switch(v){
      case 0:return gauss((x-.5+.52*cos(a))/.096);
      case 1:return gauss((abs(x-.5)-.25-.25*cos(1.5*a))/.063);
      case 2:return pulse(t*3+2*x);
      case 3:return pulse(t*4-x*.5)*(.52+.48*cos(8*PI*x));
      case 4:return gauss((x-.5-.43*sin(2*a))/.11);
      case 5:return pulse(t*3-3*x)*(.5+.5*cos(a*.5));
      case 6:return Math.max(gauss((x-.21-.13*cos(a))/.08),gauss((x-.74-.14*sin(2*a))/.08));
      case 7:return pulse(t*3+.5*sin(PI*x));
      case 8:return gauss((x-.5)/(.024+.31*pulse(t*2)))*(.67+.33*sin(a*6));
      default:return pulse(2*t+2*x*x)*ease((1-t)*3);
    }
  }
  const chapters=[
    {name:'月弦竖琴',dreams:[
      ['一指渡弦','一颗金珠擦过弦列，弦上的亮点把振动一站站送向琴脚。'],
      ['双手合拢','两只看不见的手从琴框两边向中间拨弦，碰头后沿原路分开。'],
      ['逆流的琶音','两列波峰逆着弦长的次序追逐，轮流托起散开的光屑。'],
      ['隔弦听雨','五簇雨点分落在相隔很远的琴弦上，合奏时中间还留着几条安静的细线。'],
      ['摇篮谣的弧度','琴弦之间有一枚来回摆荡的月牙，每次折返都把弦轻轻拉弯。'],
      ['远去的三重奏','三道细浪从短弦滑向长弦，越靠近终场，弦身的颤动越难察觉。'],
      ['左右声道','两粒星子各自在低音区和高音区里踱步，偶尔隔着琴腹相望。'],
      ['拱门里的回声','高音和低音从两端照亮弧形琴颈，拱顶比两侧迟半拍明亮。'],
      ['独奏者的影子','最中间一根弦先颤起来，两次呼吸间，邻弦接过它的泛音。'],
      ['余音落座','共鸣沿着弦脚越走越慢，最后所有金色的碎音都贴回琴架。']
    ],draw(p,t,v,s){
      const T=t*tau, x0=-.61, y0=-.64;
      for(let j=0;j<5;j++){
        const d=.018*j;
        p.curve(x0-d,y0,-.91-d,-.89,.11,-.44,.62,-.58+d,j?1:0,.81,d);
        p.curve(x0-d,y0,-.65-d,-.32,-.59-d,.34,-.52-d,.69,1,.83,d);
        p.line(-.52-d,.69,.62,-.58+d,j?1:0,.9,d);
      }
      p.ellipse(-.52,.71,.25,.05,0,1,.8);
      for(let i=0;i<23;i++){
        const x=i/22, a=-.57+1.12*x;
        const h=-.701+.26*x*x-.115*x, b=.65-1.238*x;
        const f=voice(x,t,v), phase=s*tau+x*5+T*(5+3*x);
        for(let j=0;j<42;j++){
          const q=j/41, bend=.037*f*sin(phase)*sin(q*PI);
          p.dot(a+bend,h+(b-h)*q,.06+f*.11*sin(q*PI),f>.55?4:1,.47+.52*f,.85+.42*f);
        }
        const k=.52+.43*sin(phase*.29);
        bead(p,a+.022*f*sin(phase),h+(b-h)*k,.15,4,.009+.029*f,.24+.76*f);
        for(let j=0;j<6;j++){
          const u=wrap(t*1.1+j/6+i*.61);
          p.dot(a+u*(v===4?.6*sin(PI*u):.32*cos(i))-.12*u,h+(b-h)*k-u*.19,.14+u*.45,4,f*sin(PI*u),1.27);
        }
      }
    }},
    {name:'悬空琴键',dreams:[
      ['雪阶试音','一道暖光逐级踩下白色琴键，走到尽头，又踏着升起的雪阶回来。'],
      ['两岸架桥','两端的琴键同时升起，桥在中央接通的一刻，一条光线从桥底游过。'],
      ['错层楼梯','两组阶梯逆向移动，黑键像半空里的短跳板，接住落下的星子。'],
      ['和弦的柱廊','相隔数键的光柱一齐升起，旋即落回琴面，留下一排错落的拱门。'],
      ['换手过河','一小群微光在琴上来回小跑，琴键跟着抬起，黑色的间隙在身后合拢。'],
      ['停在半空的雪','三片低矮的波纹从键盘深处浮上来，最后一片快要站起来时又融化了。'],
      ['隔八度的问候','键盘左右两处分别亮起一小片光，左边慢慢晃动，右边急着答话。'],
      ['琴板折扇','琴键围着中间的铰链向两边舒展，错开的高音沿扇面走过。'],
      ['中央的白昼','中央一键升成一座白塔，周围的短塔追随它的明暗慢慢长高。'],
      ['末班列车的灯','车窗似的亮键沿键盘依次熄灭，最后一抹灯光停在远端。']
    ],draw(p,t,v,s){
      const T=t*tau;
      for(let i=0;i<21;i++){
        const u=i/20, g=voice(u,t,v);
        const fan=v===7?.32*sin(PI*t):.06;
        const x=(u-.5)*2.48, y=.35+.06*cos(T+s*3+3*u)-g*(v===8?.47:.23)+fan*x*x*.28;
        const z=.36, top=x*(1-fan), h=y-.5;
        for(const k of [-1,1]){
          p.line(x+k*.054,y,top+k*.05,h,1,.59,z*.3);
          p.line(x+k*.054,y,x+k*.054,y+.12,1,.86,z);
        }
        p.line(x-.054,y+.12,x+.054,y+.12,0,.8,z);
        p.line(x-.054,y,x+.054,y,0,.9,z);
        for(let j=0;j<24;j++){
          const a=j/24;
          p.dot(x+(top-x)*a+.033*sin(j*1.78),y-.5*a,z-.67*a,4,g*.88,1.28);
        }
        if(i%7!==2&&i%7!==6){
          for(let j=0;j<2;j++)p.line(x*.94+.044+j*.023,h+.24,top+.044+j*.023,h-.055,3,.84,.2);
        }
        for(let j=0;j<11;j++){
          const a=wrap(t*1.39+j/11+i*.38);
          p.dot(x+.025*cos(4*a+i),y-.74*g*a,.18+.33*a,4,g*(1-a),1.47);
        }
      }
    }},
    {name:'水面鼓',dreams:[
      ['雨点排练','水鼓中央有一颗水滴反复弹起，环形波纹赶在它落下前抵达鼓沿。'],
      ['双生落锤','两个鼓槌从空中交替垂落，水面留下两套尚未走完的圆。'],
      ['绕场一周','打击点沿鼓面兜了一圈，一道水平的光环跟在它身后。'],
      ['扑通的间隙','鼓点成对出现，一大一小，成双的波峰之间留着漫长的静水。'],
      ['侧耳的水滴','一列细小的水滴偏向鼓的左边，鼓面把它们一颗颗弹到右边。'],
      ['长音变短','鼓槌起初在水面上方停留许久，随后敲击的间隔越来越短。'],
      ['鼓心的小山','水鼓中心慢慢隆起一座光山，山顶散成十几粒向外溅去的水珠。'],
      ['鼓沿跑马','鼓槌在外缘连敲，鼓边的一圈铆钉依次亮起，像一圈起跑的马。'],
      ['候鸟落水','三颗水点同时下降，水面接住它们，溅起的粒子却排成了尖角。'],
      ['停鼓之后','鼓面最后一次高高跃起，水纹随后越来越平，最外圈还留有余震。']
    ],draw(p,t,v,s){
      const T=t*tau, beats=v===5?1.2*t+5*t*t:(v===3?3:4)*t;
      const gain=v===9?1-ease((t-.51)*2.3):1;
      const n=v===1?2:v===8?3:1;
      const angle=(v===2?T:v===7?T*2:0)+s*PI;
      const radius=v===2?.53:v===7?.83:0;
      const ox=radius*cos(angle)+(v===4?.48*sin(T):0), oz=radius*sin(angle);
      for(const i of [0,2,5])p.ellipse(0,.16+.054*i,1,.302,0,i===0?0:1,i===0||i===5?.9:.31,-.1);
      for(let i=0;i<24;i++){
        const a=tau*i/24, x=cos(a),y=.16+.302*sin(a);
        p.line(x,y,x,y+.27,1,.52,.65*sin(a));
        bead(p,x,y,.65*sin(a),4,.018+.012*pulse((a-angle)/tau),v===7?.4+.6*pulse((a-angle)/tau):.65);
      }
      for(let i=0;i<14;i++){
        const r=(i+1)/15;
        for(let j=0;j<90;j++){
          const a=tau*j/90,x=r*cos(a),z=r*sin(a);
          let f=0;
          for(let k=0;k<n;k++){
            const d=Math.hypot(x-ox-(k-(n-1)*.5)*.56,z-oz);
            f+=cos(tau*(beats-1.65*d+k*(v===1?.5:0)))*exp(-d);
          }
          if(v===3)f+=.57*cos(tau*(beats-1.65*r-.22))*pulse(beats-.22);
          if(v===6)f+=3*gauss(r*4)*pulse(beats);
          p.dot(x,.16+.302*z-.093*f*gain,z*.65,r<.24?0:1,.49+.41*Math.min(1,abs(f)/(n+1)),1.12);
        }
      }
      for(let k=0;k<n;k++){
        const x=ox+(k-(n-1)*.5)*.56, y=.16+oz*.3;
        const q=wrap(beats+k*(v===1?.5:0)), rise=sin(PI*q);
        const py=y-.073-gain*.57*rise;
        bead(p,x,py,.2,4,.071);
        if(v===1||v===7)p.line(x,py,x+.24,py-.16,4,.85,.21);
        for(let j=0;j<108;j++){
          const a=j*2.4, u=wrap(q+j*.0009);
          const d=u*(.18+.18*sin(a*3));
          p.dot(x+d*cos(a),y-(.24+.21*cos(5*a))*4*u*(1-u)+d*.23*sin(a),oz*.48+d*sin(a),0,gain*(1-u),1.21);
        }
      }
    }},
    {name:'黑胶唱片',dreams:[
      ['针尖的月光','银针贴着旋转的唱沟滑向中心，一枚小小的月亮从针尖滚落。'],
      ['跳针的记忆','唱针刚刚走进内圈又退了回去，几粒光一遍遍重走同一条路。'],
      ['倒放海潮','唱盘慢慢刹住，反过来转动，走出唱盘的潮水又回到沟槽里。'],
      ['褶皱的声音','盘面柔软得像一圈丝绸，旋转时细小的褶皱从一侧游向另一侧。'],
      ['两首歌相遇','明暗两条唱沟朝相反的方向滑动，共同的亮点在外沿一闪而过。'],
      ['真空留白','唱片里缺了一小瓣，缺口经过针下时，星尘也暂时停了下来。'],
      ['唱盘上的清晨','盘芯渐渐升起一个小太阳，阳光像唱沟一样在外面转圈。'],
      ['低音把盘抬起','一记低音把所有唱沟托离底板，各圈先后落回原位。'],
      ['一圈又一圈','银针留在固定的位置，里面的唱沟却一圈圈涨大，越过针尖。'],
      ['无尽尾槽','唱针在最里圈轻轻徘徊，外面的光屑逐渐卷回温暖的盘芯。']
    ],draw(p,t,v,s){
      const T=tau*t, spin=v===2?3*sin(T):T*1.9;
      const R=v===1?.67+.17*sin(3*T):v===8?.73:v===9?.32+.03*sin(4*T):.9-.57*t;
      const cx=-.13;
      for(let i=0;i<22;i++){
        const r=.245+.036*(v===8?wrap(i/22-.7*t)*22:i);
        for(let j=0;j<100;j++){
          const a=tau*(j/100+s)+spin*(v===4&&i%2?-1:1);
          const lift=v===7?.23*pulse(2*t-i*.026):0;
          const y=.08+.59*r*sin(a)+(v===3?.057*r*sin(5*a+T):0)-lift;
          const gap=v===5&&j<16?.06:1, shine=.45+.4*cos(a*2+spin+i*.07);
          p.dot(cx+r*cos(a),y,.68*r*sin(a),i%6?1:0,gap*(.33+.58*shine),.94);
        }
      }
      for(let i=0;i<7;i++)p.ellipse(cx,.08-(v===6?.29*sin(t*PI):0),.055+.026*i,.03+.015*i,0,4,.88,.23);
      p.ellipse(1.03,-.58,.12,.105,0,0,.9,.45);
      for(let j=0;j<4;j++)p.line(1.04+j*.012,-.58,cx+R+j*.012,.08,0,.76,.5);
      bead(p,cx+R,.08,.6,4,.048);
      for(let j=0;j<180;j++){
        const u=j/180, a=spin+u*4;
        const d=v===9?R*(1-u):R+u*.21;
        p.dot(cx+d*cos(a),.08+.59*d*sin(a)-u*.15,.5*d*sin(a)+.22,4,(1-u)*.95,1.3);
      }
    }},
    {name:'丝带独舞',dreams:[
      ['身后长出翅膀','一根光带展开两瓣宽阔的翅膀，交叉处缓慢翻向背面。'],
      ['手腕里的涡流','舞者把飘带绕成一只锥形的螺，螺尖探向观众，带尾留在远处。'],
      ['剪开一朵花','带尖从花心穿进穿出，带尾还没来得及合拢，下一片花瓣已经绽开。'],
      ['跳过自己的影子','一条丝带掠过地面，倒影紧随其后，却在半途越过了它。'],
      ['向上的楼梯','横着的光带扭成向上盘升的阶梯，最后一级卷成一个小圈。'],
      ['一笔写成的结','丝带从自己的身下穿过三次，结的正反面像两种不同的绸缎。'],
      ['横渡光瀑','一阵风把丝带吹成连续的瀑布，边缘的细线一会儿分离，一会儿贴合。'],
      ['牵手转身','两条丝带从相反的方向向里绕，握住彼此的末端再一同旋转。'],
      ['沙漏的腰','绸带勒出狭窄的腰身，从上方滑下的微光在细腰处交换前后。'],
      ['散场的圆舞','光带从最宽的一圈往里收，最后一段舞步只绕着一颗亮点。']
    ],draw(p,t,v,s){
      const T=t*tau, count=v===3||v===7?2:1;
      for(let k=0;k<count;k++)for(let i=0;i<238;i++){
        const u=i/237,a=tau*(u+1.28*t+s), r=.18+.7*u;
        let x,y,z;
        switch(v){
          case 0:x=1.14*cos(a);y=.48*sin(2*a);z=.49*sin(a);break;
          case 1:x=1.36*r*cos(3*a);y=.8*r*sin(3*a);z=.6-1.2*u;break;
          case 2:x=.93*cos(5*a+T)*sin(a);y=.69*cos(5*a+T)*cos(a);z=.41*sin(5*a);break;
          case 3:x=1.16*cos(a);y=(k?1:-1)*(.29+.32*sin(3*a+T+k*.81));z=.28*sin(a);break;
          case 4:x=.72*cos(a*3);y=.68-1.36*u;z=.46*sin(a*3);break;
          case 5:x=.37*(cos(a)+2*cos(2*a));y=.245*(sin(a)-2*sin(2*a));z=.5*sin(3*a);break;
          case 6:x=2.5*u-1.25;y=.49*sin(4*a)*cos(3*u-T);z=.48*cos(a*4);break;
          case 7:x=(k?1:-1)*(.55+.52*cos(2*a));y=.49*sin(2*a+k*sin(T));z=.4*cos(a);break;
          case 8:x=(.08+.88*abs(2*u-1))*cos(4*a);y=1.36*u-.68;z=.49*sin(4*a);break;
          default:x=(1-.7*t)*1.2*r*cos(2*a);y=(1-.7*t)*.77*r*sin(2*a);z=.55*cos(a);
        }
        const q=2*a+u*5+T;
        for(let j=0;j<8;j++){
          const w=(j-3.5)*.026;
          p.dot(x+w*cos(q),y+w*sin(q),z+w*cos(a),j===0?0:(k||j===7?3:2),.36+.61*u,1.1);
        }
        if(i===237)bead(p,x,y,z,0,.035);
      }
    }},
    {name:'无声合唱',dreams:[
      ['微光的呼吸','十几道细线一起吸气，在中央撑开空间，呼气时慢慢贴合。'],
      ['越山的歌声','一团波浪从左走到右，远处的细线比近处迟了一点才起伏。'],
      ['吟游的双子','两个音团从两边相向走来，叠在一起的瞬间，向后分出两束回声。'],
      ['停泊的音节','波峰走到某处就停下不动，附近的细线沿着几个固定的支点上下翻转。'],
      ['蓝调下潜','声音逐渐往低处沉，间隙一格格拉长，细密的高音落进宽阔的低音里。'],
      ['一根线唱两声','两条相近的旋律擦肩而过，一会儿互相抚平，一会儿合成一道宽浪。'],
      ['对岸的答复','左边的光带唱一句，右边等它低下来才回答，中央的细线替双方保留余韵。'],
      ['鲸歌的褶边','悠长的起伏外面镶上一圈细小的波纹，远看像一片卷曲的海水。'],
      ['四重呼吸','四组歌声各自探出一枚缓缓转动的波峰，远近错开，先后落下。'],
      ['和声归零','不同音高沿着自己的轨道滑行，最终调成同一根极细的发光直线。']
    ],draw(p,t,v,s){
      const T=tau*t;
      for(let j=0;j<18;j++)for(let i=0;i<164;i++){
        const x=i/163*2-1,d=j/17-.5, a=tau*(x*1.37-1.9*t+s+d*.43),f=1-x*x;
        let h;
        switch(v){
          case 0:h=sin(a)*(.64-.33*cos(2*T));break;
          case 1:h=sin(a)*gauss((x-.83*sin(T)+d*.33)*2.4);break;
          case 2:h=sin(a)*.83*gauss((abs(x)-.73*abs(cos(T)))*3);break;
          case 3:h=sin(3*PI*(x+1))*cos(T*2+d);break;
          case 4:h=sin((5-4*t)*PI*x-2*T+d*2)*.68+.57*t-.22;break;
          case 5:h=.49*(sin(a)+sin(1.32*a+.9*T));break;
          case 6:h=sin(a)*(x<0?.52+.45*sin(2*T):.52-.45*sin(2*T));break;
          case 7:h=.76*sin(a*.55)+.14*cos(5*a+d);break;
          case 8:h=sin(4*PI*x-T)*cos(T*2+Math.floor(4*i/164)*1.57+d);break;
          default:h=sin(a*(1+d*(1-t)))*(1-ease((t-.47)*2));
        }
        const bend=v===9?1-ease((t-.47)*2):1;
        p.dot(x*1.4,sqrt(Math.max(f,0))*(.55*h+.28*d*bend),d*1.24,j%8===0?0:j<10?2:1,.45+.47*pow(cos(a),4),1.11);
      }
    }},
    {name:'檐下风铃',dreams:[
      ['第一阵穿堂风','一阵风从最矮的铃管经过，到了最后一根，第一根还没完全停下。'],
      ['敲门的小风','风从两侧钻进来，铃管向中间靠拢，轻触一下又各自荡开。'],
      ['三道风痕','回旋的风在铃架下分了三路，发亮的管口拖着细细的风痕。'],
      ['檐下和弦','相隔两根的铃管一起摆动，没被碰到的铜管只映出邻居的微光。'],
      ['来回的信使','光点一路穿过铜管下的空隙，在两端折返，铜管依次探出头。'],
      ['渐远的檐角','一串清脆的细亮从左传到右，长长的挂线渐渐垂直下来。'],
      ['不同的风向','两团风停在铃架的不同位置，挑起一高一低两组小小的波浪。'],
      ['倒挂的花冠','一圈风铃沿弧形向上拱起，散开的铃舌在下面开成一朵倒垂的花。'],
      ['只碰中央一根','中间一根摆得最远，身旁的铃管被它的回摆依次带动。'],
      ['把晚风收好','铃管的摆动由快转缓，飘散的光点像细线上的露珠一样凝住。']
    ],draw(p,t,v,s){
      const T=tau*t;
      for(let j=0;j<3;j++)p.line(-1.17,-.65+.015*j,1.17,-.65+.015*j,j?1:0,.88);
      p.line(-.92,-.66,0,-.85,1,.81);
      p.line(.92,-.66,0,-.85,1,.81);
      for(let i=0;i<13;i++){
        const u=i/12, x=(u-.5)*2.09, g=voice(u,t,v);
        const r=.69+.58*(v===7?abs(2*u-1):u);
        const angle=(.041+.14*g)*sin(T*(3.5+.54*(1-u))+s+u*2);
        const ax=sin(angle),ay=cos(angle),bx=x+ax*r,by=-.61+ay*r;
        p.line(x,-.61,x+ax*.25,-.61+ay*.25,0,.6);
        for(let j=-2;j<=2;j+=2){
          const d=.021*j;
          p.line(x+ax*.25+d,-.61+ay*.25,bx+d,by,j===-2?0:1,j===-2?.95:.47+g*.48,d*4);
        }
        p.ellipse(bx,by,.046,.018,-angle,4,.9,.1);
        p.line(bx,by,bx-ax*.17,by+.11,4,.83,.06);
        bead(p,bx-ax*.17,by+.11,.12,4,.023+.018*g);
        for(let j=0;j<18;j++){
          const a=j/18;
          p.dot(bx+a*.17*sin(i+T),by+.09*a+.039*sin(i+T+3*a),a*.32,4,(1-a)*g,1.39);
        }
      }
    }},
    {name:'铜管的梦',dreams:[
      ['第一口气','一缕细光从吹嘴钻进去，在喇叭口撑开一道饱满的金环。'],
      ['纸杯传声','两只光圈一大一小向外滚去，细小的那只钻过大的，越跑越远。'],
      ['向高处吹','喇叭向空中送出一串缓慢爬升的泡泡，最高的一只渐渐化开。'],
      ['软木塞的弹跳','一枚金色的圆点堵在管口，每逢和弦汇合便被弹开一段距离。'],
      ['吹一个弯','气流出了管口就拐一个弯，圆环像排练过一样挨个低头。'],
      ['消散的长号','外滑管越伸越长，喇叭口的光圈却越来越小。'],
      ['双声部的岔路','本来重合的两缕气息分开了，一缕向上，一缕向下，在空中对称地散开。'],
      ['风吹开花','被吹出的光环生出六瓣，薄薄的边沿像花瓣一样卷了起来。'],
      ['一拍三吐','三个极近的金环一起出门，在远处慢慢拉开彼此的距离。'],
      ['最后一次换气','光圈逆流退回喇叭深处，经过按键，像一口深长的吸气。']
    ],draw(p,t,v,s){
      const T=tau*t, ext=v===5?.31*sin(PI*t):0;
      for(let i=0;i<=21;i++){
        const u=i/21,r=.062+.35*pow(u,4);
        p.ellipse(-.61+u,r*.05-.13,r*.32,r,0,i===21?0:4,.54+.42*u,.15*u);
      }
      for(let k=0;k<5;k++){
        const b=k*.018;
        p.line(-1.17,-.13+b,.01,-.13+b,4,.79);
        p.curve(-.82,-.11+b,-1.14-ext,.02,-1.12-ext,.44,-.78,.44-b,4,.82);
        p.curve(-.78,.44-b,.33,.44-b,.29,.01,-.5,-.01+b,k?4:0,.8);
      }
      p.ellipse(-1.18,-.09,.044,.13,0,4);
      for(let i=0;i<3;i++){
        const x=-.74+i*.16,y=-.39+.09*voice(i/2,t,v);
        for(let j=0;j<3;j++)p.line(x+.02*j,y,x+.02*j,.31,0,.76,.3);
        p.ellipse(x+.02,y,.06,.018,0,4,.91,.39);
      }
      for(let i=0;i<6;i++){
        const u=wrap((v===9?-1:1)*t*1.65+i/6+s),r=.19+(v===5?-.095:.19)*u+(v===1?.082*(i%2):0);
        const x=.46+u*(v===8?.67+.08*(i%3):.91);
        const y=-.12+(v===2?-.31*u:v===4?.41*u*u:v===6?.32*u*(i%2?1:-1):0);
        for(let j=0;j<95;j++){
          const a=tau*j/95, d=r*(v===7?1+.2*cos(6*a+T):1);
          p.dot(x+.38*d*cos(a),y+d*sin(a),.45*cos(a),i%2?1:4,.84*sin(u*PI),1.28);
        }
      }
      if(v===3)bead(p,.48+.69*pulse(3*t),-.1,.43,4,.14);
    }},
    {name:'足尖剧场',dreams:[
      ['旋转的雪裙','舞者立在一只脚尖上，光裙随着转身撑成圆盘，又落回膝间。'],
      ['月下大跳','舞者从舞台一端跃向另一端，在最高处把两条腿舒展成一弯新月。'],
      ['倒影独舞','舞者向前探身，地面的光圈拉长，悄悄接住她低垂的手。'],
      ['隔空牵手','两位舞者从左右靠近，在快要牵上手时一同向外转身。'],
      ['扶风的手臂','双臂跟着一道看不见的微风上下浮动，裙边慢半拍才被吹起。'],
      ['回旋的小步','几次很小的旋转把舞者送过半个舞台，落脚处留下一串发光的圆。'],
      ['弯腰谢幕','双手先敞开，舞者随后俯身，裙摆像合起的花伞包住膝盖。'],
      ['交错的舞鞋','两个身影一前一后滑过舞台，重合的一刻，两圈裙摆恰好拼成一轮光。'],
      ['低处拾星','舞者屈膝在脚边捧起一小点星光，再把它送向头顶。'],
      ['最后一个定格','不断旋转的裙摆渐渐垂下，舞者伸开双臂，在最平衡的一瞬安静下来。']
    ],draw(p,t,v,s){
      const T=tau*t,n=v===3||v===7?2:1;
      for(let k=0;k<n;k++){
        const dir=k?-1:1;
        const leap=v===1?sin(PI*t):v===5?.27*abs(sin(3*T)):0;
        const bow=v===2?.67*sin(PI*t):v===6?1.12*pulse(t-.5):v===8?.71*pulse(t-.42):0;
        const x=v===3?dir*(.91-.39*sin(PI*t)):v===7?dir*.92*cos(T):v===1||v===5?1.76*t-.88:0;
        const y=.15-.26*leap+.12*bow, z=n===2?.25*dir:0;
        const spin=(v===9?1-(1-t)*(1-t):t)*tau*2+s;
        const width=(v===9?.58-.42*t:.33+.12*sin(2*T)+.08*leap)*(1-.28*bow);
        const sx=x+.38*sin(bow),sy=y-.38*cos(bow);
        p.ellipse(x,.748,.39+.29*bow,.071,0,1,.47,z-.3);
        for(let j=-3;j<=3;j++)p.line(x+j*.012,y,sx+j*.019,sy,0,.7,z);
        for(let j=1;j<7;j++)p.ellipse(sx+.093*sin(bow),sy-.104*cos(bow),j*.014,j*.016,-bow,0,.79,z);
        for(const side of [-1,1]){
          const az=side*(v===4?.76*sin(2*T+side):v===8?.93*cos(T):.31*sin(T)+.19);
          const hx=sx+side*.46*cos(az)*(.8+.2*cos(spin)), hy=sy+.45*sin(az*side)+bow*.14;
          p.curve(sx,sy,sx+side*.17,sy-.08,sx+side*.29,hy+.08,hx,hy,k?3:1,1,z);
          bead(p,hx,hy,z+.16,4,.029);
          const toeX=x+side*(.055+.54*leap+(side===1?.16*abs(sin(T)):0));
          const toeY=y+.59-.4*leap-.12*bow-(side===1?.2*abs(sin(T)):0);
          for(let j=0;j<3;j++)p.line(x+.018*j,y,toeX+.014*j,toeY,0,.77,z);
          bead(p,toeX,toeY,z,4,.026);
        }
        for(let i=0;i<110;i++){
          const a=tau*i/110+spin;
          for(let j=0;j<9;j++){
            const u=j/8,d=.049+width*pow(u,1.7);
            p.dot(x+d*cos(a),y-.064+u*(.29+.057*sin(7*a-spin)+.091*sin(a)),z+d*sin(a),j===8?4:k?3:1,.41+.54*u,1.1);
          }
        }
        if(v===5)for(let j=0;j<6;j++)p.ellipse(j*.293-.88,.75,.13,.034,0,4,ease((t-j/6)*6)*.74);
      }
    }},
    {name:'共振沙盘',dreams:[
      ['方寸星野','沙粒奔向两列驻波相交的地方，在一块悬浮的方板上排成田野。'],
      ['一朵声音的花','六个明亮的花瓣一同振开，一串细沙贴着花缘反复往返。'],
      ['鱼鳞和弦','两片大小不同的涟漪在沙盘上重叠，交界处生出细密的鱼鳞纹。'],
      ['回音迷宫','横直的沙纹慢慢弯曲，在中央汇成一座不断改换通道的迷宫。'],
      ['琴弦上的眼睛','两股振动相遇，细沙沿着一个眼形的轮廓聚拢，中心的瞳孔随之打开。'],
      ['钻石的背面','四道折线从方盘的对角生长，接通的一刹那，一颗钻石翻到背面。'],
      ['震落的星座','稳定的亮点忽然沿曲线散开，像是有人轻轻敲了敲装星星的玻璃盘。'],
      ['向心的沙洲','波浪把细沙搬到一层层同心的岸边，最小的一层围出一个安静的空洞。'],
      ['潮水织布','横竖两组沙纹交替浮起，发亮的经线从暗下去的纬线底下穿过。'],
      ['静默的指纹','两条螺旋在沙中留下密密的脊纹，中心慢慢松开，化成一圈柔光。']
    ],draw(p,t,v,s){
      const T=tau*t;
      const angle=.2*sin(T+s), tilt=.68+.09*cos(T);
      for(let j=0;j<47;j++)for(let i=0;i<57;i++){
        let x=i/28-1,y=j/23-1;
        const r=Math.hypot(x,y),a=Math.atan2(y,x);
        if((v===1||v===4||v===7||v===9)&&r>1)continue;
        let f;
        switch(v){
          case 0:f=cos(3*PI*x)*cos(2*PI*y)-cos(2*PI*x)*cos(3*PI*y)*sin(T);break;
          case 1:f=sin(PI*(r*2.1+.41*cos(a*6+T)+.24*sin(T)));break;
          case 2:f=cos(12*Math.hypot(x+.4,y)-T)+sin(16*Math.hypot(x-.39,y)+T);break;
          case 3:f=sin(10*x+2*cos(7*y-T))+sin(8*y+1.6*cos(5*x+T));break;
          case 4:f=sin(Math.hypot(x,1.82*y)*9-T)*cos(PI*x);break;
          case 5:f=sin(PI*(abs(x)+abs(y))*4-T)*.76;break;
          case 6:f=cos(9*x+T)*sin(6*y-T)+pulse(t-.5)*sin(17*r+T);break;
          case 7:f=cos(19*r+2*T);break;
          case 8:f=cos(13*x)*sin(T)+sin(13*y)*cos(T);break;
          default:f=sin(16*r-2*a+T*2);
        }
        const shine=gauss(f*3.1);
        x+=.019*sin(4*T+3*i+j)*(1-shine);
        y+=.017*cos(3*T+i*2-j)*(1-shine);
        p.dot(1.02*(x*cos(angle)-y*sin(angle)),tilt*y+.055*f,
          .5*y+.15*f,shine>.67?0:v%2?3:2,.19+.81*shine,.79+.75*shine);
      }
    }}
  ];
  return {key:'music',name:'寂静音乐厅',chapters};
});
