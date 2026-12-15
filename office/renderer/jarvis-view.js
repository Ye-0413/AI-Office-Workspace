/* Equal manifestations of one intelligence. Only snapshots add and remove
   session identities. No animation is ever interpreted as a work event. */
(function (root) {
  'use strict';
  const Layout = root.OfficeJarvisLayout;
  const Motion = root.OfficeJarvisMotion;
  const $ = id => document.getElementById(id);
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = t => t * t * (3 - 2 * t);
  const mix = (a,b,t) => a + (b-a) * t;
  const formFor = { code:1, think:0, read:2, search:5, run:3, test:6, build:4, idle:0 };
  const changeText = (node, value) => { if (node.textContent !== value) node.textContent = value; };
  function title(node,value) { node.title=value; node.setAttribute('aria-label',value); }
  function location(body) {
    const {from,to}=body, t=ease(body.flight);
    return {x:mix(from.x,to.x,t),y:mix(from.y,to.y,t),r:mix(from.r,to.r,t)};
  }
  function create({office,save,attention}) {
    const panel=$('jarvis'), stage=$('j-stage');
    const timepiece=root.OfficeJarvisClock.create($('j-clock'));
    const spark=root.OfficeJarvisSpark.create($('j-spark'));
    const theatre=root.OfficeDreams.theatre();
    const resting=root.OfficeJarvisRest.create();
    const colors=root.OfficeJarvisColors.create();
    let blocked=false, afterglow=null, urgent=false;
    const listeners=new AbortController();
    const click=(element,handler)=>element.addEventListener('click',handler,{signal:listeners.signal});
    for (const [id,target] of Object.entries({language:'language-button',settings:'settings-button',usage:'usage-history-button',roster:'roster-button',connections:'connections-button'})) {
      click($('j-'+id),() => $(target).click());
    }
    click($('j-count'),() => $(items.length||children?'roster-button':'connections-button').click());
    click($('j-attention'),attention);
    click($('open-jarvis'),() => save({workspaceView:'jarvis'}));
    const stats=root.OfficeJarvisStats.create({open:$('j-quotas'),bridge:root.office,signal:listeners.signal});
    const labels=new Map(), live=new Map();
    const identities=root.OfficeJarvisState.createIdentities();
    function identity(session) {
      const value=identities.label(session.id);
      return value?[value.provider,value.ordinal].filter(Boolean).join(' '):root.OfficeScene.providerName(session.provider);
    }
    const idle={id:null,kind:'idle',speed:.48,priority:0,children:[]};
    let departures=[], items=[], children=0, sessions=new Map(), renderer, width=0,height=0, pixelRatio=0;
    const palette='ice';
    let lang='zh',quiet=false,hidden=false,frame=0,last=0,clock=0,signature='';
    const observer=new ResizeObserver(()=>{if(renderer)sync();});
    function resize() {
      const w=stage.clientWidth, h=stage.clientHeight, dpr=devicePixelRatio;
      if(!w||!h)return false;
      if(width!==w||height!==h||pixelRatio!==dpr){
        width=w;height=h;pixelRatio=dpr;
        renderer.resize(w,h,dpr);signature='';
      }
      return true;
    }
    // Continue the outgoing geometry for a fraction of a second while the
    // new work starts. The real label and any alert remain immediate.
    function dreamFrame(wall,eligible,dt){
      const next=theatre.frame(clock,wall,eligible,resting.days);
      if(next){
        afterglow={...next,remaining:1};
        return next;
      }
      if(!afterglow||quiet||afterglow.strength<.01||afterglow.t>=1){
        afterglow=null;return null;
      }
      const fade=urgent ? .3 : 1.18;
      afterglow.remaining=clamp(afterglow.remaining-dt/fade);
      afterglow.t=clamp(afterglow.t+dt/afterglow.duration);
      if(!afterglow.remaining){afterglow=null;return null;}
      return {...afterglow,strength:afterglow.strength*ease(afterglow.remaining)};
    }
    function layer(body,flow) {
      return {...flow,fromColor:body.color,colorMix:flow.strength,from:body.from,to:body.to,flight:body.flight,opacity:body.opacity*flow.strength,
        oldForm:flow.form,morph:1,priorSeed:flow.seed};
    }
    function advanceWork(body,dt) {
      body.rate=body.silent?0:mix(body.rate,body.speed,1-Math.exp(-dt*4));
      body.time+=dt*body.rate;
      if(!body.silent){body.pulseTime=clock;body.elapsed+=dt;}
      body.work.update(body.form,body.kind,dt,quiet);
    }
    function paint(now) {
      frame=0;
      if(!renderer||hidden)return;
      if(!quiet)frame=requestAnimationFrame(paint);
      // Keep a stable cadence across wake-up and dream boundaries.
      if(last&&now-last<1000/(live.size>8?30:60)-1.6)return;
      const dt=last?Math.min(.08,(now-last)/1000):0;
      last=now;clock+=dt;
      const bodies=[];
      const rest=live.get(null),wall=Date.now();
      const available=Boolean(rest)&&!quiet&&!blocked&&rest.flight===1;
      const dream=dreamFrame(wall,available,dt);
      const pose=resting.frame(clock,available,quiet,dream);
      if(rest&&rest.caption){
        const entry=dream?.entry;
        const title=!blocked&&(entry?.anthology||entry?.optics||entry?.review)?entry:null;
        const amount=title?dream.strength:0;
        let caption=rest.subtitle;
        if(amount>.5){
          caption=lang==='en'?title.en:title.title;
          if(title.review)caption+=' · '+resting.days+(lang==='en'?' active days':' 个活跃日');
        }
        if(rest.caption.textContent!==caption){
          changeText(rest.caption,caption);
          rest.caption.parentNode.setAttribute('aria-label','Jarvis · '+caption);
        }
        const opacity=amount>0&&amount<1?String(Math.abs(2*amount-1)):'';
        if(rest.caption.style.opacity!==opacity)rest.caption.style.opacity=opacity;
      }
      if(dream){
        dream.now=wall;
        if(stage.dataset.dream!==dream.entry.id)stage.dataset.dream=dream.entry.id;
      }else if(stage.dataset.dream)delete stage.dataset.dream;
      // One surface owns the journey, including an interruption by several
      // arriving sessions. Other bodies split from it on their own clocks.
      const dreamer=dream&&!dream.entry.review&&(rest||live.values().next().value);
      for(const body of [...live.values(),...departures]) {
        advanceWork(body,dt);
        if(body.sourceMotion)body.sourceMotion.elapsed+=dt;
        if(quiet||body.gestureMix<.005)body.lastGesture=body.gesture;
        const gestureActive=body.gesture&&body.gesture===body.lastGesture;
        body.gestureMix=quiet?0:mix(body.gestureMix,gestureActive?1:0,1-Math.exp(-dt*3.5));
        body.emphasis=quiet?0:Math.max(0,body.emphasis-dt/.94);
        if(!body.leaving&&body.caption&&!quiet&&body.item.priority===50&&!body.crowded&&clock>=body.nextWord) {
          body.word++;
          body.nextWord=clock+21+body.seed;
          describeWork(body);
        }
        body.flight=quiet?1:clamp(body.flight+dt/1.65);
        body.colorMix=quiet?1:clamp(body.colorMix+dt/1.65);
        body.morph=quiet?1:clamp(body.morph+dt/1.44);
        const t=ease(body.flight);
        body.opacity=(body.leaving?1-t:body.newborn ? t : 1)*(body.kind==='stale' ? .5 : 1);
        body.dream=body===dreamer?dream:null;
        if(body.opacity>.001){
          bodies.push(body);
          // A quiet crossfade keeps the field legible even with dozens of
          // helpers. Pin urgent work, rotate other paths in groups of three.
          const flows=body.flows, urgent=body.urgent, free=3-urgent;
          const page=quiet||!free?0:Math.floor((clock-body.flowStart)/13);
          for(const [index,flow] of flows.entries()){
            const n=flows.length-urgent;
            const visible=index<urgent||free>0&&((index-urgent-page*free)%n+n)%n<free;
            advanceWork(flow,dt);
            flow.strength=quiet?Number(visible):clamp(flow.strength+(visible?1:-1)*dt/.84);
            if(flow.strength>0)bodies.push(layer(body,flow));
          }
          if(body.retiring.length){
            for(const flow of body.retiring){
              advanceWork(flow,dt);
              flow.strength=quiet?0:clamp(flow.strength-dt/.63);
              if(flow.strength>0)bodies.push(layer(body,flow));
            }
            body.retiring=body.retiring.filter(flow=>flow.strength>0);
          }
        }
        if(!body.leaving&&body.moving) {
          const label=labels.get(body.id);
          if(label) {
            const p=location(body);
            label.style.left=p.x+'px';label.style.top=(p.y+(body.crowded?20:26))+'px';
            label.style.setProperty('--r',p.r+'px');
            label.style.opacity=String(body.newborn&&body.item.priority<90?clamp((t-.42)/.54):1);
          }
          if(t===1){
            // The source's contribution reaches zero here. Keep the phase
            // but let the new motif enter from zero, even after a long split.
            if(body.sourceMotion){body.epoch+=body.elapsed;body.elapsed=0;}
            body.moving=false;body.priorSeed=body.seed;body.sourceMotion=null;body.wasResting=false;
          }
        }
      }
      if(departures.length)departures=departures.filter(b=>b.flight<1);
      renderer.draw(bodies,palette,clock,pose);
      timepiece.breathe(pose.timing[0]);
      spark(clock,palette,quiet);
    }
    function invalidate() {
      if(frame&&!hidden&&!quiet)return;
      if(frame)cancelAnimationFrame(frame);
      last=0;frame=0;
      if(!hidden&&renderer)paint(performance.now());
    }
    function describeWork(body) {
      if(!body.caption||!body.item)return;
      const {item,activity,crowded}=body;
      const word=!quiet&&!crowded&&item.priority===50&&root.OfficeJarvisState.phrase(activity,body.word,lang);
      const gesture=word==='编舞中'||word==='Choreographing'?1:word==='凝聚中'||word==='Coalescing'?2:word==='构建蓝图中'||word==='Architecting'?3:0;
      body.gesture=gesture;
      const label=item.alert?(lang==='en'?'Subtask · ':'子任务 · ')+item.alert.label
        :word?item.label+' · '+word:item.label;
      changeText(body.caption,label);
    }
    function mount(item,slot,crowded) {
      let labelNode=labels.get(item.id);
      if(!labelNode) {
        labelNode=document.createElement('div');labelNode.setAttribute('role','group');labelNode.className='j-body';
        const name=document.createElement('span'),state=document.createElement('span');
        name.className='j-name';state.className='j-label';labelNode.append(name,state);
        labels.set(item.id,labelNode);stage.append(labelNode);
      }
      labelNode.dataset.color=colors.get(item.id).id;
      labelNode.dataset.kind=item.alert?.kind||item.kind;
      labelNode.dataset.flows=String(item.children.length);
      labelNode.style.width=Math.min(slot.width,slot.r*2.32+72)+'px';
      const en=lang==='en', [name,state]=labelNode.children;
      if(item.id===null){
        const body=live.get(null);
        body.caption=state;
        body.subtitle=children?(en?'Parent offline':'主会话未在场'):(en?'Waiting for a session':'等待会话');
        changeText(name,'Jarvis');changeText(state,body.subtitle);
        labelNode.setAttribute('aria-label','Jarvis · '+state.textContent);
      }else{
        const session=sessions.get(item.id);
        const {provider,ordinal}=identities.label(item.id);
        labelNode.dataset.sessionId=item.id;
        const badge=document.createElement('small');
        badge.textContent=ordinal;
        name.replaceChildren(provider);
        if(ordinal)name.append(badge);
        if(item.children.length){
          const count=document.createElement('small');count.className='j-branches';
          count.textContent='⑂ '+item.children.length;name.append(count);
        }
        const body=live.get(item.id);
        body.caption=state;
        describeWork(body);
        labelNode.setAttribute('aria-label',[identity(session),item.label,item.children.length?(lang==='en'?'Subagents ':'子任务 ')+item.children.length:'',item.alert?.label,session.title].filter(Boolean).join(' · '));
      }
    }
    // In a rapid split followed by a merge, inherit the in-flight colour
    // rather than jumping to an endpoint that has not been reached yet.
    function currentColor(source){
      if(!source)return colors.get(null);
      if(source.colorMix===1)return source.color;
      const result={},k=ease(source.colorMix);
      for(const key of ['base','edge','light'])result[key]=source.color[key].map((v,i)=>mix(source.fromColor[key][i],v,k));
      return result;
    }
    function sync(){
      if(!renderer||hidden||!resize())return;
      const {slots,capacity}=Layout.layout(width,height,items.length);
      const total=items.length,display=total>capacity?capacity+' / '+total:total;
      const count=lang==='en'?display+(total===1?' session':' sessions'):display+' 个主会话';
      const sub=children?(lang==='en'?' · '+children+' sub':' · '+children+' 子任务'):'';
      changeText($('j-count'),total||children?count+sub:(lang==='en'?'Standby':'待机'));
      stage.dataset.count=String(total);
      stage.dataset.overflow=String(Math.max(0,total-capacity));
      const cast=items.length?Layout.arrange([...live.keys()],items,capacity):[idle];
      const crowded=cast.length>6;
      const key=JSON.stringify([lang,quiet,children,cast.map(s=>[s.id,s.kind,s.label,s.children,s.speed,s.provider,identities.label(s.id)?.ordinal,sessions.get(s.id)?.activity,sessions.get(s.id)?.title])]);
      if(key===signature)return;
      signature=key;
      const previous=new Map(live),old=[...previous.values()];
      const parents=new Set(cast.map(s=>s.id));
      const home={x:width/2,y:height/2-26,r:Math.min(width,height-56)*.409};
      stage.dataset.crowded=String(crowded);
      live.clear();
      for(const [id,button] of labels)if(!parents.has(id)){button.remove();labels.delete(id);}
      const changes=cast.some(item=>!previous.has(item.id));
      departures=departures.filter(b=>!parents.has(b.id));
      cast.forEach((item,i)=>{
        const slot=slots[i],id=item.id,was=previous.get(id);
        const source=was||previous.get(null)||old[i%old.length];
        const seed=id===null ? .71 : Layout.fingerprint(id)*Math.PI*2;
        // An alert stays recognisable as the same agent, even if its tool
        // has finished in parallel. Its outline and label have separate clocks.
        const form=formFor[item.kind]??was?.form??Math.floor(seed)%7;
        const from=source?location(source):home;
        const flight=!was||was.to.x!==slot.x||was.to.y!==slot.y||was.to.r!==slot.r;
        // A tool may briefly fall out of the active snapshot and return
        // before its trail fades. Reclaim that same moving trail by ID.
        const previousFlows=new Map([...(was?.retiring??[]),...(was?.flows??[])].map(flow=>[flow.child,flow]));
        const flows=item.children.slice().sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id)).map(child=>{
          const active=previousFlows.get(child.id);
          previousFlows.delete(child.id);
          const turn=Layout.fingerprint(child.id)*Math.PI*2;
          const mode=child.priority>=90?(active?.form??7):['code','build','test'].includes(child.kind)?8:['read','search'].includes(child.kind)?9:7;
          return {child:child.id,kind:child.kind,color:colors.get(child.id),form:mode,seed:turn,time:active?.time??turn,
            epoch:active?.epoch??clock,score:active?.score??{},elapsed:active?.elapsed??0,speed:child.priority>=90?0:child.speed,silent:child.priority>=90||child.speed===0,
            rate:active?.rate??child.speed,pulseTime:active?.pulseTime??clock,
            strength:active?.strength??0,emphasis:0,gesture:0,lastGesture:0,gestureMix:0,
            work:active?.work??Motion.work(mode)};
        });
        const body={
          urgent:Math.min(3,item.children.filter(c=>c.priority>=90).length),
          flowStart:was?.flowStart??clock,
          retiring:quiet?[]:[...previousFlows.values()].filter(f=>f.strength>0).slice(-3),
          id,kind:item.kind,parentId:item.parentId,seed,item,activity:sessions.get(id)?.activity,
          gestureMix:was?.gestureMix??0,gesture:was?.gesture??0,lastGesture:was?.lastGesture??0,
          word:was?.word??Math.floor(seed*7),nextWord:was?.nextWord??clock+20+seed,
          color:colors.get(id),fromColor:was?.fromColor??currentColor(source),
          colorMix:was?.colorMix??(source?0:1),
          work:was?.work??Motion.work(form),
          emphasis:was?.emphasis??1,flows,
          rate:was?.rate??source?.rate??item.speed,pulseTime:was?.pulseTime??clock,
          epoch:was?.epoch??clock,score:was?.score??{},elapsed:was?.elapsed??0,time:was?.time??source?.time??seed,speed:item.priority>=90?0:item.speed,silent:item.speed===0||item.priority>=90,
          priorSeed:was?.priorSeed??source?.seed??seed,
          wasResting:was?was.wasResting:source?.id===null,
          sourceMotion:was?was.sourceMotion:source?{epoch:source.epoch,elapsed:source.elapsed,seed:source.seed,score:{}}:null,
          from:flight?from:was.from,to:slot,flight:flight?0:was.flight,
          oldForm:was?.oldForm??source?.form??0,form,morph:was?.morph??0,
          newborn:was?was.newborn:i!==0||old.some(b=>parents.has(b.id)),
          moving:true,crowded
        };
        if(was&&was.flight===1)body.newborn=false;
        live.set(id,body);mount(item,slot,crowded);
      });
      const returning=cast[0].id===null;
      for(const b of old)if(!parents.has(b.id)){
        // Retain only a direction in the window, never the session or its name.
        if(b.id!==null)resting.remember(b.to.x-width/2,b.to.y-(height/2-28));
        // The final body itself becomes the resting surface. Other outgoing
        // bodies stream into that surface or back into their observed parent.
        if((returning||b.id===null)&&changes&&b===old[0])continue;
        const target=live.get(b.parentId)||live.values().next().value;
        departures.push({...b,from:location(b),to:target.to,flight:0,leaving:true,
          fromColor:currentColor(b),color:target.color,colorMix:0});
      }
      departures=departures.slice(-capacity);
      invalidate();
    }
    function update({snapshot,attendance,language,settings,reducedMotion,obscured}){
      const en=language==='en', paused=quiet,wasHidden=hidden;
      lang=language;quiet=reducedMotion||settings.lowPower;hidden=obscured;
      timepiece.update(lang,quiet,hidden);
      resting.update(snapshot.jarvisHistory);
      const cast=root.OfficeJarvisState.projection(snapshot.sessions,attendance,lang);
      colors.assign(cast.mains);
      theatre.observe(Date.now(),cast.mains);
      const count=cast.attention;
      root.OfficeJarvisSystem.update(snapshot.systemMetrics,snapshot.now,lang);
      panel.hidden=false;office.dataset.palette=palette;
      if(!renderer){
        renderer=root.OfficeJarvisParticles.create(stage,invalidate);
        observer.observe(stage);
      }
      urgent=count>0;
      blocked=Boolean(urgent||cast.children||cast.mains.length);
      items=cast.mains;
      children=cast.children;
      sessions=new Map(snapshot.sessions.map(s=>[s.id,s]));
      identities.update(items);

      stats.update(snapshot,lang,quiet);
      changeText($('j-language'),en?'中文':'EN');
      $('j-attention').hidden=!count;
      changeText($('j-attention'),count+(en?' need attention':' 项待处理'));
      for(const [id,zh,english] of [['connections','连接工具','Connections'],['roster','会话列表','Sessions'],['settings','偏好设置','Settings'],['language','切换到 English','Switch to Chinese']])title($('j-'+id),en?english:zh);
      if(hidden){afterglow=null;invalidate();return;}
      const before=signature;
      sync();
      if(before===signature&&(paused!==quiet||wasHidden))invalidate();
    }
    function suspend(){
      timepiece.stop();
      if(!renderer)return;
      cancelAnimationFrame(frame);observer.disconnect();renderer.destroy();renderer=null;
      panel.hidden=true;stage.replaceChildren();labels.clear();live.clear();
      theatre.frame(clock,Date.now(),false);
      afterglow=null;delete stage.dataset.dream;
      signature='';width=height=0;last=frame=0;departures=[];items=[];sessions.clear();
    }
    return {update,suspend,identity,destroy(){suspend();listeners.abort();}};
  }
  root.OfficeJarvisView=Object.freeze({create});
})(window);
