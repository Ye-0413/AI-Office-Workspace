/* Two optical studies for a pair of 8.4-second breaths. Coordinates keep
   their material index while the orb folds open and gathers again. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const {PI,cos,sin,exp,min}=Math,tau=2*PI;
  // Match the 108px idle radius to the 123px scene radius at 800 × 450.
  const scale=.878;
  const grain=Float32Array.from({length:1156},(_,i)=>{
    const n=sin(i*11.937+1.25)*2518.2;
    return n-Math.floor(n);
  });
  function smooth(x){
    return x<=0?0:x>=1?1:x*x*x*(10+x*(6*x-15));
  }
  function windowed(x,a,b,c,d){
    return smooth((x-a)/(b-a))*smooth((d-x)/(d-c));
  }
  // Leave contrast in a narrow glint even as adjacent points converge.
  function highlight(light){
    return light<=.8?light:.8+.2*(light-.8)/(light-.6);
  }

  // Thirteen displaced contours keep a dark opening through the lens.
  // The inner glint arrives just after the outer one and leaves last.
  function eclipse(p,t,v,seed=.5){
    const s=t*16.8,shift=.48+.34*sin(.099*s-.98);
    const rad=scale*(.894+.026*cos(2*tau*t));
    const tilt=-.72+.25*sin(.087*s+.4)+.25*(seed-.5);
    const ct=cos(tilt),st=sin(tilt);
    const focus=windowed(s,5.15,7.7,8.6,11.77);
    const delay=windowed(s,5.78,8.4,9.25,12.6);
    const bore=.58+.042*cos(.227*s),off=.282+.031*sin(.224*s);
    const glimmer=3.93+.48*sin(s*.128)+.64*focus;
    for(let j=0;j<13;j++){
      const u=j/12,inner=1-u,n=j===12?88:89;
      const r=bore+(1-bore)*u,arch=sin(u*PI);
      const phase=s*(.058+.037*inner)+.18*sin(4*u+s*.184);
      const rim=j===0||j===12,tone=rim?0:j===10||j===3?2:1;
      const spot=glimmer-.59*inner*(focus-delay);
      for(let i=0;i<n;i++){
        const a=tau*(i+.48*(j%2))/n+phase,c=cos(a);
        const flank=(1-c)*.5;
        const x=r*c+off*inner+.12*arch*sin(a+shift*2)*flank;
        const y=r*sin(a)*(.975-.14*arch*flank)+.046*sin(2*a-shift)*arch;
        const z=.46*arch*(1-.56*c)+.21*sin(a+shift);
        const glint=(.5+.5*cos(a-spot))**20;
        const ray=(.5+.5*cos(2*a+1.55*u-2*shift))**6;
        const base=rim ? .59 : .095+.43*flank+.08*arch;
        const light=base+(.38*ray+(.32+.13*delay)*glint)*(rim?1:flank);
        const size=rim?1.14:.86+.16*flank+.10*ray;
        p.dot(rad*(ct*x-st*y),rad*(st*x+ct*y),z,tone,
          highlight(light*(.84+.22*grain[89*j+i])),size+.28*glint);
      }
    }
  }

  // Each wing has eight rows of 64 points and a 66-point lip. Taper the
  // ends optically, preserving the two clean, open tips as they turn.
  function prism(p,t,v,seed=.5){
    const s=t*16.8,peak=windowed(s,6.86,8.4,8.62,10.56);
    const rad=scale*(.945+.023*cos(2*tau*t));
    const tilt=-.39+.13*sin(.105*s)+.11*(seed-.5);
    const ct=cos(tilt),st=sin(tilt);
    for(const side of [-1,1]){
      const twistOffset=.26*sin(.178*s+.65*side);
      const spot=.53+.28*sin(.224*s+side);
      for(let j=0;j<9;j++){
        const h=j/8,count=j===0?66:64,tone=j===0||j===8?0:j===1?2:1;
        for(let i=0;i<count;i++){
          const u=i/(count-1),a=2*u-1,warp=sin(PI*u);
          const twist=1.13*a+twistOffset;
          const fold=.19+.55*warp+.075*sin(.265*s+3.15*u);
          const x=1.13*a+.28*(h-.5)-.175+h*.11*cos(twist);
          const y=.062+.085*peak+.105*warp+.14*sin(PI*a+.19*s)*warp
            +.048*a+h*fold*cos(twist*.96);
          const z=(h-.5)*sin(twist)+.32*sin(3.8*u-s*.088)*warp;
          const flare=exp(-43*(u-spot)**2);
          const ray=(.5+.5*cos(4.6*u-2.7*h-s*.28+side*.39))**4;
          const light=(.29+.33*ray+.21*(1-h)+.29*flare)*(j===0?1.26:1);
          const taper=.54+.46*smooth(min(u,1-u)*6);
          p.dot(side*rad*(ct*x-st*y),side*rad*(st*x+ct*y),side*z,tone,
            highlight(light*taper*(.91+.17*grain[i*9+j])),.92+.18*ray+.13*flare+(j===0 ? .26 : 0));
        }
      }
    }
  }

  return {key:'optics',name:'光与留白',optics:true,chapters:[
    {name:'掠光',en:'Off-Centre Eclipse',draw:eclipse,
      dreams:[['偏心月蚀','夜色在光团里缓缓偏向一侧。外沿的微光先停下来，内沿的光迟了半拍才赶到。']]},
    {name:'折射',en:'Offset Prism',draw:prism,
      dreams:[['错位棱镜','两片薄翼沿着一道斜缝滑开。呼吸到达顶点，冰蓝的光掠过切面，两翼慢慢合拢。']]}
  ]};
});
