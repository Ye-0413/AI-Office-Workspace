/* Four fixed-width numeral outlines. Only the paths whose digits change are
   redrawn. The two separator points and the layout stay still. */
(function(root){
  'use strict';
  // Subpaths leave a small open joint after the round line caps. At the
  // minimum scale each numeral still has a continuous 2.65px stroke.
  const figures=[
    'M5.9 .1C1.8 .65 0 3.7 0 8.3V21.7C0 26.2 1.8 29.35 5.9 29.9M10.1 29.9C14.2 29.35 16 26.2 16 21.7V8.3C16 3.7 14.2 .65 10.1 .1',
    'M3 5.6 10.4 0V30',
    'M0 7.3C0 2.7 3.1 0 8 0S16 2.9 16 7.2C16 11.2 14.4 12.8 11.2 15.7L9.55 17.2M6.45 20 3.9 22.2C1.5 24.4 0 26.1 0 30H16',
    'M.5 0H15.7L7.2 12.5M11 13.35C14 14.3 16 17 16 20.8V22.1C16 27.2 13 30 8 30S.1 27.4 0 23.1',
    'M12.5 0 0 20.5H9.2M13.4 12.8V30M13.4 20.5H17.4',
    'M15.4 0H1.1L.5 14.6C1.9 12.9 3.5 12.1 5.5 11.9M9.7 11.8C13.9 12.1 16 14.9 16 19.2V22.3C16 26.8 13.2 30 8 30 3.5 30 .6 27.7 0 23.6',
    'M13.3 0 2.4 14C.6 16.4 0 18.4 0 21V22C0 27 3.1 30 8 30S16 27 16 22V20.4C16 15.6 13.2 12.7 8.1 12.7',
    'M0 0H16L13.55 6.2M11.94 10.2 4.1 30',
    'M5.9 .2C2.6 .75 .6 3.2 .6 7.1 .6 11.6 3.4 14.3 8 14.3S15.4 11.6 15.4 7.1C15.4 3.2 13.4 .75 10.1 .2M5.9 29.8C2.3 29.1 0 26.4 0 22.1 0 17.1 2.8 14.3 8 14.3 13.2 14.3 16 17.1 16 22.1 16 26.4 13.7 29.1 10.1 29.8',
    'M2.7 30 13.6 16C15.4 13.6 16 11.6 16 9V8C16 3 12.9 0 8 0S0 3 0 8V9.6C0 14.4 2.8 17.3 7.9 17.3'
  ];
  function create(node){
    const digits=node.querySelectorAll('path'),separator=node.querySelector('.j-colon');
    let brightness;
    function breathe(phase){
      const opacity=quiet?'1':(.84+.16*Math.cos(phase*.748)).toFixed(2);
      if(brightness!==opacity)separator.style.opacity=brightness=opacity;
    }
    let previous='',minute=-1,timer=0,language='zh',quiet=true;
    function refresh(){
      const now=Date.now(),day=root.OfficeDayCycle.at(now);
      minute=Math.floor(now/60000);
      const text=day.clock;
      node.title=(language==='en'?'Hong Kong · '+day.dateEn:'香港时间 · '+day.dateZh);
      node.setAttribute('aria-label',node.title+' '+text);
      node.dateTime=day.dateIso+'T'+text+'+08:00';
      const next=text.replace(':','');
      let delay=0;
      // Carry right to left on the minute. Unchanged digits never animate.
      for(let i=digits.length-1;i>=0;i--){
        const path=digits[i];
        if(previous[i]===next[i])continue;
        if(previous&&!quiet){
          const old=path.cloneNode();
          path.before(old);
          const fade=old.animate([{opacity:1},{opacity:0}],{duration:220,delay,fill:'both',easing:'ease-out'});
          fade.onfinish=fade.oncancel=()=>old.remove();
          path.animate([{opacity:.12,strokeDasharray:'1 3'}, {opacity:1,strokeDasharray:'3.99 .01'}],
            {duration:390,delay,fill:'backwards',easing:'cubic-bezier(.2,.6,.2,1)'});
          delay+=55;
        }
        path.setAttribute('d',figures[next[i]]);
      }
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
    return {update,stop,breathe};
  }
  root.OfficeJarvisClock={create};
})(window);
