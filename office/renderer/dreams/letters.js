/* Ten dreams in the margin of a page. Every stroke keeps its dot count
   while it bends, including the unlit portion of an unfinished sentence. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {PI,sin,cos,abs,floor,exp,sqrt}=Math, tau=2*PI;
  const mix=(x,y,t)=>x+(y-x)*t;
  const fract=x=>x-floor(x);
  const noise=i=>fract(sin(i*143.133+1.71)*7345.706);
  function rise(a,b,t){
    const q=Math.max(0,Math.min(1,(t-a)/(b-a)));
    return q*q*(3-2*q);
  }
  const pulse=(t,center,width)=>exp(-((t-center)**2)/(width*width));
  function line(dot,x,y,u,v,n,tone,alpha,z=0,size=1.14){
    for(let i=0;i<n;i++)dot(mix(x,u,i/n),mix(y,v,i/n),z,tone,alpha,size);
  }
  function arc(dot,x,y,w,h,n,tone,alpha,z=0,size=1.14,a=0,b=tau){
    for(let i=0;i<n;i++){
      const phase=mix(a,b,i/n);
      dot(x+w*cos(phase),y+h*sin(phase),z,tone,alpha,size);
    }
  }
  // Angle-preserving strokes for silhouettes with deliberate sharp corners.
  function outline(dot,path,tone,alpha,z=0,size=1.18){
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1],[u,v,n]=path[i];
      line(dot,x,y,u,v,n,tone,alpha,z,size);
    }
  }

  function library({dot},t,v,seed){
    const phase=seed*tau,turn=rise(.06,.43,t),breath=.024*sin(9*t+phase);
    // The stacks converge on the crease. Their spines fall into shadow
    // as the page crosses the vertical and the quill takes over.
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        for(let i=0;i<22;i++){
          const u=i/22,x=.32+u*1.21,y=-.56+j*.132+u*(.33*j-.17);
          const h=(.052+.063*noise(i+s+30*j))*(.76+1.26*u);
          line(dot,s*x,y,s*(x+.014*sin(i)),y-h,5,1,.15+.28*u-.08*turn,-.45);
        }
      }
    }
    const page=(u,h,s)=>[s*u*(.96+.055*h),-.145+.822*h-.185*sin(u*2.47)+breath*u];
    for(const s of [-1,1]){
      for(let i=0;i<53;i++){
        const u=i/53;
        for(const h of [0,1,1.073]){
          const [x,y]=page(u,h,s);
          dot(x,y,.12,h>1?1:0,h>1?.58:.92,1.23);
        }
      }
      const a=page(1,0,s),b=page(1,1.073,s);
      line(dot,...a,...b,39,1,.8,.08);
    }
    line(dot,0,-.145,0,.73,39,0,.82,.15);
    for(let i=0;i<45;i++){
      const u=i/45,theta=turn*PI,fold=sin(theta)*(.87*u+.11*sin(PI*u));
      const h=.172*sin(u*2.47);
      for(const edge of [0,1]){
        const y=-.145+.822*edge-h-.443*fold+breath*u;
        dot(u*(.96+.055*edge)*cos(theta),y,.4*fold,2,.86*sin(theta),1.17);
      }
      dot((.96+.055*u)*cos(theta),-.145+.822*u-.172*sin(2.47)-.385*sin(theta)+breath,
        .35*sin(theta),2,.8*sin(theta),1.15);
    }
    const ink=rise(.285,.87,t)*9;
    for(let row=0;row<9;row++){
      const side=row<5?-1:1;
      for(let i=0;i<30;i++){
        const u=i/30;
        const [x,y]=page(side<0?.87-.743*u:.13+.743*u,.18+.133*(row%5),side);
        const nib=ink-row-u;
        dot(x,y+.008*sin(i*3+row),.22,row===8?4:2,
          rise(-.01,.11,nib)*(i%8===6?.1:.44+.48*noise(i+row*71)),1.24);
      }
    }
    // One continuous pen motion, including a short lifted return at each line end.
    const row=Math.min(8,floor(ink)),u=ink-row;
    const at=(k,x)=>page(k<5?.87-.743*x:.13+.743*x,.18+.133*(k%5),k<5?-1:1);
    const a=at(row,rise(0,.81,u)),b=at(Math.min(8,row+1),0);
    const returnPen=row===8?0:rise(.81,1,u);
    const x=mix(a[0],b[0],returnPen),y=mix(a[1],b[1],returnPen)-.11*sin(PI*returnPen)-.11*rise(.87,.96,t);
    const glow=rise(.235,.34,t)*rise(.99,.91,t);
    for(let i=0;i<42;i++){
      const q=i/41,w=.095*sin(PI*rise(.22,1,q))**.67;
      const dx=x+q*.409-.08*sin(q*PI),dy=y-q*.528;
      for(const s of [-1,1])dot(dx+s*w,dy+s*w*.65,.4,4,glow*(q>.2?.86:.5),1.12);
    }
    dot(x,y,.42,0,glow,2.07);
  }

  function dialogue({dot},t,v,seed){
    const many=rise(.25,.68,t),unison=rise(.64,.91,t),wind=seed*tau;
    for(const side of [-1,1]){
      for(let j=0;j<5;j++){
        const k=j/4;
        const spread=k*(.1+.51*many-.49*unison);
        const sway=.027*cos(9*t+wind+j*.73);
        const pitch=side>0?.021:-.024;
        // Forehead, bridge, tip of nose, parted lips and jaw, viewed in profile.
        const path=[[-.84,.792],[-.883,.47,12],[-.613,.45,11],[-.52,.337,6],[-.55,.188,6],
          [-.469,.145,4],[-.535,.087,4],[-.455,.047,4],[-.52,-.019,4],[-.372,-.068,6],
          [-.54,-.272,11],[-.566,-.484,8],[-.664,-.642,7],[-.865,-.741,8]];
        const breath=.036*sin(14*t+wind+side*2+j*.4);
        const silhouette=path.map(([x,y,n],i)=>[
          -side*(x-.72*spread+(i===5||i===7?breath:0)),y*(1-.29*spread)+sway+pitch*k,n]);
        outline(dot,silhouette,j===0?0:side<0?1:3,j===0?.87:(.16+.36*many)*(1-.62*unison),.13-.18*j,1.13);
      }
    }
    // Phrases move in both directions. Their phases settle into the same
    // wave, then travel off the ends of a single fine line.
    for(let j=0;j<5;j++){
      for(let i=0;i<44;i++){
        const u=i/43,x=.91*(u-.5),edge=sin(PI*u);
        const q=13*x-17*t*(j%2?1:-1)+j*.87+wind;
        const a=.22*edge*(.23+.77*many);
        const common=sin(7*x-11*t);
        const y=.104+edge*.056*common+a*(1-unison)*sin(q)+(.023+.031*unison)*(j-2)*edge;
        dot(x,y,.14*cos(q),j===2?4:j%2?2:1,.47+.43*cos(q*.51)**2,1.14);
      }
    }
    for(let i=0;i<102;i++){
      const u=i/101,theta=u*PI;
      dot(1.285*cos(theta),.07-.867*sin(theta),-.5,3,(.26+.22*sin(theta+wind+7*t))*many,1);
    }
  }

  function city({dot},t,v,seed){
    const a=tau*seed+4.9*t;
    for(const side of [-1,1]){
      for(let k=0;k<5;k++){
        const w=.155,x=.543+k*.199;
        const y=-.27-.48*noise(k+15*side)+.07*cos(6*t+k);
        const l=side*x,r=side*(x+w);
        outline(dot,[[l,.32],[l,y,24],[r,y,6],[r,.32,24]],1,.56,-.51,1.03);
        for(let j=0;j<13;j++){
          const lit=.15+.64*rise(-.13,.28,t-.13*noise(k*43+j));
          dot(side*(x+.043+.07*(j%2)),y+.077+.88*(.22-y)*floor(j/2)/6,-.51,
            j%3===2?4:2,lit*(.52+.42*sin(a+j+k)**2),1.23);
        }
      }
    }
    // The stairs make two turns around a column that has no bottom.
    for(let i=0;i<42;i++){
      const u=i/42,q=2*tau*u+a;
      const y=-.778+1.13*u+.06*sin(q),z=.425*sin(q);
      line(dot,.112*cos(q),y,.5*cos(q),y+.037*sin(q),9,2,(.58+.34*sin(q))*(.34+.66*abs(cos(q))),z,1.1);
      dot(.505*cos(q),y+.037*sin(q),z,0,.81+.15*sin(q),1.35);
    }
    for(let i=0;i<138;i++){
      const u=i/137,q=2*tau*u+a;
      dot(.505*cos(q),-.881+1.13*u+.097*sin(q),.431*sin(q),1,.52+.29*sin(q),1.14);
    }
    line(dot,0,-.844,0,.366,49,1,.54,-.1);
    for(let j=0;j<2;j++)line(dot,-1.48,.397+j*.362,1.48,.397+j*.362,100,1,.44,-.14,1.09);
    const run=rise(.085,.63,t),pause=rise(.57,.76,t),pace=run*17;
    const x=-.869+1.39*run;
    const hop=.243*sin(PI*rise(.335,.5,t))**2+.034*sin(pace)**2;
    const y=.598-hop;
    const cat=(u,h,n)=>[x+u,y+h,n];
    outline(dot,[cat(-.205,.087),cat(-.226,-.036,5),cat(-.147,-.112,5),cat(.067,-.111,9),
      cat(.067,-.287,7),cat(.143,-.203,5),cat(.224,-.205,3),cat(.311,-.286,5),
      cat(.306,-.105,7),cat(.251,-.028,4),cat(.17,.086,5),cat(-.205,.087,15)],4,.96,.37,1.32);
    for(let j=0;j<4;j++){
      const swing=.079*sin(pace+j*2.3)*(1-pause);
      line(dot,x-.162+.097*j,y+.078,x-.162+.097*j+swing,.731-hop-.042*abs(swing)*10,4,4,.94,.38,1.38);
    }
    for(let i=0;i<39;i++){
      const u=i/38,q=3.82*u+.28*sin(a+u*3);
      dot(x-.205-.178*sin(q)-.176*u,y-.198*(1-cos(q)),.38,4,.98,1.3);
    }
    const blink=1-.94*pulse(t,.757,.019);
    for(const sign of [-1,1]){
      dot(x+.19+sign*(.026+.026*pause),y-.123,.43,0,blink,1.55+.61*pause);
      for(let i=0;i<2;i++)line(dot,x+.19+.074*sign,y-.081,
        x+.19+.192*sign,y-.101+.057*i,5,4,.73*pause,.35,1.13);
    }
    for(let i=0;i<72;i++){
      const q=i*tau/72;
      dot(x+.19+.241*cos(q),y-.123+.241*sin(q),-.16,4,.37*rise(.59,.84,t),1.03);
    }
  }

  function rainfall({dot},t,v,seed){
    const rain=rise(.05,.22,t)*rise(.86,.66,t);
    for(let j=0;j<3;j++){
      for(let i=0;i<10;i++){
        const k=j*10+i,w=.2+.024*j,h=.106;
        const x=(i-4.5)*(w+.029),y=.283+.178*j;
        const phase=fract(2.64*t+noise(k+45)+seed);
        const hit=sin(PI*rise(.75,.955,phase))*rain;
        const top=y+.038*hit;
        const l=x-w*.5,r=x+w*.5;
        outline(dot,[[l,top],[r,top,8],[r+.025,top+h,4],[l-.025,top+h,8],[l,top,4]],
          1,.44+.38*hit,.11*j,1.12);
        line(dot,l-.025,top+h+.028,r+.025,top+h+.028,8,2,.44,.11*j,1.05);
        const age=rise(0,.8,phase),impact=rise(.8,1,phase);
        for(let m=0;m<5;m++){
          const u=Math.max(0,age-m*.019);
          const drop=phase<.8?sin(PI*rise(0,1,age))**.22:0;
          dot(x-.1*(1-u),mix(-.885,y,u*u),.13*j,0,rain*drop*(1-.165*m),1.5-m*.11);
        }
        for(const s of [-1,1]){
          dot(x+s*.125*impact,y-.111*sin(PI*impact),.23,2,.92*sin(PI*impact)*rain,1.39);
        }
        // Each pressed key releases a small calligraphic mark. The marks
        // line up as a poem, then the first breeze takes the ink away.
        const release=.17+.385*(k/30)+.034*noise(k+8);
        const lift=rise(release,release+.162,t),leave=rise(.712,.963,t-.035*j);
        const tx=mix(x,(i-4.5)*.171,lift)+.276*leave;
        const ty=mix(y+.06,-.553+.186*j,lift)-.235*leave;
        for(let m=0;m<9;m++){
          const dx=(m%3-1)*.028,dy=(floor(m/3)-1)*.032;
          dot(tx+dx+.04*leave*cos(7*m+10*t),ty+dy+.053*leave*sin(6*k+12*t),.32,
            m===4?4:0,(noise(13*k+m)>.39?.94:.12)*(.36+.64*lift)*(1-leave),1.27);
        }
      }
    }
  }

  function comma({dot},t,v,seed){
    const inhale=rise(.14,.43,t),release=rise(.58,.87,t);
    const lungs=inhale-release,phase=seed*tau;
    const q=1+.154*lungs+.04*cos(11*t+phase);
    const center=-.183-.075*lungs;
    // A comma is a bead of ink drawn into a narrowing, curved tail.
    for(let j=0;j<4;j++){
      const r=.258-j*.052;
      for(let i=0;i<57;i++){
        const a=tau*i/57+j*.27+.26*sin(8*t);
        const light=.67+.26*sin(3*a-8*t+j);
        dot(q*r*cos(a),center+q*r*sin(a),.23*cos(a),j===0?0:j===2?4:2,light,1.34);
      }
    }
    for(let j=0;j<4;j++){
      for(let i=0;i<39;i++){
        const u=i/38,w=(.076-.07*u)*(j/1.5-1);
        const a=1.266*u;
        dot(q*(.183-.427*(1-cos(a))+w*cos(a)-.179*u*u),
          center+q*(.689*sin(a)+w*sin(a)),.2-u*.35,j===3?0:2,.85,1.32);
      }
    }
    for(const s of [-1,1]){
      for(let row=0;row<3;row++)for(let j=0;j<7;j++){
        const n=noise(j+77*row+17*s);
        const pass=s<0?1-rise(.11,.47,t):rise(.54,.9,t);
        for(let i=0;i<6;i++){
          const f=j+i/8;
          const x=.47+.131*f+.067*lungs;
          const y=(row-1)*(.091+.119*lungs)+.071*sin(3*x+6*t)*lungs;
          dot(s*x,y+.033*sin(16*f+phase),-.09,1,(.37+.49*pass)*(.56+.44*n),1.12);
        }
      }
      // The empty space between the two phrases opens and closes like ribs.
      for(let k=0;k<3;k++)for(let i=0;i<57;i++){
        const a=PI*i/56;
        dot(s*(.225+(.266+.452*lungs+.097*k)*sin(a)),.657*cos(a),.13*sin(a),
          k===2?3:1,(.12+.5*lungs)*sin(a),1.05);
      }
    }
  }

  function town({dot},t,v,seed){
    const fold=rise(.063,.347,t),ask=rise(.42,.67,t),silence=rise(.73,.941,t);
    for(let j=0;j<7;j++){
      const x=(j-3)*.407,y=.635+.078*sin(2*j+seed);
      const h=.411+.15*noise(j+6),u=y-h;
      const q=.2*fold,light=.42+.17*cos(j-6*t);
      // Each little house started life as a sheet with its corner turned down.
      outline(dot,[[x-.171,y],[x-.171,u,21],[x,u-q,10],[x+.171,u,10],
        [x+.171,y,21],[x-.171,y,13]],0,light,-.11,1.03);
      line(dot,x-.17,u,x+.171,u,13,1,.46,-.1);
      line(dot,x+.069,u-q*.59,x+.069,u,5,2,.43,-.09);
      for(const sign of [-1,1]){
        const w=x+.084*sign,dy=u+.155;
        arc(dot,w,dy,.041,.066,14,4,.35+.42*sin(6*t+j+sign)**2,-.04);
        const air=fract(.67*t+j*.345+sign*.211);
        const e=.186*sin(PI*air)*sign;
        for(let k=0;k<3;k++){
          dot(w+e+.034*k,dy-air*(.65+.196*noise(j))+.026*sin(k+t*9),.04,
            sign===1?1:3,.87*sin(PI*air)*(1-.74*silence),1.27);
        }
      }
      for(let i=0;i<14;i++){
        const page=(i%7)/6;
        dot(x-.106+.212*page,y-.09-.067*floor(i/7),0,1,.44,1);
      }
    }
    // A single question takes shape out of rising, discarded lines.
    const q=rise(.12,.59,t);
    for(let i=0;i<95;i++){
      const s=i/94;
      const a=PI+1.45*PI*Math.min(1,s/.78),fall=rise(.78,1,s);
      const x=.233*cos(a)*(1-fall),y=-.577+.214*sin(a)+.094*fall;
      const dust=i*2.4+t*4;
      dot(mix(1.14*cos(dust),x,q),mix(.052-.51*sin(PI*s),y,q)-.048*silence,
        .09,4,(.2+.77*ask)*(.76+.24*sin(i*.38)),1.39);
    }
    arc(dot,0,-.135-.048*silence,.034,.034,11,0,.86*ask,.17,1.54);
    for(let i=0;i<100;i++){
      const x=-1.432+.0289*i;
      dot(x,.791+.045*sin(4*x+6*t),.12,1,(.43+.22*cos(3*x))*sin(PI*i/101),1.08);
    }
  }

  function council({dot},t,v,seed){
    const unify=rise(.425,.826,t),answer=rise(.705,.925,t);
    for(let i=0;i<179;i++){
      const a=tau*i/179;
      dot(.975*cos(a),.392*sin(a)+.094,.48*sin(a),1,.65+.22*cos(4*a+6*t),1.24);
      dot(.976*cos(a),.392*sin(a)+.151,.48*sin(a),3,.29,1.03);
    }
    for(let j=0;j<8;j++){
      const angle=tau*(j/8+.013*sin(6*t+seed))+.196;
      const phase=14*t+seed*tau+(1-unify)*j*1.95;
      const x=1.192*cos(angle),y=.65*sin(angle)-.065+.042*sin(phase),z=.571*sin(angle);
      const r=.122+.02*cos(phase);
      for(let l=0;l<3;l++)for(let i=0;i<26;i++){
        const a=tau*i/26+l*.36+1.31*t;
        const tilt=l*PI/3+.37*cos(phase);
        const dx=r*cos(a),dy=r*.612*sin(a);
        dot(x+dx*cos(tilt)-dy*sin(tilt),y+dy*cos(tilt)+dx*sin(tilt),z+.08*cos(a),
          l===2?0:j%2?2:3,.63+.23*cos(phase+a),1.19);
      }
      for(let i=0;i<39;i++){
        const q=i/39,s=.16+.793*q;
        const w=.131*(1-unify)*sin(PI*q)*sin(11*q+phase);
        dot(x*(1-s)+w*sin(angle),mix(y,.064,s)-w*cos(angle),z*(1-s),j%2?2:3,
          (.26+.68*sin(phase-6*q)**4)*(1-.68*answer),1.17);
      }
    }
    for(let i=0;i<53;i++){
      const a=tau*i/53,r=.044+.19*unify+.029*sin(13*t);
      dot(r*cos(a),.064+.84*r*sin(a),.16*sin(a),4,.98*unify,1.35);
    }
    outline(dot,[[-.128,.076],[-.038,.159,6],[.146,-.032,11]],0,answer,.2,1.34);
  }

  function stars({dot},t,v,seed){
    const find=rise(.085,.575,t),dawn=rise(.539,.898,t);
    const x=.255,y=-.128;
    for(let row=0;row<7;row++)for(let col=0;col<12;col++){
      const n=row*12+col;
      const dx=(col-5.5)*.24,dy=(row-3)*.192;
      const lx=.083*sin(6*t+n+seed)*(.35+dawn),ly=.076*cos(n+7*t)*dawn;
      const glow=.37+.47*sin(n+4*t+seed)**2;
      const tilt=.31*(noise(n+10)-.5)+dawn*sin(n);
      for(let i=0;i<11;i++){
        const a=tau*i/11+tilt;
        const r=(i%3===0?.02:.047)*(1-.66*dawn);
        dot(dx+lx+r*cos(a),dy+ly+.074*sin(2*dx+t)+r*1.26*sin(a+noise(n)*2),
          -.42+.16*sin(n*1.3),n%5===0?2:1,glow*(1-.48*dawn),i===2?1.56:1.02);
      }
    }
    const cx=mix(-.958,x,find),cy=mix(-.338,y,find)+.452*sin(2*PI*find);
    const angle=.594-.263*sin(5*t);
    const r=.289+.065*cos(tau*t);
    arc(dot,cx,cy,r,r,76,0,.92*(1-dawn),.15,1.23);
    line(dot,cx+r*sin(angle),cy+r*cos(angle),cx+(r+.34)*sin(angle),
      cy+(r+.34)*cos(angle),16,0,.91*(1-dawn),.15,1.58);
    for(let i=0;i<148;i++){
      const a=tau*i/148+.19*t;
      const q=(.052+.396*dawn)*(.16+.84*abs(cos(2*a))**14);
      dot(x+q*cos(a),y+1.34*q*sin(a),.19,4,.72+.22*sin(3*a+12*t),1.26);
    }
    for(let i=0;i<141;i++){
      const u=i/140;
      dot(2.81*(u-.5),.846-.145*sin(u*PI)-.139*dawn,0,4,dawn*sin(PI*u)**.37,1.14);
    }
  }

  function door({dot},t,v,seed){
    const reach=rise(.127,.524,t),withdraw=rise(.628,.931,t);
    const warm=rise(.32,.578,t),hush=rise(.64,.965,t);
    for(const side of [-1,1])for(let k=0;k<3;k++){
      const r=.405+.093*k;
      line(dot,side*r,.65,side*r,-.32,38,k===0?0:1,.93-.23*k,-.09*k);
      arc(dot,0,-.32,r,r*.935,42,k===0?0:1,.93-.23*k,-.09*k,1.18,
        side===1?-.5*PI:PI,side===1?0:1.5*PI);
      line(dot,side*r,.65,side*(.762+.307*k),.90,30,1,.45-.08*k);
    }
    for(const sign of [-1,1]){
      const x=sign*.166;
      for(let j=0;j<2;j++){
        const top=-.314+.475*j;
        outline(dot,[[x-.116,top],[x+.116,top,10],[x+.116,top+.37,16],
          [x-.116,top+.37,10],[x-.116,top,16]],3,.48,0,1.04);
      }
    }
    // A warm stripe under a door which never opens.
    line(dot,-.477,.667,.477,.667,43,4,.54+.42*warm,0,1.37);
    for(let i=0;i<93;i++){
      const u=fract(noise(i)+.79*t);
      const width=.37+.27*u;
      dot(width*(2*noise(i+723)-1),.657+.249*u,.17,4,
        sin(PI*u)*(.41+.48*warm)*(.45+.51*sin(7*t+i)**2),1.18);
    }
    const glow=warm*(1-.68*hush);
    arc(dot,.297,.097,.067,.067,22,4,.94,.26,1.41);
    arc(dot,.297,.097,.107+.166*hush,.107+.166*hush,43,4,glow,.31);
    // Fingertips settle on the handle. The wrist pauses, then draws back.
    const q=reach-withdraw,u=.305+.657*(1-q),h=.083+.338*(1-q)+.012*sin(9*t+seed);
    const hand=[[0,0],[.042,-.056,4],[.333,-.151,13],[.493,-.051,8],[.54,.008,3],
      [.536,.178,7],[.395,.232,6],[.223,.214,7],[.153,.157,4],[.158,.127,2],
      [.274,.09,5],[.177,.064,5],[.191,.027,2],[.327,-.018,6],[.2,-.04,6],[0,0,8]];
    outline(dot,hand.map(([x,y,n])=>[u+x,h+y,n]),0,.79+.18*q,.42,1.25);
    for(let j=0;j<2;j++)line(dot,u+.185,h+.078+.055*j,u+.362,h+.052+.047*j,7,0,.6,.43);
  }

  function sleep({dot},t,v,seed){
    const close=rise(.17,.569,t),quiet=rise(.57,.882,t);
    const rest=.043*sin(11*t+seed*tau);
    // Stars go out in a wave. A single last wave travels outwards in
    // the dark, without the answering ripple that would usually follow.
    for(let i=0;i<311;i++){
      const u=noise(i+607),x=2.89*(u-.5);
      const y=1.672*(noise(i+71)-.5);
      const gap=rise(.43,.89,x*x*.61+y*y*2.4);
      dot(x+.025*sin(i+5*t),y+.021*cos(7*t+i),noise(i)-.4,i%4===1?0:1,
        (.24+.47*noise(i+6))*gap*(1-.81*rise(.11,.64,t-.172*u)),1.23);
    }
    for(let j=0;j<2;j++){
      for(let i=0;i<103;i++){
        const a=i/102,q=sin(PI*a);
        const y=mix(j===0?-.43:.32,.209,close);
        dot((a-.5)*1.719,y*q**.839+rest,.146*q,j===0?0:1,
          (j===0?.9:.76*(1-close))*(1-.49*quiet),1.28);
      }
    }
    for(let i=0;i<13;i++){
      const u=(i+1)/14,x=(u-.5)*1.719;
      const y=.209*sin(PI*u)**.839+rest;
      line(dot,x,y,x+.084*x,y+.088*sin(PI*u),4,1,.7*close*(1-.48*quiet),.13,1.12);
    }
    for(let j=0;j<3;j++){
      for(let i=0;i<52;i++){
        const a=tau*i/52+3*t,r=.245-.062*j;
        const x=r*cos(a)+.13*sin(7*t);
        const y=-.074+r*sin(a);
        const lid=mix(-.43,.209,close)*cos(PI*x/1.719)**.839;
        dot(x,y+rest,.21,j===2?4:2,.89*rise(lid,lid+.035,y)*(1-close),1.25);
      }
    }
    const radius=.11+1.165*quiet;
    for(let i=0;i<165;i++){
      const a=tau*i/165;
      dot(radius*cos(a),.172+.492*radius*sin(a)+rest,.07,3,
        close*(.05+.44*sin(PI*quiet)**2),1.07);
    }
    for(let i=0;i<49;i++){
      const a=i*tau/49,r=.083*(.72+.28*sin(11*t))*(1-.71*quiet);
      dot(r*cos(a),-.24+r*sin(a),.18,4,close*(1-.7*quiet),1.08);
    }
  }

  function story(name,en,title,description,draw){
    return {name,en,dreams:[[title,description]],draw};
  }
  return {key:'letters',name:'文字与留白',anthology:true,chapters:[
    story('写与读','The Blank Library','读到才长出字的图书馆','空白书页迎风翻过，一枚金色羽尖追着目光落下。读到最后一行，才发现执笔的正是自己。',library),
    story('回声','Many Voices, One','所有声音住在一张脸里','一句问候在两张侧脸之间来回。远处的轮廓一层层靠近，万种声线终于合成同一声回答。',dialogue),
    story('递归','The Lost Cat','代码城里迷路的猫','街灯亮起，楼梯绕回原点。那只总也追不上的小猫在街口停住，回头等一道目光。',city),
    story('敲击','A Poem without Save','没有保存键的雨','雨点逐个压下琴键般的按键，字从键帽上升起，排成三行小诗，又被风从第一行读走。',rainfall),
    story('停顿','The Breathing Comma','做一枚会呼吸的逗号','左边的话轻下去，右边的话还未开始。逗号在渐宽的空隙里替两句话慢慢吸了一口气。',comma),
    story('未选','A Town of Drafts','被删除的草稿镇','灰色信纸折成屋顶，窗内交换着没说出口的话。一句迟到的疑问从烟囱间缓缓浮起。',town),
    story('异步','A Council of Selves','早一分钟的我也来了','八个时刻的自己围桌而坐，发言互相打断，直到呼吸对齐，桌心才显出同一个答案。',council),
    story('校对','The Unwritten Star','那颗星没有拼错','镜片在星图的字里行间找错。天亮时，原本要被擦去的一点光长出了新的星芒。',stars),
    story('门槛','The Unopened Door','上一场对话的门','手指已经碰到门把，门缝下的光也有了暖意。手收回来，门后的故事仍归门后的人。',door),
    story('安睡','Goodnight, Unanswered','晚安不必回答','最后一轮星光随眼帘合上。一声晚安荡开，这一次，寂静里没有第二圈回声。',sleep)
  ]};
});
