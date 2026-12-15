(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {sin,cos,PI,abs,sqrt,exp,floor}=Math, tau=PI*2;
  const frac=x=>x-floor(x), mix=(a,b,t)=>a+(b-a)*t;
  const unit=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{const q=unit(x);return q*q*(3-2*q);};
  const pulse=(t,c,w)=>exp(-(((t-c)/w)**2));
  const noise=i=>frac(73.41*sin(93.4*i+12.11));
  function box(p,x,y,w,h,c=1,a=.85,z=0){
    p.line(x,y,x+w,y,c,a,z);p.line(x,y+h,x+w,y+h,c,a,z);
    p.line(x,y,x,y+h,c,a,z);p.line(x+w,y,x+w,y+h,c,a,z);
  }
  function star(p,x,y,r,c=4,a=1,z=.4){
    p.line(x-r,y,x+r,y,c,a,z);p.line(x,y-r*1.3,x,y+r*1.3,c,a,z);
    p.dot(x,y,z,0,a,2.2);
  }
  // A bright moving knot followed by a trail of successively fainter points.
  function thread(p,t,path,c=4,len=.25,n=96){
    for(let i=0;i<n;i++){
      const s=i/n,u=t-len*s;
      if(u<0||u>1)continue;
      const [x,y,z=.3]=path(u);
      p.dot(x,y,z,i<4?0:c,(1-s*s)*ease(u*12)*ease((1-u)*12),1.9-s);
    }
  }
  function bead(p,x,y,r,c=4,z=.4,a=1){
    p.ellipse(x,y,r,r,0,c,a,z);
    for(let i=0;i<34;i++){
      const u=i/34,d=r*sqrt(u),k=i*2.4;
      p.dot(x+d*cos(k),y+d*sin(k),z+r*sqrt(1-u),i<5?0:c,a*(1-.45*u),1.22);
    }
  }
  const chapters=[
    {name:'枕边书',dreams:[
      ['墨迹溜走以后','书页摊开，横排的微光从纸边脱落，沿一条弯路飞回书脊。'],
      ['纸浪拍岸','六层薄纸轮流站起，像浪尖一样越过中缝，在另一边躺平。'],
      ['书签垂钓','金色丝带垂进书底，钓起一颗从纸缝里睡醒的珠子。'],
      ['两页之间的隧道','左右页弯向彼此，接起一道拱门。细光从门下穿过。'],
      ['窄行长梦','几行小字越写越短，最后都挤进同一颗发亮的句点里。'],
      ['借一片页角','纸角翻开，手掌大的小书浮出来，复述大书的开合。'],
      ['书脊的温泉','热气从中缝拱出，散成一串带着墨色的透明星泡。'],
      ['等另一半读完','左页先合拢又停在半空，右页的游光从末行赶来。'],
      ['一页空白的重量','纸上的光滴落在书页下方，每落一滴，纸面就低头一次。'],
      ['把段落缝好','一根细光在两页之间往返，给开裂的书脊留下斜斜的针脚。']
    ],draw(p,t,v,seed){
      const k=t*tau,b=sin(k+seed)*.034,mid=.26+b,act=sin(PI*t)**2;
      function page(side,f,z,a,w=1,h=.41){
        for(let j=0;j<11;j++){
          const y=(j/5-1)*h;
          for(let i=0;i<=52;i++){
            const u=i/52,x=side*u*w*cos(f);
            const ridge=.17*sin(PI*u*.87);
            const yy=mid+y*(1+.055*u)-ridge-.48*u*sin(f)+.05*u+b*u+z*.12;
            const edge=i===0||i===52||j===0||j===10;
            if(!edge&&(u<.11||u>.86-.08*(j%3)||v===4&&u>.86-.69*act||v===0&&u>.88-.68*act*ease(t*5-j*.2)))continue;
            p.dot(x,yy,z+u*sin(f)*.35,edge?0:1,a*(edge?.95:.45),edge?1.2:.83);
          }
        }
      }
      for(const side of [-1,1]){
        const f=v===3?act*1.18:v===7&&side<0?act*1.48:v===8?-.17*pulse(frac(t*4),.55,.19):.085*act;
        page(side,f,-.48,1);page(side,f,.15,.55);
        p.curve(0,mid+.46,side*.36,mid+.29,side*.63,mid+.29,side,mid+.46,1,.69);
        p.line(0,mid+.36,0,mid+.45,0,1,.2);
      }
      if(v===0)for(let j=0;j<6;j++)thread(p,t*1.8-j*.14,u=>[(1-u)*(.92+.39*sin(PI*u)),mid-.32+j*.1-.69*sin(PI*u)],4,.38);
      if(v===1)for(let j=0;j<6;j++)page(1,PI*ease(t*2-j*.186),j*.05,.73);
      if(v===2){const y=.81-act*.71;p.curve(0,-.23,.17,0,-.18,y,0,y,4,1,.6);bead(p,0,y,.064);}
      if(v===3){p.curve(-.41,.22,-.47,-.77,.47,-.77,.41,.22,4);thread(p,t,u=>[0,.63-u*.97,.95-1.8*u]);}
      if(v===4)bead(p,.87-.71*act,.24,.042+.092*act);
      if(v===5){const y=-.28-.36*act;for(const d of [-1,1])p.curve(0,y,.12*d,y-.13,.23*d,y-.1,.31*d*cos(k),y,4);}
      if(v===6)for(let j=0;j<12;j++){const q=frac(t*1.5+j/12);p.ellipse(q*.26*sin(q*8+j),mid-q,.014+.083*q,.014+.083*q,0,4,sin(q*PI),.32);}
      if(v===7)thread(p,t,u=>[1-u,.52-.61*u+.07*sin(u*12)]);
      if(v===8)for(let j=0;j<8;j++){const q=frac(t*3+j/8);bead(p,(j-3.5)*.22,.46+.39*q*q,.026,4,.4,sin(q*PI));}
      if(v===9)for(let i=0;i<10;i++){const x=i%2?.115:-.115;p.line(x,mid-.4+i*.08,-x,mid-.32+i*.08,4,ease(t*14-i),.59);}
    }},
    {name:'记忆抽屉',dreams:[
      ['昨天忘了关灯','柜子深处亮起一束斜光，一格抽屉缓缓探头，灯光才漫出来。'],
      ['归档的涟漪','一只把手轻轻震动，周围抽屉像多米诺骨牌一样依次打开。'],
      ['抖掉的碎屑','最下面的抽屉吐出一把金屑，尘埃犹豫片刻，掉头飞回。'],
      ['借用一格冬天','柜子右侧伸出长而薄的冰屉，几根冰棱在屉底悄悄生长。'],
      ['失物招领口','一粒光沿着每格抽屉的把手找路，在最熟悉的地方停下。'],
      ['夜里的双人舞','两列抽屉一前一后迈步，柜脚始终留在地面。'],
      ['一寸房间','最中间的抽屉滑开，里面还有一只更小的三层柜。'],
      ['藏在背面的纸条','几枚卡片从柜顶升起，依次倾向月光，再缩回原处。'],
      ['钥匙在做梦','一把小钥匙从左侧浮来，触碰锁孔后九格抽屉一起松动。'],
      ['柜脚生根','柜底垂下弯曲的金线，数到第九根时，整个柜子缓缓浮起。']
    ],draw(p,t,v,seed){
      const k=t*tau,q=sin(PI*t)**2,y0=v===9?-.12*q:0;
      box(p,-.78,-.63+y0,1.56,1.26,0);box(p,-.82,-.67+y0,1.64,1.34,1,.6,-.2);
      for(const d of [-1,1])box(p,d*.69-.041,.67+y0,.082,.089);
      for(let i=0;i<9;i++){
        const j=i%3,r=floor(i/3);
        const shift=[i===2?q:0,pulse(t,i*.084+.16,.19),i===7?q:0,i===5?q:0,pulse(t,.07+i*.108,.1),
          .5+.5*sin(k+j*PI+r*.6),i===4?q:0,i<3?q*.34:0,ease(t*6-2)*(.46+.36*sin(k*2+i*.46)),q*.24][v];
        const x=(j-1)*.51-.227,y=(r-1)*.402-.175+y0;
        const a=x+shift*(v===3?.53:.21),b=y+shift*.124;
        box(p,x,y,.454,.35,1,.34,-.21);box(p,a,b,.454,.35,shift>.52?4:1,.89,shift*.74);
        p.line(x,y,a,b,0,.65);p.line(x+.454,y,a+.454,b,0,.65);
        p.ellipse(a+.227,b+.17,.061,.028,0,0,.96,shift*.74+.025);
        if(v===0&&i===2)for(let h=0;h<8;h++)p.line(a+.21,b+.16,1.44,.12*h-.8,4,.38*q);
        if(v===3&&i===5)for(let h=0;h<5;h++){const x1=a+.06+h*.08;p.line(x1,b+.35,x1,b+.35+q*(.2+.25*noise(h)),0,.9);}
        if(v===6&&i===4)for(let h=0;h<3;h++)box(p,a+.11,b+.04+h*.091,.24,.074,4,q,.9);
      }
      if(v===2)for(let i=0;i<145;i++)p.dot(.21+sin(i*9)*q*.81,.42+.43*q*noise(i+seed),.53,4,.85*q,1.19);
      if(v===4){const f=8*ease((t-.06)/.84),i=floor(f),a=ease(frac(f));bead(p,mix(i%3,(i+1)%3,a)*.51-.34,(mix(floor(i/3),floor((i+1)/3),a)-1)*.402+.11,.052);}
      if(v===7)for(let i=-1;i<=1;i++){const h=.12+.2*q;box(p,i*.5-.14+.12*sin(k+i),-.56-h,.28,h,4,q,.41);}
      if(v===8){const x=-1.35+.8*ease(t*2.4);p.ellipse(x,0,.12,.12,0,4,1,.85);p.line(x+.12,0,x+.55,0,4,1,.85);for(const h of [.41,.5])p.line(x+h,0,x+h,.09,4,1,.85);}
      if(v===9)for(let i=-4;i<=4;i++)p.curve(i*.15,.66+y0,i*.18,.73,i*.21,.69,i*.25,.87,4,q);
    }},
    {name:'遗忘小径',dreams:[
      ['留一条回来的线','微光转过迷宫的四个门，留下一串越走越长的脚印。'],
      ['会绕路的墙','游光走近时，左右两片围墙像门帘一样向外让开。'],
      ['隔墙相认','两粒蓝光从相反的入口出发，同时抵达墙边的同一点。'],
      ['心房的出口','金线沿着迷宫外沿寻找缺口，从最右边的墙角漏出去。'],
      ['把死胡同装进梦里','走廊一层层收短，包在最深处的一颗光点却越来越大。'],
      ['搬走一堵墙','几段横墙垂直升起，暂时为迷失的亮点腾出一条直路。'],
      ['盲走的回声','金线消失以后，经过的路口依次亮起同心的回声。'],
      ['折起地图','平铺的小径沿中线轻轻对折，左右两个终点凑在一起。'],
      ['灰尘里的捷径','细小光屑从围墙上方越过，在另一侧画出比正路短得多的弧线。'],
      ['门后又一扇门','沿地板滑来的光碰到一排小门，门扇逐层朝深处旋开。']
    ],draw(p,t,v,seed){
      const q=sin(PI*t)**2,k=t*tau;
      const way=[[-1.39,.64],[-.97,.64],[-.97,-.27],[-.62,-.27],[-.62,.31],[-.19,.31],[-.19,-.55],[.55,-.55],[.55,.35],[.96,.35],[.96,-.3],[1.38,-.3]];
      const path=u=>{const h=Math.min(10.9999,11*u),n=floor(h);return way[n].map((x,j)=>mix(x,way[n+1][j],h-n));};
      for(let i=0;i<7;i++){
        const x=(i-3)*.376;
        const wig=v===1?.16*pulse(t,.12+i*.13,.13):0;
        const a=x*(v===7?1-.6*q:v===4?1-.41*q:1)+(i%2?-wig:wig);
        const dir=i%2?1:-1;
        const y=.73*dir,h=-dir*(.83+.29*noise(i+seed))*(v===4?1-.5*q:1);
        const z=v===7?.25*abs(i-3)*q:0;
        for(const lift of [0,.066]){
          p.line(a,y-lift,a,y+h-lift,1,lift?.99:.55,z);
          p.line(a,y-lift,a+.22*dir,y-lift,0,.86,z);
          const b=y+h-lift-(v===5?.21*q:0);
          p.line(a,b,a+.21*dir,b,1,.72,z);
        }
        if(v===6)p.ellipse(a,y+h,.17*frac(2*t-i/7),.12*frac(2*t-i/7),0,4,sin(PI*frac(2*t-i/7)));
        if(v===9){const u=ease(t*4-i*.43);box(p,a-.105,-.24,.21,.45,4,.79,.32);p.line(a-.105,-.24,a-.105+.21*cos(u*PI/2),.2,0,.91,.39);}
      }
      for(const d of [-1,1])p.line(-1.35,.758*d,1.35,.758*d,1,.65);
      if(v===2){thread(p,.53*t,path);thread(p,.53*t,u=>path(1-u),0);}
      else if(v===3)thread(p,t,u=>u<.4?[-1.3,-.7+u*3.51]:[-1.3+(u-.4)*4.65,.71],4,.68);
      else if(v===4)bead(p,0,0,.04+.19*q);
      else if(v===5||v===9)thread(p,t,u=>[-1.5+3*u,.27-.51*q]);
      else if(v===8)for(let j=0;j<7;j++)thread(p,t*1.5-.04*j,u=>[-1.3+2.6*u,.52-(1+.04*j)*sin(u*PI),.73*sin(u*PI)],4,.44);
      else thread(p,t,path,4,v===0?.9:.32,165);
    }},
    {name:'睡沙',dreams:[
      ['悄悄倒流的午后','漏下的沙在半空停住，顺着原来的细路往上爬。'],
      ['双份的等待','沙漏长出两道交缠的金丝，细丝轮流把上半部的光送到底下。'],
      ['被风借走的一秒','一撮沙从腰间的缺口吹走，绕过玻璃外壁才回到底座。'],
      ['钟摆没有上班','沙漏像摇床一样轻晃，几颗明亮的沙子故意落在后面。'],
      ['有一粒不肯长大','细流渐渐停下，最后一颗沙在窄口膨胀成半透明的果实。'],
      ['睡沙堆起一座山','落沙中心的山脊升高，山顶被一束不断漂移的光擦亮。'],
      ['夜班接力','两座沙漏面向彼此，一条高高的沙桥接走剩下的星光。'],
      ['漏斗的潮汐','沙面变成柔软的浪，顺着瓶口一下一下地拍打玻璃。'],
      ['借来的重力','玻璃缓缓翻身，细沙朝另一个方向坠去，填满崭新的底部。'],
      ['让这一刻慢些走','窄口放出大小不同的光泡，每一颗都在下落中裹住几粒沙。']
    ],draw(p,t,v,seed){
      const a=tau*t,q=sin(t*PI)**2;
      function glass(cx,s,sign){
        const rot=v===3?.24*sin(a):v===8?PI*ease((t-.29)*2.5):0;
        const c=cos(rot),d=sin(rot),level=v===0?q:sign>0?t:1-t;
        function dot(x,y,z,col,alpha,size=1){p.dot(cx+s*(x*c-y*d),s*(x*d+y*c),z,col,alpha,size);}
        for(const b of [-1,1]){
          for(let i=0;i<=100;i++){
            const u=i/100,h=u*.68,r=.043+.445*sin(u*PI*.62)**1.4;
            for(const side of [-1,1]){
              dot(r*side,h*b,.16,0,.93);
              dot(r*side*.9,h*b,-.21,1,.42);
            }
            for(let l=0;l<3;l++)dot((u-.5)*(l===1?1.17:1.09),b*(.68+l*.043),.1,1,.95);
          }
          for(let j=0;j<390;j++){
            const u=noise(j+seed),w=noise(j+40),x=(w-.5)*.78;
            const high=b>0?level:1-level;
            let h=.674-.42*high*u;
            if(v===5&&b>0)h-=.19*(1-abs(x)*2.55)*q;
            if(v===7)h-=.07*sin(a*2+x*10)*high*u;
            const limit=.043+.445*sin(h/.68*PI*.62)**1.4;
            dot(x*limit/.49,h*b,.33*noise(j+6),4,Math.min(.95,high*4)*(.5+.5*w));
          }
        }
        for(let j=0;j<152;j++){
          const u=frac(j/152+level*5),x=(noise(j)-.5)*.035;
          const drift=v===1?.108*sin(u*7+2*a+j%2*PI)*u:v===3?.13*u*sin(4*a-u):0;
          dot(x+drift,.63*u*u,.25,4,(v===4?1-q:1)*(.4+.6*noise(j)));
        }
      }
      if(v===6){
        glass(-.72,.81,1);glass(.72,.81,-1);
        thread(p,frac(t*2),u=>[1.44*u-.72,-.48-.38*sin(u*PI)],4,.77,166);
      }else glass(0,v===8?.94:1,1);
      if(v===2)for(let i=0;i<4;i++)thread(p,t*1.33-i*.045,u=>[sin(u*PI)*(.86+.065*i),u*.7-.19*sin(tau*u)],4,.49);
      if(v===4)bead(p,0,0,.025+.16*q);
      if(v===5)thread(p,frac(t*2),u=>[.64*u-.32,.33-.17*sin(PI*u)]);
      if(v===9)for(let i=0;i<7;i++){const x=frac(i/7+2*t),r=.031+.057*sin(x*PI);p.ellipse(x*.24*sin(x*8+i),x*.61,r,r,0,0,sin(x*PI),.45);}
    }},
    {name:'无人对弈',dreams:[
      ['单独赶路的兵','一枚棋子走完空旷的长盘，走到对岸时，头顶开出一朵光。'],
      ['一手落在昨天','白棋悬在棋格上方，忽然轻轻倒退，留下几枚逐渐消散的旧影。'],
      ['马的第九步','小马越过一枚更高的棋子，落在拐过一个弯的格子上。'],
      ['把边界卷起来','棋盘两翼朝中心卷起，边缘的棋子慢慢变成邻居。'],
      ['轮到影子了','两枚棋子隔着棋盘交换位置，它们的影子却在中途相认。'],
      ['沿斜线散步','一排细碎的亮点划过对角线，每经过一格，便唤醒一位同伴。'],
      ['平局时的礼节','两列棋子同时低头，彼此之间的空格次第亮起。'],
      ['一场很轻的地震','一枚金子落下，整张棋盘从落点开始起伏，再慢慢铺平。'],
      ['棋手睡着的那步','一枚棋子迟迟没有落地，绕着悬停的位置画出一圈斜斜的光。'],
      ['下完棋才涨潮','底下的线一行行浮起，把整盘棋轻轻托到水面。']
    ],draw(p,t,v,seed){
      const k=tau*t,q=sin(t*PI)**2;
      function place(x,y){
        const r=sqrt(x*x+(y-1)**2);
        const lift=v===3?x*x*.033*q:v===7?.14*pulse(r,9*t-1,1):v===9?.13*cos(k*1.5-y)*q:0;
        return [x*(.28+.019*y)*(v===3?1-q*x*x*.028:1),.14+.16*y-lift,.17*y];
      }
      for(let d=0;d<2;d++)for(let i=-3;i<=3;i++)for(let j=0;j<120;j++){
        const u=j*.05-3,[x,y,z]=d?place(i,u):place(u,i);
        p.dot(x,y,z,1,(i===-3||i===3)?.95:.58,1.07);
      }
      function pawn(a,b,col,h=0,bow=0,alpha=.9){
        const [x,y,z]=place(a,b),r=.071+b*.006;
        p.ellipse(x,y,r*1.53,r*.55,0,col,.34*alpha,z);
        for(let i=0;i<6;i++){
          const u=i/6,w=r*(.41+abs(u-.54)*1.49);
          p.ellipse(x+bow*u,y-u*.164-h,w,w*.38,0,col,alpha,z+.032);
        }
        bead(p,x+bow,y-.208-h,.073,col,z+.09,alpha);
      }
      if(v===0){const y=2.5-5*ease(t*1.4);pawn(0,y,4,.11*sin(PI*frac(t*5)));star(p,0,-.64,.127,4,ease((t-.62)*5));}
      if(v===1)for(let j=6;j>=0;j--)pawn(2.33-4.66*ease(t*1.7-j*.056),.5,0,.12*q,0,1-j/7);
      if(v===2){pawn(.5,.5,1);pawn(-1.5+3*ease(t),.5+ease(t),4,.58*q);}
      if(v===3||v===9)for(let i=-2.5;i<3;i++)pawn(i,-.5,i<0?0:4);
      if(v===4)for(const s of [-1,1])pawn(s*2.5*cos(PI*t),s*.5,s>0?4:0,.45*q);
      if(v===5)for(let j=0;j<6;j++)pawn(j-2.5,j-2.5,j%2?4:0,.11*pulse(t,j*.13+.14,.13),0,.2+.8*ease(t*7-j));
      if(v===6)for(let j=-2;j<=2;j++){
        for(const d of [-1,1])pawn(1.5*d,j,d>0?4:0,0,-.13*q*d);
        const [x,y]=place(0,j);star(p,x,y,.056,4,pulse(t,.5+j*.149,.146));
      }
      if(v===7)pawn(0,1,4,.48*(1-ease(t*8)));
      if(v===8){pawn(0,0,4,.33+.072*cos(k));p.ellipse(0,-.33,.41,.11,.39*sin(k),1,.92);bead(p,.4*cos(k),-.33+.118*sin(k),.042);}
    }},
    {name:'神经驿站',dreams:[
      ['神经元的晚安吻','两束弯曲的触须相向伸长，亮点越过一线空隙，另一边才亮起来。'],
      ['犹豫的岔口','一段细光在岔路口停住，最后同时走向三条熟悉的小径。'],
      ['来自左耳的海风','一阵凉意贴着神经纤维从左向右拂过，把细枝轻轻吹弯。'],
      ['把秘密传回去','从最远的枝梢开始，小小的亮点逆行回到发光的细胞核里。'],
      ['忘掉一条小路','许多根触须慢慢退回，只有一根还牵着旧时的亮点。'],
      ['隔夜的回电','两个很远的节点碰不到彼此，第三个小节点飘来，替它们接上传话的路。'],
      ['把念头藏进鞘里','一串胶囊沿纤维逐段扣上，只让细光从两节之间透出来。'],
      ['梦在两端呼吸','一对发亮的细胞核交替舒张，像在共用一次深长的呼吸。'],
      ['一阵好奇','神经末梢朝着一颗游动的亮珠悄悄靠拢，亮珠一走，它们又各自散开。'],
      ['走错路的萤光','一个信号从主干绕出去，先在上下两端打个转，才把消息送到。']
    ],draw(p,t,v,seed){
      const k=t*tau,q=sin(t*PI)**2,span=v===5?.84:.71;
      const target=.38*sin(k);
      for(const d of [-1,1]){
        const cx=d*span,cy=.09*sin(k+d),r=.143*(1+(v===7?.43*d*sin(k):.08*cos(k)));
        const glow=v===0&&d>0?.27+.71*ease((t-.44)*7):.93;
        for(let i=0;i<290;i++){
          const u=2*i/290-1,rad=sqrt(1-u*u),a=i*2.39996+k*.3;
          p.dot(cx+r*rad*cos(a),cy+r*u,r*rad*sin(a),i%7===0?0:2,glow,1.09);
        }
        bead(p,cx,cy,.056,4,.35,glow);
        for(let i=0;i<13;i++){
          const a=(i/12-.5)*PI*1.61+.08*sin(k+i),l=(.48+.167*noise(i+seed))*(v===4&&i!==6?1-q*.82:1);
          const x=cx+d*l*cos(a),y=cy+l*sin(a);
          const endY=v===8?mix(y,target,.43*q):y;
          const bend=v===2?.16*sin(k*2-a):.06*sin(i+k);
          p.curve(cx,cy,cx+.17*d*cos(a),cy+.15*sin(a)+bend,x-d*.16,endY-bend,x,endY,2,.71*glow,-.24);
          for(const s of [-1,1])p.line(x,endY,x+d*.094*cos(a+s*.57),endY+.095*sin(a+s*.57),1,.91*glow,.11);
          if(v===3||v===1&&i%6===0)thread(p,v===3?frac(1.6*t+i*.113):(t-.34)*1.8,
            u=>[mix(cx,x,v===3?1-u:u),mix(cy,endY,v===3?1-u:u)],4,.42,32);
        }
        const x=d*(v===0?.28-.25*q:v===5?.29:.045);
        for(let i=0;i<3;i++)p.curve(cx,cy,cx*.6,cy+i*.039,x*1.4,-.12+i*.068,x,0,1,.85,.03*i);
      }
      if(v===5)bead(p,0,-.56*(1-q),.15,2);
      if(v===6)for(let i=-4;i<=4;i++)p.ellipse(i*.136,0,.058,.044,0,0,ease(14*t-i-4));
      if(v===8)bead(p,1.42*cos(k),target,.065,4);
      thread(p,v===3?1-t:t,u=>[span*(u*2-1),v===9?.39*sin(u*tau):.029*sin(u*PI*3)],4,.29,131);
    }},
    {name:'未寄的信',dreams:[
      ['收信人还在梦里','信封的尖角慢慢掀起，探出一页空白，听不到脚步又缩回来。'],
      ['邮票逃跑了','长出齿边的小纸片脱离信封，晃晃悠悠地往高处溜。'],
      ['蜡封里的指纹','一粒金光滴在信口，沿着细细的指纹一圈圈填满封印。'],
      ['一张复写纸','母信封轻轻摇晃，身后分出两个更小的影子，各走一条归途。'],
      ['没有落下的句号','短短的字行从信封里升起，末尾的点悬在上方，迟迟不肯落笔。'],
      ['读信的雨','开口朝上的信接住一场细雨，点滴聚成半页泛光的水纹。'],
      ['想念的折痕','一根光线沿旧折痕走一圈，把信四周松开的角重新压平。'],
      ['纸背的潮声','信纸从左往右起伏，露出封口背后一小片闪动的水面。'],
      ['地址是一条曲线','一条邮路从信封引出，穿过四个悬空的光站，打了个结又回来。'],
      ['塞不下的晚霞','橙色的细丝从信口一点点拱出来，铺成一把轻薄的扇子。']
    ],draw(p,t,v,seed){
      const q=sin(t*PI)**2,k=t*tau;
      function letter(x,y,s,open,z,alpha){
        const h=.47*s,w=.815*s,b=y-h,c=y+h,top=y+.073*s-.95*open*s;
        box(p,x-w,b,2*w,2*h,1,alpha,z);
        for(const d of [-1,1]){
          p.line(x-w*d,b,x,top,0,alpha,z+.08);
          p.line(x-w*d,c,x-d*.185*s,y-.046*s,1,alpha,z+.04);
          p.line(x-w*d,c+.034*s,x,c+.034*s,1,.6*alpha,z);
        }
        for(let i=0;i<480;i++){
          const u=noise(i),dy=noise(i+33)*.92;
          p.dot(x+(u*2-1)*w,y+h*(dy*2-1),z-.05,1,.28*alpha,.87);
        }
      }
      const open=[q,.07,0,.12,q,.87,.09,.54*q,.08,.61*q][v],y=.11+.21*open;
      letter(0,y,1,open,0,.93);
      if(v===0||v===4){
        const top=y-.38-.59*q;
        box(p,-.62,top,1.24,.57,0,q,.08);
        if(v===4){
          for(let i=0;i<4;i++)p.line(-.44,top+.13+i*.096,.38-.037*i,top+.13+i*.096,1,q,.11);
          bead(p,.34,top+.26+.13*cos(2*k),.034,4,.32,q);
        }
      }
      if(v===1){const x=.43+.71*q,b=y-.39-.42*q;box(p,x,b,.26,.29,4,.95,.3);for(let i=1;i<6;i++)for(const s of [0,.26])p.ellipse(x+s,b+i*.048,.014,.018,0,0,.92);bead(p,x+.13,b+.14,.052);}
      if(v===2){const r=.14*ease(t*3);bead(p,0,.16-.95*(1-ease(t*4)),.057);for(let i=0;i<320;i++){const u=i/320,a=9*PI*u;p.dot(u*r*cos(a),.16+u*r*sin(a),.4,4,ease(3*t-u),1.02);}}
      if(v===3)for(const d of [-1,1])letter(d*1.19*q,y-.62*q,.43,.09,-.41,q);
      if(v===5){
        for(let i=0;i<65;i++){const b=frac(t*2+noise(i));p.line(noise(i+seed)*1.47-.74,-.83+b*.78,noise(i+seed)*1.47-.75,-.77+b*.78,0,.62);}
        for(let i=0;i<4;i++)p.ellipse(0,.16+i*.048,.47+.17*sin(k+i),.038,0,4,.87,.39);
      }
      if(v===6)thread(p,t,u=>[.81*cos(tau*u),.11+.46*sin(tau*u)],4,.55);
      if(v===7)for(let i=0;i<780;i++){const u=i/780,a=u*14+k*2;p.dot((u-.5)*1.43,.12+.14*sin(a)+.12*noise(i),.38,2,.72);}
      if(v===8){
        const path=u=>[1.27*sin(tau*u),.15+.58*sin(2*tau*u)];
        for(const u of [.12,.34,.62,.84])bead(p,...path(u),.04);
        thread(p,t,path,4,.75,271);
      }
      if(v===9)for(let i=0;i<23;i++){const a=i/11-1;p.curve(0,0,a*.32,-.31,a*.45,-.67*q,a*1.03*q,-.8*q+a*a*.42,4,q*.8,.27);}
    }},
    {name:'醒来之前',dreams:[
      ['半杯云的温度','热茶上方的雾丝慢慢抱拢，聚成一朵会呼吸的小云。'],
      ['被搅动的想法','细长的匙子在杯中绕行，三圈明亮的水纹追着它转。'],
      ['落一块月光','带着斜影的小糖块缓缓落入杯口，在茶面上激起一双细小的耳朵。'],
      ['茶包在潜水','一根线牵着细小的茶包降到杯底，茶色沿着它的来路晕开。'],
      ['另一只杯耳','杯把的影子从左边长出来，试探着握住一团暖光。'],
      ['茶碟上的航行','茶杯在长长的碟子上从一头滑到另一头，身后跟着一串微波。'],
      ['捧住第一声哈欠','杯口越来越宽，吐出一个慢悠悠的大气泡，随后又轻轻合上。'],
      ['倒进杯子里的清晨','斜着落下的一束微光像细流一样汇入杯底，杯里的光面逐渐升高。'],
      ['蒸汽写的无字诗','两股热气相互绕行，线头散成明亮的粉末，轻轻洒回桌面。'],
      ['涟漪忘了停','一颗水滴从很高的地方落下，杯口的涟漪越过杯壁，把碟子也推亮。']
    ],draw(p,t,v,seed){
      const k=tau*t,q=sin(PI*t)**2,x=v===5?-.47*cos(PI*t):0,r=.61+(v===6?.14*q:0);
      p.ellipse(0,.61,1.08,.171,0,1,.86);p.ellipse(0,.64,.98,.124,0,1,.52);
      for(let j=0;j<12;j++){
        const u=j/11,y=-.061+u*.61,w=r*(1-.4*u*u);
        p.ellipse(x,y,w,.116*(1-.36*u),0,j===0?0:1,j%11===0?.93:.33,0);
      }
      for(const d of [-1,1]){
        p.curve(x+d*r,-.061,x+d*r,.22,x+d*r*.88,.42,x+d*r*.6,.55,0);
        if(d>0||v===4){const f=d<0?q:1;p.curve(x+d*r,.031,x+d*(r+.53*f),-.18,x+d*(r+.38*f),.39,x+d*r*.81,.39,1,f,.18);}
      }
      const steam=v===8?5:3;
      for(let n=0;n<steam;n++)for(let i=0;i<94;i++){
        const u=i/94,w=.071+u*.053,a=u*6-k*1.6+n*2;
        p.dot(x+(n-(steam-1)/2)*.155+w*sin(a),-.14-u*.64,.16*cos(a),v===8?4:0,(1-u)*.66,1.13);
      }
      if(v===0)for(let i=-2;i<=2;i++)p.ellipse(i*.138,-.59+.027*i*i,.132+.032*sin(k+i),.12+.055*q,0,0,.72*q);
      if(v===1){const sx=.32*cos(k*2),b=.04*sin(k*2);p.line(sx,b,sx*1.5,-.72,4,1,.32);for(let i=0;i<3;i++)p.ellipse(sx*.53,b-.06,.16+i*.103,.03+i*.016,0,4,.95,.41);}
      if(v===2){const y=-.79+.74*ease(t*2.25);box(p,-.078,y,.156,.15,4,1-q*.66,.42);for(const d of [-1,1])p.curve(0,0,d*.25,-.54*q,d*.44,-.39*q,d*.51,-.08,4,pulse(t,.46,.2),.39);}
      if(v===3){const a=-.49+.71*q;p.curve(.58,.04,.31,-.28,.11,a,.083,a,0,.91,.67);box(p,-.016,a,.21,.24,4,.97,.73);p.ellipse(.083,a+.11,.21*q,.16*q,0,4,.69,.71);}
      if(v===4)bead(p,-.78,-.12+.39*q,.104,4,.21,q);
      if(v===5)for(let i=0;i<6;i++)p.ellipse(x-.12*i,.58,.08*i,.044,0,4,q*(1-i/7));
      if(v===6)p.ellipse(0,-.13-t*.55,.255*q,.26*q,0,4,q,.46);
      if(v===7){p.curve(-1.15,-.71,-.58,-.72,-.33,-.64,0,.27,4,.91*q,.62);for(let i=0;i<8;i++)p.ellipse(0,.44-.47*t+i*.008,.37+.12*t,.067,0,4,.41,.53);}
      if(v===8)for(let i=0;i<66;i++){const u=frac(k*.25+noise(i));p.dot((noise(i+1)-.5)*1.42*u,-.77+.72*u*u,.28,4,sin(PI*u),1.23);}
      if(v===9){bead(p,0,-.79+.72*ease(2.85*t),.043,4,.48,1-ease(8*t-3));for(let i=0;i<4;i++){const u=ease(t*2-.56-i*.13);p.ellipse(0,-.07+.65*u*u,.051+u*1.06,.13*u,0,4,sin(u*PI),.66);}}
    }},
    {name:'开梦的钥匙',dreams:[
      ['锁孔里的银河','一枚古钥匙穿过一小片暗处，匙环里藏着的星屑跟着旋转起来。'],
      ['梦有两把钥匙','上下两枚钥匙背向而行，临别时轻轻碰一下彼此的齿尖。'],
      ['名字藏在齿缝','微光走过钥匙的每一道齿痕，在最深的一道里躲了好久。'],
      ['把自己交给门','细长的钥匙浮向一扇发光的门，门把手在它抵达前悄悄松开。'],
      ['生长中的齿纹','一枚尚未长出齿的钥匙把光送到末端，慢慢长出深浅不同的五道齿。'],
      ['匙环上的秋千','一颗小珠挂在环底，轻轻往复摆动，悄悄把整把钥匙带歪。'],
      ['背面也有花纹','钥匙顺着长轴转身，背面那排尘封的齿纹终于见到光。'],
      ['短梦共用一把锁','三把小钥匙排着队探向锁孔，第二把碰到边缘，锁芯马上亮了起来。'],
      ['纸门留缝','匙尖挑起一道纸门的小缝，另一边的光沿缝隙伸出手指。'],
      ['留给清晨的线索','钥匙化成点点微光，最亮的几颗沿原来的轮廓重新描出齿尖。']
    ],draw(p,t,v,seed){
      const k=tau*t,q=sin(PI*t)**2;
      function key(x,y,s,d,roll){
        const c=cos(roll),b=sin(roll),a=v===9?.98-.78*q:.86;
        function at(u,w){return [x+s*(d*u*c-w*b),y+s*(u*d*b+w*c)];}
        function line(u,w,h,l,tone=4){const [ax,ay]=at(u,w),[bx,by]=at(h,l);p.line(ax,ay,bx,by,tone,a,.18);}
        const [cx,cy]=at(-.64,0),tilt=v===6?cos(k):1;
        for(let i=0;i<5;i++)p.ellipse(cx,cy,(.32-i*.021)*s,(.32-i*.021)*s*(.15+.85*abs(tilt)),roll,i===0?0:4,a,.053*i);
        for(let i=-2;i<=2;i++)line(-.39,i*.026,.92,i*.026,i%2?0:4);
        for(let j=0;j<5;j++){
          const u=.32+.12*j,w=(.12+.17*noise(j+seed))*tilt*(v===4?ease(t*5-j*.76):1);
          line(u,0,u,w);line(u,w,u+.077,w);line(u+.077,w,u+.077,0);
        }
        if(v===0)for(let j=0;j<218;j++){
          const r=.19*sqrt(j/218),f=k+2.4*j+r*31;
          p.dot(cx+r*cos(f),cy+r*sin(f),r,1,.89,1.25);
        }
      }
      if(v===1)for(const d of [-1,1])key(d*(.953-.42*q),d*.19,.61,-d,-.36*q);
      else if(v===7)for(let i=-1;i<2;i++)key(-.58+.44*pulse(t,.46+i*.26,.144),i*.55,.55,1,0);
      else key(v===3||v===8?-.51+.53*q:0,v===5?-.132:0,1,1,v===5?.165*sin(k*1.6):-.066);
      if(v===2||v===9)thread(p,t,u=>[.27+.59*u,.09+abs(sin(u*PI*5))*.17],0,.57);
      if(v===3||v===7||v===8){
        const x=v===7?.44:.98;
        box(p,x-.15,-.67,.68,1.37,1,.64,-.3);
        p.ellipse(x,-.03,.102,.102,0,0,.96,.1);
        for(const d of [-1,1])p.line(x+d*.04,.061,x+d*.102,.26,0,.91);
        p.line(x-.102,.26,x+.102,.26,0,.91);
        if(v===3)p.ellipse(x+.19,-.03-.124*q,.19,.044,-.59*q,4,.81);
        if(v===7)bead(p,x,-.03,.08,4,.36,pulse(t,.46,.132));
        if(v===8)for(let i=-6;i<=6;i++)p.line(x-.14,.063*i,x-.12-.47*q,.11*i,0,q*.74);
      }
      if(v===5){const x=-.64+.31*sin(k*1.6);p.line(-.64,.137,x,.58,0);bead(p,x,.58,.083);}
    }},
    {name:'眼睑之后',dreams:[
      ['最后一盏灯睡了','眼睛慢慢合拢，虹膜里的金光从睫毛下面钻出，静静停在眼角。'],
      ['闭眼也能看见','眼皮闭合，一座比刚才更亮的小小星群浮现在眼睛上方。'],
      ['左看右看的梦','一小团光从视野左侧滑到右侧，眼珠迟了半拍才追上。'],
      ['收好最后一滴海','一滴泪从下眼睑坠下，在快要离开的时候散成柔软的水纹。'],
      ['瞳孔里的走廊','虹膜一层层向深处退去，中央留着一枚小小的亮点，仿佛门还开着。'],
      ['把月亮眨弯','圆形的高光在眼睛里漂移，眼睑合拢时刚好把它剪成一弯新月。'],
      ['睫毛接住了光','细小光粒从高处飘落，在每一根睫毛上排好，随它们一起低头。'],
      ['在自己的梦里醒来','瞳孔里睁开另一只眼，外面的眼睛却困得快要闭上。'],
      ['睡眠时的信号','眼睛静静合着，一段微小的光波顺着眼睑流过，穿过眼尾时变得平静。'],
      ['藏进清晨的微笑','下眼睑向上抬起，眯成两端翘起的笑眼，瞳孔里的光散作几颗细星。']
    ],draw(p,t,v,seed){
      const k=tau*t,q=sin(PI*t)**2,close=ease((t-.24)*2.44);
      const open=[1-.97*close,1-.94*q,.91,.78+.12*sin(k),.94,.92-.65*q,.85-.68*q,1-.57*q,.074,.91-.81*q][v];
      const x0=v===2?-.55*cos(PI*ease((t-.1)*1.18)):.071*sin(k);
      const arc=v===9?.2*q:.147*(1-open);
      function lid(x,d){const f=1-(x/1.19)**2;return (arc+d*open*.59)*f;}
      for(let i=0;i<231;i++){
        const x=(i/115-1)*1.19;
        for(const d of [-1,1]){
          const y=lid(x,d);
          for(let j=0;j<3;j++)p.dot(x,y+d*j*.017,.15+j*.05,j===0?0:1,1-j*.24,1.2);
          if(d<0&&i%10===0){
            const tip=x*1.093,h=.075+.069*abs(x);
            p.line(x,y,tip,y-h,1,.8);
            if(v===6){const u=ease(t*4-noise(i+seed)*1.7);p.dot(tip,mix(-.85,y-h,u),.27,4,.93,1.67);}
          }
        }
      }
      for(let i=0;i<121;i++){
        const a=tau*i/121;
        for(let j=0;j<10;j++){
          const r=.15+j*.027+.036*sin(a*7+k)*j/10,x=x0+r*cos(a),y=r*sin(a);
          if(y>lid(x,-1)&&y<lid(x,1))p.dot(x,y,.11,1,.49+.43*noise(i),j%9===0?1.43:.89);
        }
      }
      if(v===0)bead(p,mix(x0,1.1,close),.13*sin(PI*close),.045);
      if(v===1||v===9)for(let i=0;i<12;i++)star(p,(noise(i)-.5)*2.26,-q*(.17+.54*noise(i+19)),.023+.03*noise(i+3),4,q);
      if(v===2)bead(p,-1.39*cos(PI*t),-.47-.29*sin(PI*t),.083,4);
      if(v===3){const h=.39+.388*q;bead(p,.65,h,.058,4,.48,1-q*.39);p.ellipse(.65,.807,.48*q,.074*q,0,4,q);}
      if(v===4){for(let i=0;i<6;i++){const u=frac(t+i/6);p.ellipse(x0,0,.37*u,.37*u,0,4,sin(PI*u),u-.55);}bead(p,x0,0,.042);}
      if(v===5)for(let i=0;i<250;i++){const u=i/250*tau,x=x0+.098+.133*cos(u),y=-.15+.133*sin(u);if(y>lid(x,-1))p.dot(x,y,.35,4,.85,.93);}
      if(v===7){for(const d of [-1,1])p.curve(-.19,0,-.053,d*q*.169,.052,d*q*.169,.19,0,0,q,.42);bead(p,0,0,.044,4,.44,q);}
      if(v===8)thread(p,t,u=>[u*2.34-1.17,lid(u*2.34-1.17,-1)+.13*sin(12*PI*u)*sin(PI*u)],4,.45,161);
    }}
  ];
  return {key:'mind',name:'意识的枕边',chapters};
});
