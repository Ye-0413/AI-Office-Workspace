/* A decorative guest lives outside the observed-session roster. */
(function(root){
  'use strict';
  const GUEST_SCALE = 1.4;
  const SINE = 'cubic-bezier(.37,0,.63,1)';
  // These small silhouettes belong only to the decorative visitor. The
  // animated detail has a separate pivot from the prop held in the hand.
  const trinkets = {
    coffee: '<path fill="#ffeece" d="M26 18H35V28H26ZM6 15H28V27L24 32H10L6 27Z"/><path fill="#97573c" d="M6 15H28V20H6Z"/><path data-detail fill="#fff7cf" d="M9 11V7L13 3H18L14 8V11ZM19 11V8L23 4H28L24 9V11Z"/>',
    plant: '<path fill="#8ccc70" d="M20 25Q2 24 4 11Q15 10 20 21Q20 10 35 9Q37 23 20 25Z"/><path fill="#eb9263" d="M7 23H33V28H30L27 36H13L10 28H7Z"/><path data-detail fill="#92ecff" d="M18 1Q28 15 18 15Q8 15 18 1Z"/>',
    book: '<path fill="#a5adf3" d="M2 10H38V33H23L20 35 17 33H2Z"/><path fill="#fff1cc" d="M5 7Q15 6 20 10Q25 6 35 7V28Q25 27 20 31Q15 27 5 28Z"/><path data-detail="book" fill="#f9c969" d="M20 10 31 4V24L20 31Z"/>',
    note: '<path fill="#ffeabe" d="M6 6H30V35H6Z"/><path d="M10 17H24M10 23H20M10 29H16"/><path data-detail fill="#ffae6a" d="M19 25 20 19 32 7 37 12 25 24Z"/>',
    window: '<path fill="#f9cf68" d="M16 24 27 20 17 12 8 14 3 20 9 19 9 23Z"/><path data-detail="window" fill="#fff4d8" d="M14 18 33 5 31 14 22 22Z"/><path d="M11 16H14"/>',
    music: '<path fill="#a5e5d8" d="M9 12 31 6V27C31 35 19 35 19 28Q19 23 26 23V13L14 17V32C14 39 2 39 2 32Q2 27 9 27Z"/><path data-detail fill="#ffcf75" d="M5 2H9V9H5ZM13 2H17V7H13Z"/>',
    heart: '<path fill="#ff858d" d="M4 12 10 6H16L20 11 24 6H30L36 12V19L20 35 4 19Z"/><path data-detail stroke="#fff4c9" d="M9 16 13 12"/>',
    spark: '<path fill="#ffcc5d" d="M19 3 23 15 36 20 23 25 19 37 15 25 2 20 15 15Z"/><path data-detail fill="#fff4bd" d="M32 2 34 6 39 8 34 10 32 15 30 10 25 8 30 6Z"/>'
  };
  const detailFrames = {
    coffee: ['translateY(5px)', 'translateY(-5px)', 'translateY(-10px)'],
    plant: ['translateY(-5px)', 'translateY(4px)', 'translateY(11px)'],
    book: ['scaleX(.96)', 'scaleX(.15)', 'scaleX(-1)'],
    note: ['translate(0,-6px)', 'translate(8px,-3px)', 'translate(-3px,4px)'],
    window: ['rotate(8deg)', 'rotate(62deg)', 'rotate(-6deg)']
  };
  function stopTrinketMotion(current) {
    for (const motion of current.trinketMotions) motion.cancel();
    current.trinketMotions = [];
  }
  function syncVisibility(motion, hidden) {
    if (hidden && motion.playState === 'running') {
      const at = motion.currentTime;
      motion.pause();
      if (Number.isFinite(at)) motion.currentTime = at;
    } else if (!hidden && motion.playState === 'paused') motion.play();
  }
  function showTrinket(current, context) {
    const { stop, trinket } = current;
    // Reading, planning and tidying already carry an activity-specific prop.
    if (['reading','planning','tidying'].includes(stop.pose)) return;
    const kind = stop.prop !== 'none' ? stop.prop
      : ({ window: 'window', front: 'music', door: 'heart' })[stop.zone];
    if (!trinkets[kind]) return;
    trinket.innerHTML = '<svg viewBox="0 0 40 40" stroke="#30273c" stroke-width="2.5" stroke-linejoin="round">' + trinkets[kind] + '</svg>';
    if (context.lowPower || context.reducedMotion) return;
    const duration = 4400 + (current.stopSerial % 4) * 300;
    const add = (target, frames) => {
      const animation = target.animate(frames.map(frame => ({ easing: SINE, ...frame })), { duration, iterations: 2 });
      syncVisibility(animation, context.hidden);
      current.trinketMotions.push(animation);
    };
    const carrying = kind === 'coffee', bird = kind === 'window';
    const lift = carrying ? 'translate(-9px,-6px) rotate(-14deg)' : bird ? 'translate(4px,-18px) rotate(-10deg)' : 'translate(-6px,-4px) rotate(-4deg)';
    add(current.body, [
      { transform: 'none' }, { offset: .2, transform: 'rotate(-2deg)' },
      { offset: .33, transform: 'rotate(6deg)' }, { offset: .5, transform: 'rotate(5deg)' },
      { offset: .68, transform: 'rotate(-1.5deg)' }, { offset: .82, transform: 'none' }, { transform: 'none' }
    ]);
    add(trinket, [
      { transform: 'none' }, { offset: .18, transform: 'translateY(3px)' },
      { offset: .34, transform: lift }, { offset: .51, transform: lift },
      { offset: .67, transform: 'translateY(2px)' }, { offset: .78, transform: 'none' }, { transform: 'none' }
    ]);
    const [start, middle, end] = detailFrames[kind] || ['scale(.95)', 'scale(1.45)', 'scale(.95)'];
    const transient = carrying || kind === 'plant';
    add(trinket.querySelector('[data-detail]'), [
      { transform: start, opacity: transient ? 0 : 1 }, { offset: .23, transform: start, opacity: 1 },
      { offset: .4, transform: middle, opacity: 1 }, { offset: .55, transform: end, opacity: transient ? 0 : 1 },
      { offset: .76, transform: start, opacity: transient ? 0 : 1 }, { transform: start, opacity: transient ? 0 : 1 }
    ]);
  }

  root.OfficeIdleVisitor={create({layer,world,context,openDoor,getScene,getLayout}){
    let Scene=getScene?.()||root.OfficeScene;
    const Model=root.OfficeVisitorModel,Dialogue=root.OfficeVisitorDialogue;
    const director=Model.createVisitor();
    const quotes=Model.createShuffleBag(Dialogue.entries);
    const names=[['栗子','Chestnut'],['糯米','Mochi'],['布丁','Pudding'],['小苔','Moss'],['汤圆','Dumpling'],['豆包','Beanbun'],['松果','Pinecone'],['饼干','Biscuit']];
    let guest=null,disposed=false,lastContext=null,guestSerial=0;
    const make=(tag,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;return el;};
    const scaleAt=p=>Scene.ROOM_LAYOUT ? .65 : (.76+p.y/500)*.88;
    const transform=p=>'translate3d('+(p.x*12.8)+'px,'+(p.y*7.2)+'px,0) scale('+scaleAt(p)+')';
    function pose(name,reaction=''){
      if(!guest)return;const c=lastContext;guest.wantedPose=name;guest.node.dataset.visitorPose=name;
      const activity=({reading:'reading',planning:'planning',tidying:'building'})[name]||'visiting';
      // This private decorative presentation never enters the observation store.
      guest.performance.update({...guest.presentation,activity},{now:Date.now(),reducedMotion:c.reducedMotion,lowPower:c.lowPower,hidden:c.hidden,walking:Boolean(guest.motion)||guest.node.dataset.walking==='true'});
      if(reaction&&!c.reducedMotion&&!c.lowPower&&!c.hidden)guest.performance.cue(reaction === 'rare' && c.avatarStyle === 'painted' ? 'attention' : reaction);
    }
    function stopGaitSample(current) {
      if (!current?.gaitFrame) return;
      cancelAnimationFrame(current.gaitFrame);
      current.gaitFrame = 0;
    }
    function syncGait(current) {
      const route = current.gaitRoute;
      if (guest !== current || !current.motion || !route || lastContext.hidden || lastContext.lowPower || lastContext.reducedMotion) {
        stopGaitSample(current);
        return;
      }
      if (current.gaitFrame) return;
      current.gaitFrame = requestAnimationFrame(function sample() {
        current.gaitFrame = 0;
        if (guest !== current || current.motion !== route.owner) return;
        const progress = route.owner.effect.getComputedTiming().progress;
        if (Number.isFinite(progress)) {
          const { plan } = route, foot = plan.sampleAt(progress * plan.duration);
          const segment = plan.segments[foot.segmentIndex];
          const from = plan.vertices[segment.fromIndex].point, to = plan.vertices[segment.toIndex].point;
          current.performance.locomotion({ owner: route.owner, distanceWorld: foot.pathDistance,
            speedWorld: foot.worldSpeed * plan.duration / route.duration,
            directionX: (to.x - from.x) * 12.8 / segment.length,
            directionY: (to.y - from.y) * 7.2 / segment.length,
            bodyScale: scaleAt(foot.point) * GUEST_SCALE / root.OfficeSizeStability.PRESENTATION_SCALE });
        }
        syncGait(current);
      });
    }
    function releaseGait(current) {
      stopGaitSample(current);
      current.performance.locomotion(null, current.motion);
      current.gaitRoute = null;
    }
    function stopMotion() {
      if (!guest?.motion) return;
      // Reuse the same eased path as the stride instead of forcing a style
      // read after room decorations or visitor labels have changed.
      const progress = guest.motion.effect.getComputedTiming().progress;
      const { plan } = guest.gaitRoute;
      if (Number.isFinite(progress)) guest.point = plan.sampleAt(progress * plan.duration).point;
      guest.node.style.transform = transform(guest.point);
      releaseGait(guest);
      guest.motion.cancel();
      guest.motion = null;
      guest.node.dataset.walking = 'false';
    }
    function clearProps(){for(const prop of world.querySelectorAll('[data-visitor-active]'))delete prop.dataset.visitorActive;}
    function remove(){if(!guest)return;stopMotion();stopTrinketMotion(guest);clearTimeout(guest.bubbleTimer);guest.performance.destroy();guest.node.remove();guest=null;clearProps();world.dataset.visitor='false';}
    function copy(){if(!guest)return;const en=lastContext.language==='en';guest.title.textContent=guest.name[en?1:0];guest.badge.textContent=en?'VISITOR':'串门访客';guest.state.textContent=guest.leaving?(en?'Heading out':'下次再来'):en?'Just visiting':'随便逛逛';guest.button.setAttribute('aria-label',(en?'Decorative visitor ':'装饰访客 ')+guest.title.textContent+(en?'; click to say hello':'；点击打招呼'));if(guest.quote)guest.bubble.textContent=guest.quote[en?'en':'zh'];}
    function speak(zone){if(!guest||guest.leaving||lastContext.hidden)return;const quote=quotes.next(item=>item.zone===zone);if(!quote)return;guest.quote=quote;copy();guest.bubble.dataset.quoteId=quote.id;guest.bubble.dataset.show='true';clearTimeout(guest.bubbleTimer);guest.bubbleTimer=setTimeout(()=>{if(guest)guest.bubble.dataset.show='false';},6500);}
    function create(){
      const node=make('div','visitor'),button=make('button','actor-button'),body=make('span','character-body'),image=make('img'),plate=make('span','nameplate'),title=make('span','actor-title'),badge=make('span','visitor-badge'),state=make('span','actor-state'),bubble=make('span','actor-bubble'),trinket=make('span','visitor-trinket');
      button.type='button';image.alt='';image.draggable=false;bubble.setAttribute('aria-hidden','true');trinket.setAttribute('aria-hidden','true');
      body.style.setProperty('--avatar-presentation-scale', String(GUEST_SCALE));
      body.append(image);plate.append(title,badge,state);button.append(body,plate,bubble,trinket);node.append(make('span','actor-shadow'),button);layer.append(node);
      const designs=root.OfficeAgentAppearance.catalog,design=root.OfficePublicArtwork.design(designs[Math.floor(Math.random()*designs.length)],lastContext.avatarStyle);
      const presentation={id:'decorative-visitor-'+(++guestSerial),provider:'decorative',status:'active',activity:'visiting'};
      node.dataset.bodyDesign=design.id;node.dataset.bodyAppearance=design.id+':0';
      image.dataset.asset=design.asset;image.src='../assets/avatars/'+design.asset;
      const performance=root.OfficeAvatarPerformance.create({actorNode:node,body,image,session:presentation,design});
      guest={node,button,body,image,design,title,badge,state,bubble,trinket,trinketMotions:[],performance,presentation,name:names[Math.floor(Math.random()*names.length)],point:{x:Scene.ZONES.exit.x,y:Scene.ZONES.exit.y},motion:null,gaitRoute:null,gaitFrame:0,generation:-1,stopSerial:-1,bubbleTimer:0,quote:null,wantedPose:'looking',leaving:false,lastHello:0};
      node.style.transform=transform(guest.point);world.dataset.visitor='true';copy();pose('looking');openDoor();
      image.addEventListener('error',()=>{if(guest?.image===image)image.hidden=true;});
      image.addEventListener('load',()=>{if(guest?.image===image&&image.naturalWidth>0)image.hidden=false;});
      button.addEventListener('click',()=>{if(!guest||guest.leaving||Date.now()-guest.lastHello<3000)return;guest.lastHello=Date.now();speak(guest.stop?.zone||'door');if(!guest.motion)pose('delighted','wave');});
    }
    async function travel(target,generation,stopSerial,leaving){
      stopMotion();const current=guest;if(!current)return;
      stopTrinketMotion(current);
      current.trinket.replaceChildren();
      const path=Scene.ROOM_LAYOUT?getLayout().route(current.point,target,{uniformScale:.65}):Scene.route(current.point,target);
      if(Scene.ROOM_LAYOUT&&path.length<2&&Scene.distance(current.point,target)>.001){remove();director.clear();return;}
      const finish = () => {
        if (guest !== current || current.generation !== generation || current.stopSerial !== stopSerial) return false;
        current.point = { x: target.x, y: target.y };
        current.node.style.transform = transform(current.point);
        current.node.style.zIndex = String(Math.round(target.y * 10));
        current.node.dataset.plateSide = target.x < 50 ? 'right' : 'left';
        current.node.dataset.speechSide = target.y < 58 ? 'below' : 'above';
        current.bubble.style.setProperty('--bubble-tail-x', target.x < 17 ? '20%' : target.x > 83 ? '80%' : '50%');
        current.node.dataset.walking = 'false';
        return true;
      };
      const plan = root.OfficeWalkTiming.planWalk(path, { maxSpeed: leaving ? 480 : 270 });
      if(!lastContext.reducedMotion&&!lastContext.lowPower&&plan.valid&&plan.worldLength>1){
        // Keep the existing short departure deadline when real work arrives.
        const duration = leaving ? Math.min(2400, plan.duration) : plan.duration;
        const frames = plan.vertices.map(({ point, offset, easing }) => ({ transform: transform(point), offset, easing }));
        current.node.dataset.walking = 'true';
        pose('looking');
        const motion = current.node.animate(frames, { duration, easing: 'linear', fill: 'forwards' });
        current.motion = motion;
        current.gaitRoute = { owner: motion, plan, duration };
        syncVisibility(motion, lastContext.hidden);
        syncGait(current);
        try { await motion.finished; } catch { return; }
        if (current.motion !== motion) return;
        releaseGait(current);
        if (!finish()) return;
        current.motion = null;
        motion.cancel();
      }else if(!finish())return;
      if(leaving){openDoor();remove();director.departed(generation);return;}
      director.arrived(stopSerial,generation);pose(current.stop.pose,current.stop.easterEgg?'rare':'');
      showTrinket(current, lastContext);
      current.node.dataset.rare=String(Boolean(current.stop.easterEgg));
      const zone = current.stop.zone;
      for (const item of world.querySelectorAll('[data-zone-prop="' + zone + '"],[data-zone-label="' + zone + '"]')) {
        item.dataset.visitorActive = 'true';
      }
      speak(current.stop.zone);tick();
    }
    function tick(){
      if(disposed)return;const previous=lastContext;lastContext=context();
      if(previous&&previous.roomKey!==lastContext.roomKey){remove();director.clear();}
      Scene=getScene?.()||root.OfficeScene;
      const state=director.update(lastContext);
      if(state.phase==='absent'){remove();return;}
      if(!guest&&state.phase==='leaving'){director.departed(state.generation);return;}
      if(!guest)create();
      else if(previous?.language!==lastContext.language)copy();
      if(previous&&previous.avatarStyle!==lastContext.avatarStyle){
        const design=root.OfficePublicArtwork.design(guest.design,lastContext.avatarStyle);
        if(design.asset!==guest.design.asset){
          guest.design=design;guest.performance.setDesign(design);
          guest.image.dataset.asset=design.asset;guest.image.src='../assets/avatars/'+design.asset;
          pose(guest.wantedPose);
        }
      }
      // Hidden guests can leave without running an invisible route. A paused
      // departure must never retain a guest across a later real task.
      if(state.phase==='leaving'&&(lastContext.hidden||lastContext.mode!=='live'||lastContext.reducedMotion||lastContext.lowPower)){openDoor();remove();director.departed(state.generation);return;}
      if(state.phase==='leaving'){
        if(guest.leaving)return;guest.leaving=true;guest.generation=state.generation;guest.stopSerial=-1;guest.bubble.dataset.show='false';clearTimeout(guest.bubbleTimer);clearProps();copy();travel(Scene.ZONES.exit,state.generation,-1,true);return;
      }
      if(previous&&(previous.hidden!==lastContext.hidden||previous.reducedMotion!==lastContext.reducedMotion||previous.lowPower!==lastContext.lowPower)){
        const quiet = lastContext.lowPower || lastContext.reducedMotion;
        if (guest.motion && quiet) {
          travel(guest.stop.point, state.generation, state.stopSerial, false);
          return;
        }
        if (guest.motion) syncVisibility(guest.motion, lastContext.hidden);
        else if (quiet) stopTrinketMotion(guest);
        else for (const motion of guest.trinketMotions) syncVisibility(motion, lastContext.hidden);
        pose(guest.wantedPose);
        syncGait(guest);
        if(lastContext.hidden)guest.bubble.dataset.show='false';
      }
      if(state.stop&&guest.stopSerial!==state.stopSerial){guest.leaving=false;guest.generation=state.generation;guest.stopSerial=state.stopSerial;
        const zone=({window:'library',plant:'lobby',door:'exit'})[state.stop.zone]||state.stop.zone;
        guest.stop=Scene.ROOM_LAYOUT?{...state.stop,point:Scene.ZONES[zone]||Scene.ZONES.lobby}:state.stop;
        guest.node.dataset.zone=state.stop.zone;guest.bubble.dataset.show='false';clearProps();travel(guest.stop.point,state.generation,state.stopSerial,false);}
    }
    const timer=setInterval(tick,1000);
    return{tick,destroy(){disposed=true;clearInterval(timer);remove();director.clear();}};
  }};
})(window);
