/* The visible clock drives stories. Wall time drives time signals and the
   local day's anonymous activity totals, independently of the frame rate. */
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
      const entry={id,key:group.key,group:group.name,chapter:chapter.name,title,description,
        en:chapter.en,anthology:!!group.anthology,micro:!!group.micro,optics:!!group.optics,v,draw:chapter.draw};
      byId.set(id,entry);
      entries.push(entry);
    }));
  }

  // A day of building, exploring or collaborating changes the odds of
  // related scenes. Each story is still drawn once before the deck refills.
  const themes={
    math:0,sea:1,space:1,flight:2,wild:2,
    'physics-2-0':0,'physics-4-0':0,'reverie-4-0':0,
    'physics-6-0':1,'physics-7-0':1,'reverie-6-0':1,
    'physics-1-0':2,'physics-5-0':2,'reverie-5-0':2
  };
  const cameos=new Set(['whale','bird','clock','fireworks']);
  function shuffleDeck(random=Math.random,micro=false,anthology=false){
    let deck=[],recent=[];
    return (seconds=[0,0,0])=>{
      if(!deck.length)deck=entries.filter(e=>e.micro===micro&&e.anthology===anthology&&!e.optics&&!cameos.has(e.id));
      const total=Math.max(8,seconds[0]+seconds[1]+seconds[2]);
      // Change voices regularly, but vary their order between sets of four.
      let candidates=deck.filter(e=>!recent.includes(micro?e.id:e.key));
      if(anthology&&!candidates.length){
        candidates=deck.filter(e=>e.key!==recent.at(-1));
        recent=[];
      }
      const pool=candidates.length?candidates:deck;
      const weights=pool.map(e=>{
        const type=themes[micro?e.id:e.key];
        // There is one mathematical family, but two for each other type.
        return type===undefined?1:1+(micro?1.6:type===0?8:4)*seconds[type]/total;
      });
      let cursor=random()*weights.reduce((a,b)=>a+b,0),i=0;
      while(i<weights.length-1&&cursor>=weights[i])cursor-=weights[i++];
      const picked=pool[i];
      deck.splice(deck.indexOf(picked),1);
      if(anthology)recent.push(picked.key);
      else recent=[...recent.slice(-2),micro?picked.id:picked.key];
      return picked;
    };
  }

  const activities={code:2,build:2,test:3,read:1,search:1,think:3,run:2};
  // Both kinds now use the entire orb. Reserve enough time to gather and
  // disperse the silhouette even in the shortest version of a story.
  const short={min:12,max:15,fade:2.5},long={min:25,max:29,fade:3.5};
  // Revisit the existing particle mesh. This entry has no second drawing
  // layer and only makes sense in the app with an observed history.
  const review={id:'recollection',review:true,title:'回望',en:'Looking back'};
  // Quintic easing makes velocity and acceleration zero at both ends.
  // The animation itself keeps advancing throughout either transfer.
  function strengthAt(age,duration,fade){
    const s=Math.max(0,Math.min(1,age/fade,(duration-age)/fade));
    return s*s*s*(10+s*(6*s-15));
  }
  function theatre(random=Math.random){
    const pick=shuffleDeck(random),small=shuffleDeck(random,true);
    const collection=entries.some(e=>e.anthology)?shuffleDeck(random,false,true):null;
    const optics=entries.filter(e=>e.optics);
    let ordinary=0,nextLens=5,lens=0,nextReview=0;
    let premiere=!!collection,interlude=false;
    let active=null,wakeAt=null,lastSignal=-1,remaining=2+Math.floor(random()*2);
    let featured=0,lastHero=-Infinity,deepCount=0;
    let day,observed=0,previous=-1,echo=[];
    const seconds=[0,0,0];
    function today(now){
      const date=Math.floor((now+8*3600000)/86400000);
      if(date===day)return;
      day=date;observed=0;previous=-1;echo=[];seconds.fill(0);
    }
    function observe(now,mains){
      today(now);
      // Count elapsed time, not the number of messages. Never charge an
      // overnight sleep or a long gap in two-second observations as work.
      if(previous>=0)seconds[previous]+=Math.min(8,Math.max(0,(now-observed)/1000));
      observed=now;
      let workers=0,kind;
      for(const main of mains){
        if(activities[main.kind]){workers++;kind=main.kind;}
        for(const child of main.children||[])if(activities[child.kind]){workers++;kind=child.kind;}
      }
      const tone=workers>1?4:activities[kind];
      if(tone&&tone!==echo.at(-1))echo=[...echo.slice(-4),tone];
      previous=workers>1?2:['read','search'].includes(kind)?1:['code','build','test'].includes(kind)?0:-1;
    }
    function deep(clock){
      if(collection){
        const fromCollection=interlude;
        interlude=!interlude;
        if(fromCollection)return collection();
      }
      // If there was work today, the very first deep dream can reflect it.
      if(deepCount++===0&&seconds.some(Boolean))return pick(seconds);
      if(featured<2||clock-lastHero>1840&&random()<.15){
        lastHero=clock;
        return byId.get(featured++%2?'bird':'whale');
      }
      return pick(seconds);
    }
    function play(entry,start,duration,fade,wall=false){
      active={entry,start,duration,fade,seed:random(),wall,echo:entry.id==='reverie-1-0'?echo:undefined};
    }
    function frame(clock,now,eligible,days=0){
      const minute=Math.floor(now/60000),second=(now%60000)/1000;
      const quarter=minute%15===0&&second<12,lead=minute%60===59&&second>=44;
      if(!eligible){
        if(quarter||lead)lastSignal=minute;
        wakeAt=null;active=null;return null;
      }
      today(now);
      if(wakeAt===null){
        wakeAt=clock+20+random()*8;
        // No replay of cues missed while the app was asleep or busy.
        if((quarter&&second>1)||(lead&&second>45))lastSignal=minute;
      }
      if(active){
        const age=(active.wall?now/1000:clock)-active.start;
        if(age<0||age>=active.duration){
          active=null;wakeAt=clock+50+random()*23;
        }
      }
      if((quarter||lead)&&lastSignal!==minute){
        lastSignal=minute;
        const duration=lead?16:12;
        play(byId.get(minute%60===0?'fireworks':'clock'),minute*60+(lead?44:0),duration,duration*.126,true);
      }
      // Check the longest possible version before drawing any cards. Allow
      // a small quiet margin before a cue, including the pre-hour clock.
      const runway=(15-minute%15)*60-second-(minute%60>=45?16:0);
      // Introduce one of the forty authored dreams early. The first normal
      // long scene still responds to work, followed by alternating decks.
      if(!active&&clock>=wakeAt){
        const brief=!premiere&&remaining>0;
        const remember=brief&&ordinary>0&&days>=7&&clock>=nextReview;
        const optical=brief&&optics.length&&ordinary>=nextLens;
        const timing=brief?short:long;
        if(runway>(remember||optical?16.8:timing.max)+2){
          // These replace a short slot, leaving the ordinary decks intact.
          if(remember){
            play(review,clock,16.8,1.8);
            nextReview=clock+2700+random()*900;
          }else if(optical){
            play(optics[lens++%optics.length],clock,16.8,3.3);
            nextLens=ordinary+6+Math.floor(random()*3);
          }else{
            const entry=premiere?collection():brief?small(seconds):deep(clock);
            const pace=random();
            play(entry,clock,timing.min+(timing.max-timing.min)*pace,timing.fade+.5*pace);
          }
          ordinary++;
          if(premiere)premiere=false;
          else remaining=remaining?remaining-1:6+Math.floor(random()*2);
        }
      }
      if(!active)return null;
      const {entry,seed,duration,fade,echo:tones}=active;
      const age=(active.wall?now/1000:clock)-active.start;
      const strength=strengthAt(age,duration,fade);
      return {entry,t:age/duration,seed,duration,strength,echo:tones};
    }
    return {frame,observe};
  }
  return Object.freeze({add,list:()=>entries.slice(),get:id=>byId.get(id),shuffleDeck,theatre,strengthAt});
});
