'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const optics=require('../renderer/dreams/optics.js');
const {pen}=require('../renderer/dreams/painter.js');
const registry=require('../renderer/dreams/core.js')();
registry.add(optics);

test('both optical dreams keep a sparse, continuous 1,156-point surface',()=>{
  assert.equal(optics.optics,true);
  assert.deepEqual(registry.list().map(e=>[e.id,e.title,e.en]),[
    ['optics-0-0','偏心月蚀','Off-Centre Eclipse'],
    ['optics-1-0','错位棱镜','Offset Prism']
  ]);
  // Sample the same material indices over both breaths at 0.1s intervals.
  // Check projected bounds before the renderer blends them with the orb.
  for(const entry of registry.list())for(const seed of [0,.5,1]){
    const xy=new Float64Array(1156*2);
    let frame,index,longest=0,closest=Infinity,top=0,left=0;
    const brush=pen((x,y,z,tone,alpha,size)=>{
      if(!Number.isFinite(x+y+z+alpha+size)||alpha<=0||alpha>1||
        size<=0||size>1.6||!Number.isInteger(tone)||tone<0||tone>2)
        assert.fail('Unexpected optical sample for '+entry.id);
      const px=x/(1-.063*z),py=y/(1-.063*z);
      if(frame)longest=Math.max(longest,Math.hypot(px-xy[index],py-xy[index+1]));
      xy[index++]=px;xy[index++]=py;
      closest=Math.min(closest,Math.hypot(px,py));
      top=Math.max(top,Math.abs(py));
      left=Math.max(left,Math.abs(px));
    });
    for(frame=0;frame<=168;frame++){
      index=0;
      entry.draw(brush,frame/168,entry.v,seed);
      assert.equal(index,xy.length);
    }
    assert.ok(longest>.001&&longest<.016,'continuous sub-2px movement per 100ms at 800 × 450');
    assert.ok(closest>(entry.id==='optics-0-0' ? .17 : .04),'clear central opening');
    for(const [width,height] of [[480,235],[800,320],[1440,622]]){
      const radius=Math.min(width/3.7,(height-54)/2.16);
      assert.ok(left*radius+4<width/2);
      assert.ok(top*radius+4<height/2-28,'clear of both the header and the caption');
    }
  }
});

test('the cut in the prism widens once at the middle breath, then narrows',()=>{
  function gap(t){
    const lips=[];
    let n=0;
    optics.chapters[1].draw(pen((x,y,z)=>{
      if(n++%578===32)lips.push([x/(1-.063*z),y/(1-.063*z)]);
    }),t,0,.5);
    return Math.hypot(lips[0][0]-lips[1][0],lips[0][1]-lips[1][1]);
  }
  assert.ok(gap(.5)>Math.max(gap(.35),gap(.65))+.1);
});
