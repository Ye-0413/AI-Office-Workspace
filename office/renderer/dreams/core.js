/* One idle-only timeline. Wall time is reserved for time signals. Visible
   seconds govern every other scene, even if observations arrive in bursts. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory;
  else root.OfficeDreams=factory();
})(globalThis,function(){
  'use strict';
  const entries=[], byId=new Map();
  function add(group){
    group.chapters.forEach((chapter,i)=>chapter.dreams.forEach(([title,description],v)=>{
      const id=group.chapters.length===1&&chapter.dreams.length===1 ? group.key : [group.key,i,v].join('-');
      if(byId.has(id))throw Error('Duplicate particle scene '+id);
      const entry={id,key:group.key,group:group.name,chapter:chapter.name,title,description,v,draw:chapter.draw};
      byId.set(id,entry);
      entries.push(entry);
    }));
  }
  function shuffleDeck(random=Math.random){
    let deck=[], recent=[];
    return ()=>{
      if(!deck.length){
        deck=entries.filter(e=>!['whale','bird','clock','fireworks'].includes(e.id));
        for(let i=deck.length-1;i>0;i--){
          const j=Math.floor(random()*(i+1));
          [deck[i],deck[j]]=[deck[j],deck[i]];
        }
      }
      // Keep neighbouring dreams from sharing scenery without discarding
      // the ones that had to wait. Once exhausted, reshuffle the entire set.
      let i=deck.findLastIndex(e=>!recent.includes(e.key));
      if(i<0)i=deck.length-1;
      const [picked]=deck.splice(i,1);
      recent=[...recent.slice(-2),picked.key];
      return picked;
    };
  }
  function theatre(random=Math.random){
    const pick=shuffleDeck(random);
    let active=null, wakeAt=null, lastSignal=-1, index=0, lastHero=-1;
    function play(entry,clock,duration,wall=false){
      active={entry,start:clock,duration,seed:random(),wall};
    }
    function frame(clock,now,eligible){
      if(!eligible){
        wakeAt=null;active=null;return null;
      }
      const minute=Math.floor(now/60000), seconds=(now%60000)/1000;
      if(wakeAt===null){
        wakeAt=clock+8;
        // No replay of cues missed while the app was asleep or busy.
        if(seconds>1&&minute%15===0)lastSignal=minute;
      }
      if(active?.wall&&now/1000-active.start<0)active=null;
      if(active&&(active.wall?now/1000:clock)-active.start>=active.duration){
        active=null;wakeAt=clock+15+random()*22;
      }
      if(minute%15===0&&seconds<12&&lastSignal!==minute){
        lastSignal=minute;
        play(byId.get(minute%60===0?'fireworks':'clock'),minute*60,12,true);
      }else if(minute%60===59&&seconds>=44&&lastSignal!==minute){
        lastSignal=minute;
        play(byId.get('clock'),minute*60+44,16,true);
      }
      // Leave enough runway for an unbroken story before a time signal.
      const untilQuarter=(15-minute%15)*60-seconds;
      const runway=untilQuarter-(minute%60>=45?16:0);
      if(!active&&clock>=wakeAt&&runway>19){
        // Frequent interruptions must not replay the first encounter.
        let entry;
        if(index<3)entry=byId.get(['whale','bird','clock'][index]);
        else if(clock-lastHero>1840&&random()<.15)entry=byId.get(random()<.5?'whale':'bird');
        else entry=pick();
        if(entry.id==='bird'||entry.id==='whale')lastHero=clock;
        index++;
        play(entry,clock,16+random()*2);
      }
      if(!active)return null;
      const t=Math.max(0,Math.min(1,((active.wall?now/1000:clock)-active.start)/active.duration));
      const s=Math.min(1,t/.126,(1-t)/.126);
      const strength=s*s*(3-2*s);
      return {entry:active.entry,t,seed:active.seed,strength};
    }
    return {frame};
  }
  return Object.freeze({add,list:()=>entries.slice(),get:id=>byId.get(id),shuffleDeck,theatre});
});
