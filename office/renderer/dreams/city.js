/* A city on the tide. Lines are sampled in local architectural coordinates
   so their lights stay attached to moving decks, carriages and facades. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {sin,cos,abs,min,max,sqrt,PI,floor}=Math, tau=2*PI;
  const mix=(a,b,t)=>a+(b-a)*t, wrap=x=>x-floor(x), wave=x=>.5-.5*cos(x);
  const ease=x=>wave(PI*max(0,min(1,x)));
  const near=(d,w)=>ease(1-abs(d)/w);
  const rand=i=>wrap(sin(i*37.183+7.53)*1029.27);
  // Third coordinate increases towards the observer. Fade at the field edge.
  function frame(p,x=0,y=0,s=1,roll=0,depth=0,fade=1){
    const a=cos(roll)*s,b=sin(roll)*s;
    return (u,v,c=1,f=.78,z=0,r=1)=>{
      const X=x+a*u-b*v,Y=y+b*u+a*v;
      const light=f*fade*min(1,(1.64-abs(X))*17,(.914-abs(Y))*24);
      if(light>.009)p.dot(X,Y,max(-.98,min(.98,depth+s*z)),c,min(1,light),r);
    };
  }
  function line(q,x,y,X,Y,c=1,f=.78,z=0,n=34){
    for(let i=0;i<n;i++){
      const u=i/(n-1);
      q(mix(x,X,u),mix(y,Y,u),c,f,z);
    }
  }
  function box(q,x,y,w,h,c=1,f=.72,z=0,n=12){
    // Small window frames need far fewer samples than their tall walls.
    const across=min(n,max(3,1+Math.ceil(72*abs(w))));
    const upright=min(n,max(3,1+Math.ceil(72*abs(h))));
    line(q,x,y,x+w,y,c,f,z,across); line(q,x,y+h,x+w,y+h,c,f,z,across);
    line(q,x,y,x,y+h,c,f,z,upright); line(q,x+w,y,x+w,y+h,c,f,z,upright);
  }
  function ring(q,x,y,rx,ry,c=1,f=.75,z=0,n=48){
    for(let i=0;i<n;i++)q(x+rx*cos(tau*i/n),y+ry*sin(tau*i/n),c,f,z);
  }
  function lamp(q,x,y,c=4,f=1,z=.15,r=.023){
    q(x,y,c,f,z,2.15);
    for(let j=0;j<9;j++)q(x+r*cos(j*2.4),y+r*sin(j*2.4),c,f*.43,z,.96);
  }
  function tide(q,a,y=.54,k=1){
    for(let j=0;j<6;j++)for(let i=0;i<95;i++){
      const x=i/30.5-1.54,b=j*.88,glow=wave(9*x+a-b);
      q(x+.03*sin(a+b),y+j*.045+k*(.025*sin(4*x-a+b)+.009*sin(12*x+2*a+b)),
        j%3===0?0:1,.14+.43*glow,.08+j*.1,.68+.53*glow);
    }
  }
  function moon(q,x,y,r,phase=0,f=.72){
    for(let i=0;i<160;i++){
      const u=tau*i/160;
      q(x+r*cos(u),y+r*sin(u),0,f,-.62);
      q(x+r*cos(u)*cos(phase),y+r*sin(u),4,.58*f,-.6);
    }
  }
  function showers(q,a,n,slant=.1){
    for(let i=0;i<n;i++){
      const u=wrap(rand(i)+a*(.3+rand(i+841)*.14));
      const x=3*rand(i+47)-1.5+slant*(u-.5), y=1.82*u-.91;
      line(q,x,y,x+slant*.045,y+.075,1,.22+.33*rand(i+21),rand(i+11)-.5,5);
    }
  }
  const chapters=[
    {name:'维港剪影',dreams:[
      ['山海之间醒灯','山脊的弧线先浮出来，山脚每亮起一盏灯，对岸就长出一层楼。'],
      ['港湾的琴键','一排楼宇随低音缓缓升降，金色窗格沿高低起伏的楼顶跑过去。'],
      ['月亮通勤','月牙乘着天台这条高低不平的路，钻进塔楼背后，再从另一侧露面。'],
      ['倒影先回家','窗灯一排排熄去，海中的光却先亮起来，随后把灯火交还岸上。'],
      ['山腰的雾线','一片横向舒展的薄雾从山腰滑下来，尖顶穿过雾层，带着一点尾光。'],
      ['给三角塔缝边','一点银光沿摩天楼斜撑来回穿行，把高楼折成一枚透明的菱角。'],
      ['退潮留下街道','海面慢慢后退，沿岸露出几条平行的路，车灯贴着新生的街道穿行。'],
      ['把夜景合成书','两岸向中央靠拢，楼群像书页挤在一起，稍后又摊开成一整个海港。'],
      ['天际线上的雨','一阵斜雨擦过高楼，楼顶的水珠亮了一下，变成接连落下的小光点。'],
      ['山顶那间屋','别处灯火渐暗，山巅的一间小屋始终亮着，一条光带绕山上去找它。']
    ],draw(p,t,v,seed){
      const q=frame(p),a=t*tau,b=wave(a),base=.41,coast=v===6?.16*b:0;
      const hill=x=>-.35-.17*cos(x*3)-.082*sin(7*x+1);
      const dusk=v===9?1-.76*b:1;
      if(v===2)moon(q,2.8*t-1.4,-.51-.17*sin(PI*t),.154,1.7+.72*cos(a));
      for(let i=0;i<180;i++){
        const x=i/59-1.525;
        q(x,hill(x),1,.43,-.65);
        const trail=v===9?near(x-1.9*t+1.84,.15):.35+.27*sin(a+3*x);
        q(x,hill(x)+.056+.028*sin(9*x),4,.14+.85*trail,-.59,1.4);
      }
      if(v===9){
        const h=hill(.05);
        box(q,-.01,h-.08,.12,.08,4,.9,-.44,8);
        for(const d of [-1,1])line(q,.05+d*.085,h-.08,.05,h-.14,0,.8,-.42,8);
        lamp(q,.05,h-.041,4,.68+.31*b);
      }
      for(let j=0;j<15;j++){
        const u=j/14,x=(u-.5)*2.8*(v===7?1-.57*b:1);
        const w=(.105+.055*rand(j))*(v===7?1-.38*b:1);
        let h=[.27,.48,.41,.68,.54,.83,.49,.64,1.17,.75,.44,.83,.33,.49,.29][j];
        if(v===0)h*=.22+.78*ease(2.4*t-u);
        if(v===1)h+=.19*sin(2*a-j*.74);
        const top=base-h,z=-.3+.024*j;
        box(q,x-w/2,top,w,h,1,.6*dusk,z,18);
        line(q,x+w*.5,top,x+w*.8,top-.029,1,.54,z-.06,5);
        line(q,x+w*.8,top-.029,x+w*.8,base,1,.36,z-.06,27);
        if(j===8||j===5){
          line(q,x,top,x,top-.11,0,.75,z,8);
          for(let i=0;i<4;i++){
            const l=x+((i%2)-.5)*w,r=2*x-l,y=base-h*i/4;
            line(q,l,y,r,y-h/4,0,.65,z+.03,19);
            const wisp=wrap(2*t+.5*j)*4-i;
            if(v===5&&wisp>=0&&wisp<1)lamp(q,mix(l,r,wisp),y-h*wisp/4,4,1,z+.08,.04);
          }
        }
        const light=v===3?wave(a*2-x*2):.66+.32*sin(a+x*3);
        for(let i=1;i<9;i++)for(const d of [-1,1]){
          const f=v===1?near(x-2.9*t+1.45,.45):light;
          q(x+.24*d*w,top+h*i/10,4,(.13+f*rand(j*17+i*d+seed))*dusk,z+.04,1.38);
        }
        if(v===8)lamp(q,x,top,0,wave(2*a-j),z);
        for(let i=0;i<22;i++)q(x+.059*sin(i*2+a),base+coast+i*.019,4,
          (.06+.66*(v===3?1-light:light))*(1-i/22),.24+i*.024);
      }
      if(v===4)for(let j=0;j<435;j++){
        const x=3*rand(j)-1.5;
        q(x,-.63+.7*b+.05*sin(3*x-a)+.13*rand(j+9),0,.16+.22*rand(j+5),.13);
      }
      if(v===6)for(let j=0;j<3;j++){
        line(q,-1.43,base+coast*j/3,1.43,base+coast*j/3,1,.6,.13,144);
        lamp(q,(j===1?-1:1)*2.7*(wrap(1.2*t+j*.27)-.5),base+coast*j/3,4,b);
      }
      if(v===8)showers(q,a,91,.27);
      tide(q,a+seed,base+.046+coast,.6);
    }},
    {name:'双层渡船',dreams:[
      ['擦过一匹绸','渡船沿一幅起伏的水绸驶过，船尾把绸面剪成两列微光。'],
      ['隔海交班','远处一艘小船迎面驶来，两层舷窗相遇时，水面接住两串灯。'],
      ['熄灯留一席','船舱的灯一盏接一盏暗去，最后一盏沿下层甲板慢慢走到船头。'],
      ['汽笛有形','烟囱口冒出几圈光，越往上越松，直到最早的一圈碎入夜色。'],
      ['浮沉一枚月','月亮落到渡船头顶，船身随它压低半寸，随后把它托回海面上空。'],
      ['码头放手','一条发亮的跳板从船边收起，船身摇晃一下，缓缓离开排桩。'],
      ['浪涌里的灯','一道长浪从船尾拱到船头，船身随之俯仰，桅杆在空中画出小弧。'],
      ['船票落水','几张纸片从上层栏杆翻落，触水后方角软化，荡成一圈圈椭圆。'],
      ['借走一片海','渡船朝观者靠近，舷窗越长越大，甲板下的海从两边轻轻溢出。'],
      ['灯串上船','码头悬着的碎光沿两根桅杆间的弧线攀升，缀成一串垂落的小灯。']
    ],draw(p,t,v,seed){
      const q=frame(p),a=t*tau,b=wave(a),x=v===0?2.65*t-1.32:v===1?1.9*t-.95:v===5?-.42+1.43*ease(1.6*t-.39):.12*sin(a);
      const y=.15+.042*sin(2*a+seed)+(v===4?.13*b:v===6?.077*sin(3*a):0);
      const s=v===8?.6+.62*ease(t):v===1?.77:1;
      const roll=v===6?.19*cos(3*a):.043*sin(a*2.1);
      function ferry(f,front){
        for(const d of [-1,1]){
          line(f,d*.87,.02,d*.69,.23,0,.86,.14,21);
          line(f,d*.62,-.33,d*.62,.02,1,.75,.08,24);
          line(f,d*.52,-.35,d*.55,-.61,1,.85,.02,19);
          lamp(f,d*.55,-.61,4,.96);
        }
        for(let j=0;j<6;j++)line(f,-.69-.03*j,.23-.04*j,.69+.03*j,.23-.04*j,1,.46,.01*j,81);
        for(const h of [-.344,-.16,.02])line(f,-.75,h,.75,h,0,.84,.13,91);
        for(let j=0;j<2;j++)for(let i=0;i<13;i++){
          const xx=-.57+i*.095,yy=-.263+j*.177;
          const fire=v===2?(j?.065+.935*near(xx-1.2*t+.6,.17):.89*ease(1.5-3*t+xx)):.65+.33*cos(a*.48+xx*3.5+j);
          box(f,xx-.029,yy-.039,.058,.078,4,fire,.115,5);
        }
        box(f,-.109,-.54,.2,.2,1,.8,-.05,12);
        line(f,-.123,-.535,.108,-.535,0,.86,.04,13);
        for(let i=0;i<50;i++){
          const xx=i/49*1.1-.55,yy=-.61+.12*(1-xx*xx/.3025);
          f(xx,yy,1,.68,.07);
          if(v===9&&front&&i%3===0)lamp(f,xx,yy,4,ease(t*2.5-i/26));
        }
        if(v===3)for(let j=0;j<4;j++){
          const u=wrap(t*1.6+j/4);
          ring(f,-.02-.35*u,-.56-.465*u,.03+u*.23,.013+u*.075,0,.81*(1-u),-.04,69);
        }
      }
      if(v===4)moon(q,.23,-.72+.31*b,.13,.64);
      if(v===1)ferry(frame(p,.98-t*1.96,-.21,.48,-roll,-.64,.64),false);
      if(v===5)for(let i=0;i<4;i++){
        const xx=-1.51+i*.15;
        line(q,xx,.02,xx,.67,1,.82,-.13);
        lamp(q,xx,.02,4,.86);
        if(i===0)line(q,-1.54,.136,-.99-.38*ease(t*4),.136-.22*ease(t*4),0,.75,-.08);
      }
      tide(q,a*2,.455,v===6?2.9:1);
      ferry(frame(p,x,y,s,roll),true);
      for(let j=0;j<170;j++){
        const u=wrap(rand(j)+t*.67),d=j%2?1:-1;
        q(x-(s*.64+u*.92),y+s*.19+u*.24+d*u*.08+.03*cos(24*u-a*2),0,.77*(1-u),u*.7);
      }
      if(v===7)for(let j=0;j<5;j++){
        const u=wrap(t*1.25+.2*j),xx=x+.65-.215*j+.08*sin(8*u+j);
        if(u<.66)box(frame(p,xx,y-.25+.86*u*cos(.5),1,8*u,.32),-.043,-.025,.086,.05,4,.93,0,7);
        else ring(q,xx,.495,.68*(u-.66),.14*(u-.66),4,1-(u-.66)/.34,.38,48);
      }
    }},
    {name:'悬索长桥',dreams:[
      ['用一根线过海','跨海的第一束光从桥塔滑下，悬索身后，吊杆依次垂到桥面。'],
      ['桥上的小河','一金一银两条车流彼此穿过，从岸边看去，像两股水逆向而行。'],
      ['拉紧一张弓','悬索慢慢绷直，吊杆一道道收短，片刻后又接住海湾的重量。'],
      ['弦上行走','金珠沿着悬索翻越两座桥塔，在中央最低处留下好几粒回声。'],
      ['跨海的褶皱','一阵柔软的起伏从桥的一头传到另一头，桥塔还立在原地。'],
      ['塔下月门','一轮金边的月亮从桥面以下升起，恰好挂进两根主缆围出的空隙。'],
      ['蓝桥双影','水中另一座桥从模糊走向清晰，塔尖和桥面在一阵涟漪里轻轻错位。'],
      ['清晨检修','小小的平台从塔顶沿着吊杆降下，又拖着光横移到下一个工位。'],
      ['山雾藏桥','两端的桥面先后隐进雾里，只有靠中间的一节仍把光送往对岸。'],
      ['桥心分水','光从桥面正中同时出发，分成两路爬升，碰到塔尖又落回海里。']
    ],draw(p,t,v,seed){
      const q=frame(p),a=t*tau,sag=v===2?.67-.39*wave(a):.67;
      const wire=x=>abs(x)<.72?-.643+sag*(1-x*x/.5184):-.643+.82*sqrt((abs(x)-.72)/.8);
      const road=x=>.255+(v===4?.1*sin(6*x-a*2)*cos(PI*x/1.44):.014*cos(2*x+a));
      const mist=x=>v===8?.13+.87*ease(2.5-abs(x)*1.5-1.65*wave(a)):1;
      if(v===5)moon(q,0,.51-1.04*ease(t),.235,.89);
      for(const d of [-1,1]){
        const x=d*.72;
        for(let j=0;j<2;j++){
          const u=x-j*.083;
          box(q,u-.037,-.71+j*.036,.074,1.229,1,.86*mist(x),-j*.2,37);
          line(q,u-.07,.519,u+.07,.519,0,.7,.06,14);
        }
        lamp(q,x,-.71,4,.68+.32*wave(a*2+d));
        for(let j=0;j<5;j++)line(q,x,-.64+j*.214,x-.084,-.604+j*.214,0,.66,.025,9);
      }
      for(let i=0;i<=240;i++){
        const x=i/240*3.04-1.52,r=road(x),h=wire(x);
        const f=mist(x),ell=v===0?ease(2.1*t-i/148):1;
        for(let j=0;j<2;j++){
          q(x,r+.063*j,j?1:0,f*.84,j*.11);
          q(x-.08*j,h+.038*j,1,f*ell*(1-.57*j),-.2*j);
        }
        if(i%6===0)line(q,x,r,x,h,1,.64*ell*f,0,20);
        if(v===6){
          q(x,.55+.13*wave(4*x+a)-.3*h,1,.62,.58);
          q(x,.49+.041*sin(6*x+a),0,.43,.32);
        }
      }
      tide(q,a,.51,.74);
      for(let i=0;i<(v===1?36:8);i++){
        const x=(i%2?-1:1)*(wrap(t*1.15+rand(i+seed))-.5)*3;
        lamp(q,x,road(x)+(i%2?-.015:.044),i%2?0:4,mist(x));
      }
      if(v===3||v===9)for(let j=0;j<18;j++)for(const d of (v===3?[1]:[-1,1])){
        const u=wrap(t-j*.005);
        const x=v===3?1.5*(2*u-1):d*.72*min(1,u/.72);
        const y=v===9&&u>.72?mix(-.643,.58,ease((u-.72)/.28)):wire(x);
        q(x,y,4,1-j/18,.4,1.95);
      }
      if(v===7){
        const x=-.67+.65*ease(4*t-1.4),y=wire(x)+.53*wave(a);
        line(q,x,y,x,wire(x),0,.65,.08,31);box(q,x-.092,y,.184,.066,4,.9,.15);
      }
    }},
    {name:'叮叮电车',dreams:[
      ['香港慢车','双层电车贴着两根银线穿过街角，长长的集电杆在头顶摇晃。'],
      ['上层先到','上层车厢从街道另一端滑回来，轻巧地落在正在等它的下层车厢上。'],
      ['铃响两次','车头的小灯亮起，两圈铃声从里面漾开，隔街的窗玻璃也跟着震动。'],
      ['最后一站','车厢在灯柱下刹住，两扇窄门滑开，一列暖光沿台阶走下去。'],
      ['一街水镜','电车从雨街穿过，车轮下面的倒影被一道道轨缝剪碎。'],
      ['楼梯转角','金色光点在下层走到车尾，从斜梯登上二楼，找了一扇靠窗的座位。'],
      ['过弯会倾斜','车轮沿一条弯轨起伏，高高的车厢顺着弯道向一旁歪了一点。'],
      ['灯箱游廊','一行颗粒沿两层车厢之间的横幅滚动，舒展开来，拼成一道波浪。'],
      ['路灯送别','几盏路灯从车头移向车尾，车内每一格窗依次沾上一点金色。'],
      ['只听见车轮','电车外壳隐入夜里，两对轮子依然旋转着，慢慢勾回整辆车。']
    ],draw(p,t,v,seed){
      const q=frame(p),a=t*tau,b=wave(a),x=v===0?2.12*t-1.06:v===3?-.72+.87*ease(3*t):v===6?.64*sin(a):.14*sin(a);
      const road=x=>v===6?.47-.146*cos(2.45*x):.49;
      const f=frame(p,x,road(x)-.104+.009*cos(a*5),1,v===6?.24*sin(2.45*x):.009*sin(3*a));
      const body=v===9?1-.92*b:1;
      for(let i=0;i<180;i++)for(let j=0;j<2;j++){
        const X=i/58-1.54;
        q(X,road(X)+j*.074,1,.73,.18*j);
        q(X,-.777+.027*j+.014*cos(X*4),1,.47,-.42);
      }
      for(let i=0;i<5;i++){
        const X=v===8?3*wrap(i*.2-t*1.5)-1.5:i*.68-1.36;
        line(q,X,road(X),X,-.54,1,.45,-.43,56);
        line(q,X,-.54,X+.11,-.57,1,.55,-.43,10);lamp(q,X+.11,-.57,4,.85,-.37,.041);
      }
      for(const d of [-1,1]){
        const u=d*.369,rot=t*18+seed;
        ring(f,u,.022,.087,.087,1,.86,.08,54);
        ring(f,u,.022,.053,.053,0,.7,.09,29);
        for(let i=0;i<5;i++)line(f,u,.022,u+.079*cos(rot+i*tau/5),.022+.079*sin(rot+i*tau/5),1,.76,.1,7);
      }
      for(let j=0;j<2;j++){
        const dx=v===1&&j?1.31*(1-ease(2*t-.13)):0,dy=-.4-.423*j;
        box(f,dx-.61,dy,1.22,.402,0,.86*body,.02,56);
        for(let i=0;i<7;i++){
          const u=dx-.557+.163*i;
          const lit=v===8?.28+.72*near(wrap(u/3+.5+t*1.5)*5%1-.5,.5):.51+.43*wave(a+3*u);
          box(f,u,dy+.05,.12,.18,4,body*lit,.07,11);
          line(f,u,dy+.14,u+.12,dy+.14,1,.45*body,.08,8);
        }
        if(j){
          line(f,dx-.644,dy-.033,dx+.644,dy-.033,1,.88*body,.1,84);
          line(f,dx+.16,dy-.033,dx-.21-.04*cos(a*3),-1.16,1,.86*body,.03,36);
        }
      }
      lamp(f,.608,-.096,4,1);
      if(v===2)for(let j=0;j<2;j++){
        const u=wrap(1.43*t-j*.18);
        ring(f,.61,-.095,u*.55,u*.55,4,1-u,.23,76);
      }
      if(v===3){
        const open=.095*wave((t-.12)*tau);
        for(const d of [-1,1])box(f,-.436+open*d+(d<0?-.111:0),-.35,.111,.33,0,.94,.16,19);
        for(let i=0;i<9;i++){
          const u=ease(2.3*t-.37-i*.102);
          lamp(f,-.436-.66*u,.212*u-.095*(1-u),4,sin(u*PI));
        }
      }
      if(v===4){
        showers(q,a,86,.16);
        for(let i=0;i<400;i++){
          const u=rand(i),j=rand(i+60);
          f(1.18*u-.6+.032*sin(a*2+j*18),.187+j*.31,i%2?4:1,.53*(1-j),.52);
        }
      }
      if(v===5){
        line(f,-.25,-.1,-.54,-.55,0,.72,.15);
        for(let i=0;i<18;i++){
          const u=wrap(t-.003*i)*3;
          f(u<1?.5-.75*u:u<2?-.25-.29*(u-1):-.54+.91*(u-2),-.1-.45*ease(u-1),4,1-i/19,.29,1.95);
        }
      }
      if(v===7)for(let i=0;i<100;i++)f(i/85-.58,-.503+.045*sin(i*.27-3*a)*b,4,.88,.14);
    }},
    {name:'岬角灯塔',dreams:[
      ['给海写信','一道扇形灯光从海上缓缓扫过，经过的每道波峰都亮起一点。'],
      ['对岸有回答','远处露出小小一座灯塔，隔海两束光在低空碰了碰。'],
      ['一步一盏灯','塔内看不见的楼梯被一粒光走亮，一直绕到最上层的灯室。'],
      ['薄雾试灯','灯光伸进雾里，沿途照出几层近乎透明的薄纱，塔尖渐渐清楚起来。'],
      ['岩缝涨潮','浪花从礁石背后一层层涌上来，塔基时隐时现，灯室始终安静。'],
      ['守夜人的屋','塔旁小屋的屋顶先出现，窗里透出灯火，一条小径从它脚下爬上岩坡。'],
      ['接住月盘','圆月沿倾斜的灯光滚到塔顶，轻轻停顿，又从另一边滚入海中。'],
      ['海里的孪生塔','一束光朝海里弯下腰，水面下短暂伸出一座倒立的灯塔。'],
      ['螺旋外墙','塔身的石砖沿着光纹转动，松开一圈，再把塔身裹紧。'],
      ['借一刻晴','斜雨落满海角，一束旋转的光在雨幕里扫出半扇晴空。']
    ],draw(p,t,v,seed){
      const q=frame(p),a=t*tau,b=wave(a),x=-.32+.065*sin(seed*5),sweep=cos(a*1.36);
      const cone=(X,Y,dir,span,h,c)=>{
        for(let i=0;i<525;i++){
          const u=sqrt((i+.5)/525),z=rand(i);
          q(X+dir*u*span,Y+u*(h+.31*(z-.5)),c,(.14+.64*(1-u))*(.68+.32*abs(dir)),z*.56-.31,.94);
        }
      };
      const h=v===7?.84*b+.05:v===6?.16+.31*wave(a):.11+.148*sin(a);
      cone(x,-.468,v===1?1:sweep,1.7,h,4);
      if(v===1){
        const r=frame(p,.97,.177,.48,0,-.46);
        box(r,-.105,-.62,.21,1.22,1,.81,-.2,41);lamp(r,0,-.63,4);
        cone(.97,-.121,-1,1.15,-.245+.13*sin(a),1);
      }
      if(v===6)moon(q,mix(1.27,-1.14,t),-.684+.93*(1-2*t)**2,.135,.62);
      if(v===9)showers(q,a,116,.33);
      const tower=frame(p,x,0);
      for(const d of [-1,1]){
        line(tower,d*.231,.4,d*.122,-.353,0,.9,.03,54);
        line(tower,d*.193,-.56,0,-.712,0,.93,.06,21);
      }
      box(tower,-.138,-.56,.276,.211,4,.79,.12,21);
      line(tower,-.239,-.347,.239,-.347,0,.85,.19);
      lamp(tower,0,-.466,4,.92,.24,.065);
      for(let j=0;j<730;j++){
        const u=j/730,theta=u*6*tau+(v===8?a*2:0),r=.12+u*.11+(v===8?.18*b*wave(4*PI*u):0);
        const z=cos(theta),f=v===2?near(u-1+t,.084):.25+.35*wave(8*PI*u);
        tower(r*sin(theta),-.34+.715*u,v===2?4:1,.15+f*(.5+.31*z),z*.157,1.12);
      }
      for(let j=0;j<260;j++){
        const X=j/125-1.12,Y=.367+.19*X*X+.067*wave(X*18);
        tower(X,Y,0,.66,.21);tower(X,Y+.047*wave(40*X),1,.61,.32);
      }
      if(v===5){
        const r=frame(p,.334,.379);
        box(r,-.14,-.16,.28,.16,1,.89);
        for(const d of [-1,1])line(r,d*.182,-.16,0,-.29,0,.87,.16,18);
        lamp(r,0,-.086,4,ease(2*t));
        for(let i=0;i<20;i++)r(-.49*i/19,.015+.045*sin(i*.38),4,ease(3*t-1-i*.073),.17,1.4);
      }
      if(v===7)for(let i=0;i<220;i++){
        const u=rand(i);
        tower((.21-.09*u)*(i%2?1:-1)+.039*sin(36*u+a),.42+.47*u,0,b*.65,.39);
      }
      if(v===3)for(let i=0;i<560;i++){
        const X=rand(i)*3-1.5;
        q(X,-.5+.3*rand(i+349)+.12*sin(X*3-a)+.39*t,1,.28,.2+rand(i+5)*.4);
      }
      tide(q,a,.535-(v===4?.21*b:0),v===4?2.27:1);
      for(let i=0;i<56;i++)q(x+sweep*1.13+.25*sin(i*16),.55+i*.005,4,.85*(1-i/56),.4,1.43);
    }},
    {name:'临海转轮',dreams:[
      ['带一粒灯兜风','一只吊厢点亮暖灯，慢悠悠地经过海港的上空，把灯带回脚下。'],
      ['收起一把伞','轮辐像伞骨一样收拢，吊厢凑成一串，随即撑开一轮满月。'],
      ['转过身的圆','整座转轮在水岸转身，圆环窄成一枚竖起的光币，又正对观者。'],
      ['一舱一滴水','每只吊厢经过最低处都会放走一滴水，海上留下几道同心圆。'],
      ['借道的月亮','淡金色月亮从转轮后方横穿而过，轮辐把它切成几片微光。'],
      ['轮心开花','每根轮辐中间弯出柔软的花瓣，花瓣跟着转轮张开和合拢。'],
      ['灯火接力赛','暖色沿轮缘越过一个又一个吊厢，赶上原先的那盏灯。'],
      ['海边的双环','一圈细小的内轮从轮心浮出，朝着外轮相反的方向转。'],
      ['忽然刮风','风把悬在轮缘的吊厢轻轻推歪，风停后它们一只只垂直下来。'],
      ['从轮心到岸边','光点从轮心沿着辐条向外走，绕过圆周，顺着支架一路滑到海边。']
    ],draw(p,t,v,seed){
      const q=frame(p),a=t*tau,b=wave(a),cy=-.108,rot=a*(v===0?1:.44)+seed;
      const r=.643-(v===1?.34*b:0),tilt=v===2?1.135*b:.19,rx=r*cos(tilt);
      for(const d of [-1,1]){
        line(q,0,cy,d*.37,.656,1,.92,-.2,59);
        line(q,0,cy,d*.29,.656,1,.44,-.24,59);
        if(v===9)lamp(q,d*.37*wrap(2*t),mix(cy,.656,wrap(2*t)),4,.9);
      }
      if(v===4)moon(q,2.37*t-1.18,-.27-.18*b,.194,1.07);
      for(let j=0;j<2;j++)ring(q,0,cy,rx*(1-.069*j),r*(1-.069*j),j?1:0,.8,.05,242);
      ring(q,0,cy,.091,.091,4,.8,.26,51);
      for(let i=0;i<16;i++){
        const theta=i*tau/16+rot,X=rx*cos(theta),Y=r*sin(theta),z=r*sin(tilt)*cos(theta);
        for(let j=0;j<49;j++){
          const u=j/48,arc=v===5?.11*sin(u*PI)*sin(a*2):0;
          q(X*u-arc*sin(theta),cy+Y*u+arc*cos(theta),v===9?4:1,v===9?.25+.75*near(u-wrap(t*2.33),.13):.53,z*u);
        }
        const sway=v===8?.57*b*sin(3*a+i*.55):.026*cos(theta);
        const cab=frame(p,X,cy+Y,.96+.24*z,sway,z+.14);
        const gold=v===6?wave(theta-3*a)**5:i===0?1:0;
        box(cab,-.053,.019,.106,.077,0,.83,.04,7);
        line(cab,-.053,.02,.053,.02,4,.8,.08,8);
        lamp(cab,0,.061,4,.21+.79*gold);
        if(v===7){
          const h=theta-rot-a;
          line(q,0,cy,.35*b*cos(h),cy+.35*b*sin(h),4,.56*b,.15,21);
          lamp(q,.35*b*cos(h),cy+.35*b*sin(h),4,b);
        }
      }
      if(v===7)ring(q,0,cy,.35*b,.35*b,4,.67*b,.16,120);
      if(v===3)for(let j=0;j<3;j++){
        const u=wrap(2.53*t+j/3);
        if(u<.42)lamp(q,0,.62+.16*u,4,.72);
        else ring(q,0,.717,.62*(u-.42),.117*(u-.42),4,(1-u)*1.5,.55,56);
      }
      line(q,-1.22,.66,1.22,.66,1,.73,.14,132);
      tide(q,a,.668,.45);
    }},
    {name:'唐楼窗格',dreams:[
      ['晾衣绳上的潮汐','两扇窗之间垂下一根绳，几件小衣裳从左到右鼓起，像一阵潮汐路过。'],
      ['夜班到家','一盏小灯走上折返的楼梯，每到转角，楼上就有一扇窗替它先亮起来。'],
      ['相邻的两盏灯','两户人家隔着一条暗巷，轮流点亮窗户，最后把中间那道缝照亮。'],
      ['拉开夜幕','百叶窗从底层一排排打开，积了一夜的金色颗粒从叶片间漏下来。'],
      ['爬墙的月亮','月光投在楼群的侧墙上，隔着窗格走了半圈，留下弯曲的光斑。'],
      ['屋顶加一层','一间小屋从屋顶徐徐升起，拉长墙壁，又把自己折回屋檐。'],
      ['合住一座灯笼','两幢相向的旧楼越挨越近，中间腾起一盏圆灯，向上漂到天井口。'],
      ['雨水管的歌','一串雨珠顺着外墙的弯管滑下来，经过每一层就向旁边分出一滴。'],
      ['旧窗里的新窗','一格窗子从墙面浮出来，里面又有一排更小的窗户渐渐亮起。'],
      ['窗格交换位置','两排窗在墙面错身而过，接着像抽屉一样沿原来的轨迹归位。']
    ],draw(p,t,v,seed){
      const q=frame(p),a=t*tau,b=wave(a),gap=v===6?.412-.243*b:.32;
      for(const d of [-1,1]){
        const x=d*(gap+.407);
        box(q,x-.424,-.643,.848,1.375,1,.71,-.18,66);
        line(q,x-.46,-.689,x+.46,-.689,0,.85,-.11,57);
        if(v===5)box(q,x-.27,-.687-.2*b,.532,.2*b,4,.83*b,-.23,17);
        for(let j=0;j<4;j++){
          const y=.56-j*.318;
          line(q,x-.446,y+.131,x+.446,y+.131,1,.83,0,53);
          for(let i=-1;i<=1;i++){
            const X=x+i*.247+(v===9?.175*b*(j%2?1:-1):0);
            const glow=v===1?ease(t*5.2-j):v===2?wave(a*1.5+d*1.54):.21+.77*wave(.7*a+i*.76+j*1.8+d);
            box(q,X-.084,y-.21,.168,.219,0,.67,.09,13);
            for(let k=0;k<7;k++)line(q,X-.068,y-.18+k*.028,X+.068,y-.18+k*.028,
              4,v===3?ease(t*6-j-k*.29):glow*.75,.119,8);
            if(v===3)q(X,y+.113*wrap(t*2+rand(j*6+i)),4,glow,.24,1.75);
            if(v===4){
              const moonX=cos(a),moonY=.524*sin(a);
              const lit=near(Math.hypot(moonX-X,moonY-y+.1),.36);
              lamp(q,X,y-.11,0,lit,.22,.069);
            }
          }
        }
        if(v===7){
          line(q,x+d*.388,-.644,x+d*.388,.725,0,.69,.13,79);
          for(let j=0;j<9;j++){
            const u=wrap(t*1.68+j/9);
            lamp(q,x+d*(.388-.117*wave(4*tau*u)**5),mix(-.644,.717,u),1,.92);
          }
        }
      }
      if(v===0||v===2){
        for(let j=0;j<3;j++){
          const y=-.38+j*.314;
          for(let i=0;i<66;i++){
            const x=i/65-.5;
            q(x,y+.12*(1-4*x*x),1,v===0?.83:b,.24);
          }
          if(v===0)for(let i=0;i<4;i++){
            const x=.19*i-.285,h=y+.12*(1-4*x*x);
            box(frame(p,x,h,1,.4*sin(2*a-4*x+j),.3),-.056,0,.112,.123,4,.88,.02,8);
          }
        }
      }
      if(v===1)for(let j=0;j<4;j++){
        const d=j%2?1:-1,h=.69-j*.315;
        line(q,d*.32,h,-d*.32,h-.315,1,.72,-.22,42);
        const u=ease(4*t-j);
        lamp(q,d*.32*(1-2*u),h-.315*u,4,sin(PI*u),.09,.043);
      }
      if(v===6){
        const h=.63-1.43*t;
        ring(q,0,h,.122,.139,4,.88,.24,61);lamp(q,0,h,4,.87,.27,.061);
        line(q,0,h+.13,.017*sin(3*a),h+.23,4,.83,.17,10);
      }
      if(v===8){
        const r=frame(p,-.71+.71*b,.12-b*.21,.29+1.35*b,0,.37);
        box(r,-.27,-.247,.54,.494,0,.9,.15,31);
        for(let j=0;j<3;j++)for(let i=0;i<3;i++)box(r,i*.166-.204,j*.143-.185,.08,.086,4,b,.17,8);
      }
      if(v===4)moon(q,cos(a),.524*sin(a),.202,.87,.48);
      if(v===7)showers(q,a+seed,66,.04);
    }},
    {name:'地下月台',dreams:[
      ['月台尽头的两颗星','远方两粒小灯沿钢轨放大，渐渐牵出整列银色列车的正面。'],
      ['列车开往深处','车厢朝隧道深处滑去，尾灯越缩越小，钢轨替它留着两条回声。'],
      ['隧道的肋骨','隧道一圈圈向外舒展，拱顶的灯光从远到近逐个点亮。'],
      ['向左转的轨道','远处几根笔直的钢轨慢慢弯向左边，列车追着弯道消失。'],
      ['灯带逆流','列车停住，只有顶上的灯带向前涌，仿佛车站正向后退去。'],
      ['前窗的水波','一列地铁驶入浅水的倒影，前窗从底下开始泛起几道涟漪。'],
      ['最后一扇门','车头中央的小门滑向两侧，深处另一条更小的隧道正等在门后。'],
      ['把站台折起来','两侧站台沿着铁轨一同抬起，合成一对银色侧壁，再落回脚边。'],
      ['枕木上的信号','一缕金光在一根根枕木之间跳跃，到达车头时，两盏灯同时亮起。'],
      ['隧道尽头开花','车厢渐渐退到尽头，原本坚硬的拱门向外翻出一圈圈柔软的波纹。']
    ],draw(p,t,v,seed){
      const q=frame(p),a=t*tau,b=wave(a);
      const vanishing=u=>v===3?-1.08*(1-u)**2*b:.041*sin(a+seed)*(1-u);
      const run=v===1||v===9?-t:t;
      for(let j=0;j<12;j++){
        const d=wrap(j/12+run*.49),u=.1+d*d*1.21,x=vanishing(u),z=u-1;
        for(let i=0;i<=78;i++){
          const h=i*PI/78,r=u*(v===9?1+.117*b*cos(7*h+a):1);
          q(x+r*1.125*cos(h),.21*u-r*.92*sin(h),1,(.23+.49*d)*sin(PI*d)**.38,z);
        }
        const lit=v===2?near(d-b,.2):.5;
        lamp(q,x,-.71*u,0,lit,z,.013*u);
        const y=.652*u;
        line(q,x-.48*u,y,x+.48*u,y,v===8?4:1,v===8?.18+.78*near(d-wrap(1.9*t),.12):.55,z+.1,24);
      }
      for(let i=0;i<102;i++){
        const u=i/101*1.38,x=vanishing(u);
        for(const d of [-1,1]){
          q(x+d*.39*u,.652*u,0,.85,u-.74);
          q(x+d*.66*u,.41*u,0,.8,u-.78);
          q(x+d*1.18*u,(v===7?.53-.93*b:.53)*u,1,.72,u-.75);
          q(x+d*.69*u,-.38*u,4,v===4?wave(9*u-3*a):.51,u-.83,1.48);
        }
      }
      const s=v===0?.18+.87*ease(t):[1,3,9].includes(v)?1.05-.87*ease(t):.75+.13*b;
      const f=frame(p,vanishing(s),.17*s,s,0,s-.73);
      box(f,-.502,-.656,1.004,1.03,0,.85,.19,62);
      for(const d of [-1,1]){
        const x=.303*d;
        box(f,x-.15,-.509,.3,.384,1,.91,.24,26);
        for(let j=0;j<11;j++)for(let i=0;i<14;i++){
          f(x-.131+j*.026,-.472+i*.025+(v===5?.049*sin(a*3+j*.58+i*.42):0),1,.26,.25);
        }
        lamp(f,d*.33,.147,4,v===8?wave(2*a):.94,.27,.064);
        ring(f,d*.33,.147,.084,.084,4,.75,.28,26);
        box(f,d*(.057+(v===6?.116*b:0))-.055,-.528,.11,.71,0,.77,.34,27);
      }
      if(v===6)for(let i=1;i<5;i++)ring(f,0,-.18,i*.023*b,i*.066*b,4,b,.21,40);
    }},
    {name:'山寺飞檐',dreams:[
      ['檐角挂泉','宝塔的飞檐接住一阵细雨，一层层把水滴递给下面的屋角。'],
      ['七层叠影','宝塔从山门背后舒展开来，越往高处，屋檐越像一行细笔。'],
      ['风铃摇金','檐下悬着的金铃在风中依次偏向一侧，最底下的铃最后才停。'],
      ['山门开一线','门扉向两边退去，一串温暖的小光从高高的台阶上拾级而下。'],
      ['月亮上楼','小小的月轮贴着塔边从底层升高，越过宝顶时放出一圈细光。'],
      ['云隐重檐','薄云穿过塔腰，低处的几重檐渐渐淡去，塔顶成了一座浮岛。'],
      ['屋顶相让','塔身轻轻侧弯，每一重屋檐都向上层让出一点位置，又各自回正。'],
      ['旋转的楼阁','宝塔沿中轴转过一个角度，檐角轮流从前景绕到远处。'],
      ['山上亮灯','一粒光从底层绕塔而上，经过的门窗都在它身后亮了起来。'],
      ['门前一池秋水','山门的倒影从池中展开，每逢檐角落下一滴水，水里的塔就弯一下。']
    ],draw(p,t,v,seed){
      const q=frame(p),a=t*tau,b=wave(a),step=v===1?.085+.096*ease(1.5*t):.174;
      const levels=7,turn=v===7?a*.65:.15;
      for(let j=0;j<levels;j++){
        const x=v===6?.033*j*sin(a+j*.25):0,r=.86-.089*j,y=.38-step*j;
        const light=v===5?.15+.85*ease(j*.34-b):1;
        for(let k=0;k<4;k++){
          const h=turn+k*PI/2;
          for(let i=0;i<29;i++){
            const u=i/28,d=mix(cos(h),cos(h+PI/2),u),z=mix(sin(h),sin(h+PI/2),u);
            const xx=x+r*d,yy=y-.098*(2*u-1)**2+.04*z;
            q(xx,yy,z>0?0:1,light*(.68+.29*z),z*.32);
            q(xx*.77,yy-.055,1,light*.57,z*.31);
          }
          const xx=x+r*cos(h),yy=y-.096+.04*sin(h),z=.31*sin(h);
          const swing=v===2?.063*b*sin(a*3+j*.65+k):0;
          line(q,xx,yy,xx+swing,yy+.083,1,.83*light,z,8);
          lamp(q,xx+swing,yy+.083,4,.84*light,z+.03,.016);
          if(v===0)q(xx,yy+.083+.35*wrap(2.29*t-j*.14+k*.37),0,light,z,1.65);
        }
        for(const d of [-1,1])line(q,x+d*r*.41,y,x+d*r*.41,y+step,1,.67*light,0,13);
        for(let i=-2;i<=2;i++){
          const glow=v===8?ease(t*10-j-i*.1):.38+.38*wave(a+j*.88+i);
          if(j===0&&v===3&&abs(i)<2)continue;
          box(q,x+r*.145*i-.017,y+.039,.034,.067,4,glow*light,.13,5);
        }
      }
      const tip=.38-step*6-.092;
      line(q,0,tip,0,tip-.124,0,.84,.18,12);
      for(let i=-1;i<=1;i++)ring(q,0,tip-.051+i*.028,.034-i*.013,.011,4,.9,.18,16);
      if(v===3){
        for(const d of [-1,1])box(q,d*(.062+.088*b)-.062,.344,.124,.199,0,.92,.21,12);
        for(let i=0;i<16;i++)lamp(q,.077*sin(2*i),.54+.3*wrap(t-i*.034),4,b,.27);
      }
      for(let i=0;i<6;i++)line(q,-.367-i*.09,.568+i*.043,.367+i*.09,.568+i*.043,1,.68,.15+.08*i,70);
      if(v===4)moon(q,.94-.82*t,.387-1.12*t,.116,.42);
      if(v===0)showers(q,a+seed,70,.07);
      if(v===5)for(let i=0;i<380;i++){
        const u=rand(i);
        q(u*2.9-1.45,.5-.74*b+.075*sin(6*u+a)+.15*rand(i+4),0,.31,.44);
      }
      if(v===9){
        for(let j=0;j<5;j++)for(let i=0;i<54;i++){
          const u=i/53-.5;
          q(u*(1.4-j*.19)+.045*sin(a*2+9*j),.58+j*.065+.11*u*u,4,.6-.079*j,.54);
        }
        tide(q,a,.552,.48);
      }
    }},
    {name:'雨夜街市',dreams:[
      ['巷子撑伞','雨线在路中央分开，一把折叠的伞慢慢撑圆，伞沿挂住几粒水珠。'],
      ['两把伞的相遇','两把大小不同的伞从小巷两端走来，擦肩时向彼此轻轻点头。'],
      ['灯笼走街','街灯沿着头顶的电线一盏接一盏亮起来，把窄巷引到最远处的一点。'],
      ['摊贩收篷','两侧的条纹雨篷向墙面缓缓卷起，一条最细的雨线终于落到了街心。'],
      ['水洼收藏霓虹','小巷尽头的招牌沉进积水里，几圈水纹把它分开，片刻后又拼好。'],
      ['路过一推车','街边的双轮手车驮着一小叠灯，从近处慢慢缩进远方的巷口。'],
      ['竹棚搭起夜市','斜向的竹竿在楼面交叉，光从每个结点爬过，把摊位一个个连起来。'],
      ['会呼吸的招牌','没有字的旧招牌从墙上探出，随风小幅摆动，地上的光条也跟着伸缩。'],
      ['一碗热气','街边的一只碗被端到近处，三股薄薄的白气从碗口绕上去，融进雨里。'],
      ['雨停以后','最后一阵雨慢慢退去，伞面合起，檐下只剩一滴水落进还亮着的街心。']
    ],draw(p,t,v,seed){
      const q=frame(p),a=t*tau,b=wave(a);
      for(const d of [-1,1]){
        for(let j=1;j<=5;j++){
          const u=j/5,x=d*(.18+1.24*u),h=.12+.67*u,z=1.29*u-.84;
          const f=frame(p,x,h,.33+.7*u,0,z);
          line(f,0,0,0,-1.62,1,.57,0,60);
          const awning=(v===3?1-.92*b:1),dy=-.37-.39*u;
          for(let i=0;i<5;i++){
            const X=-d*(.29+.036*i)*awning;
            line(f,-d*.034*i,dy-.15,X,dy,i%2?4:0,.68,0,14);
            line(f,X,dy,X,dy+.064,4,.66,0,6);
          }
          const Y=dy-.38;
          const w=v===7?.21+.147*sin(a+j):.183;
          box(f,-d*w-.065,Y,.13,.244,4,.83,.04,17);
          line(f,0,Y,-d*w,Y,1,.65,.03,13);
          if(v===6){
            for(const k of [-1,1])line(f,.17*k,-.07,-.17*k,-1.44,0,ease(2*t+u-.73),.07,68);
            lamp(f,0,-.755,4,near(u-t,.32));
          }
          for(let i=0;i<20;i++)f(-d*(.08+i*w*.083)+.04*sin(27*i-a),i*.009,4,.45*(1-i/20),.21);
        }
        line(q,d*.157,.077,d*.799,.86,1,.71,.21,74);
      }
      if(v===2)for(let j=0;j<3;j++){
        const r=.97-.25*j;
        for(let i=0;i<106;i++){
          const u=i/105,x=(u*2-1)*r,y=-.77+.22*j+.18*sin(PI*u);
          q(x,y,1,.69,.2-j*.3);
          if(i%14===4){
            const f=.15+.85*ease(t*4-j-u);
            ring(q,x,y+.057,.043,.057,4,f,.28-j*.3,27);
            lamp(q,x,y+.054,4,f,.29-j*.3);
          }
        }
      }
      showers(q,a+seed,v===9?floor(80*(1-ease(t*2-.32))):63,.12);
      if([0,1,9].includes(v))for(const d of v===1?[-1,1]:[1]){
        const u=v===0?ease(2*t):v===9?1-ease(2*t-.44):1;
        const s=d<0?.68:.92,X=v===1?d*(1.66*t-.83):.083*sin(a);
        const f=frame(p,X,d<0?-.24:-.02,s,.12*sin(1.48*a)+d*.17*b,d<0?.33:.66);
        for(let j=0;j<8;j++)for(let i=0;i<32;i++){
          const h=tau*j/8,k=i/31,r=(.046+.506*u)*sin(k*PI/2);
          f(r*cos(h),-.21+(.75-.45*u)*(1-cos(PI*k/2))+.083*sin(h)*k,j%2?4:0,.83,.17*sin(h)*k);
          const b1=h+k*tau/8;
          f((.046+.506*u)*cos(b1),.54-.45*u+.083*sin(b1)-.041*sin(PI*k),1,.83,.17*sin(b1));
        }
        line(f,0,-.262,0,.55,0,.81,0,61);
        for(let i=0;i<24;i++)f(-.069+.069*cos(PI*i/23),.55+.09*sin(PI*i/23),4,.91,.12);
      }
      if(v===4||v===9){
        for(let i=0;i<8;i++){
          const u=wrap(t*1.7+i/8),x=v===9?0:.49*sin(i*1.61);
          ring(q,x,.46+.18*cos(i),.34*u,.065*u,0,(1-u)*.94,.52,49);
        }
        if(v===4)for(let i=0;i<387;i++){
          const j=rand(i),x=rand(i+181);
          q(.23*cos(tau*x)+.105*sin(a-j*16),.35+j*.43,4,.12+.55*wave(a-j*16),.47);
        }
      }
      if(v===5){
        const f=frame(p,.21*sin(a),.46-.4*t,1-.66*t,0,.46-.91*t);
        for(const d of [-1,1])ring(f,d*.26,0,.112,.112,0,.84,.03,52);
        box(f,-.37,-.32,.74,.24,1,.9,.03,28);
        for(let i=0;i<5;i++)for(let j=0;j<=i;j++)lamp(f,(j-i*.5)*.116,-.72+.09*i,4,.86,.1,.046);
      }
      if(v===8){
        const f=frame(p,0,.231,.52+.65*ease(2*t),0,.45);
        ring(f,0,0,.388,.088,0,.89,.21,127);
        for(let i=0;i<105;i++)f(.388*cos(i*PI/104),.226*sin(i*PI/104),4,.9,.32);
        for(let j=-1;j<=1;j++)for(let i=0;i<102;i++){
          const u=i/102;
          f(j*.141+u*.115*sin(9*u-2*a+j),-u*.78,0,.82*(1-u),.09*cos(9*u-2*a+j));
        }
      }
    }}
  ];
  return {key:'city',name:'城在潮声里',chapters};
});
