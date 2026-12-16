'use strict';
// Run the production preload, renderer and real GPU compositor in an isolated
// profile. Supply synthetic observations only. No provider process runs.
const {app,BrowserWindow,ipcMain}=require('electron');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'office-jarvis-'));
app.setPath('userData',profile);app.dock?.hide();
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let win, settings={...require('../lib/settings.cjs').DEFAULTS,idleVisitor:false};
const errors=[],queries=[];
const stamp=Date.now();
const quota=p=>({available:true,observedAt:stamp,windows:[{usedPercent:p,windowMinutes:300,resetAt:stamp+3600000}]});
let snapshot={mode:'live',now:stamp,sessions:[],connections:[],activityStats:{total:12,roots:8,helpers:4},
  jarvisHistory:{days:730,samples:[1,30,730].map(day=>({day,code:.6,read:.3,helper:.4})),intensity:.4},
  tokenUsage:{dailyTokens:12400000,weeklyTokens:86200000,available:true},
  codexQuota:quota(28),providerQuotas:{antigravity:quota(17),cursor:quota(32)}};
const task=(id,activity='coding',parentId)=>({id,sessionId:id,activity,status:'active',provider:'codex',title:'Test '+id,events:[],parentId,lastEventAt:stamp});
const run=expr=>win.webContents.executeJavaScript(expr,true);
const click=selector=>run(`document.querySelector(${JSON.stringify(selector)}).click();void 0`);
const send=(sessions,extra={},now=Date.now())=>{
  snapshot={...snapshot,sessions,...extra,now};
  win.webContents.send('office:snapshot',snapshot);
};
async function until(expr){
  const end=Date.now()+12000;
  while(Date.now()<end){if(errors.length)throw Error(errors.join('\n'));if(await run(expr))return;await wait(50);}
  const state=await run('({paints:window.paints,workspace:document.getElementById("office").dataset.workspace,hidden:document.hidden,err:document.getElementById("error-message").textContent,report:window.report?.length})');
  throw Error('Timed out: '+expr+' '+JSON.stringify(state));
}
const guard=setTimeout(()=>app.exit(2),90000);
app.whenReady().then(async()=>{
  for(const [key,handler]of Object.entries({settings:()=>settings,'set-settings':p=>(settings={...settings,...p}),snapshot:()=>snapshot,
    progression:()=>null,displays:()=>[],'refresh-quota':p=>{queries.push(p);return {ok:true};}
  }))ipcMain.handle('office:'+key,(_,arg)=>handler(arg));
  ipcMain.on('office:renderer-error',(_,message)=>errors.push(message));
  win=new BrowserWindow({show:false,focusable:false,width:800,height:450,useContentSize:true,
    webPreferences:{preload:path.join(__dirname,'../preload.cjs'),sandbox:true,nodeIntegration:false,contextIsolation:true,backgroundThrottling:false}});
  win.webContents.on('console-message',d=>{if(d.level==='error')errors.push(d.message);});
  await win.loadURL('about:blank');const debug=win.webContents.debugger;debug.attach('1.3');
  await debug.sendCommand('Page.enable');
  await debug.sendCommand('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  await debug.sendCommand('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.solves=0;
    const stampNow=Date.now.bind(Date);
    window.shiftTime=ms=>{const offset=ms-stampNow();Date.now=()=>stampNow()+offset;};
    shiftTime(Date.UTC(2026,11,15,15,37));
    const wrap=layout=>({...layout,
      layoutAdaptiveWalking(...args){++window.solves;return layout.layoutAdaptiveWalking(...args);},
      forScene(scene){return wrap(layout.forScene(scene));}});
    let api;
    Object.defineProperty(window,'OfficeWalkingLayout',{set(value){api=wrap(value)},get(){return api}});
    window.paints=0;let particles;
    Object.defineProperty(window,'OfficeJarvisParticles',{set(value){particles={create(...args){
      const gpu=value.create(...args);return {...gpu,draw(bodies,...rest){
        ++window.paints;window.flows=bodies.filter(b=>b.child).map(b=>b.child);window.report=bodies.filter(b=>!b.child).map(b=>({id:b.id,form:b.form,hue:b.color?.id,source:b.fromColor?.id,blend:b.colorMix,step:b.flight,r:b.to.r,leaving:!!b.leaving}));
        window.trail=bodies.find(b=>b.child==='two');
        gpu.draw(bodies,...rest);
      }};
    }}},get(){return particles}});
  `});
  await win.loadFile(path.join(__dirname,'../renderer/index.html'));
  await until('window.paints>3');
  const bodyCount=n=>`document.querySelectorAll('#j-stage .j-body').length===${n}`;
  const centered=async()=>{
    assert.equal(await run(`(()=>{
      const edge=selector=>document.querySelector(selector).getBoundingClientRect();
      const top=edge('.j-header'),cpu=edge('#j-cpu'),gpu=edge('#j-gpu'),mem=edge('#j-memory');
      return edge('.j-context').left>=80&&edge('.j-meters').right+8<=edge('.j-wordmark').left
        &&top.top+2<=cpu.top&&cpu.bottom<gpu.top&&gpu.bottom<mem.top&&mem.bottom+2<=top.bottom
        &&Math.abs(gpu.top+gpu.bottom-top.top-top.bottom)<1
        &&edge('.j-wordmark').right+8<=edge('.j-disk').left&&edge('.j-controls').right<=innerWidth;
    })()`),true,'native controls, live values and centred wordmark fit at 800px');
    for(const selector of ['.j-wordmark','#j-quotas']){
      const bounds=await run(`(()=>{const r=document.querySelector('${selector}').getBoundingClientRect();
        return {width:r.width,height:r.height,offset:(r.left+r.right-innerWidth)/2};})()`);
      assert.ok(bounds.width>0&&bounds.height>0&&Math.abs(bounds.offset)<=1,selector+' is visible and centered '+JSON.stringify(bounds));
    }
  };
  const spark='document.querySelector("canvas#j-spark")';
  const rings=`[...document.querySelectorAll('#j-quotas > [data-available]')].map(cell=>{
    const gauge=cell.querySelector('.j-ring .j-gauge');
    return [cell.id,cell.dataset.available,gauge.localName,gauge.pathLength.baseVal,
      gauge.getAttribute('stroke-dasharray').trim().split(/[ ,]+/).map(Number)];
  })`;
  await until(bodyCount(1));
  assert.equal(await run('report[0].id'),null);
  await centered();
  assert.equal(await run(`${spark}.clientWidth>0&&${spark}.clientHeight>0`),true);
  await run(`window.sparkFrame=${spark}.toDataURL();void 0`);
  await until(`${spark}.toDataURL()!==window.sparkFrame`);
  await until('report[0].step===1');
  await run('shiftTime(Date.UTC(2026,11,15,15,59,44))');
  await until('document.getElementById("j-stage").dataset.dream==="clock"');
  await run('shiftTime(Date.UTC(2026,11,15,16,0,3))');
  await until('document.getElementById("j-stage").dataset.dream==="fireworks"');
  assert.equal(await run('document.querySelectorAll("#j-stage canvas").length'),1);
  const first=task('one'), child=task('two','reading','one'),waiter=task('three','waiting-user');
  send([first]);await until('report[0].id==="one"&&report[0].form===1');
  const firstHue=await run('report[0].hue');
  assert.match(firstHue,/^code-/);
  assert.equal(await run('report[0].source'),'jarvis');
  send([first,child,waiter]);await until(bodyCount(2));await until('report.length===2&&report.every(b=>b.step===1)');
  assert.equal(await run('document.getElementById("j-stage").hasAttribute("data-dream")'),false);
  assert.deepEqual(await run('report.map(b=>b.id)'),['one','three']);
  assert.equal(await run('new Set(report.map(b=>b.r)).size'),1);
  assert.deepEqual(await run('flows'),['two']);
  const hues=await run('[report[0].hue,report[1].hue,trail.color.id]');
  assert.equal(new Set(hues).size,3);
  assert.equal(hues[0],firstHue);
  assert.equal(await run('trail.fromColor.id'),firstHue);
  send([waiter,child,{...first,activity:'testing'}]);
  await until('report[0].form===6');
  assert.deepEqual(await run('[report[0].hue,report[1].hue,trail.color.id]'),hues);
  await run('window.savedTrail=trail;void 0');
  send([first,waiter]);
  await until('trail&&trail.strength<.94');
  send([first,{...child,activity:'coding'},waiter]);
  await until('trail?.kind==="code"');
  assert.equal(await run('trail.work===savedTrail.work&&trail.elapsed>savedTrail.elapsed'),true);
  assert.equal(await run('trail.color.id'),hues[2]);
  assert.equal(await run('document.querySelector("#j-stage button")'),null);
  assert.equal(await run('document.querySelector("[data-session-id=one]").dataset.flows'),'1');
  assert.match(await run('document.querySelector("[data-session-id=one] .j-name").textContent'),/Codex01/);
  send([first,{...child,activity:'error'},waiter]);
  await until('document.querySelector("[data-session-id=one] .j-label").textContent==="子任务 · 遇到问题"');
  send([first,child,waiter]);
  await until('document.querySelector("[data-session-id=one]").dataset.kind==="code"');
  assert.match(await run('document.querySelector("[data-session-id=three] .j-label").textContent'),/等你回复/);
  assert.equal(await run('solves'),0);
  assert.deepEqual(await run('[...document.querySelectorAll("#j-usage b,#j-quotas b")].map(e=>e.innerText)'),['72%','68%','83%','12','12.4M','86.2M']);
  assert.deepEqual(await run(rings),[
    ['j-codex','true','circle',100,[72,100]],
    ['j-cursor','true','circle',100,[68,100]],
    ['j-antigravity','true','circle',100,[83,100]]
  ]);
  assert.equal(queries.length,0);await click('#j-quotas');await click('#j-report section:nth-child(2) button');
  await until("document.querySelector('#j-report section:nth-child(2) [role=status]').textContent==='已更新'");
  assert.deepEqual(queries,['antigravity']);await click('#j-report [data-close-dialog]');
  await run('window.original=document.querySelector(".j-body");void 0');
  assert.equal(await run('document.querySelector(".j-palettes")'),null);
  const gauges='[...document.querySelectorAll(".j-meters b,.j-disk b")].map(el=>el.textContent)';
  assert.deepEqual(await run(gauges),['—','—','—','—','—']);
  const keys='[...document.querySelectorAll(".j-meters span")].map(el=>el.textContent)';
  assert.deepEqual(await run(keys),['CPU','GPU','内存']);
  const now=Date.now(),systemMetrics={cpu:100,gpu:49.8,memory:76,read:87442100,write:0,observedAt:now};
  send([first,child,waiter],{systemMetrics},now);
  await until('document.querySelector("#j-cpu b").textContent==="100%"');
  assert.deepEqual(await run(gauges),['100%','50%','76%','87.4','0']);
  assert.equal(await run('document.querySelector("#j-gpu").style.getPropertyValue("--fill")'),'50%');
  await centered();
  for(const [gpu,text,level] of [[null,'—','unknown'],[0,'0%','normal'],[87,'87%','high'],[100,'100%','critical']]){
    send([first,child,waiter],{systemMetrics:{...systemMetrics,gpu}},now);
    await until('document.querySelector("#j-gpu b").textContent==='+JSON.stringify(text));
    assert.equal(await run('document.querySelector("#j-gpu").dataset.level'),level);
    assert.deepEqual(await run(gauges),['100%',text,'76%','87.4','0']);
  }
  assert.equal(await run('document.querySelector("#j-read small").textContent'),'MB/s');
  assert.equal(await run('window.original===document.querySelector(".j-body")'),true);
  const clockSize=await run('document.querySelector("#j-clock svg").getBoundingClientRect().height');
  assert.ok(clockSize>=33);
  assert.equal(await run('document.getElementById("j-clock").dateTime.slice(11,16)'),'00:00');
  const outlines='[...document.querySelectorAll("#j-clock path")].map(p=>p.getAttribute("d"))';
  const beforeMinute=await run(outlines);
  assert.equal(beforeMinute.length,4);
  await run('shiftTime(Date.UTC(2026,11,15,16,1))');
  send([first,child,waiter],{},now+8000);
  await until('document.querySelector("#j-cpu b").textContent==="—"');
  await until('document.querySelectorAll("#j-clock path").length===4');
  const afterMinute=await run(outlines);
  assert.deepEqual(afterMinute.slice(0,3),beforeMinute.slice(0,3));
  assert.notEqual(afterMinute[3],beforeMinute[3]);
  assert.equal(await run('document.getElementById("j-clock").dateTime.slice(11,16)'),'00:01');
  assert.equal(await run('document.querySelector("#j-clock svg").getBoundingClientRect().height'),clockSize);
  assert.deepEqual(await run(gauges),['—','—','—','—','—']);
  await click('#j-roster');await click('#roster-list button');await until('!document.getElementById("inspector").hidden');await click('#close-inspector');
  const fourteen=Array.from({length:14},(_,i)=>task('item-'+i,['planning','testing','reading','coding'][i%4]));
  const pools=quota(31);
  pools.windows.push({usedPercent:51,windowMinutes:10080,label:'Gemini 3.1 Pro'});
  const firstWindow=Date.now();
  send(fourteen,{codexQuota:pools,providerQuotas:{antigravity:pools,cursor:pools}},firstWindow);await until(bodyCount(14));await until('report.length===14&&report.every(b=>b.step===1)');
  const overlaps=`(()=>{const rect=n=>n.getBoundingClientRect(),bottom=rect(document.querySelector('.j-footer')).top;
    const rows=[...document.querySelectorAll('.j-body')].map(rect);
    return rows.some((r,i)=>r.left<0||r.right>innerWidth||r.bottom>bottom||rows.slice(i+1).some(b=>Math.min(r.right,b.right)-Math.max(r.left,b.left)>.1&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>.1))||document.querySelector('.j-footer').scrollWidth>document.querySelector('.j-footer').clientWidth+1})()`;
  assert.equal(await run(overlaps),false);
  await centered();
  assert.deepEqual(await run(rings+'.map(r=>r[4][0])'),[69,69,69]);
  // Advance only the synthetic observation clock. Every ring and number must
  // follow its current quota window without a manual read or a pointer event.
  send(fourteen,{},firstWindow+15001);
  await until(`document.querySelector('#j-codex b').textContent==='49%'`);
  assert.deepEqual(await run(rings+'.map(r=>r[4][0])'),[49,49,49]);
  assert.deepEqual(queries,['antigravity']);
  await click('#j-language');await until('document.documentElement.lang==="en"');
  assert.deepEqual(await run(keys),['CPU','GPU','MEM']);
  assert.equal(await run(overlaps),false);
  await centered();
  send(fourteen,{codexQuota:{available:false,windows:[]}});
  await until(`document.getElementById('j-codex').dataset.available==='false'`);
  assert.equal(await run(`document.querySelector('#j-codex b').textContent`),'—');
  assert.equal(await run(`[...document.querySelectorAll('#j-codex .j-ring circle')].some(circle=>{
    const css=getComputedStyle(circle),[dash,gap=dash]=css.strokeDasharray.split(/[ ,]+/).map(parseFloat);
    return dash>0&&dash<50&&gap>0&&css.stroke!=='none'&&css.opacity!=='0'&&circle.checkVisibility();
  })`),true,'a missing report has a dashed track instead of an empty allowance');
  send(fourteen,{codexQuota:pools,windowVisibility:{hidden:true}});await wait(200);const stopped=await run('paints');await wait(250);assert.equal(await run('paints'),stopped);
  send(fourteen.map(s=>({...s,status:'idle',activity:'idle'})),{windowVisibility:{hidden:false}});
  await until('report.length===1&&report[0].id===null');
  assert.equal(await run('report[0].hue'),'jarvis');
  await until('report[0].blend===1');
  send([]);
  await click('#j-settings');await click('#setting-reducedMotion');await click('#settings-dialog [data-close-dialog]');
  await wait(240);const still=await run('paints');
  await run(`window.sparkFrame=${spark}.toDataURL();void 0`);
  await wait(350);assert.equal(await run('paints'),still);
  assert.equal(await run(`${spark}.toDataURL()===window.sparkFrame`),true,'reduced motion freezes the mini particle mark');
  await run('shiftTime(Date.UTC(2026,11,15,16,2))');
  send([{...first,activity:'waiting-user',attention:true}]);
  await until('document.querySelector("#j-stage .j-body")?.dataset.kind==="wait"');
  assert.equal(await run('document.getElementById("j-clock").getAnimations({subtree:true}).length'),0);
  assert.equal(await run('document.getElementById("j-clock").dateTime.slice(11,16)'),'00:02');
  assert.equal(await run('solves'),0);
  const solved=await run('solves');
  const samples=await run('(()=>{try{return ('+require('./jarvis-sampling.cjs').toString()+')()}catch(e){return {failure:e.stack}}})()');
  assert.ok(!samples.failure,samples.failure);
  assert.equal(samples.main,361);
  assert.equal(samples.child,361);
  assert.equal(samples.retargets,7);
  assert.equal(samples.transformation,true);
  assert.equal(samples.history,true);
  assert.equal(samples.engine,'webgl');
  assert.deepEqual(errors,[]);console.log(JSON.stringify({ok:true,scope:'jarvis',queries,solved,samples,errors}));
}).catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{
  clearTimeout(guard);win?.destroy();fs.rmSync(profile,{recursive:true,force:true});app.exit(process.exitCode||0);
});
