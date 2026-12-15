/* Four fixed-width numeral outlines. Only the paths whose digits change are
   redrawn. The two separator points and the layout stay still. */
(function(root){
  'use strict';
  const figures=[
    'M8 0C2.6 0 0 3.3 0 8.3V21.7C0 26.7 2.6 30 8 30S16 26.7 16 21.7V8.3C16 3.3 13.4 0 8 0Z',
    'M3 5.6 10.4 0V30',
    'M0 7.3C0 2.7 3.1 0 8 0S16 2.9 16 7.2C16 11.2 14.4 12.8 11.2 15.7L3.9 22.2C1.5 24.4 0 26.1 0 30H16',
    'M.5 0H15.7L6.7 13H8.2C13.2 13 16 16 16 20.8V22.1C16 27.2 13 30 8 30S.1 27.4 0 23.1',
    'M12.5 0 0 20.5H17.4M13.4 12.8V30',
    'M15.4 0H1.1L.5 14.6C2.3 12.3 5.2 11.7 8.4 11.7 13.4 11.7 16 14.6 16 19.2V22.3C16 26.8 13.2 30 8 30 3.5 30 .6 27.7 0 23.6',
    'M13.3 0 2.4 14C.6 16.4 0 18.4 0 21V22C0 27 3.1 30 8 30S16 27 16 22V20.4C16 15.6 13.2 12.7 8.1 12.7 3 12.7 0 15.9 0 20.7',
    'M0 0H16V1L4.1 30',
    'M8 14.3C12.6 14.3 15.4 11.6 15.4 7.1S12.5 0 8 0 .6 2.6 .6 7.1 3.4 14.3 8 14.3ZM8 14.3C2.8 14.3 0 17.1 0 22.1S3 30 8 30 16 27.1 16 22.1 13.2 14.3 8 14.3Z',
    'M2.7 30 13.6 16C15.4 13.6 16 11.6 16 9V8C16 3 12.9 0 8 0S0 3 0 8V9.6C0 14.4 2.8 17.3 7.9 17.3 13 17.3 16 14.1 16 9.3'
  ];
  function create(node){
    const digits=node.querySelectorAll('path');
    let previous='',minute=-1,timer=0,language='zh',quiet=true;
    function refresh(){
      const now=Date.now(),day=root.OfficeDayCycle.at(now);
      minute=Math.floor(now/60000);
      const text=day.clock;
      node.title=(language==='en'?'Hong Kong · '+day.dateEn:'香港时间 · '+day.dateZh);
      node.setAttribute('aria-label',node.title+' '+text);
      node.dateTime=day.dateIso+'T'+text+'+08:00';
      const next=text.replace(':','');
      digits.forEach((path,i)=>{
        if(previous[i]===next[i])return;
        if(previous&&!quiet){
          const old=path.cloneNode();
          path.before(old);
          const fade=old.animate([{opacity:1},{opacity:0}],{duration:230,easing:'ease-out'});
          fade.onfinish=fade.oncancel=()=>old.remove();
          path.animate([{opacity:.12,strokeDasharray:'1 3'}, {opacity:1,strokeDasharray:'3.99 .01'}],
            {duration:390,easing:'cubic-bezier(.2,.6,.2,1)'});
        }
        path.setAttribute('d',figures[next[i]]);
      });
      previous=next;
      clearTimeout(timer);
      timer=setTimeout(refresh,60010-now%60000);
    }
    function stop(){
      clearTimeout(timer);
      timer=0;previous='';
      for(const motion of node.getAnimations({subtree:true}))motion.finish();
    }
    function update(lang,still,hidden){
      if(hidden){if(timer)stop();return;}
      // A wake or clock correction can jump across a scheduled minute.
      if(timer&&lang===language&&still===quiet&&minute===Math.floor(Date.now()/60000))return;
      language=lang;quiet=still;
      if(still)stop();
      refresh();
    }
    return {update,stop};
  }
  root.OfficeJarvisClock={create};
})(window);
