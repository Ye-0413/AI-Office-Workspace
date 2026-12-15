/* Finite decorative pair choreography, isolated from real actor poses/state. */
(function(root){
  'use strict';
  const NS='http://www.w3.org/2000/svg',EASE_OUT='cubic-bezier(.23,1,.32,1)',EASE_MOVE='cubic-bezier(.37,0,.63,1)';
  function create({layer,world,getActors,getContext}={}){
    const Model=root.OfficeSocialInteractions;
    if(!layer||!world||!Model||typeof getActors!=='function'||typeof getContext!=='function')throw new TypeError('Social interactions need the real scene layer, world and actor/context readers');
    const document=layer.ownerDocument,view=document.defaultView,scheduler=Model.createScheduler();
    let current=null,outgoing=null,destroyed=false,frame=0;
    layer.classList.add('agent-social-layer');layer.setAttribute('aria-hidden','true');
    const context=()=>{
      const value=getContext()||{},resolved=typeof value.resolvedTheme==='string'?value.resolvedTheme:root.OfficeFestivals?.resolve?root.OfficeFestivals.resolve(value).theme:value.theme;
      return {...value,venue:Model.venueOf(value),language:value.language==='en'?'en':'zh',theme:typeof resolved==='string'?resolved:'auto',
        artworkKey:typeof value.artworkKey==='string'?value.artworkKey:'',hidden:!!(document.hidden||value.hidden)};
    };
    // Match the actual visual context, not fresh context objects or the
    // one-second clock. Retiring uses only our existing finite prop owner.
    const visualKey=ctx=>JSON.stringify([ctx.venue,ctx.language,ctx.theme,ctx.artworkKey]);
    const svg=(tag,attrs={},parent)=>{const node=document.createElementNS(NS,tag);for(const[key,value]of Object.entries(attrs))node.setAttribute(key,String(value));if(parent)parent.append(node);return node;};
    function cast(room,onlyIds,source=getActors()){
      const keyed=typeof source?.get==='function'&&typeof source?.values==='function';
      const actors=onlyIds&&keyed?Array.from(onlyIds,id=>source.get(id)).filter(Boolean)
        :keyed?[...source.values()]:Array.isArray(source)?source:Array.from(source||[]);
      const width=world.clientWidth||1280,height=world.clientHeight||720;
      if(!room.width||!room.height)return [];
      return actors.filter(actor=>!onlyIds||onlyIds.has(actor?.id)).map(actor=>{
        if(!actor?.node||!actor?.body)return {...actor,visible:false};
        const box=actor.body.getBoundingClientRect(),style=view.getComputedStyle(actor.node),bodyStyle=view.getComputedStyle(actor.body);
        const visible=actor.node.isConnected&&actor.body.isConnected&&style.display!=='none'&&style.visibility!=='hidden'&&Number(style.opacity)>.2&&bodyStyle.display!=='none'&&box.width>0&&box.height>0;
        return {...actor,visible,walking:actor.node.dataset.walking==='true',reacting:actor.node.dataset.reaction==='true',
          point:{x:(box.left+box.width*.5-room.left)*width/room.width,y:(box.top+box.height*.7-room.top)*height/room.height},
          anchor:{x:(box.left-room.left)*width/room.width,y:(box.top-room.top)*height/room.height,width:box.width*width/room.width,height:box.height*height/room.height},
          color:style.getPropertyValue('--family-color').trim()||'#b87960'};
      });
    }
    const quiet=ctx=>!!(ctx.hidden||ctx.reducedMotion||ctx.lowPower||ctx.mode&&ctx.mode!=='live');
    function remove(record){
      if(!record)return;
      record.exit?.cancel();
      for(const animation of record.animations)animation.cancel();
      record.node.remove();
    }
    function cancel(immediate=false){
      const old=current;current=null;scheduler.cancel();
      if(frame){view.cancelAnimationFrame(frame);frame=0;}
      if(immediate||destroyed||quiet(context())){
        const leaving=outgoing;outgoing=null;remove(leaving);remove(old);return;
      }
      if(!old)return;
      // Only these original decorative trajectories are held. Real joints,
      // work props, body feet and their clocks keep their separate owners.
      for(const animation of old.animations){
        const at=animation.currentTime;animation.pause();
        if(Number.isFinite(at))animation.currentTime=at;
      }
      old.node.dataset.socialExiting='true';outgoing=old;
      const alpha=Number(view.getComputedStyle(old.node).opacity);
      old.exit=old.node.animate([{opacity:Number.isFinite(alpha)?alpha:1},{opacity:0}],{duration:160,easing:EASE_OUT,fill:'both'});
      old.exit.finished.catch(()=>{}).then(()=>{if(outgoing!==old)return;outgoing=null;remove(old);});
    }
    function sameGeometry(cast,room){
      if(!current)return false;
      const byId=new Map(cast.map(actor=>[actor.id,actor]));
      return current.anchors.every(saved=>{const a=byId.get(saved.id)?.anchor;return a&&['x','y','width','height'].every(key=>Math.abs(a[key]-saved[key])<.65);})
        &&current.worldWidth===room.width&&current.worldHeight===room.height;
    }
    function guard(){
      frame=0;if(!current||destroyed)return;
      update();
      if(current)frame=view.requestAnimationFrame(guard);
    }
    function build(plan,actors,ctx,room){
      const byId=new Map(actors.map(actor=>[actor.id,actor])),pair=plan.ids.map(id=>byId.get(id));
      pair.sort((a,b)=>a.point.x-b.point.x||a.id.localeCompare(b.id));
      const[a,b]=pair,wa=world.clientWidth||1280,ha=world.clientHeight||720;
      const node=svg('svg',{class:'agent-social-vignette',viewBox:`0 0 ${wa} ${ha}`,'data-social-kind':plan.kind,'data-social-venue':plan.venue,'aria-hidden':'true'});
      layer.append(node);const animations=[],duration=plan.definition.duration;
      function animate(target,frames,easing=EASE_MOVE){const timed=frames.map((frame,index)=>index<frames.length-1?{easing,...frame}:frame);const animation=target.animate(timed,{duration,easing:'linear',fill:'both'});animations.push(animation);return animation;}
      function at(x,y,className=''){return svg('g',{transform:`translate(${x} ${y})`,class:className},node);}
      // Keep silhouettes legible after the whole world has been scaled down.
      // The physical size cap leaves space between tightly packed neighbours.
      const screenScale=Math.min(room.width/wa,room.height/ha),bodyWidth=Math.min(a.anchor.width,b.anchor.width);
      const propScale=Math.min(1.15,bodyWidth/88,Math.max(.35,.62/screenScale,bodyWidth/154));
      const compact=screenScale<.8||bodyWidth*screenScale<80;
      node.dataset.compact=String(compact);
      const left={x:a.anchor.x+a.anchor.width*.72,y:a.point.y},right={x:b.anchor.x+b.anchor.width*.28,y:b.point.y},dx=right.x-left.x,dy=right.y-left.y;
      const mid={x:(left.x+right.x)/2,y:(left.y+right.y)/2},captionY=Math.max(88,Math.min(570,Math.min(left.y,right.y)-108*propScale));
      const reserved=ctx.wallReserved||root.OfficeScene?.CLOCK_RESERVED||[{left:277,top:65,right:830,bottom:175}];
      const clearClock=(x,y,radius=20*propScale)=>{for(const rect of reserved)if(x+radius>rect.left&&x-radius<rect.right&&y-radius<rect.bottom&&y+radius>rect.top)y=rect.bottom+radius+8;return y;};
      const captionX=Math.max(155,Math.min(wa-155,mid.x));
      const captionAnchor=at(captionX,captionY,'social-caption-anchor'),caption=svg('g',{class:'social-caption'},captionAnchor),captionWidth=ctx.language==='en'?282:246;
      svg('rect',{x:-captionWidth/2,y:-13,width:captionWidth,height:25,rx:0},caption);
      const overlapsCaption=(left,top,right,bottom)=>captionX+captionWidth/2>left&&captionX-captionWidth/2<right&&captionY+16>top&&captionY-16<bottom;
      const blocked=compact||actors.length>12||reserved.some(r=>overlapsCaption(r.left,r.top,r.right,r.bottom))
        ||actors.some(({visible,anchor:p})=>visible&&overlapsCaption(p.x,p.y,p.x+p.width,p.y+p.height+30));
      if(blocked){caption.style.display='none';caption.style.opacity='0';}
      const title=svg('text',{'text-anchor':'middle',y:4},caption);title.textContent=(ctx.language==='en'?'Studio moment · ':'工作室小互动 · ')+plan.definition[ctx.language==='en'?'labelEn':'labelZh'];
      if(!blocked)animate(caption,[{opacity:0,transform:'translateY(3px)',offset:0,easing:EASE_OUT},{opacity:.96,transform:'translateY(0)',offset:.08},{opacity:.96,offset:.92,easing:EASE_OUT},{opacity:0,transform:'translateY(-2px)',offset:1}],'linear');
      function hand(actor,p,role,frames){const anchor=at(p.x,p.y,`social-gesture-anchor social-${role}`),g=svg('g',{class:'social-hand','data-part':role},anchor);const shape=svg('g',{transform:`scale(${propScale})`},g);svg('path',{d:'M-10 3V-5H-6V-7H-4V-12H0V-6H4V-9H9V-6H11V4H8V8H4V10H-4V7H-8V3Z',fill:actor.color},shape);svg('path',{d:'M-4 0L2 2 7 0',class:'social-palm-line'},shape);animate(g,frames);return g;}

      // Wind up and release first. The opposite paw anticipates the catch,
      // gives under the weight, then settles back. No changes to either rig.
      const gesture=poses=>poses.map(([offset,opacity,x,y,angle])=>({
        offset,opacity,transform:`translate(${x*propScale}px,${y*propScale}px) rotate(${angle}deg)`
      }));
      const give=gesture([[0,0,0,5,-12],[.1,1,-4,1,-22],[.19,1,8,-8,11],
        [.29,1,13,-10,20],[.44,1,8,-3,7],[.74,1,2,0,-4],[.88,.9,4,-3,3],[1,0,0,4,0]]);
      const receive=gesture([[0,0,0,4,10],[.23,1,-3,0,-7],[.48,1,-7,-4,-11],
        [.65,1,-11,-12,-21],[.74,1,-3,-3,8],[.82,1,-5,-7,-5],[.9,1,-3,-5,0],[1,0,0,3,0]]);
      function echo(actor,beat,lookUp=false){
        // Echo the invitation on the inside shoulder. The original face and
        // its real expression remain visible at all body sizes.
        const side=actor===a?1:-1,box=actor.anchor,margin=23*propScale;
        const x=Math.max(margin,Math.min(wa-margin,box.x+box.width*(.5+.4*side)));
        const y=clearClock(x,box.y+box.height*.24,margin);
        const anchor=at(x,y,'social-reaction-anchor'),g=svg('g',{class:'social-reaction','data-role':side>0?'call':'answer'},anchor);
        const shape=svg('g',{transform:`scale(${side*propScale} ${propScale})`},g);
        const motif=plan.venue==='teahouse'?'M-9 6Q-7-8 9-9Q10 7-9 6ZM-9 6L3-4'
          :plan.venue==='observatory'?'M0-11L3-3 11 0 3 3 0 11-3 3-11 0-3-3Z'
          :'M-10 5L-4-8 1-5-6 7ZM2 7L9-2 13 2 5 9Z';
        svg('path',{d:motif,class:'social-echo'},shape);
        const accent=lookUp?-9:-5,end=Math.min(.99,beat+.22);
        animate(g,[
          {opacity:0,transform:'scale(.5)',offset:0},
          {opacity:0,transform:`translateY(3px) rotate(${-12*side}deg) scale(.55)`,offset:beat-.08,easing:EASE_OUT},
          {opacity:1,transform:`translateY(${accent}px) rotate(${6*side}deg) scale(1.12)`,offset:beat},
          {opacity:1,transform:'translateY(-1px) rotate(0deg) scale(1)',offset:beat+(end-beat)*.56},
          {opacity:0,transform:'translateY(-7px) scale(.7)',offset:end},
          {opacity:0,offset:1}
        ]);
      }
      function prop(x,y,kind,content){const anchor=at(x,y,`social-prop-anchor social-${kind}`),g=svg('g',{class:'social-prop','data-prop':kind},anchor);content(svg('g',{transform:`scale(${propScale})`},g));return g;}

      // Sample the parabola only at build time. Linear interpolation between
      // poses keeps the flight moving through its apex instead of easing to
      // a stop midway. Lower the arc as a whole to stay clear of the clock.
      function flight(peak,turn,plane=false){
        const origin=left.y-(plane?12:10),radius=23*propScale;
        const pose=(offset,x,y,angle,opacity=1)=>({
          offset,opacity,transform:`translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${angle.toFixed(2)}deg)`
        });
        const frames=[pose(0,0,4,-6,0),pose(.1,-3*propScale,0,-12)];
        let height=peak*propScale;
        for(const r of reserved){
          if(Math.max(left.x,right.x)+radius<=r.left||Math.min(left.x,right.x)-radius>=r.right)continue;
          const clearance=Math.min(origin,origin+dy)-6*propScale-r.bottom-radius-8;
          if(clearance>=0)height=Math.min(height,clearance);
        }
        const samples=18;
        for(let i=0;i<=samples;i++){
          const t=i/samples,x=t*dx,y=t*dy-6*propScale-4*t*(1-t)*height;
          const angle=plane?-10+38*t:turn*Math.sin(Math.PI*t)-3+6*t;
          const p=pose(.18+.52*t,x,clearClock(left.x+x,origin+y,radius)-origin,angle);
          if(i<samples)p.easing='linear';
          frames.push(p);
        }
        frames.push(pose(.76,dx,dy+1,plane?14:8),pose(.84,dx,dy-4,plane?7:-3),pose(1,dx,dy+4,0,0));
        return frames;
      }
      const noteShape=(g,star=false)=>{svg('path',{d:'M-17-13H12L18-7V13H-17Z',class:star?'social-star-paper':'social-blue-paper'},g);svg('path',{d:'M12-13V-7H18M-11-6H4M-11 0H10M-11 6H-1',class:'social-paper-lines'},g);if(star)svg('path',{d:'M8-3L10 1 14 2 11 5 11 9 7 7 3 9 4 5 1 2 6 1Z',class:'social-star'},g);};
      if(plan.kind==='blueprint-pass'){
        hand(a,left,'sender',give);hand(b,right,'receiver',receive);
        const paper=prop(left.x,left.y-10,'blueprint',g=>{noteShape(g);svg('path',{d:'M-8 7V-2L-3-6 3-2V7Z',class:'social-blueprint-sketch'},g);});animate(paper,flight(24,-7));echo(a,.19);echo(b,.77);
      }else if(plan.kind==='paperplane-nod'){
        hand(a,left,'sender',give);hand(b,right,'receiver',receive);
        const plane=prop(left.x,left.y-12,'paperplane',g=>{svg('path',{d:'M-19 7L20-9 2 15-2 2Z',class:'social-plane'},g);svg('path',{d:'M-2 2L20-9',class:'social-paper-lines'},g);});
        animate(plane,flight(65,0,true));echo(a,.21);echo(b,.78);
      }else if(plan.kind==='magnet-puzzle'){
        hand(a,left,'sender',give);hand(b,right,'receiver',receive);
        const puzzle=(x,y,fill,side)=>prop(x,y,'magnet-'+side,g=>svg('path',{d:side==='left'?'M-15-13H1V-7H8V-5H11V3H8V5H1V13H-15Z':'M15-13H-1V-7H6V-5H9V3H6V5H-1V13H15Z',fill,class:'social-magnet'},g));
        const l=puzzle(left.x,left.y-10,'#cc8f64','left'),r=puzzle(right.x,right.y-10,'#718f9e','right'),joinY=Math.min(left.y,right.y)-44*propScale;
        for(const[g,p,off]of[[l,left,-9],[r,right,9]])animate(g,[{opacity:0,transform:'translateY(4px) rotate(-6deg)',offset:0},{opacity:1,offset:.2},{opacity:1,transform:`translate(${mid.x-p.x+off}px,${joinY-p.y}px) rotate(0deg)`,offset:.55},{opacity:1,transform:`translate(${mid.x-p.x+off}px,${joinY-p.y-4}px) rotate(0deg)`,offset:.75},{opacity:0,transform:`translate(${mid.x-p.x+off}px,${joinY-p.y+3}px)`,offset:1}]);echo(a,.56);echo(b,.68);
      }else if(plan.kind==='tea-toast'){
        const cup=(p,side)=>prop(p.x,p.y-10,'teacup-'+side,g=>{svg('path',{d:'M-11-8H9V4H7V8H-8V4H-11ZM9-5H16V-3H18V1H15V3H9',class:'social-cup'},g);svg('path',{d:'M-6-13V-16H-8V-19H-5V-22M3-13V-16H1V-19H4V-22',class:'social-steam'},g);svg('path',{d:'M-14 10H13',class:'social-paper-lines'},g);});
        for(const[g,side]of[[cup(left,'left'),1],[cup(right,'right'),-1]])animate(g,[{opacity:0,transform:'translateY(5px)',offset:0},{opacity:1,transform:`translate(${side*8}px,-18px) rotate(${side*9}deg)`,offset:.28},{opacity:1,transform:`translate(${side*13}px,-23px) rotate(${side*12}deg)`,offset:.48},{opacity:1,transform:'translateY(-5px) rotate(0deg)',offset:.78},{opacity:0,transform:'translateY(5px)',offset:1}]);
        hand(a,left,'sender',give);hand(b,right,'receiver',receive);echo(a,.37);echo(b,.54);
      }else if(plan.kind==='pastry-pass'){
        hand(a,left,'sender',give);hand(b,right,'receiver',receive);
        const tray=prop(left.x,left.y-10,'pastry',g=>{svg('path',{d:'M-24 5H-19V2H19V5H24V9H19V12H-19V9H-24Z',class:'social-plate'},g);svg('path',{d:'M-14 5V-4H-11V-8H-6V-11H-2V-8H2V-11H6V-8H11V-4H14V5Z',class:'social-pastry'},g);svg('path',{d:'M-8-1L-3 2M3-1L8 2',class:'social-paper-lines'},g);});animate(tray,flight(12,4));echo(a,.22);echo(b,.8);
      }else if(plan.kind==='chime-duet'){
        hand(a,left,'sender',give);hand(b,right,'receiver',receive);
        for(const[p,index]of[[left,0],[right,1]]){
          const chime=prop(p.x,p.y-31,'chime-'+index,g=>{svg('path',{d:'M0-22V-14M-13 2V-4H-10V-9H-6V-13H6V-9H10V-4H13V2ZM0 2V16',class:'social-chime'},g);svg('path',{d:'M-4 16H5V30H-4Z',class:'social-chime-card'},g);});
          animate(chime,[{opacity:0,transform:'rotate(0deg)',offset:0},{opacity:1,transform:'rotate(0deg)',offset:.14+index*.22},{opacity:1,transform:`rotate(${index?-13:15}deg)`,offset:.26+index*.22},{opacity:1,transform:`rotate(${index?8:-8}deg)`,offset:.48+index*.22},{opacity:0,transform:'rotate(0deg)',offset:1}]);
        }
        const note=prop(left.x,left.y-10,'chime-answer',g=>{svg('path',{d:'M0 0H6V-16H18V-12H10V4H8V7H0Z',class:'social-music-note'},g);});animate(note,flight(36,0));echo(a,.24);echo(b,.72);
      }else if(plan.kind==='star-link'){
        hand(a,left,'sender',give);hand(b,right,'receiver',receive);
        const constellation=at(mid.x,clearClock(mid.x,Math.max(100,Math.min(left.y,right.y)-43*propScale)),'social-constellation'),base=svg('g',{transform:`scale(${propScale})`},constellation),segments=[[-49,7,-20,-17],[-20,-17,10,1],[10,1,39,-18],[39,-18,60,9]];
        segments.forEach(([x1,y1,x2,y2],index)=>{const s=svg('path',{d:`M${x1} ${y1}L${x2} ${y2}`,class:'social-star-line'},base);animate(s,[{opacity:0,offset:0},{opacity:0,offset:.12+index*.11},{opacity:.95,offset:.25+index*.11},{opacity:.95,offset:.83},{opacity:0,offset:1}],EASE_OUT);});
        for(const[x,y]of[[-49,7],[-20,-17],[10,1],[39,-18],[60,9]]){const star=svg('path',{d:`M${x-4} ${y}H${x+4}M${x} ${y-4}V${y+4}`,class:'social-star-point'},base);animate(star,[{opacity:0,offset:0},{opacity:1,offset:.4},{opacity:.7,offset:.8},{opacity:0,offset:1}],EASE_OUT);}echo(a,.4,true);echo(b,.68,true);
      }else if(plan.kind==='star-note'){
        hand(a,left,'sender',give);hand(b,right,'receiver',receive);
        const note=prop(left.x,left.y-11,'star-note',g=>noteShape(g,true));animate(note,flight(58,16));echo(a,.2,true);echo(b,.78);
      }else if(plan.kind==='meteor-gaze'){
        const y=clearClock(mid.x,Math.max(100,Math.min(left.y,right.y)-85*propScale)),sky=at(mid.x-95*propScale,y,'social-meteor-anchor'),meteor=svg('g',{class:'social-meteor'},sky),meteorShape=svg('g',{transform:`scale(${propScale})`},meteor);
        svg('path',{d:'M-55-12H-42V-9H-30V-6H-16V-3H-2V0H2',class:'social-meteor-tail'},meteorShape);svg('path',{d:'M-7 0L0-7 7 0 0 7Z',class:'social-star'},meteorShape);
        animate(meteor,[{opacity:0,transform:`translate(${-20*propScale}px,${-16*propScale}px)`,offset:0},{opacity:0,transform:`translate(${-20*propScale}px,${-16*propScale}px)`,offset:.2},{opacity:1,transform:`translate(${22*propScale}px,${-8*propScale}px)`,offset:.35},{opacity:1,transform:`translate(${154*propScale}px,${23*propScale}px)`,offset:.61},{opacity:0,transform:`translate(${210*propScale}px,${40*propScale}px)`,offset:.8},{opacity:0,offset:1}]);
        for(const[actor,p,side]of[[a,left,1],[b,right,-1]])hand(actor,p,side===1?'sender':'receiver',[{opacity:0,transform:'translateY(3px)',offset:0},{opacity:1,transform:`translate(${side*4}px,-20px) rotate(${side*22}deg)`,offset:.28},{opacity:1,transform:`translate(${side*7}px,-27px) rotate(${side*12}deg)`,offset:.67},{opacity:0,transform:'translateY(3px)',offset:1}]);echo(a,.32,true);echo(b,.49,true);
      }else if(['gear-turn','fan-breeze','orbit-join'].includes(plan.kind)){
        // Sample approach, contact and return together at 30 Hz. The renderer
        // interpolates the resulting paths at the display refresh rate.
        const cubic=(u,p,q)=>3*(1-u)*(1-u)*u*p+3*(1-u)*u*u*q+u*u*u;
        const phase=(t,start,end)=>{const x=Math.max(0,Math.min(1,(t-start)/(end-start)));if(x===0||x===1)return x;let lo=0,hi=1;for(let i=0;i<18;i++){const u=(lo+hi)/2;if(cubic(u,.77,.175)<x)lo=u;else hi=u;}return cubic((lo+hi)/2,0,1);};
        const beats=Math.ceil(duration*30/1000);
        const cels=pose=>Array.from({length:beats+1},(_,i)=>({offset:i/beats,easing:'linear',...pose(i/beats)}));
        const fade=t=>phase(t,0,.12)*(1-phase(t,.86,1));
        const num=n=>Number(n.toFixed(5)),translate=(x,y,angle=0)=>`translate(${num(x)}px,${num(y)}px) rotate(${num(angle)}deg)`;
        const joinY=clearClock(mid.x,Math.max(215,Math.min(left.y,right.y)-28*propScale),42*propScale);
        if(plan.kind==='gear-turn'){
          const engage=t=>phase(t,.06,.32)*(1-phase(t,.78,.98)),spin=t=>phase(t,.34,.76)*90;
          const axis=Math.atan2(dy,dx),axisDeg=axis*180/Math.PI;
          const tooth=Array.from({length:8},(_,i)=>[-22.5,-10,-6,6,10,22.5].map((degrees,j)=>{const angle=(i*45+degrees)*Math.PI/180,r=[13,13,17,17,13,13][j];return `${i||j?'L':'M'}${num(Math.cos(angle)*r)} ${num(Math.sin(angle)*r)}`;})).flat().join('')+'Z';
          for(const[actor,p,side,role]of[[a,left,-1,'sender'],[b,right,1,'receiver']]){
            const end={x:mid.x+side*15.6*propScale*Math.cos(axis),y:joinY+side*15.6*propScale*Math.sin(axis)},shift={x:end.x-p.x,y:end.y-(p.y-10)};
            hand(actor,p,role,cels(t=>({opacity:fade(t),transform:translate(shift.x*engage(t),shift.y*engage(t)-5*propScale,side*spin(t)/7)})));
            let rotor;const gear=prop(p.x,p.y-10,'gear-'+role,g=>{rotor=svg('g',{class:'social-gear-rotor'},g);svg('path',{d:tooth,class:side<0?'social-copper-gear':'social-slate-gear'},rotor);svg('path',{d:'M-3-3H3V3H-3Z',class:'social-gear-hub'},rotor);svg('path',{d:'M0-10V-5M0 5V10M-10 0H-5M5 0H10',class:'social-gear-spokes'},rotor);});
            animate(gear,cels(t=>({opacity:fade(t),transform:translate(shift.x*engage(t),shift.y*engage(t))})),'linear');
            // A half-tooth initial phase and opposite equal rotation preserve
            // the meshed contact instead of one cog cutting through the other.
            animate(rotor,cels(t=>({transform:`rotate(${num(axisDeg+(side>0?22.5:0)-side*spin(t))}deg)`})),'linear');
          }
          echo(a,.7);echo(b,.78);
        }else if(plan.kind==='fan-breeze'){
          const carry=t=>phase(t,.06,.3)*(1-phase(t,.8,.98)),opened=t=>phase(t,.17,.4)*(1-phase(t,.75,.96));
          const fanX=mid.x-18*propScale,fanY=joinY+8*propScale,shift={x:fanX-left.x,y:fanY-(left.y-10)};
          hand(a,left,'sender',cels(t=>({opacity:fade(t),transform:translate(shift.x*carry(t),shift.y*carry(t)-3*propScale,-8*opened(t))})));
          hand(b,right,'receiver',cels(t=>({opacity:fade(t),transform:translate(-8*phase(t,.38,.66)*propScale,-9*opened(t)*propScale,12*opened(t))})));
          const fan=prop(left.x,left.y-10,'bamboo-fan',g=>{
            for(let i=0;i<7;i++){
              const rib=svg('g',{class:'social-fan-rib','data-rib':i},g);
              svg('path',{d:'M0 1L-4-35H4L3-15Z',class:i%2?'social-fan-paper-light':'social-fan-paper'},rib);svg('path',{d:'M0 4V-34',class:'social-bamboo-rib'},rib);
              animate(rib,cels(t=>({transform:`rotate(${num((i-3)*(1+19*opened(t)))}deg)`})),'linear');
            }
            svg('path',{d:'M-3 0H3V9H-3Z',class:'social-fan-pin'},g);
          });
          animate(fan,cels(t=>({opacity:fade(t),transform:translate(shift.x*carry(t),shift.y*carry(t),5*Math.sin(t*Math.PI*4)*opened(t))})),'linear');
          // Two staggered breaths, not a recycled ballistic hand-off. Their
          // ribbons and a tiny leaf travel only inside this decorative owner.
          for(let i=0;i<2;i++){
            const wind=prop(fanX,fanY-15*propScale,'breeze-'+i,g=>svg('path',{d:'M-15-3H-5L0-7H12L17-3H24M-9 5H7L12 1H25',class:'social-breeze'},g));
            animate(wind,cels(t=>{const p=phase(t,.37+i*.1,.63+i*.1);return{opacity:Math.sin(p*Math.PI)*.85,transform:translate(18*propScale+(right.x-fanX-28*propScale)*p,-7*Math.sin(p*Math.PI)*propScale,i?-4:4)};}),'linear');
          }
          const leaf=prop(fanX+14*propScale,fanY-12*propScale,'tea-leaf',g=>{svg('path',{d:'M-6 0L-2-5H5V1L1 5H-4Z',class:'social-tea-leaf'},g);svg('path',{d:'M-5 3L4-3',class:'social-bamboo-rib'},g);});
          animate(leaf,cels(t=>{const p=phase(t,.43,.79);return{opacity:Math.sin(p*Math.PI),transform:translate((right.x-fanX-14*propScale)*p,(right.y-fanY+12*propScale)*p-18*Math.sin(p*Math.PI)*propScale,24*Math.sin(p*Math.PI*2))};}),'linear');
          echo(a,.64);echo(b,.74);
        }else{
          const joined=t=>phase(t,.06,.36)*(1-phase(t,.82,.98));
          for(const[actor,p,side,role]of[[a,left,-1,'sender'],[b,right,1,'receiver']]){
            const shift={x:mid.x-p.x,y:joinY-(p.y-12)};
            hand(actor,p,role,cels(t=>({opacity:fade(t),transform:translate((shift.x+side*22*propScale)*joined(t),(shift.y-2*propScale)*joined(t),side*12*(1-joined(t)))})));
            const half=prop(p.x,p.y-12,'paper-orbit-'+role,g=>{const rail=svg('g',{class:'social-orbit-half'},g);svg('path',{d:side<0?'M0-24L-12-22-22-12-24 0-22 12-12 22 0 24':'M0-24L12-22 22-12 24 0 22 12 12 22 0 24',class:side<0?'social-orbit-paper-left':'social-orbit-paper-right'},rail);svg('path',{d:side<0?'M-9-17L-16-8M-16 9L-8 17':'M9-17L16-8M16 9L8 17',class:'social-orbit-fold'},rail);});
            animate(half,cels(t=>({opacity:fade(t),transform:translate(shift.x*joined(t),shift.y*joined(t),side*24*(1-joined(t)))})),'linear');
          }
          const star=prop(mid.x,joinY,'orbit-star',g=>svg('path',{d:'M0-5L2-2 5 0 2 2 0 5-2 2-5 0-2-2Z',class:'social-orbit-star'},g));
          animate(star,cels(t=>{const p=phase(t,.4,.8),angle=p*Math.PI*2;return{opacity:phase(t,.36,.44)*(1-phase(t,.8,.87)),transform:translate(Math.sin(angle)*15*propScale,-Math.cos(angle)*15*propScale,p*360)};}),'linear');
          for(const side of[-1,1]){const tab=prop(mid.x,joinY+side*24*propScale,'orbit-seam-'+side,g=>svg('path',{d:'M-4-2H4V2H-4Z',class:'social-orbit-seam'},g));animate(tab,cels(t=>({opacity:phase(t,.33,.4)*(1-phase(t,.8,.87)),transform:translate(0,0)})),'linear');}
          echo(a,.67,true);echo(b,.73,true);
        }
      }
      current={token:plan.token,node,animations,anchors:pair.map(actor=>({id:actor.id,...actor.anchor})),ids:new Set(plan.ids),worldWidth:room.width,worldHeight:room.height,kind:plan.kind,visualKey:visualKey(ctx),roomId:ctx.room?.id,roomKey:ctx.roomKey};
      const token=plan.token;
      Promise.all(animations.map(animation=>animation.finished.catch(()=>{}))).then(()=>{if(current?.token!==token)return;current.node.remove();current=null;scheduler.finish(token);if(frame){view.cancelAnimationFrame(frame);frame=0;}});
      frame=view.requestAnimationFrame(guard);
    }
    function start(request){
      if(destroyed||outgoing||current)return false;
      const ctx=context();
      if(quiet(ctx))return false;
      if(!request.manual){
        // Arm the scheduler once. Most heartbeats are inside the automatic
        // cooldown, when no participant geometry can affect the decision.
        const due=scheduler.state().nextAuto;
        if(due===null){scheduler.plan([],ctx,request);return false;}
        if(Number.isFinite(ctx.now)&&ctx.now<due)return false;
      }
      const source=getActors();
      if(!request.manual&&(source?.size??source?.length)<2)return false;
      const room=world.getBoundingClientRect(),actors=cast(room,null,source),plan=scheduler.plan(actors,ctx,request);
      if(!plan)return false;
      try{build(plan,actors,ctx,room);return true;}catch(error){cancel();throw error;}
    }
    function update(){
      if(destroyed||!current&&!outgoing)return;
      const ctx=context(),owner=current||outgoing;
      if(quiet(ctx)||owner.roomId!==ctx.room?.id||owner.roomKey!==ctx.roomKey){cancel(true);return;}
      if(!current)return;
      const room=world.getBoundingClientRect(),actors=cast(room,current.ids);
      if(!scheduler.valid(actors,ctx)||current.visualKey!==visualKey(ctx)||!sameGeometry(actors,room)){
        cancel(actors.some(({session:s})=>s?.attention||s?.status==='waiting'||s?.activity==='waiting-user'||s?.activity==='error'));
      }
    }
    function tick(){update();if(!current)start({manual:false});}
    function trigger(request={}){update();return start({...request,manual:true});}
    function destroy(){if(destroyed)return;destroyed=true;cancel(true);}
    return Object.freeze({update,tick,trigger,destroy,state:()=>({destroyed,exiting:outgoing?{kind:outgoing.kind,token:outgoing.token}:null,active:current?{kind:current.kind,token:current.token,ids:current.anchors.map(actor=>actor.id)}:null,...scheduler.state()})});
  }
  root.OfficeAgentSocial=Object.freeze({create});
})(typeof globalThis==='object'?globalThis:this);
