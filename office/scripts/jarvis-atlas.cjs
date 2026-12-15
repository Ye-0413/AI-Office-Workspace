'use strict';
// Build a portable gallery from the exact production drawing modules.
// Run from the repository root with node office/scripts/jarvis-atlas.cjs <output.html> [--anthology].
const fs = require('node:fs');
const path = require('node:path');

const sourceDir = path.resolve(__dirname, '../renderer/dreams');
const output = process.argv[2];
if (!output || !/\.html?$/i.test(output)) throw new Error('Supply an output HTML filename');
const anthology = process.argv.includes('--anthology');
const heading = anthology ? '四十场梦' : '梦境图鉴';
const subjects = anthology ? ['letters.js','threshold.js','lattice.js','glass.js'] : fs.readdirSync(sourceDir)
  .filter(file => file.endsWith('.js') && file !== 'core.js' && file !== 'painter.js').sort();
const inline = js => '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>';
const modules = ['core.js', ...subjects, 'painter.js', '../../lib/jarvis-motion.js',
  '../../lib/jarvis-colors.js', '../jarvis-dream-morph.js', '../jarvis-particles.js']
  .map(file => inline(fs.readFileSync(path.join(sourceDir, file), 'utf8')));

const page = `<!doctype html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#070c1d">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Jarvis · ${heading}</title>
<style>
:root{color-scheme:dark;--bg:#060b1b;--line:#9badcd27;--ink:#eef5ff;--muted:#a3b4d1;--dim:#8499be;--aqua:#89e8ff;--gutter:clamp(24px,3.4vw,72px);font:15px/1.5 -apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',system-ui,sans-serif}
*{box-sizing:border-box}
body{margin:0;color:var(--ink);background:var(--bg);font-variant-numeric:tabular-nums}
[hidden]{display:none!important}
h1,h2,p{margin:0}
button,input,select{color:inherit;font:inherit}
button{border:0;background:none;cursor:pointer;padding:0}
button:disabled{opacity:.4;cursor:default}
button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--aqua);outline-offset:3px}
svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}
.shell{height:100vh;height:100dvh;display:grid;grid-template-rows:clamp(60px,9vh,90px) minmax(0,1fr)}
header{display:flex;gap:18px;align-items:center;justify-content:space-between;padding:0 var(--gutter);border-bottom:1px solid var(--line)}
.brand,header p,.actions,.toolbar,.timeline,.filters,.index-head{display:flex;align-items:center}
.brand{gap:14px}
#mark{width:38px;height:38px}
.brand strong{font-size:18px;letter-spacing:.34em;font-weight:530}
h1{border-left:1px solid #9badcd45;padding-left:18px;letter-spacing:.14em;font-weight:440;font-size:15px;color:#dce8fa}
header p{font-size:13px;gap:12px;color:var(--muted)}
header p::before{content:'';background:var(--aqua);width:5px;height:5px;border-radius:50%;box-shadow:0 0 11px #80e4ff}
main{min-height:0;display:grid;grid-template-columns:minmax(0,1fr) clamp(310px,29vw,450px)}
.viewer{display:grid;grid-template-rows:minmax(0,1fr) auto auto;min-width:0;min-height:0;background:radial-gradient(ellipse 75% 61% at 50% 37%,#11295175,#0c193a51 57%,transparent 100%)}
.stage{position:relative;min-height:0;margin:clamp(10px,2vh,24px) min(2vw,24px) 0}
#field,#field canvas{width:100%;height:100%;display:block;position:absolute;inset:0}
.details{padding:12px var(--gutter) 8px}
#category{font-size:12px;letter-spacing:.14em;color:var(--aqua)}
h2{font-size:clamp(26px,2.55vw,46px);font-weight:540;line-height:1.3;letter-spacing:.035em;margin:8px 0}
#caption{max-width:45em;color:#c0d0e8;line-height:1.75;min-height:3.5em;font-size:clamp(14px,1.08vw,18px);text-wrap:pretty}
.controls{margin:6px var(--gutter) clamp(14px,3.9vh,50px)}
.timeline{gap:15px;height:28px}
#seek{--progress:0%;appearance:none;-webkit-appearance:none;margin:0;cursor:pointer;width:100%;border:0;height:24px;background:linear-gradient(to right,var(--aqua) var(--progress),#adc6ff38 var(--progress)) center/100% 2px no-repeat}
#seek::-webkit-slider-thumb{-webkit-appearance:none;width:9px;height:9px;border:0;border-radius:50%;background:#cbf8ff;box-shadow:0 0 7px #50cfff80}
#seek::-moz-range-thumb{width:9px;height:9px;border:0;border-radius:50%;background:#cbf8ff}
#duration{white-space:nowrap;font-size:12px;color:var(--muted)}
.toolbar,.index-head{justify-content:space-between}
.toolbar{margin-top:8px}
.actions{gap:7px}
.actions button{display:grid;place-items:center;width:42px;height:42px;border-radius:50%}
#play{background:#d3f4ff;color:#091730;width:45px;height:45px}
#play svg{fill:currentColor;stroke:none}
#mode{display:flex;align-items:center;gap:7px;min-height:42px;color:#c8d6ed;font-size:13px}
#mode svg{width:18px;height:18px;color:var(--aqua)}
#mode[aria-pressed=false] svg{opacity:.5;color:var(--muted)}
aside{display:flex;flex-direction:column;background:#0a1226;min-height:0;border-left:1px solid var(--line);--pad:clamp(18px,1.8vw,32px)}
.index-head{padding:24px var(--pad) 16px;gap:18px}
.index-head h2{margin:0;font-size:16px;font-weight:520;letter-spacing:.1em}
#matches{font-size:12px;color:var(--muted)}
.filters{margin:0 var(--pad) 18px;gap:8px}
.find,select{height:40px;border:1px solid #a1bde235;background:#050c1f;border-radius:9px}
.find{display:flex;align-items:center;min-width:0;flex:1;color:var(--dim);padding-left:10px;gap:7px}
.find:focus-within{border-color:var(--aqua)}
.find svg{width:16px}
input[type=search]{width:100%;min-width:0;background:none;border:none;color:var(--ink);padding:7px 6px 7px 0;font-size:13px;outline:0}
input::placeholder{color:#98aaca}
select{max-width:47%;padding:0 8px;font-size:13px;cursor:pointer}
#list{flex:1;overflow:auto;min-height:0;position:relative;scrollbar-width:thin;scrollbar-color:#738db85c transparent;border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom)}
.row{display:grid;width:100%;grid-template-columns:38px minmax(0,1fr) 18px;gap:9px;padding:13px var(--pad);min-height:70px;text-align:left;align-items:center;border-bottom:1px solid #abbee113;content-visibility:auto;contain-intrinsic-block-size:auto 45px}
.row:focus-visible{outline-offset:-3px}
.row .number{font:12px ui-monospace,'SF Mono',monospace;color:var(--dim);letter-spacing:.03em}
.row .name{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.55;font-size:15px}
.row small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted);font-size:12px;margin-top:3px}
.row[aria-current=true]{background:linear-gradient(90deg,#1c4163aa,#1530586b);box-shadow:inset 2px 0 var(--aqua);color:#dcfaff}
.row[aria-current=true] .number{color:var(--aqua)}
.row[aria-current=true]::after{content:'';justify-self:center;width:7px;height:7px;background:var(--aqua);box-shadow:0 0 12px #7deaff88;border-radius:50%}
#empty{padding:36px var(--pad);color:var(--muted);text-align:center}
#reset{color:var(--aqua);padding:12px}
@media(hover:hover){.row:not([aria-current=true]):hover,.actions button:not(:disabled):hover{background-color:#c1ccff10}}
@media(max-height:620px) and (min-width:761px){.shell{grid-template-rows:50px minmax(0,1fr)}.stage{margin-top:0}.details{padding-block:2px}h2{font-size:22px;margin:3px 0}#caption{font-size:13px;line-height:1.5;min-height:3em}.controls{margin-block:1px 10px}.toolbar{margin-top:0}.timeline{height:21px}#play{width:37px;height:37px}.actions button{width:36px;height:36px}}
@media(max-width:760px){
  :root{--gutter:19px}
  .shell,main{display:block;height:auto}
  header{height:62px;gap:10px}.brand{gap:8px}.brand strong{font-size:15px;letter-spacing:.27em}
  h1{font-size:14px;letter-spacing:.04em;padding-left:10px}#mark{width:30px;height:30px}
  header p{font-size:12px;gap:6px}
  .stage{height:clamp(200px,min(63vw,37svh),355px);margin-top:8px}
  .details{padding-block:10px 4px}.controls{margin-bottom:21px}
  .actions{gap:3px}.toolbar{margin-top:5px}
  aside{border:0;border-top:1px solid var(--line);--pad:var(--gutter)}
  #list{max-height:55vh;max-height:55svh;min-height:170px;flex:auto}
  .index-head{padding-block:18px 12px}.filters{margin-bottom:14px}input[type=search],select{font-size:16px}
  .row{min-height:65px;padding-block:10px}
}
@media(max-width:390px){header p{font-size:11px}header p::before{display:none}.brand strong{font-size:13px}.actions button{width:36px;height:40px}#mode{font-size:12px}#mode svg{display:none}#play{width:40px;height:40px}select{padding-inline:3px}}
</style>
</head>
<body>
<div class="shell">
  <header>
    <div class="brand"><canvas id="mark" width="104" height="104" aria-hidden="true"></canvas><strong>JARVIS</strong><h1>${heading}</h1></div>
    <p id="total"></p>
  </header>
  <main>
    <section class="viewer" aria-labelledby="title">
      <div class="stage"><div id="field" aria-hidden="true"></div></div>
      <div class="details"><p id="category"></p><h2 id="title"></h2><p id="caption"></p></div>
      <div class="controls">
        <div class="timeline"><input type="range" value="0" min="0" max="27000" id="seek" aria-label="动画进度"><span id="duration"></span></div>
        <div class="toolbar">
          <div class="actions">
            <button type="button" id="prev" aria-label="上一梦" title="上一梦"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14M19 5 8 12l11 7Z"/></svg></button>
            <button type="button" id="play" title="暂停" aria-label="暂停"><svg viewBox="0 0 24 24" aria-hidden="true"><path id="transport" d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg></button>
            <button type="button" id="next" aria-label="下一梦" title="下一梦"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5v14M5 5l11 7-11 7Z"/></svg></button>
            <button type="button" id="random" aria-label="随机一梦" title="随机一梦"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><path stroke-width="3" d="M8 8h.01M12 12h.01M16 16h.01"/></svg></button>
          </div>
          <button type="button" id="mode" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h2c6 0 7 10 13 10h3m-4 4 4-4-4-4M3 17h2c2 0 3-1 4-2m4-6c1-1 2-2 5-2h3m-4 4 4-4-4-4"/></svg><span id="modeName">顺序连播</span></button>
        </div>
      </div>
    </section>
    <aside aria-label="梦境目录">
      <div class="index-head"><h2>目录</h2><span id="matches" role="status"></span></div>
      <div class="filters">
        <label class="find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg><input id="query" type="search" placeholder="搜索梦境" aria-label="搜索梦名、主题和描述" autocomplete="off" spellcheck="false"></label>
        <select id="group" aria-label="按主题筛选"><option value="">全部主题</option></select>
      </div>
      <div id="list"></div>
      <div id="empty" hidden>没有符合条件的梦境<br><button id="reset" type="button">清除筛选</button></div>
    </aside>
  </main>
</div>
<noscript>请启用 JavaScript 播放粒子动画。</noscript>`;

