/* Fixed camera. The object can turn out of the image plane.
   All curves retain a stable sampling order through their deformations. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {PI,sin,cos,abs,pow,sqrt,exp}=Math, T=2*PI;
  const bump=(x,width)=>exp(-x*x/(width*width));
  const crest=x=>pow(.5+.5*cos(x),9);
  // Apply pitch and yaw before adjusting for the landscape viewport.
  function view(p,pitch,yaw,width,height,depth){
    const a=cos(pitch),b=sin(pitch),c=cos(yaw),d=sin(yaw);
    return function(x,y,z,tone,alpha,size=1){
      const h=a*y-b*z, k=a*z+b*y, near=c*k-d*x;
      p.dot(width*(c*x+d*k),height*h,depth*near,tone,alpha*(.82+.14*near),size);
    };
  }

  const chapters=[
    {name:'单面缎带',dreams:[
      ['沿背面回家','一粒白光贴着蓝缎的边缘走了两圈，第二圈才找到出发的那一面。'],
      ['换手的河','两股水光分别攥住缎带的两岸。过了半个弯，它们悄悄换了手。'],
      ['三折旧信','缎带拧出三道折痕，折痕从背面送回三枚细亮的邮戳。'],
      ['剪开中线','剪口沿着中央慢慢推开。分出的细带绕了远路，又在身后接上。'],
      ['穿针的风','一阵风把宽缎束成针眼，余下的光从最窄的地方穿过去。'],
      ['满与空之间','中间的光往两侧退潮，留下两道薄边围着一片看得见的空。'],
      ['锦上起皱','短短的褶子从内圈走到外圈，缎带在原地轻轻打了个寒战。'],
      ['沿途长出五座岬','蓝环拱出五个圆角。一点白光逐个访过，圆角便渐渐消融。'],
      ['永远少一扇窗','一排小窗沿着单面长廊依次熄灯，最后一道缝从背面透出光。'],
      ['面纱侧身','倾斜的缎面缓缓立起，最薄的一瞬间，藏在背后的银线忽然显形。']
    ],draw(p,t,v,seed){
      const q=T*t, h=sin(PI*t)**2;
      const plot=view(p,v===9?.22+1.22*h:.48+.23*cos(q),.19*sin(q+seed),1.36,.86,.88);
      for(let i=0;i<196;i++){
        const a=T*i/196, b=a+q*.45+seed, w=(v===2?1.5:.5)*a+q;
        const radius=.65+(v===7?.13*h*cos(5*a):0), fold=v===6?.055*sin(10*a-2*q):0;
        for(let j=-6;j<=6;j++){
          const u=j/6, edge=abs(u)===1;
          let s=.26*u;
          if(v===3)s=.17*u+.13*h*Math.sign(u);
          if(v===4)s*=1-.95*crest(2*a-q);
          const r=radius+s*cos(w)+fold, z=s*sin(w)+.08*sin(2*b+q);
          let fire=v===1?crest(2*a-q*u):crest(.5*a-q)*(.5+.5*u)+crest(.5*a-q+PI)*(.5-.5*u);
          if(v===2)fire=crest(3*a+q);
          const cut=v===3&&j===0?1-h:v===5?1-h*(1-abs(u)):v===8?.14+.86*crest(9*a+q):1;
          plot(r*cos(b),r*sin(b),z,edge?0:1,(edge?.91:.4+.47*fire)*cut,.8+.55*fire+(edge?.3:0));
        }
      }
    }},

    {name:'悖论三角',dreams:[
      ['三次越过自己','三根横梁首尾相压。金线越过第三个拐角，竟又站在自己头顶。'],
      ['错位的榫','三角形往外松开半寸，错开的接缝让人瞥见每根梁各自的高度。'],
      ['一扇窗的重量','三角窗里面又落进一扇小窗。外框托住它，内框却托起了外框。'],
      ['光的接棒赛','白光从一根梁跳向下一根，每次交棒，阴面都会短暂亮起来。'],
      ['无底三棱井','远处的三道回声一层比一层小，最深处的尖角还在继续转动。'],
      ['各退一步','三根梁同时缩回两端，悬空的三个拐角只剩几粒金色的尘埃。'],
      ['在直尺里游泳','一阵小浪穿过平直的木梁，拐角立在水中，一动不动。'],
      ['轮流做屋脊','整个框架转过三分之一圈，下方的梁不知何时成了房顶。'],
      ['悬梯的暗面','横档轮番穿过梁的明暗交界，像有人在永远没有顶层的梯子上走。'],
      ['两张三角纸','一张三角纸从另一张背后旋出。两纸短暂咬合成六角，再互相遮住。']
    ],draw(p,t,v,seed){
      const q=T*t, h=sin(PI*t)**2, layers=v===4?4:v===2||v===9?2:1;
      for(let l=0;l<layers;l++){
        const scale=v===9?.91:pow(v===4?.71:.5,l);
        const spin=(v===7?q/3:.09*sin(q+seed))+(v===9?l*h*PI/3:v===4?l*.24*h:v===2?l*.23*sin(q):0);
        for(let k=0;k<3;k++){
          const a=spin+k*T/3-PI/2, b=a+T/3;
          const ax=cos(a),ay=sin(a),dx=cos(b)-ax,dy=sin(b)-ay;
          const n=layers===1?94:layers===2?84:[82,58,41,30][l];
          for(let i=0;i<n;i++){
            const f=i/(n-1), s=f*(v===5?1-.34*h:1)+(v===5?.17*h:0);
            const pulse=crest(a+T*f/3-q);
            for(let j=-4;j<=4;j+=layers>1?2:1){
              const u=j/4, rim=abs(j)===4||!j;
              const off=.116*u+(v===1?.19*h:v===6?.082*sin(2*T*f-q)*sin(PI*f):0);
              const x=ax+s*dx+off*dy/1.732,y=ay+s*dy-off*dx/1.732;
              const front=j<=0, step=v===8?crest(14*T*f-2*q):0;
              const lum=v===3?pulse:Math.max(.52*pulse,step);
              // Each beam passes over its successor, including the final seam.
              const cut=f<.115&&u<.85-15*f?.09:1;
              const light=rim?.88:(front?.47:.23)+.45*lum;
              p.dot(.98*x*scale,.75*y*scale+.045*(1-h),.56*(2*f-1)-l*.12,
                pulse>.85&&rim?4:front?1:0,light*cut*(1-.12*l),rim?1.15:.88);
            }
          }
        }
      }
    }},

    {name:'四维方匣',dreams:[
      ['抽屉里的一间房','把手向外滑，里面的小方屋沿八道细轨穿过墙，成了包住原屋的外壳。'],
      ['珀色枢轴','方匣的上下两面各往一边翻身，八个角轮流在半空停留。'],
      ['镜里的侧门','里外两层方框从侧面相穿，越走越近的门最后只剩一条竖缝。'],
      ['墙角的来信','小匣沿着一根看不见的对角线探出头，牵出一束细长的回信。'],
      ['折叠的楼层','顶面与底面一同降到纸上，两个楼层重合时，深度藏进了墨线。'],
      ['缝隙里的光梯','两层方匣隔空相望，连接它们的八根棱同时亮起一串移动的台阶。'],
      ['套住另一只手','里面的立方体逆着外框拧紧，连线在两层之间编出一只细腰。'],
      ['方室吐息','内匣向外呼出一口长气，八条支架渐短，等气息收回才重新伸展。'],
      ['漫过棱角的水','一条亮色水线从底部漫过透明方匣，先照亮内壁，再顺着外墙流走。'],
      ['四面借路','两组对面同时向不同方向折入，转过一个背影又把借走的棱送回。']
    ],draw(p,t,v,seed){
      const q=T*t, h=sin(PI*t)**2;
      const plot=view(p,.34+.17*sin(q+seed),.51+.33*cos(q),1.21,.76,.87);
      const corners=[];
      for(let i=0;i<16;i++){
        let x=(i&1?1:-1),y=(i&2?1:-1),z=(i&4?1:-1),w=(i&8?1:-1);
        const a=(v===0||v===1||v===2||v===9)?PI*t:0, b=v===9?-.72*q:0;
        const c=cos(a),s=sin(a);
        if(v===1)[y,w]=[y*c-w*s,y*s+w*c];
        else if(v===2)[z,w]=[z*c-w*s,z*s+w*c];
        else [x,w]=[x*c-w*s,x*s+w*c];
        if(v===9)[y,z]=[y*cos(b)-z*sin(b),y*sin(b)+z*cos(b)];
        if(v===4)y*=1-.94*h;
        if(v===6&&w<0)[x,z]=[x*cos(q)-z*sin(q),z*cos(q)+x*sin(q)];
        const k=.96/(2.98-w)*(v===7&&w<0?1+.77*h:1);
        const off=v===3&&w<0?.27*h:0;
        corners.push([k*x+off,k*y-off,k*z+off]);
      }
      for(let i=0;i<16;i++)for(let bit=1;bit<=8;bit*=2){
        if(i&bit)continue;
        const a=corners[i],b=corners[i|bit];
        for(let j=0;j<48;j++){
          const f=j/48, x=a[0]+f*(b[0]-a[0]), y=a[1]+f*(b[1]-a[1]), z=a[2]+f*(b[2]-a[2]);
          const shine=v===8?bump(y-.56*cos(q),.09):crest(T*f*(v===5?5:1)-2*q+i*.32);
          const color=bit===8?4:i&8?1:0;
          plot(x,y,z,color,.52+.44*shine,.88+.6*shine+(!j?.55:0));
        }
      }
    }},

    {name:'悬空皂膜',dreams:[
      ['两环之间的雨','两道银环缓缓远离，挂在中间的皂膜收紧，细雨贴着弯曲的腰滑落。'],
      ['从井里拧出楼梯','一面圆筒形的薄膜剖开，弯成一级一级升起的螺旋坡道。'],
      ['轻轻碰一下','水面上凹进一个小窝，沿腰线绕过背面，又从另一头冒出来。'],
      ['错开的杯口','上下两端向相反方向错开，一杯水弯了腰，却没有洒出来。'],
      ['四叶风口','圆形的边缘向四个方向抽长，腰部仍稳稳衔着一圈圆光。'],
      ['翻到杯底','杯口转向观众，远端那枚小环从中央钻出，井的里外换了位置。'],
      ['反流的瀑布','两股粒子沿不同的经线爬升和坠落，擦肩时在喉部打了个结。'],
      ['弹起的琴弦','薄膜拉成一束弦，腰身左右轻颤，最远的一圈涟漪被两只环接住。'],
      ['一滴水穿过沙漏','腰眼缩到几乎合拢，一滴浓亮的水从上端挤过，底下的壁随即鼓起。'],
      ['斜落的纱裙','上环收成一只细手镯，下环舒展成裙摆，流过褶裥的光慢慢转身。']
    ],draw(p,t,v,seed){
      const q=T*t,h=sin(PI*t)**2;
      const plot=view(p,v===5?.24+PI*t:.32+.12*sin(q),.22*sin(q+seed),1.34,.85,.84);
      for(let j=0;j<=32;j++){
        const u=j/16-1, rim=abs(u)===1;
        for(let i=0;i<80;i++){
          const a=T*(i/80-.5), b=a+.36*q+.4*u;
          let r=.29*Math.cosh(1.58*u);
          if(v===0)r+=.16*(1-h)*(1-u*u);
          if(v===2)r-=.15*crest(b-q)*bump(u,.33);
          if(v===4)r+=.12*u*u*cos(4*b-q);
          if(v===8)r+=.11*bump(u+cos(PI*t),.18)-.235*bump(u,.37)*h;
          if(v===9)r*=.73+.35*u+.08*sin(7*b-2*q);
          let y=.73*u*(v===0?.53+.47*h:1);
          if(v===1)y=y*(1-h)+.25*a*h;
          const dx=v===3?.23*u*sin(q):v===7?.19*sin(2*q+PI*u)*(1-u*u):0;
          const fire=v===8?bump(u+cos(PI*t),.14):crest(PI*u+(v===6&&i%2?2:-2)*q+.32*a);
          plot(r*cos(b)+dx,y,r*sin(b),rim||fire>.87?0:i%2?1:2,
            rim?.89:(v===7&&i%3?.14:.4)+.4*fire,rim?1.31:.76+.35*fire);
        }
      }
    }},

    {name:'绳结工坊',dreams:[
      ['给海风打个结','一束青线绕出三道耳朵，绳头从最里面探出来，风也被系住了。'],
      ['五瓣扣','一根空心绳依次从五扇窄门中穿出，收成一枚可以翻面的盘扣。'],
      ['借来的圆环','两枚细环在空中交扣。它们向两侧试探了一下，始终没有松手。'],
      ['多出来的绳头','绳结在拐弯处越绕越厚，数到第四道弯，最初的线头又回来了。'],
      ['滚过结心的珠子','小小的隆起沿着绳索前行，把相遇的每一道弯都撑成一只圆珠。'],
      ['七次回眸','一根长绳沿着七道深浅不同的弧线反复折回，闭合成镂空的印。'],
      ['绳子的影子醒了','贴在绳身上的一条细线渐渐剥离，两道相同的绳结在空中并肩呼吸。'],
      ['逐渐拆开的结','隆起的弯道向下沉，一个复杂的结缓缓退成平坦的圆。'],
      ['脊背上的波纹','一道细密的波纹绕绳缠行，每过一弯就把绳面上的亮线翻到底下。'],
      ['同心不同路','两条互相追赶的线绕同一根轴前进，一条翻外圈，另一条从里面抄近路。']
    ],draw(p,t,v,seed){
      const q=T*t, h=sin(PI*t)**2, n=v===2||v===6||v===9?2:1;
      const turns=v===2?1:v===3||v===5?3:2, laps=v===1?5:v===3?4:v===5?7:3;
      const plot=view(p,.32+.35*cos(q),.32*sin(q+seed),1.29,.85,.89);
      for(let j=0;j<n;j++)for(let i=0;i<288;i++){
        const a=T*i/288, b=turns*a+.29*q, g=laps*a+.64*q+j*PI*(v===9?1:0);
        const f=v===7?1-h:1, shift=v===6?(j-.5)*.38*h:0;
        const bead=crest(a-q), size=v===4?.047+.12*pow(bead,5):.065;
        for(let k=0;k<8/n;k++){
          const u=T*k*n/8+(v===8?19:4)*a-q;
          const r=.58+.23*f*cos(g)+size*cos(u);
          let x=r*cos(b)+shift, y=r*sin(b), z=.39*f*sin(g)+size*sin(u);
          if(v===2){
            const radius=.5+size*cos(u), d=.22+.14*h;
            x=radius*cos(b)+(j?-d:d);
            y=j?.15*sin(b)+size*sin(u):radius*sin(b);
            z=j?radius*sin(b):size*sin(u);
          }
          plot(x,y,z,k===0?0:j?3:2,.52+.32*bead+(k===0?.13:0),k===0?1.3:.86+.47*bead);
        }
      }
    }},

    {name:'分形山谷',dreams:[
      ['山里还有山','山尖各自捧起一座小山，山腰之间开出一扇倒立的三角天窗。'],
      ['碎片学会排队','散开的四组小锥体朝同一条地平线靠拢，排成一列悬浮的队伍。'],
      ['藏在顶点的种子','最顶上的一颗晶体带着四个小角向上拔，下面的山谷空出一截。'],
      ['倒置的峡谷','一座山缓缓翻了个跟头，朝下的尖峰在空中围出一块平地。'],
      ['沿斜坡传灯','一盏灯从最高的顶点滑下，经过的棱线依次被照亮，直到谷底。'],
      ['漂浮的断层','上层山体与底下三块石头向相反方向滑开，断面间露出细细的水光。'],
      ['小山的秘密转身','大山依旧站在原地，每个角落里的小锥体却开始绕自己的轴旋转。'],
      ['被风吹散的塔','整座塔的四角向外舒展，分出十六座彼此遥望的浮岛。'],
      ['纸上的远近','厚实的锥体被轻轻压薄，原本相隔很远的两个顶点在纸面相遇。'],
      ['对面也在下雪','四堆亮晶晶的碎片轮流长大，隔着中央的缺口回应彼此。']
    ],draw(p,t,v,seed){
      const q=T*t,h=sin(PI*t)**2,spin=v===3?PI*t:.34+.17*sin(q);
      const plot=view(p,spin,.55*q+seed,1.36,.88,.91);
      const vertices=[[0,-.92,0],[0,.31,.865],[.75,.31,-.4325],[-.75,.31,-.4325]];
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        const A=vertices[i],B=vertices[j];
        const spread=v===7?.34+.18*h:.47;
        let x=A[0]*spread+B[0]*.24,y=A[1]*spread+B[1]*.24,z=A[2]*spread+B[2]*.24;
        if(v===1){x+=(.37*(i-1.5)-A[0]*spread)*h;y-=A[1]*spread*h;z-=A[2]*spread*h;}
        if(v===2)y+=i===0?-.065*h:.1*h;
        if(v===5)x+=(i===0?.24:-.12)*sin(q);
        const f=v===6?q*(i%2?1:-1):v===0?.23*sin(q+T*j/4):0;
        const r=v===7?.23-.095*h:v===9?.13+.12*crest(q-T*i/4):.222;
        for(let k=0;k<4;k++)for(let m=k+1;m<4;m++){
          const C=vertices[k],D=vertices[m];
          for(let a=0;a<20;a++){
            const u=a/20,X=r*(C[0]+(D[0]-C[0])*u),Y=r*(C[1]+(D[1]-C[1])*u),Z=r*(C[2]+(D[2]-C[2])*u);
            const fire=v===4?bump(y+Y+.84*cos(PI*t),.15):crest(q+T*j/4+u);
            plot(x+X*cos(f)-Z*sin(f),y+Y,(z+Z*cos(f)+X*sin(f))*(v===8?1-h:1),
              fire>.75?0:i===0?2:1,.53+.43*fire,a===0?1.19:.79+.37*fire);
          }
        }
      }
    }},

    {name:'摆线花园',dreams:[
      ['描一只蝴蝶','一根摆针绕出两扇翅膀，靠近中间的线彼此穿过，远端却慢慢张开。'],
      ['会转弯的琴音','两个方向传来的震颤在半空交会，拉开一张带有六个弯的透明琴谱。'],
      ['写到一半的结尾','光笔在空中只留半页新迹，刚完成的花纹被它自己的尾巴擦去。'],
      ['回声叠成瓦片','相邻的摆线晚半拍抬头，一片接一片的蓝瓦盖住了看不见的屋顶。'],
      ['双人秋千','两支摆针在谷底擦肩，一支沿原路返回，另一支从上面越过去。'],
      ['方圆交换','柔软的椭圆在四角停住，慢慢留下直边，转身时又弯了回来。'],
      ['绣框里的漩涡','摆针拖着绣线向内打转，越走越小，针脚消失在一粒白光里。'],
      ['一束绳的合唱','一排细线分头荡开，短暂合在一起，像一束声音忽然唱到同一个音。'],
      ['摆针打了个呵欠','沉重的笔尖走得越来越慢，荡出的弧线也越来越扁，醒来时重又抬头。'],
      ['编一只四耳篮','摆线在四个拐弯处各留一只提耳，又从后面穿回来，替小篮收住底。']
    ],draw(p,t,v,seed){
      const q=T*t,h=sin(PI*t)**2;
      const plot=view(p,.24*sin(q),.31*cos(q+seed),1.28,.89,.88);
      const fx=[1,3,2,2,1,1,3,2,1,3][v],fy=[2,2,3,3,2,1,4,3,2,4][v];
      for(let k=0;k<7;k++){
        const d=(k-3)/3, phase=v===3?.47*d:v===7?.81*d*(1-h):.078*d;
        for(let i=0;i<336;i++){
          const u=i/336, a=T*u+(v===6?q:0), b=a*fx+phase;
          let x=.82*sin(b), y=.68*cos(a*fy+q*.68-phase);
          if(v===4)y=.55*sin(2*a+q+phase+(k>3?PI:0));
          if(v===5){x=.78*Math.tanh((1+4*h)*sin(b));y=.77*Math.tanh((1+4*h)*cos(a-phase));}
          if(v===6){x*=u;y*=u;}
          if(v===8)y*=1-.86*h;
          if(v===9)y+=.07*cos(8*a+phase);
          const z=.32*cos(a*3+q)+.22*d, trace=crest(a-2*q);
          const fade=v===2?.05+.95*(.5+.5*cos(a-q)):1;
          plot(x,y,z,k===3?0:k<3?3:1,(.38+.49*trace+(k===3?.11:0))*fade,k===3?1.15:.82+.35*trace);
        }
      }
    }},

    {name:'莫尔双镜',dreams:[
      ['两口井的悄悄话','两组同心波纹从远处靠拢，相交处冒出一串会自己移动的细月牙。'],
      ['梳子梳开水','两排梳齿在水面轻轻错过，宽窄不同的亮纹顺着齿缝游了出去。'],
      ['镜片里的瞳孔','一面镜子渐渐缩小，另一面仍在原处。中央睁开一只层层套叠的眼睛。'],
      ['瓷片上的鱼鳞','圆纹沿着边缘鼓出一排鳞片，背面的鳞片恰好嵌进前面的缺口。'],
      ['合拢的扇骨','两把看不见的扇子从同一处展开，扇骨的交点织出一片细小的菱格。'],
      ['侧耳听的镜子','两片圆镜轮流侧过身，一片收成细缝，另一片变得宽阔。'],
      ['从中央起风','两排明暗相间的沙纹本来互相平行，一阵旋风从中间把它们吹弯。'],
      ['同一场雨的两种波纹','一组细波纹追着另一组，交会处的大波峰却向相反的方向退去。'],
      ['窗帘里藏着一道门','两层直纹窗帘往两侧让开，中央的留白从一条缝长成一道弯门。'],
      ['两张网轻轻碰头','相隔一段深度的两张斜网向内弯曲，最先碰到的地方亮起一粒珍珠。']
    ],draw(p,t,v,seed){
      const q=T*t,h=sin(PI*t)**2,grid=v===1||v===6||v===8||v===9;
      for(let m=-1;m<=1;m+=2){
        const spin=m*(v===1?.19*sin(q):v===9?.60+.13*sin(q):.09*cos(q+seed));
        const c=cos(spin),s=sin(spin);
        for(let j=0;j<15;j++)for(let i=0;i<98;i++){
          const f=i/97, u=(j-7)/7,a=T*i/98;
          let x,y,z=.24*m;
          if(grid){
            x=.89*u;y=1.39*(f-.5);
            if(v===6)x+=.24*sin(4*y+q*m)*bump(u,.57);
            if(v===8)x+=Math.sign(u||m)*.25*h*cos(PI*(f-.5));
            if(v===9)z*=1-h*bump(x,.42)*bump(y,.42);
          }else if(v===4){
            const theta=(.63+.31*h)*u+m*.29*cos(q);
            x=1.32*f*sin(theta)+m*.29;y=.57-1.22*f*cos(theta);
          }else{
            let r=.085+.045*j;
            if(v===2&&m>0)r*=1-.66*h;
            if(v===3)r+=.06*cos(9*a+q*m)*r;
            if(v===7)r*=.89+.1*cos(q*m+j*.48);
            x=r*cos(a);y=r*sin(a);z+=.18*sin(a+q)*r;
            if(v===5)x*=.57+.42*m*sin(q);
            x+=m*(v===0?.33*cos(q):v===2||v===7?0:.11);
          }
          const shine=v===9?bump(x,.11)*bump(y,.11)*h:crest(j*.65-q*m);
          p.dot(1.16*(c*x-s*y),.82*(s*x+c*y),z,shine>.8?0:m<0?2:1,
            .32+.5*shine+.08*m,.81+.32*shine);
        }
      }
    }},

    {name:'折纸平原',dreams:[
      ['一纸千山','横竖的折痕从纸上抬起，折出连绵的山脊，远处的一行还没来得及睡醒。'],
      ['纸页卷成桥','一张有细小折痕的纸弯成拱桥。两岸越靠越近，桥面越抬越高。'],
      ['一把扇子的身世','薄纸的一端收成一束，另一端沿着圆弧张开。每条旧折痕都成了一根扇骨。'],
      ['往里折的书','书页从中央合起，藏在书脊里的几行光从两侧漏了出来。'],
      ['褶子追着褶子','一排细褶从纸的左缘跑到右缘，后面追着一排更长的浪。'],
      ['长桌变成圆筒','平整的长桌把两端向身后掰弯，两条桌沿在背面碰了头。'],
      ['一道折痕吹起屋顶','纸面中央突然升起一条笔直的屋脊，两侧顺着坡度落下稀疏的光。'],
      ['纸的两端各有主意','左右两只手反向拧动纸张，两片对角向上，另两片向下。'],
      ['抽走一条折线','一道横折从织纹中间抽身离去。两半纸各自卷起一道柔软的边。'],
      ['未寄出的纸船','两头的折角缓缓翘起，纸中央沉成一个浅浅的船舱。']
    ],draw(p,t,v,seed){
      const q=T*t,h=sin(PI*t)**2;
      const plot=view(p,.91+.11*sin(q+seed),.18*cos(q),1.28,.84,.84);
      for(let j=0;j<=28;j++)for(let i=0;i<=92;i++){
        const u=i/46-1,d=j/14-1, crease=abs(2*((i/11.5)%1)-1);
        let x=.96*u,z=.61*d,y=(crease-.5)*.25*(.64+.36*cos(q+u));
        if(v===0){x+=.047*cos(4*PI*d);y+=.1*sin(4*PI*d)*sin(q+u);}
        if(v===1){x*=1-.24*h;y+=.68*h*(u*u-.5);}
        if(v===2){x=.99*sin(u*(.8+.44*h))*(.52+.48*d);z=(.53+.54*d)*cos(u*1.14)-.5;}
        if(v===3){x*=cos(1.13*h);y+=.85*(.44-abs(u))*sin(1.13*h);}
        if(v===4)y+=.13*sin(11*u-2*q)+.08*cos(6*u-q);
        if(v===5){
          const a=.025+h*3.09;
          x=.96*sin(a*u)/a;y+=.92*(cos(a*u)-.5-.5*cos(a))/a;
        }
        if(v===6)y+=.66*(abs(u)-.5)*h;
        if(v===7){z=.61*d*cos(u*q*.5);y+=.53*d*sin(u*q*.5);}
        if(v===8){z+=.14*Math.sign(d)*h;y-=.22*bump(d,.22)*h;}
        if(v===9){y+=.26*d*d-.42*u*u*h;z*=1-.8*u*u*h;}
        const line=j%7===0||i%23===0, wave=crest(T*u-q+1.5*d);
        const alpha=(line?.81:.35+.36*wave)*(v===8&&j===14?1-h:1);
        plot(x,y,z,line?0:crease>.5?1:3,alpha,line?1.12:.78+.27*wave);
      }
    }},

    {name:'递归之门',dreams:[
      ['门后的门也开了','门框深处的细缝慢慢扩大，穿过最近的一道门时，远处又亮起一扇。'],
      ['往螺丝里散步','一扇门比上一扇多转了一个小角度，长廊便沿着一圈螺纹拐走了。'],
      ['弯过两次的走廊','门洞一个接一个让开一点位置。眼看要望到尽头，通道又拐向另一边。'],
      ['一排门向我鞠躬','第一扇门轻轻低头，后面的门依次学它，直到最小的门也弯了腰。'],
      ['圆门里的方窗','外面的门还保留着棱角，远处的窗却逐层磨圆，轮廓像一滴水。'],
      ['寄往镜面的信','两组门朝各自深处收拢，正中央的一扇门忽然有了两个去处。'],
      ['通向纸背的小径','门廊被挤成一条细线，又向另一面打开，靠左的窗棂这一次到了右边。'],
      ['涌回来的脚步','光从最小的那道门里一层层传出来，近处的门框暂时变得又厚又亮。'],
      ['六面回声室','六边形长廊左右扭动，三对相望的墙角轮流靠近，像在交换耳语。'],
      ['留一道口子给梦','所有门框各缺一小段，缺口彼此追赶，直到排成一条通往远方的亮路。']
    ],draw(p,t,v,seed){
      const q=T*t,h=sin(PI*t)**2,n=v===5?2:1,sides=v===8?6:4;
      for(let k=0;k<n;k++)for(let j=0;j<21;j++){
        const f=((j+1-2*t+21)%21)/21, r=pow(.104,f), b=.14*sin(q+seed);
        const spin=v===1?2.71*f+q*.41:v===8?.38*sin(q+T*f):b;
        const fade=Math.min(1,f*23,(1-f)*23), pulse=crest(q+T*f);
        for(let i=0;i<120/n;i++){
          const g=i*n/120, a=T*g, sector=g*sides, d=sector-Math.floor(sector);
          const theta=a+PI/sides+spin;
          const edge=cos(PI/sides)/cos(T*(d-.5)/sides),round=v===4?Math.min(1,f*(1+h)):0;
          const radius=r*(edge+(1-edge)*round);
          let x=radius*cos(theta),y=radius*sin(theta),z=.79-f*1.58;
          if(v===2)x+=.28*f*sin(T*f+q);
          if(v===3){const angle=1.18*crest(T*f-q);z+=.2*y*sin(angle);y*=cos(angle);}
          if(v===5)x=.63*x+(k?1:-1)*(.46+.18*h)*f;
          if(v===6)x*=cos(PI*t);
          if(v===7){
            // A travelling step expands each door before the light arrives.
            const echo=.082*crest(q+T*f+.31);
            x*=1+echo;y*=1+echo;
            z+=.1*pulse;
          }
          if(v===8)y*=.84+.15*sin(T*f+q);
          const opening=v===9?1-crest(a-f*T*(1-h)-q):1;
          p.dot(1.31*x,.87*y,z,pulse>.76?0:d<.5?4:1,fade*opening*(.44+.49*pulse),
            .86+(v===7?.93:.34)*pulse);
        }
      }
    }}
  ];
  return {key:'math',name:'折叠的回声',chapters};
});
