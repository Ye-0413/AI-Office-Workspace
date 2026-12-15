/* A banking falcon. Local axes are span, dorsal and forward. Flight feathers
   rotate about the wrist separately from the elbow and flex under load. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {sin,cos,PI,atan,sqrt,pow,max}=Math;
  const tau=PI*2;
  const mix=(a,b,u)=>a+(b-a)*u;
  function joint(a,length,lift,sweep){
    const lateral=length*cos(sweep);
    return [a[0]+lateral*cos(lift),a[1]+lateral*sin(lift),a[2]+length*sin(sweep)];
  }
  function between(a,b,u){
    return [mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)];
  }
  function draw(p,t,v,seed){
    const q=t-.51,wind=tau*seed;
    // Dwell on the crest of the central stroke. Close the outer wing on
    // recovery, then open the fingers of the wing before the power stroke.
    const beat=.43+tau*(6.56*q-.362*atan(q/.083));
    const pulse=.68+.32*cos(12.55*q);
    const fold=max(0,-sin(beat+.27))**2*pulse;
    const stroke=pulse*cos(beat-.34);
    const yaw=.26+.80*sin(5.25*q)+.055*sin(wind+tau*t);
    const elevation=-.59-.14*cos(8.3*q)+.052*sin(beat-.75);
    const bank=-.86*sin(yaw)*sin(elevation)+.10*sin(tau*t+wind);
    const ca=cos(yaw),sa=sin(yaw),ce=cos(elevation),se=sin(elevation);
    const cr=cos(bank),sr=sin(bank);
    const x0=.074*sin(6.4*q),y0=.024+.104*stroke+.038*sin(9.5*q);
    const zoom=.89+.102*cos(q*4.6);
    function point(x,y,z,color=0,alpha=.84,size=1){
      const a=x*ca+z*sa,b=z*ca-x*sa,h=b*se-y*ce;
      p.dot(x0+zoom*(a*cr+h*sr),y0+zoom*(h*cr-a*sr),
        .60*(y*se+b*ce),color,alpha,size);
    }
    // Each feather has a bent rachis, a cupped vane and a tapered tip.
    // Adjacent feathers share the same base orientation but roll separately.
    function feather(side,a,b,angle,spread,width,bow,n,brightness,spark){
      const dx=cos(angle),dy=sin(angle),sx=sin(spread),sz=cos(spread);
      for(let j=0;j<=n;j++){
        const u=j/n,arch=4*u*(1-u),tip=u*u*u;
        const x=mix(a[0],b[0],u)-dy*arch*bow;
        const y=mix(a[1],b[1],u)+dx*arch*bow;
        const z=mix(a[2],b[2],u)+.018*arch;
        const w=width*pow(arch,.57)*(.55+.72*u);
        const shine=brightness*(.72+.22*tip+.16*spark);
        point(side*x,y,z,j===n||spark>.82?0:1,shine,j===n?1.35:.92);
        if(j===0||j===n)continue;
        for(const k of [-1,1]){
          const edge=w*k,flute=.007*arch*(k-.55);
          point(side*(x+edge*sx*dx-dy*flute),y+edge*sx*dy+dx*flute,
            z+edge*sz,k===1?0:1,shine*(k===1?.86:.52),.83);
        }
      }
    }
    for(const side of [-1,1]){
      const phase=beat+side*.059*sin(9*q+wind);
      const arm=.15+pulse*.35*cos(phase+.13);
      const elbow=.10+pulse*.40*cos(phase-.18)-.14*fold;
      const wrist=.084+pulse*.49*cos(phase-.64)-.23*fold;
      const outer=.064+pulse*.56*cos(phase-.98)-.24*fold;
      const root=[.074,.025,.092];
      const humerus=joint(root,.31,arm,-.42-.27*fold);
      const carpus=joint(humerus,.493,elbow,.53+.22*fold);
      const knuckle=joint(carpus,.235,wrist,-.095-.69*fold);
      const twist=.088*sin(phase-.42);
      function span(u){
        if(u<.38)return between(root,humerus,u/.38);
        if(u<.78)return between(humerus,carpus,(u-.38)/.4);
        return between(carpus,knuckle,(u-.78)/.22);
      }
      function bone(u){
        // Round the fleshy mantle over the two rigid hinge points.
        for(const hinge of [.38,.78]){
          if(Math.abs(u-hinge)>=.124)continue;
          const f=.5+(u-hinge)/.248,a=span(hinge);
          return between(between(span(hinge-.124),a,f),between(a,span(hinge+.124),f),f);
        }
        return span(u);
      }
      // Broad secondaries overlap the inner wing. The flexible trailing
      // edges lag the leading edge by a fraction of the stroke.
      for(let i=0;i<15;i++){
        const u=i/14,base=bone(.022+u*.763);
        const sweep=.17+.065*u+.48*fold;
        const lift=mix(arm,elbow,u)+twist;
        const chord=base[2]+.228+.216*sin(2.26*u);
        const end=[base[0]+.066+.035*u-.064*fold,
          base[1]+twist*(.37+u)-.042+side*.018*sin(phase+4*u),
          base[2]-chord];
        feather(side,base,end,lift,PI/2-sweep,.041,.052,18,.85,
          pow(.5+.5*cos(phase*2-5*u),7));
      }
      // Outer primaries radiate from metacarpus to wrist. Unsupported tips
      // fan apart as the bird glides and fold into a narrow swept blade.
      for(let i=0;i<11;i++){
        const u=i/10,base=between(knuckle,carpus,u*.88);
        const sweep=.036+1.38*u+.34*fold*(1-u);
        const angle=mix(outer,wrist,u)+.026*sin(phase-2.2*u);
        const length=.471+.165*sin(PI*(.065+u*.87))-(i===0?.093:0);
        const end=joint(base,length,angle,-sweep);
        end[1]+=.022*sin(phase*1.86+i*.58)+twist*.72;
        feather(side,base,end,angle,sweep,.048+.022*sin(PI*u),
          .032+.044*stroke,26,.9,pow(.5+.5*cos(phase*2-6.1+u*2),7));
      }
      // Continuous shoulder mantle. Two scalloped rows of lesser coverts
      // veil the hinge line without obscuring individual primary tips.
      for(let i=0;i<=85;i++){
        const u=i/85,base=bone(u),arched=sin(PI*u);
        const front=.055+.091*arched,depth=.125+.14*arched;
        for(let j=0;j<=7;j++){
          const f=j/7;
          const edge=j===0||j===7;
          const scallop=(.013+.014*arched)*cos(tau*16*u);
          point(side*base[0],base[1]-.058*sin(PI*f)+twist*f*.47,
            base[2]+front-f*depth+scallop*f*f,edge?0:1,
            edge?.68:.46,edge?.97:.85);
        }
      }
      // Steering tail, splayed before the bank.
      const fan=.27+.19*fold+.085*(1-cos(8*q));
      for(let i=0;i<5;i++){
        const u=(i+.5)/5;
        const tip=joint([.077*u,-.007,-.247],.517-.048*u*u,
          .064+side*.20*sin(6.8*q),-PI/2+fan*u);
        tip[1]+=.058*sin(phase-1.09)+.046*stroke;
        feather(side,[.052*u,0,-.213],tip,.075,PI/2,.038,.034,17,.79,.17);
      }
    }
    // Streamlined torso, narrow tail root and rounded breast.
    for(let i=0;i<29;i++){
      const u=(i+.5)/29,profile=sqrt(4*u*(1-u))*(.69+.51*u);
      const length=mix(-.394,.328,u);
      for(let j=0;j<26;j++){
        const angle=tau*(j+.5*(i%2))/26;
        const X=.147*profile*cos(angle),Y=.166*profile*sin(angle)+.038*u;
        point(X,Y,length,sin(angle)<-.6?0:1,.47+.23*profile,.92);
      }
    }
    // The head tracks the horizon while the shoulders roll underneath it.
    // Keep a small dark eye socket by omitting points inside each orbit.
    const headYaw=.45*cos(10*q)+.14*sin(5.1*q-wind);
    const ch=cos(headYaw),sh=sin(headYaw),neck=.083-.025*stroke;
    function head(x,y,z,tone,alpha,size){
      point(x*ch+z*sh,neck+y,.292+z*ch-x*sh,tone,alpha,size);
    }
    for(let i=0;i<17;i++){
      const u=(i+.5)/17,r=sqrt(4*u*(1-u))*(1.12-.29*u),z=.286*u-.143;
      for(let j=0;j<26;j++){
        const a=tau*(j+.5*(i%2))/26,x=.102*r*cos(a),y=.101*r*sin(a);
        if((y+.031)**2+(z-.061)**2<.00155)continue;
        head(x,y,z,y>-.02?0:1,.32+.23*u,.86);
      }
    }
    for(const side of [-1,1]){
      for(let j=0;j<15;j++){
        const a=tau*j/15;
        head(side*(.083-.005*cos(a)),-.031+.015*sin(a),.061+.019*cos(a),4,.75,.94);
      }
      head(side*.09,-.024,.066,0,1,1.31);
      // The hooked bill has a broad base tapering to one curved cusp.
      for(let j=0;j<=15;j++){
        const u=j/15;
        for(let k=0;k<4;k++)head(side*.051*(1-u)*k/3,
          -.016-.098*u*u*u-.042*(k/3)*(1-u),
          .097+.176*u-.047*u**6,4,.76,.94);
      }
    }
  }
  const chapters=[{name:'凌空之翼',dreams:[
    ['风把翅膀托住','游隼逆风侧身，腕关节舒开，飞羽次第挑亮。它在最高处停住一息，收起尾扇，顺着光流掠向远方。']
  ],draw}];
  return {key:'bird',name:'羽翼借风',chapters};
});
