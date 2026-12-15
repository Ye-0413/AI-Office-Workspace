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
        micro:!!group.micro,v,draw:chapter.draw};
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
  function shuffleDeck(random=Math.random,micro=false){
    let deck=[],recent=[];
    return (seconds=[0,0,0])=>{
      if(!deck.length)deck=entries.filter(e=>e.micro===micro&&!cameos.has(e.id));
      const total=Math.max(8,seconds[0]+seconds[1]+seconds[2]);
      const candidates=deck.filter(e=>!recent.includes(micro?e.id:e.key));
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
      recent=[...recent.slice(-2),micro?picked.id:picked.key];
      return picked;
    };
  }

  const activities={code:2,build:2,test:3,read:1,search:1,think:3,run:2};
  function theatre(random=Math.random){
    const pick=shuffleDeck(random),small=shuffleDeck(random,true);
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
      // If there was work today, the very first deep dream can reflect it.
      if(deepCount++===0&&seconds.some(Boolean))return pick(seconds);
      if(featured<2||clock-lastHero>1840&&random()<.15){
        lastHero=clock;
        return byId.get(featured++%2?'bird':'whale');
      }
      return pick(seconds);
    }
    function play(entry,clock,duration,wall=false){
      active={entry,start:clock,duration,seed:random(),wall,echo:entry.id==='reverie-1-0'?echo:undefined};
    }
    function frame(clock,now,eligible){
      const minute=Math.floor(now/60000),second=(now%60000)/1000;
      const quarter=minute%15===0&&second<12,lead=minute%60===59&&second>=44;
      if(!eligible){
        if(quarter||lead)lastSignal=minute;
        wakeAt=null;active=null;return null;
      }
      today(now);
      if(wakeAt===null){
        wakeAt=clock+16+random()*8;
        // No replay of cues missed while the app was asleep or busy.
        if((quarter&&second>1)||(lead&&second>45))lastSignal=minute;
      }
      if(active){
        const age=(active.wall?now/1000:clock)-active.start;
        if(age<0||age>=active.duration){
          active=null;wakeAt=clock+30+random()*16;
        }
      }
      if((quarter||lead)&&lastSignal!==minute){
        lastSignal=minute;
        play(byId.get(minute%60===0?'fireworks':'clock'),minute*60+(lead?44:0),lead?16:12,true);
      }
      // Six or seven eight-second sketches for every 17-second full story
      // keeps roughly four fifths of ordinary idle time for breathing.
      const runway=(15-minute%15)*60-second-(minute%60>=45?16:0);
      if(!active&&clock>=wakeAt&&runway>(remaining?10:19)){
        if(remaining){
          remaining--;
          play(small(seconds),clock,7+random()*2);
        }else{
          remaining=6+Math.floor(random()*2);
          play(deep(clock),clock,16+random()*2);
        }
      }
      if(!active)return null;
      const {entry,seed,duration,echo:tones}=active;
      const t=((active.wall?now/1000:clock)-active.start)/duration;
      const s=Math.min(1,t/.126,(1-t)/.126);
      return {entry,t,seed,duration,strength:s*s*(3-2*s),echo:tones};
    }
    return {frame,observe};
  }
  return Object.freeze({add,list:()=>entries.slice(),get:id=>byId.get(id),shuffleDeck,theatre});
});