function atlas() {
  'use strict';
  const $ = id => document.getElementById(id);
  const special = ['whale','bird','clock','fireworks'];
  const rank = id => special.includes(id) ? special.indexOf(id) : special.length;
  const all = [...window.OfficeDreams.list()].sort((a,b) => rank(a.id)-rank(b.id));
  if (!all.length) throw Error('No Jarvis dreams found');
  const engine = window.OfficeJarvisParticles.create($('field'),draw);
  const origin = {x:0,y:0,r:1};
  const body = {id:null,from:origin,to:origin,kind:'idle',seed:.71,priorSeed:.71,
    flight:1,morph:1,form:0,oldForm:0,score:{},opacity:1,emphasis:0,elapsed:0,time:.71};
  const mark = $('mark').getContext('2d');
  const list = $('list');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const lengthOf = entry => entry.optics ? 16.8 : entry.micro ? 14 : ['fireworks','clock'].includes(entry.id) ? 12 : 27;
  let duration = Number($('seek').max);
  let current = all[0], matches = all, shuffle = false, deck = [];
  let playing = !motion.matches, position = motion.matches ? .51 : 0;
  let width = 1, height = 1, frame = 0, lastFrame = 0, previous = 0;
  const idFor = i => String(i+1).padStart(String(all.length).length,'0');
  const rows = new Map();
  const indexes = new Map();
  const titles = new Map();
  const groups = new Set();
  const fragment = document.createDocumentFragment();
  all.forEach((entry,i) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'row';
    const number = document.createElement('span');
    number.className = 'number';
    number.textContent = idFor(i);
    const details = document.createElement('span');
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = entry.title;
    const theme = document.createElement('small');
    theme.textContent = [entry.group, entry.chapter].join(' · ');
    details.append(name,theme);
    row.append(number,details);
    row.onclick = () => {
      choose(entry);
      if (matchMedia('(max-width:760px)').matches) $('field').scrollIntoView({block:'start'});
    };
    fragment.append(row);
    rows.set(entry,row);
    indexes.set(entry,idFor(i));
    titles.set(entry,[entry.title,entry.en,entry.chapter,entry.group,entry.description,entry.id,idFor(i)].join(' ').toLowerCase());
    groups.add(entry.group);
  });
  list.append(fragment);
  for (const group of groups) $('group').add(new Option(group,group));
  $('total').textContent = groups.size + ' 组 · ' + all.length.toLocaleString('zh-CN') + ' 场';

  function drawMark(t) {
    mark.clearRect(0,0,104,104);
    for(let i=0;i<184;i++) {
      const y=(i+.5)/92-1, r=Math.sqrt(1-y*y);
      const a=2.39996*i+t*.81+.68*Math.sin(5*y+t);
      const radius=38+5*Math.sin(a*3+y*5-2*t);
      const z=r*Math.sin(a);
      mark.fillStyle=i%5===0?'#979aff':'#a0ecff';
      mark.globalAlpha=.61+.39*z;
      mark.beginPath();
      mark.arc(52+radius*r*Math.cos(a),52+y*radius+4*z,1.7+.62*z,0,2*Math.PI);
      mark.fill();
    }
  }
  let time = 0, fading=null;
  function draw(){
    let entry=current,t=position,mix=1;
    if(fading){
      const elapsed=time-fading.start;
      entry=fading.entry;
      t=Math.min(1,fading.at+elapsed/lengthOf(entry));
      const k=Math.min(1,elapsed/.6);
      mix=1-k*k*(3-2*k);
      if(k===1)fading=null;
    }
    const secondsInScene=lengthOf(entry);
    const fade=entry.optics?3.3:entry.micro?2.8:secondsInScene===12?1.512:3.75;
    const strength=mix*window.OfficeDreams.strengthAt(t*secondsInScene,secondsInScene,fade);
    body.elapsed=time;
    body.time=.71+time*.48;
    body.dream={entry,t,strength,seed:.362,now:Date.now(),centered:true};
    engine.draw([body],'ice',time);
    drawMark(time);
    const ms=Math.round(position*duration);
    $('seek').value=ms;
    $('seek').style.setProperty('--progress',position*100+'%');
    const seconds = String(Math.floor(ms/1000)).padStart(2,'0')+' / '+lengthOf(current)+' s';
    if ($('duration').textContent!==seconds){
      $('duration').textContent=seconds;
      $('seek').setAttribute('aria-valuetext',Math.floor(ms/1000)+' 秒，共 '+lengthOf(current)+' 秒');
    }
  }
  function resize(){
    width=$('field').clientWidth;
    height=$('field').clientHeight;
    if (!width || !height) return;
    origin.x=width/2;
    origin.y=height/2;
    origin.r=Math.max(1,Math.min(width*.33,height*.425));
    engine.resize(width,height,Math.min(2,window.devicePixelRatio||1));
    draw();
  }
  function reveal(){
    if(!matches.length)return;
    const row=rows.get(current);
    const top=row.offsetTop, bottom=top+row.offsetHeight;
    if(top<list.scrollTop || bottom>list.scrollTop+list.clientHeight)
      list.scrollTop=top-(list.clientHeight-row.offsetHeight)/2;
  }
  function choose(entry,progress=playing?0:.51){
    if(!fading&&playing&&!motion.matches&&position>0&&position<1&&position!==progress)
      fading={entry:current,at:position,start:time};
    rows.get(current).removeAttribute('aria-current');
    current=entry;
    $('seek').max=duration=lengthOf(entry)*1000;
    position=progress;
    rows.get(entry).setAttribute('aria-current','true');
    $('category').textContent=[indexes.get(entry),entry.group,entry.chapter].join('  ·  ');
    $('title').textContent=entry.title;
    $('caption').textContent=entry.description;
    reveal();
    draw();
  }
  function filter(){
    const group=$('group').value;
    const terms=$('query').value.trim().toLowerCase().split(/\s+/);
    matches=all.filter(entry=>{
      const match=(!group||group===entry.group) && terms.every(term=>titles.get(entry).includes(term));
      rows.get(entry).hidden=!match;
      return match;
    });
    deck=[];
    $('matches').textContent=matches.length.toLocaleString('zh-CN')+' 个梦境';
    $('empty').hidden=!!matches.length;
    list.hidden=!matches.length;
    for(const id of ['prev','next','random']) $(id).disabled=matches.length<2;
    if(matches.length && !matches.includes(current))choose(matches[0]);
    else reveal();
  }
  function step(direction){
    if(!matches.length)return;
    choose(matches[(matches.indexOf(current)+direction+matches.length)%matches.length]);
  }
  function random(){
    if(matches.length<2){position=0;return;}
    if(!deck.length)deck=matches.filter(entry=>entry!==current);
    const i=Math.floor(Math.random()*deck.length);
    const next=deck[i];
    deck[i]=deck[deck.length-1];
    deck.pop();
    if(next===current)return random();
    choose(next);
  }
  function tick(now){
    frame=requestAnimationFrame(tick);
    if(now-lastFrame<1000/60-1.6)return;
    const elapsed=previous?Math.min(100,now-previous):0;
    previous=lastFrame=now;
    time+=elapsed/1000;
    if(!fading)position+=elapsed/duration;
    if(position>=1){
      if(matches.length<2)choose(current,0);
      else if(shuffle)random();
      else step(1);
    }
    draw();
  }
  function sync(){
    cancelAnimationFrame(frame);
    lastFrame=previous=0;
    const label=playing?'暂停':'播放';
    $('play').title=label;
    $('play').setAttribute('aria-label',label);
    $('transport').setAttribute('d',playing?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 4 20 12 6 20Z');
    if(playing&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  $('prev').onclick=()=>step(-1);
  $('next').onclick=()=>step(1);
  $('random').onclick=random;
  $('play').onclick=()=>{playing=!playing;if(!playing&&fading){fading=null;draw();}sync();};
  $('seek').oninput=()=>{fading=null;position=Number($('seek').value)/duration;draw();};
  $('mode').onclick=()=>{
    shuffle=!shuffle;
    deck=[];
    $('mode').setAttribute('aria-pressed',String(shuffle));
    $('modeName').textContent=shuffle?'随机连播':'顺序连播';
  };
  $('query').oninput=filter;
  $('group').onchange=filter;
  $('reset').onclick=()=>{$('query').value='';$('group').value='';filter();$('query').focus();};
  document.addEventListener('keydown',event=>{
    if(event.metaKey||event.ctrlKey||event.altKey||event.isComposing||event.target.matches('input,select'))return;
    if(event.key==='ArrowLeft')step(-1);
    else if(event.key==='ArrowRight')step(1);
    else if(event.key===' '&&!event.target.matches('button'))$('play').click();
    else if(event.key==='/')$('query').focus();
    else return;
    event.preventDefault();
  });
  motion.addEventListener('change',()=>{
    playing=!motion.matches;
    if(!playing){fading=null;position=.51;draw();}
    sync();
  });
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('resize',resize);
  new ResizeObserver(resize).observe($('field'));
  resize();
  choose(current,position);
  filter();
  sync();
}

fs.mkdirSync(path.dirname(path.resolve(output)), {recursive:true});
fs.writeFileSync(output,[page,...modules,inline('('+atlas.toString()+')();'),'</body></html>'].join('\n'));
console.log('Jarvis dream atlas written to ' + path.resolve(output));
