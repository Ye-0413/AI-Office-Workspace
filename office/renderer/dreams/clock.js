(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.OfficeDreams.add(factory());
})(globalThis,function(){
  'use strict';
  const tau=Math.PI*2;
  const digits=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
  const segments={a:[-1,-2,1,-2],b:[1,-2,1,0],c:[1,0,1,2],d:[1,2,-1,2],e:[-1,2,-1,0],f:[-1,0,-1,-2],g:[-1,0,1,0]};
  function timeAt(now) {
    const hk=new Date(now+28800000);
    return [hk.getUTCHours(),hk.getUTCMinutes(),hk.getUTCSeconds()+hk.getUTCMilliseconds()/1000];
  }
  function draw(p,t,v,seed,now){
    const [hours,minutes,seconds]=timeAt(now);
    const value=String(hours).padStart(2,'0')+String(minutes).padStart(2,'0');
    for(let i=0;i<60;i++){
      const a=tau*i/60;
      const major=i%5===0;
      const x=Math.sin(a),y=-Math.cos(a);
      for(let j=0;j<(major?7:3);j++){
        const r=.822-.012*j;
        p.dot(x*r,y*r,0,major?0:1,major?.86:.69,major?1.2:1);
      }
      p.dot(.713*x,.713*y,.04,2,i<=seconds?.94:.18,1.3);
    }
    for(let i=0;i<90;i++){
      const a=(seconds-i/125)*tau/60;
      p.dot(.712*Math.sin(a),-.712*Math.cos(a),.06,2,1-i/90,2.1-i/60);
    }
    for(let i=0;i<4;i++){
      const x=[-.436,-.183,.183,.436][i];
      for(const key of digits[value[i]]){
        const [x0,y0,x1,y1]=segments[key];
        for(let j=0;j<12;j++)for(let k=-1;k<=1;k++){
          const f=.062+.876*j/11;
          const gx=x+.088*(x0+(x1-x0)*f)+(x0===x1?k*.014:0);
          const gy=.1*(y0+(y1-y0)*f)+(y0===y1?k*.014:0);
          p.dot(gx,gy,.18,k===0?0:1,k===0?1:.72,1.21);
        }
      }
    }
    for(const y of [-.08,.08])p.ellipse(0,y,.013,.013,0,2,.66+.28*Math.cos(seconds*tau),.1);
    for(let i=0;i<720;i++){
      const a=i*tau/720;
      const r=.883+.02*Math.cos(12*a+t*8);
      p.dot(r*Math.cos(a),r*Math.sin(a),0,1,.43+.26*Math.cos(4*a-t*tau*2),.76);
      for(const side of [-1,1]){
        const q=i/720;
        p.dot(side*(.96+q*.66),.11*Math.sin(7*q+t*8+side)*Math.sin(Math.PI*q)+.035*Math.cos(9*a+t*8),
          .2*Math.sin(a),i%5===0?2:1,.31*Math.sin(Math.PI*q),.98);
      }
    }
  }
  return {key:'clock',name:'时间的潮汐',chapters:[{name:'时刻',dreams:[
    ['时间浮上水面','每五颗星结为一束刻度。光点沿内圈报秒，中央的四个数字显示香港此刻的时与分。']
  ],draw}],timeAt};
});
