/* Tidal dreams. Local coordinates follow each animal so a tail can lag
   behind a turn while the whole school drifts across the field. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {sin,cos,sqrt,abs,PI,pow}=Math, tau=PI*2;
  const unit=x=>x-Math.floor(x);
  const clamp=x=>Math.max(0,Math.min(1,x));
  const pulse=x=>.5-.5*cos(x);
  function pose(p,x,y,s,roll=0,depth=0,flip=1){
    const a=cos(roll)*s,b=sin(roll)*s;
    return (h,k,z=0,tone=1,alpha=.76,size=1)=>{
      const X=x+flip*a*h-b*k, Y=y+flip*b*h+a*k;
      const edge=Math.min(1,(1.64-abs(X))*12,(.915-abs(Y))*16);
      if(edge>0)p.dot(X,Y,Math.min(.96,Math.max(-.96,depth+s*z)),tone,alpha*edge,size);
    };
  }
  function ring(q,x,y,w,h,tone=0,n=52,z=.26){
    for(let j=0;j<n;j++){
      const a=tau*j/n;
      q(x+w*cos(a),y+h*sin(a),z,tone,.9,j%6===0?1.28:.88);
    }
  }
  function gem(q,x,y,r,tone=4,n=64){
    for(let j=0;j<n;j++){
      const z=j*2/n-1, a=j*2.39996,d=r*sqrt(1-z*z);
      q(x+d*cos(a),y+d*sin(a),.31+r*z,tone,.62+.27*z,1.14);
    }
    q(x-r*.35,y-r*.45,.44,0,1,2);
  }
  function bubbles(p,t,x,spread,count=12,base=.8){
    for(let j=0;j<count;j++){
      const b=unit(t*1.43+j*.618),a=b*9+j;
      const w=.012+.032*b*(.6+.4*cos(j*3.7));
      const cx=x+spread*sin(j*2.4)+.08*sin(a),cy=base-b*(base+.86);
      p.ellipse(cx,cy,w,w,0,1,.57*sin(PI*b),.3*cos(j));
      p.dot(cx-w*.54,cy-w*.6,.32*cos(j),0,.9*sin(PI*b),1.45);
    }
  }
  function current(p,u,h,amplitude=.12,tone=1){
    for(let i=0;i<160;i++){
      const r=i/159,x=3*r-1.5;
      p.dot(x,h+amplitude*sin(x*4-u),.19*cos(x*3-u)-.42,tone,.58*sin(PI*r),.8+.54*pulse(13*x-u*3));
    }
  }
  function fish(q,u,tone=1,n=18){
    for(let i=0;i<=n;i++){
      const s=i/n,x=.45-.77*s,y=.069*s*sin(5*u-4*s);
      const r=.175*pow(sin(PI*s),.63)*(1.14-.48*s);
      q(x,y-r,.1,tone,.96); q(x,y+r,.1,tone,.96);
      q(x,y,.17,0,.68,.87);
      if(i%2===0)q(x+.02,y+.48*r,.16,tone,.62,.84);
    }
    const flick=.115*sin(5*u-4);
    for(let j=0;j<=n;j++){
      const a=j/n;
      q(-.32-a*.22,flick*(.6+.8*a)-a*.166,.09,tone);
      q(-.32-a*.22,flick*(.6+.8*a)+a*.166,.09,tone);
      q(-.54+.08*sin(PI*a),flick*1.4+.166*(2*a-1),.12,tone);
    }
    q(.27,-.035,.22,4,1,1.88);
  }

  function jelly(q,u,frill,threads){
    const breath=sin(3*u),width=.51+.056*breath,high=.48-.052*breath;
    const count=threads<10?32:56;
    for(let i=0;i<=18;i++){
      const a=PI*.5*i/18;
      for(let j=0;j<count;j++){
        const b=tau*(j+.31*(i%2))/count+u*.23;
        const r=width*sin(a)*(1+.035*cos(8*b+u));
        const y=-.12-high*cos(a)+.038*sin(b*8+u)*sin(a)**4;
        const rim=i===18||j%(count/8)===0;
        q(r*cos(b),y,r*sin(b),rim?0:1,rim?.95:.49+.23*sin(b),rim?1.12:.86);
      }
    }
    for(let j=0;j<threads;j++){
      const a=tau*j/threads+.18*u;
      for(let i=0;i<62;i++){
        const r=i/61,d=width*(.88-.39*r)*cos(a);
        const x=d+r*(.095*sin(8*r-3*u+j*.88)+frill*sin(5*r-u));
        const y=-.13+r*(.68+.137*cos(3*a)+.07*sin(3*u-r*4));
        q(x,y,width*sin(a)*.74+.08*cos(9*r-3*u),j%4===0?0:2,.83-.47*r,1.03);
      }
    }
    gem(q,0,-.23,.057+.015*breath,2);
  }

  function ray(q,u,bank,wingbeat){
    for(const sign of [-1,1]){
      for(let i=0;i<=43;i++){
        const s=i/43, flap=wingbeat*sin(2*u-s*2+bank*sign);
        const x=sign*s*(1.03-.13*flap*flap*s);
        const z=.39*s*flap+bank*x*.27;
        const top=-.51+.29*s+.12*sin(PI*s);
        const end=.37-.59*s-.075*sin(s*PI);
        for(let j=0;j<=18;j++){
          const v=j/18,y=top*(1-v)+end*v+s*s*.22*flap;
          const edge=j===0||j===18;
          q(x,y,z+.14*cos(PI*s/2)*sin(PI*v),edge?0:1,edge?.95:.48+.21*cos(10*v-6*s+u),edge?1.15:.91);
        }
      }
      for(let j=0;j<34;j++){
        const s=j/33;
        q(sign*(.16+.042*sin(s*5)),-.43-.17*s,.21,0,.83,1.25);
      }
      gem(q,.208*sign,-.345,.023,2,11);
    }
    for(let i=0;i<=90;i++){
      const v=i/90;
      q(.12*v*sin(7*v-2*u),.29+v*.58,.08*v,0,.85-.4*v,1.11);
    }
  }
  function horse(q,u,bend,crown){
    // Rings along a curved spine taper towards the coiling tail.
    function vertebra(x,y,r,tilt,i){
      for(let j=0;j<12;j++){
        const a=tau*j/12;
        q(x+r*cos(a)*cos(tilt),y+r*cos(a)*sin(tilt),r*sin(a),j===6?4:1,.59+.28*cos(a),.92);
      }
      if(i%4===0)q(x-r*1.19*cos(tilt),y-r*1.19*sin(tilt),.04,4,.92,1.61);
    }
    for(let j=0;j<53;j++){
      const s=j/52;
      vertebra(-.12-.104*sin(s*PI*2)+.08*s,-.39+.675*s,.075+.09*sin(PI*s)**2,.27*cos(s*tau),j);
    }
    for(let j=0;j<56;j++){
      const v=j/55,a=PI-(tau*1.17+bend)*v,r=.232*(1-v*.85);
      vertebra(.192+r*cos(a),.285+r*sin(a)+.18*v,.074*(1-v)+.01,a,j);
    }
    for(let j=0;j<6;j++)ring(q,-.01,-.425,.21-j*.015,.16-j*.014,j%3?1:0,42,.06+j*.02);
    for(let j=0;j<5;j++)ring(q,.263,-.38,.164,.027+j*.008,1,31,.08);
    for(let i=0;i<7;i++){
      const a=(i-3)*.19;
      for(let j=0;j<11;j++){
        const r=.147+.007*j*(1+.24*sin(u+i));
        q(-.075+sin(a)*r,-.425-r*cos(a),0,crown,.81,1.13);
      }
    }
    for(let j=0;j<104;j++){
      const r=j/104;
      q(-.28-.16*sin(PI*r),-.23+.31*r+.022*sin(8*u+10*r),.095*sin(7*u+r*4),0,.81);
    }
    gem(q,.085,-.45,.034,4,20);
  }
  function octopus(q,u,reach,knot){
    for(let j=0;j<760;j++){
      const h=1-2*j/760,a=j*2.39996+u*.2,r=.309*sqrt(1-h*h)*(1+.17*h);
      q(r*cos(a),-.24-.384*h,r*sin(a),j%8?3:0,.53+.33*sin(a),1.06);
    }
    for(const sign of [-1,1]){
      ring(q,.14*sign,-.135,.046,.062,0,25,.33);
      q(.14*sign,-.135,.35,0,1,2.18);
    }
    for(let arm=0;arm<8;arm++){
      const sign=arm<4?-1:1,d=arm%4;
      const a=d*.89+u*2+sign*.3;
      for(let j=0;j<=74;j++){
        const r=j/74,h=r*(.27+.21*d)*reach,b=(5.85+knot)*r+a;
        const x=sign*(.047*d+.094+h+.146*r*sin(b));
        const y=.014+.55*r-.088*d*r+.135*r*cos(b);
        const z=.3*cos(arm*2+3*r+u);
        q(x,y,z,3,.84,1.15);
        q(x,y+.062*(1-r),z,1,.86);
        if(j%4===0)q(x,y+.084*(1-r),z+.01,0,.8,1.35);
      }
    }
  }
  function turtle(q,u,stride){
    for(let i=0;i<1150;i++){
      const s=i/1150,a=i*2.39996,r=sqrt(s);
      const rib=abs(sin(3*a))<.078||abs(r-.52)<.025||r>.95;
      q(.404*r*cos(a),.517*r*sin(a),.222*sqrt(1-s),rib?0:2,rib?.93:.54,.98);
    }
    for(let i=0;i<152;i++){
      const a=i*2.39996,r=sqrt(i/152);
      q(.115*r*cos(a),-.585+.14*r*sin(a),.09,2,.77);
    }
    for(const sign of [-1,1]){
      q(.077*sign,-.633,.185,0,1,2.15);
      for(let side=0;side<2;side++){
        const flap=sin(2*u+.26*sign+side),len=side?.248:.539;
        const angle=side?.86+.25*flap:stride*.62*flap;
        for(let j=0;j<216;j++){
          const s=j/216,a=2.39996*j;
          const h=sin(PI*s)*.11*sin(a)+.11*s*s;
          q(sign*((side?.195:.286)+len*s*cos(angle)-h*sin(angle)),(side?.325:-.23)+len*s*sin(angle)+h*cos(angle),s*.24*cos(2*u),j%7?1:0,.78);
        }
      }
    }
  }
  function coral(q,u,width,growth,levels){
    function branch(x,y,z,a,r,n,phase){
      const f=clamp(growth*levels-levels+n),turn=a+.082*sin(u+phase);
      if(f===0)return;
      const dx=sin(turn)*r*f,dy=-cos(turn)*r*f,dz=.071*cos(phase)*f;
      const steps=6+2*n;
      for(let j=0;j<=steps;j++){
        const h=j/steps;
        q(x+dx*h+.014*sin(PI*h),y+dy*h,z+dz*h,n>2?2:1,.87,1+n*.06);
      }
      x+=dx;y+=dy;z+=dz;
      if(n<=1||f<1){
        ring(q,x,y,.019,.018,0,6,z);
        return;
      }
      branch(x,y,z,turn*.75-width,r*.78,n-1,phase+1.45);
      branch(x,y,z,turn*.81+width*.93,r*.8,n-1,phase-.74);
    }
    branch(0,0,0,.04,.37,levels,0);
  }
  function scallop(q,u,opening,pearlY){
    for(const dir of [-1,1]){
      const angle=(dir<0?.91:.71)*opening,turn=sin(angle);
      for(let i=0;i<=35;i++){
        const a=(i-17.5)/17.5*1.16;
        const groove=.046*cos(a*46);
        for(let j=0;j<26;j++){
          const r=(j+1)/26;
          const h=(.936+groove)*r;
          const edge=i%3===0||j===25;
          q(h*sin(a),dir*(h*turn*cos(a)+.052),h*.37*cos(angle)*cos(a)+groove,edge?0:1,edge?.78:.49,1);
        }
      }
    }
    gem(q,.035*sin(2*u),pearlY,.112,4,164);
    ring(q,.035*sin(2*u),pearlY,.119,.119,0,48,.49);
  }
  function nautilus(q,u,wind){
    for(let j=0;j<282;j++){
      const a=j/282*tau*2.5+PI*.55,r=.046*Math.exp(j*.00925);
      const x=r*cos(a)-.16,y=r*sin(a)-.065;
      for(let i=0;i<6;i++){
        const s=1-.079*i;
        q((x+.16)*s-.16,(y+.065)*s-.065,.19*sin(i*.54),i===0?0:4,i===0?.91:.48);
      }
      if(j%12===0)for(let n=0;n<13;n++){
        const f=n/13, angle=a-.16*sin(PI*f),d=r*(1-.655*f);
        q(d*cos(angle)-.16,d*sin(angle)-.065,.13,0,.77);
      }
    }
    for(let j=0;j<14;j++){
      const a=(j-6.5)/13;
      for(let i=0;i<42;i++){
        const r=i/41;
        q(.269+.71*r+.06*sin(j*4)*r,.09+a*r*wind+.066*r*sin(7*r-3*u+j),.12*cos(j+u),1,.83-.32*r,.91);
      }
    }
    ring(q,.263,.061,.056,.056);
  }
  function star(q,u,curl,point){
    for(let i=0;i<110;i++){
      const a=i*tau/110-PI*.5;
      const tip=pow(.5+.5*cos(5*(a+PI*.5)),2.5);
      const span=.289+.428*tip;
      for(let j=0;j<17;j++){
        const h=(j+1)/17;
        const f=h*span,k=a+.47*curl*f*sin(u+5*a)+point*h*.39;
        const edge=j===16||i%22===0;
        q(f*cos(k),f*sin(k),.11*(1-h)+.14*curl*tip*h*sin(a+2*u),edge?0:4,edge?.96:.54,edge?1.15:.87);
      }
    }
    ring(q,0,0,.081,.081,1);
  }

  const chapters=[
    {name:'海月水母',dreams:[
      ['一盏潜灯','蓝色伞骨缓慢收拢。细须在身后迟了一拍，才一起游向水面。'],
      ['两片月光','一大一小两只水母交换深浅，触须擦过时轻轻错开。'],
      ['泡沫电梯','气泡从海床冒出，托着透明小伞往上升。'],
      ['逆潮披肩','横流把触须编成弯曲的披肩，伞盖迎着水纹横渡。'],
      ['翻面的小伞','水母慢慢旋过半圈，卷须悬在伞上，接着扶正自己。'],
      ['短暂的卫星','一只小水母沿椭圆绕行，绕到前方时盖住大伞的一角。'],
      ['深水风铃','三只小伞排成斜线，像风吹过的铃铛依次抬头。'],
      ['绿潮裙摆','细须分成密密的青绿色丝带，从一侧拂向另一侧。'],
      ['月面有回声','一层层扁圆涟漪从水母下方散开，最远的圈先隐没。'],
      ['灯下游鱼','银鱼掠过水母的伞下，原本垂直的细须向两侧飘散。']
    ],draw(p,t,v,seed){
      const u=tau*t,g=pulse(u),a=u+seed;
      if(v===6){
        for(let i=-1;i<2;i++)jelly(pose(p,i*.67,.19*i-.13*sin(u+i),.51,.18*cos(u+i),.26*i),u+i,.13,8);
        return;
      }
      if(v===2)bubbles(p,t,0,.58,24);
      if(v===3)for(let i=-2;i<=2;i++)current(p,u,.26*i,.067,2);
      if(v===8)for(let i=0;i<5;i++){
        const f=unit(t*2+i/5);
        p.ellipse(0,.26+.5*f,.24+1.01*f,.14*f,0,1,.69*sin(PI*f),-.2);
      }
      if(v===9)fish(pose(p,2.52*(t-.5),.45-.16*g,.39,-.16),a,0);
      const x=v===1?-.435:v===3?.9*cos(u):.09*sin(a);
      const y=v===2?.61-1.18*t:v===8?-.21:v===0?.27-.55*g:.08*sin(3*u);
      jelly(pose(p,x,y,v===4||v===8?.82:1,v===4?PI*g:v===3?.63*sin(u):.13*sin(a)),a,v===7?.31:.115,v===7?21:12);
      if(v===1)jelly(pose(p,.53,.34*cos(u),.64,-.22,.42*cos(u)),u+2,.11,8);
      if(v===5)jelly(pose(p,.71*cos(u),.49*sin(u),.4,.35*sin(u),.57*sin(u)),u+1.32,.11,7);
    }},
    {name:'蝠鲼滑翔',dreams:[
      ['折起的海翼','两片宽翼从海底升起，波峰沿翼缘依次传向尖端。'],
      ['侧身过峡','蝠鲼收起一侧海翼，从两束冒泡的水柱之间穿过。'],
      ['翼下有翼','浅处的蝠鲼领着远处的小影子游过，摆尾恰好相反。'],
      ['滑入蓝线','水纹从翼下穿过，沿背脊流到尾尖，像一条发光跑道。'],
      ['潮汐风筝','长尾拴住一阵看不见的风，蝠鲼左右摆动着升高。'],
      ['水底回旋','双翼平展，尾尖拖出一个缓慢的整圆。'],
      ['护航鱼阵','四条细鱼守在翼梢外侧，随翅膀一同改变高度。'],
      ['双帆换舷','两只蝠鲼倾向相反方向，沿同一道潮沟相遇又分开。'],
      ['通往亮处','光点由远及近排出一扇门。蝠鲼越过门框，双翼渐渐占满视野。'],
      ['柔软的风洞','涡流围住蝠鲼，圆环向两侧错开，让最宽的翼尖先过去。']
    ],draw(p,t,v,seed){
      const u=tau*t,g=pulse(u),a=u+seed;
      if(v===7||v===2){
        for(const side of [-1,1])ray(pose(p,.67*side,.18*side*sin(a),side>0&&v===2?.44:.67,side*(v===7?.7:.16)*cos(a),side*.28),a+side*.7,.32*side,1);
        return;
      }
      if(v===1)for(const side of [-1,1])bubbles(p,t,.931*side,.095,19);
      if(v===3)for(let i=-3;i<=3;i++)current(p,u,i*.21,.045);
      if(v===6)for(const side of [-1,1])for(let j=0;j<2;j++)
        fish(pose(p,side*(1.161+j*.18),-.18+.21*j+.17*sin(2*u+side),.25,-1.36),a+j,2);
      if(v===8||v===9)for(let i=0;i<6;i++){
        const f=unit(t*1.41+i/6);
        p.ellipse(v===9?.32*sin(u+f*tau):0,0,.53+f,.26+.54*f,.092*sin(a),1,.54*sin(PI*f),f-.69);
      }
      const roll=v===5?u:v===4?.52*sin(a):v===1?.47*cos(u):.14*sin(a);
      const s=v===8?.4+.79*g:v===5?.78:v===1?.84:1;
      ray(pose(p,v===4?.46*sin(u):0,v===4?.3-.6*t:-.08+.049*sin(u),s,roll),a,v===1?.93*cos(u):.21*sin(a),v===0?1.39:.88);
    }},
    {name:'海马摇篮',dreams:[
      ['卷尾问号','小海马舒开卷尾，又把尾巴收回一个更小的问号。'],
      ['海草秋千','柔软的海草从卷尾伸向海床，海马沿着叶尖荡起。'],
      ['吻过气泡','一串气泡经过海马的长吻，气泡逐个变大升起。'],
      ['并肩逆水','两只海马迎着缓流站直，水纹把背鳍梳得平整。'],
      ['额前的星冠','发光短刺在头顶依次竖起，远处随之亮起同样的星点。'],
      ['小马出袋','小海马从大海马的腹侧探出，一路向浅水游去。'],
      ['水下舞伴','一对海马相向靠近，细长的吻尖在正中交换一粒光。'],
      ['背鳍赶路','海马几乎直立着向前滑行，一片透明背鳍忙得像风扇。'],
      ['海马的午觉','海马侧躺在起伏的波浪上，尾钩松开又慢慢蜷紧。'],
      ['尾圈里的月亮','一粒发光的珍珠绕着尾圈打转，随海马弯腰沉入圈心。']
    ],draw(p,t,v,seed){
      const u=tau*t,a=u+seed,g=pulse(u);
      if(v===3||v===6){
        for(const sign of [-1,1])horse(pose(p,sign*(v===6?.68-.27*g:.48),.08*sin(a+sign),.82,sign*.11*cos(u),.12*sign,v===6?-sign:1),a+sign,.43*sin(a),4);
        if(v===6)gem(pose(p,0,0,1),.21*sin(u),-.318,.043);
        else for(let i=-2;i<3;i++)current(p,u,.3*i,.07);
        return;
      }
      if(v===1)for(let j=0;j<13;j++)p.curve(.64,.86,-.22,.68,.44+.26*sin(a),.16,.1+.18*sin(u),.49+j*.014,1,.49);
      if(v===2)bubbles(p,t,.51,.072,17,-.31);
      if(v===4)for(let j=0;j<16;j++)p.dot(.74*cos(tau*j/16),-.21+.59*sin(tau*j/16),-.4,4,.6+.34*sin(u+j),1.72);
      if(v===5)horse(pose(p,.097+t,.13-.62*t,.42,.11),a*1.34,.3,0);
      if(v===8)for(let i=0;i<4;i++)current(p,u,.46+i*.088,.09);
      const q=pose(p,v===7?1.77*t-.91:0,v===8?.06:.11*sin(a),v===4?.98:1.13,v===8?1.44+.12*sin(a):v===1?.32*sin(u):.09*cos(a));
      horse(q,v===7?2*a:a,(v===0?1.84:.5)*sin(u),v===4?4:0);
      if(v===9)gem(q,.2+.14*(1-g)*cos(2*u),.392+.111*(1-g)*sin(2*u),.053);
    }},
    {name:'八腕来信',dreams:[
      ['绳结练习','八条腕足从中央盘绕成结，又一条一条解开。'],
      ['借一颗星','右边的触腕向外探去，把一颗金星拉到眼前。'],
      ['墨水的帷幕','紫色微粒从章鱼身后升成一片雾，雾散后它已经换了位置。'],
      ['海底弹琴','八腕交错着点在水纹上，几道细线被轻轻拨响。'],
      ['倒挂的白昼','章鱼在水中打个滚，腕尖朝向亮处，伸展成花。'],
      ['吸盘吹泡','左右两条腕足轮流托起小泡，气泡像串珠一样飘过头顶。'],
      ['软体小偷','一颗珍珠从左腕消失，又从最右边的吸盘下滚出来。'],
      ['章鱼的洞口','章鱼从一个小小的椭圆洞口悄悄探出，摊开全部腕足。'],
      ['半梦半醒','两只章鱼在不同深度醒来，一只缩紧腕足，另一只慢慢伸懒腰。'],
      ['拥抱海流','一团蓝光落入八条腕足之间，章鱼把它轻轻托住。']
    ],draw(p,t,v,seed){
      const u=tau*t,g=pulse(u),a=u+seed;
      if(v===2)for(let i=0;i<410;i++){
        const h=unit(t+i*.618),f=i*2.4+u;
        p.dot(.81*h*cos(f),.23-.889*h+.25*h*sin(f),-.28,3,.67*sin(PI*h),1.24);
      }
      if(v===3)for(let j=0;j<6;j++)current(p,u*3,.27+.085*j,.046,3);
      if(v===5)for(const k of [-1,1])bubbles(p,t+.24*k,.71*k,.071,13,.31);
      if(v===7)for(let j=0;j<5;j++)p.ellipse(0,.24,.58+.14*j,.25+.075*j,0,3,.72,-.4);
      if(v===8){
        for(const k of [-1,1])octopus(pose(p,.681*k,.18*k,.612,.19*k,.18*k),a+k,.78+k*.19*sin(u),k*1.5);
        return;
      }
      const q=pose(p,v===2?.61*cos(u):0,v===7?.28-.36*g:0,v===7?.46+.47*g:v===4?.77:1,v===4?u:.09*sin(a));
      octopus(q,a,v===9?.6+.5*cos(PI*t):v===1?1.27-.72*g:.85+.153*sin(u),v===0?5*g:sin(u));
      if(v===1)gem(q,1.19-.98*g,.27-.41*g,.073);
      if(v===6)gem(q,-.9*cos(PI*t),.33+.14*sin(4*u),.054);
      if(v===9)gem(q,0,-.71+1.03*clamp(t*1.76),.145,1,210);
    }},
    {name:'绿海龟',dreams:[
      ['一程长划','海龟左右鳍肢向前探至最远，流线从龟背的棱角间滑过去。'],
      ['礁边小径','海龟斜过一株蓝珊瑚，后脚蹭着枝头转了个小弯。'],
      ['龟背星图','龟甲上亮起六颗小星，绕着中心的圆环缓缓换位。'],
      ['跟着大海龟','幼龟隔着一段水流追赶，赶上时和大海龟并排换气。'],
      ['鳍间穿梭','几只小银鱼从左右鳍下穿过去，散开又合拢。'],
      ['气泡的路标','海龟跟着一串斜升的气泡向上游，渐渐接近光亮。'],
      ['向南的决定','海龟忽然想起故乡，原地转了半圈，沿来时的方向游走。'],
      ['拥浪入眠','海龟把四肢平放在长长的蓝色涌浪上，随着波峰轻轻侧转。'],
      ['越过圆月','身后浮现一枚月轮，海龟从左向右穿过月面。'],
      ['涡流中央','几层旋转的椭圆把龟甲围住，海龟借着涡旋逐渐上浮。']
    ],draw(p,t,v,seed){
      const u=tau*t,a=u+seed,g=pulse(u);
      if(v===0||v===7)for(let i=-2;i<=2;i++)current(p,u,.33*i,v===7?.143:.052,1);
      if(v===1)coral(pose(p,-.744,.79,.75),u,.57,1,5);
      if(v===3)turtle(pose(p,.627,.47-.61*t,.43,.213,-.13),a+.55,1.13);
      if(v===4)for(let i=0;i<6;i++){
        const turn=Math.atan2(.96*cos(2*u+i),-1.26*sin(u+i));
        fish(pose(p,1.26*cos(u+i),.48*sin(2*u+i),.24,turn,.3*sin(u+i)),a+i,1);
      }
      if(v===5)bubbles(p,t,.36,.34,21,.45);
      if(v===8||v===9)for(let j=0;j<5;j++)p.ellipse(0,0,.62+j*.08,v===8?.72:.36+.083*j,v===9?u+j*.6:0,1,.51,-.44);
      const x=v===8?1.7*t-.85:v===3?-.36:v===1?.39:.07*cos(a);
      const s=v===3?.83:v===9?.54+.56*g:v===5?.84:1;
      const angle=v===6?PI*clamp(2.2*t-.61):v===8?PI/2:v===7?.47*sin(a):.21*sin(u);
      const q=pose(p,x,v===5?.53-t:v===6?-.32+.68*abs(t-.52):.065*sin(2*u),s,angle);
      turtle(q,v===7?a*.29:a,v===0?1.5:v===7?.41:1);
      if(v===2)for(let j=0;j<6;j++)gem(q,.27*cos(u+j*PI/3),.3*sin(u+j*PI/3),.035,4,13);
    }},
    {name:'鹿角珊瑚',dreams:[
      ['一寸春天','一根青色枝干向上伸展，第一对枝杈生出一整株小森林。'],
      ['双生礁石','两棵珊瑚从石缝两端长出，最细的枝尖探向彼此。'],
      ['枝头夜露','晶亮水珠从树冠边缘脱离，颠倒着落向深海的天空。'],
      ['水下的雪','细雪穿过发光的鹿角，雪粒在分叉处闪一下便融化。'],
      ['旋转海扇','珊瑚伸展成宽阔的扇面，水流把扇面转到只剩一线。'],
      ['珊瑚拱门','左右礁石向中心弯曲，银鱼从枝杈之间的拱门里穿过。'],
      ['平缓的山谷','三簇高低不同的珊瑚错落成山谷，一道暖流从谷中穿过。'],
      ['盛放的一秒','小小的金色花粉在枝头短暂停驻，然后沿半圆飘散。'],
      ['紧握的树冠','原本舒展的枝尖向内拥抱，风停后再展开。'],
      ['倒悬的花园','枝杈从海面向下生长，浅蓝倒影在它下方晃动。']
    ],draw(p,t,v,seed){
      const u=tau*t,g=pulse(u),a=u+seed;
      if(v===0||v===1){
        // A scalloped bed of slow grains remains under the growing reef.
        for(let j=0;j<595;j++){
          const h=unit(j*.618),x=2.8*(h-.5)+.028*sin(a+8*h);
          const depth=sin(j*1.47);
          p.dot(x,.77+.039*depth+.04*sin(x*6+u),.36*depth,1,(.36+.18*cos(j))*sin(PI*h),.97);
        }
      }
      if(v===1||v===5||v===6){
        for(let i=-1;i<=1;i++){
          if(i===0&&v!==6)continue;
          coral(pose(p,i*.829,.8,i===0?.51:.88,i*(v===5?-.637:-.154),i*.25),a+i,.49,v===1?.52+.48*g:1,6);
        }
        if(v===5)fish(pose(p,2*t-1,.33-.32*g,.49),a,0);
        if(v===6)current(p,u,.036,.21,2);
        return;
      }
      if(v===2)bubbles(p,t,0,.69,22,.06);
      if(v===3||v===7)for(let i=0;i<258;i++){
        const f=unit(t+i*.618),j=i*2.4;
        const x=v===3?1.26*cos(j)+.063*sin(u+j):(.625+f*.67)*cos(j);
        const y=v===3?f*1.64-.85:.028-.649*abs(sin(j))-f*.24;
        p.dot(x,y,.41*sin(j),v===3?0:4,.76*sin(PI*f),1.2);
      }
      const width=v===8?.21+.51*g:v===4?.69:.52;
      const depth=v===4?.126+.874*abs(cos(u)) :1;
      const base=pose(p,0,v===9?-.79:.78,1.12,v===9?PI:.079*sin(u));
      const q=(x,y,z,c,b,d)=>base(x*depth,y,z+x*sin(u)*(1-depth),c,b,d);
      coral(q,a,width,v===0||v===9?.55+.45*clamp(1.38*t):1,7);
      if(v===9)for(let j=0;j<4;j++)current(p,u,.52+j*.096,.044);
    }},
    {name:'扇贝藏珠',dreams:[
      ['贝齿晨光','两排贝齿被第一缕光分开，一粒圆润的晨星缓缓升起。'],
      ['珍珠弹跳','金珠在上下两片扇面之间跳动，每次落下都变得更轻。'],
      ['星星吐息','贝壳打开一条细缝，从缝里吹出一串发亮的泡泡。'],
      ['双贝传灯','两枚小贝壳面对面开合，一粒亮珠沿弧线从左边飞到右边。'],
      ['海床耳语','一只扇贝侧过身子，细密的声波从壳中漾开。'],
      ['海面落下的月亮','圆月从水面缓缓下沉，抵达贝壳中央时缩成珍珠。'],
      ['惊动细沙','贝壳开合带起一层淡蓝细沙，小沙粒分成两路退向深处。'],
      ['借壳避雨','几群游鱼挨着金珠藏在贝壳下，水面安静后游开。'],
      ['扇面华尔兹','贝壳旋转着舒展裙摆，珍珠稳稳停在舞步中心。'],
      ['星光落袋','三粒月光从不同方向游来，合成一粒金珠，扇面轻轻合拢。']
    ],draw(p,t,v,seed){
      const u=tau*t,g=pulse(u),a=u+seed;
      if(v===3){
        for(const k of [-1,1])scallop(pose(p,k*.713,.148,.73,.18*k),a,.62+.32*g,0);
        gem(pose(p,0,0,1),-.713*cos(PI*t),.148-.71*sin(PI*t),.078);
        return;
      }
      if(v===2)bubbles(p,t,0,.28,19,.016);
      if(v===4)for(let j=0;j<6;j++){
        const h=unit(t*1.7+j/6);
        p.ellipse(.42*h,0,.37+h,.18+.6*h,.251,1,.63*sin(PI*h));
      }
      if(v===6)for(let i=0;i<240;i++){
        const f=unit(t+i*.618);
        p.dot((i%2?1:-1)*f*1.46,.72-.27*sin(PI*f)+.082*sin(i),sin(i)*.45,1,.75*sin(PI*f),1.17);
      }
      if(v===7)for(let i=-1;i<=1;i++)fish(pose(p,i*(.42+.72*g),.17*sin(u+i),.31,0,.54,i===-1?-1:1),a+i,1);
      if(v===9)for(let j=-1;j<=1;j++)gem(pose(p,0,0,1),j*1.23*(1-t),(-.81+.41*abs(j))*(1-t),.061,0);
      const q=pose(p,0,v===5?.17:0,.973,v===8?u:v===4?-.81:.085*sin(a));
      const open=v===2?.27+.18*g:v===9?1-.85*t:v===0?.16+.887*g:.79+.216*sin(a);
      const y=v===1?-.42*(1-t)*abs(sin(4*PI*t)):v===5?-.91*(1-t):-.21*g;
      scallop(q,u,open,y);
      if(v===5)ring(q,0,y,.11+.21*(1-t),.11+.21*(1-t),0,75);
    }},
    {name:'银鱼群',dreams:[
      ['一条大鱼的梦','小鱼先各自游动，忽然排成一条大鱼的轮廓，尾巴也跟着摆起来。'],
      ['旋涡舞伴','银鱼沿椭圆首尾相接，近处的鱼变亮，远处只剩细细一线。'],
      ['分开的河流','鱼群绕开一颗珍珠分成两路，在另一边重新汇合。'],
      ['逆行者','整队银鱼向东，一条蓝鱼从它们之间向西游过。'],
      ['潮水的音阶','小鱼一尾高过一尾地跃出波峰，带出一道起伏的音阶。'],
      ['莫比乌斯浅滩','鱼群在横卧的八字上滑行，两股水流在中央分出远近。'],
      ['两面的镜子','上下两群鱼隔着一条细线相互模仿，最后轻轻碰头。'],
      ['借道的光球','银鱼散成一个空心圆，让一颗小太阳从圆心穿过。'],
      ['银色箭头','一条鱼向前探路，身后的伙伴逐渐聚拢成尖尖的队形。'],
      ['游回贝湾','两支鱼队贴着同一弯海湾迎面游来，在最深处交错而过。']
    ],draw(p,t,v,seed){
      const u=tau*t,g=pulse(u);
      if(v===2||v===7)gem(pose(p,0,0,1),0,v===7?.72*cos(PI*t):0,.128,4,121);
      if(v===6)current(p,u,0,.025);
      for(let i=0;i<18;i++){
        const r=i/18,a=tau*r+u+seed,d=i%2?1:-1,w=unit(r+t*.748);
        let x=3.84*w-1.92,y=.24*sin(a),z=.26*cos(a),roll=0,s=.218,flip=1;
        switch(v){
          case 0:{
            const h=Math.floor(i/2)/8;
            x=1.08-2.07*h;
            y=d*(.48*sin(PI*h*1.24)+.45*(1-g)*cos(7*a))+.131*h*sin(2*u-3*h);
            break;
          }
          case 1:x=1.08*cos(a);y=.56*sin(a);roll=Math.atan2(.56*cos(a),-1.08*sin(a));s+=z*.19;break;
          case 2:y=d*(.083+.42*Math.exp(-4*x*x))+.084*cos(i);roll=-x*d*Math.exp(-4*x*x)*2.8;break;
          case 3:y=.24*(i%5-2)+.069*sin(a);if(i===8){x=1.29*cos(PI*t);y=.11;flip=-1;s=.382;}break;
          case 4:x=r*2.54-1.22;y=.15-.69*pulse(3*a)+.18*sin(a);roll=.394*cos(3*a);break;
          case 5:x=1.14*sin(a);y=.48*sin(2*a);roll=Math.atan2(.96*cos(2*a),1.14*cos(a));break;
          case 6:x=2.54*Math.floor(i/2)/8-1.27;y=d*(.117+.37*pulse(u+x*2));roll=d*.34*sin(u+x*2);break;
          case 7:x=(.45+.63*g)*cos(a);y=(.28+.36*g)*sin(a);roll=a+PI/2;break;
          case 8:x=.95-i*.118+.22*sin(u);y=d*.041*i*(.63+.55*g)+.19*sin(a*2)*(1-g);break;
          case 9:x=x*d;y=.41-.45*x*x+.069*d;roll=-d*.61*x;flip=d;break;
        }
        fish(pose(p,x,y,s,roll,z,flip),a,i===8?2:1,15);
      }
    }},
    {name:'鹦鹉螺',dreams:[
      ['海螺的楼梯','一圈光从螺壳中心沿着隔板攀登，抵达最外侧时悄悄熄灭。'],
      ['舷窗旅客','一只螺从蓝色舷窗后面划过，细长触须先探出画面。'],
      ['伸向暖流','触腕从一束细丝张成半把折扇，去接横向游来的暖流。'],
      ['双螺旋舞会','两枚螺壳相向旋转，触须在中央短暂地编成花边。'],
      ['沉浮舱','小气泡离开螺壳，鹦鹉螺向下沉，再轻轻浮起。'],
      ['逗弄金珠','一枚小珠沿触须末端滑动，触须像手指一样追逐它。'],
      ['螺旋星河','螺壳的弧线伸入更大的星旋，远处的星点向它靠近。'],
      ['时间倒着游','螺壳缓慢向后转，触须向前，身体却向相反方向退去。'],
      ['躲进壳里','一条银鱼贴近螺口，原先舒展的触须顿时抱成一束。'],
      ['潮沟探照灯','一盏小灯贴着海床巡游，鹦鹉螺向下转过身子，跟着它前行。']
    ],draw(p,t,v,seed){
      const u=tau*t,a=u+seed,g=pulse(u);
      if(v===3){
        for(const k of [-1,1])nautilus(pose(p,.676*k,.131*k*cos(u),.807,.37*k*sin(u),k*.21,-k),a+k,.64);
        return;
      }
      if(v===1)for(let i=0;i<4;i++)p.ellipse(0,0,.81+i*.022,.81+i*.022,0,1,.49,.6);
      if(v===2||v===9)for(let i=0;i<4;i++)current(p,a,.19*i+(v===9?.15:-.29),.056,4);
      if(v===4)bubbles(p,t,-.3,.447,18,.216);
      if(v===6)for(let j=0;j<360;j++){
        const h=j/360,r=.37+.87*h,b=u+h*tau*2;
        p.dot(r*cos(b),r*.69*sin(b),-.27,1,.72-.34*h,1.11);
      }
      if(v===8)fish(pose(p,1.33-.67*g,-.354+.335*g,.353,-.23,.38,-1),a);
      const x=v===1||v===9?1.57*t-.794:v===7?.71-1.65*t:0;
      const q=pose(p,x,v===4?-.21+.53*g:.076*sin(u),1.14,v===7?-.941*g:v===9?.467:.14*sin(a));
      nautilus(q,a,v===2?.273+.913*g:v===8?.952-.81*g:.73);
      if(v===0){
        const b=t*tau*2.5+PI*.55,r=.046*Math.exp(t*2.6);
        gem(q,r*cos(b)-.16,r*sin(b)-.065,.037,0,22);
      }
      if(v===5)gem(q,1+.09*sin(2*u),.08+.32*cos(2*u),.052);
      if(v===9)gem(q,.85,.136,.058);
    }},
    {name:'海星花园',dreams:[
      ['柔软的五角星','五条腕沿着一圈水波依次弯曲，星形舒展开来，像花慢慢醒了。'],
      ['翻过沙丘','海星从一侧向另一侧滚去，五个尖端轮流触地。'],
      ['呼吸的花冠','小星从胸前升起，原来的五角轮廓随着潮汐一收一放。'],
      ['留给明天的种子','五粒金光从腕尖飞出，绕过半圈又落回各自的位置。'],
      ['海星双子','一对小海星相向旋转，指尖如两只齿轮轻轻咬合。'],
      ['腕间的涟漪','一道水纹由中心向外生长，直到把海星包在一层透明水膜里。'],
      ['掌心的小鱼','一群银鱼绕着五角星穿行，海星把腕尖收起，留出通道。'],
      ['海底的烟囱','海星趴在气泡升起的缝隙上，腕尖被抬起又放下。'],
      ['星屑归巢','微小星点沿五条弯曲的光路汇集，逐渐拼合成一只完整的海星。'],
      ['褪潮的吻','两条浅蓝潮线擦过橙金色的海星，留下缓缓旋转的微光。']
    ],draw(p,t,v,seed){
      const u=tau*t,g=pulse(u),a=u+seed;
      if(v===4){
        for(const k of [-1,1])star(pose(p,k*.561,.14*k*sin(a),.83,k*u,k*.124),a,.46,.12);
        return;
      }
      if(v===1||v===9)for(let j=0;j<3;j++)current(p,u,v===9?.76*cos(u+j*.39):.65+j*.079,.072);
      if(v===5)for(let j=0;j<5;j++){
        const d=unit(t+j*.2);
        p.ellipse(0,0,d*1.11,d*.856,0,1,.77*sin(PI*d));
      }
      if(v===6)for(let j=0;j<5;j++){
        const b=u+tau*j/5;
        fish(pose(p,cos(b),.65*sin(b),.23,b+PI*.5),a+j,1);
      }
      if(v===7)bubbles(p,t,0,.294,24);
      const q=pose(p,v===1?1.64*t-.845:0,v===7?.122*cos(2*a):0,v===2?.762+.4*g:v===8?.51+.64*t:1.056,v===1?u:v===9?.46*u:.124*sin(a));
      star(q,a,v===0?1.4:v===6?1.5*g:.665,v===7?.782*sin(a*3):.465*sin(a));
      if(v===2)star(pose(p,0,-.424*g,.33,u,.41),a,.38,.17);
      if(v===3||v===8)for(let i=0;i<5;i++){
        const b=tau*i/5-PI*.5;
        if(v===3)gem(q,(.618+.22*g)*cos(b+PI*g),(.618+.22*g)*sin(b+PI*g),.036,0,27);
        else for(let j=0;j<48;j++){
          const h=unit(1-t+j/48),r=.3+.941*h;
          q(r*cos(b+.7*h),r*.71*sin(b+.7*h),.21,0,.77*sin(PI*h),1.05);
        }
      }
    }}
  ];
  return {key:'sea',name:'潮汐入梦',chapters};
});
