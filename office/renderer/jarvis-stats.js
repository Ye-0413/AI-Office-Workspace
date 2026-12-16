(function(root) {
  'use strict';
  const $ = id => document.getElementById(id);
  const providers = {codex:'Codex', antigravity:'Antigravity', cursor:'Cursor'};
  const write = (node,value) => { if(node.textContent!==value)node.textContent=value; };
  const quota = root.OfficeHomeCodexQuota;
  const WINDOW_MS = 15000;
  const fmt = value => quota.formatRemaining(value);
  const measured = report => report?.available && Array.isArray(report.windows)
    ? report.windows.filter(w=>Number.isFinite(w?.usedPercent)&&w.usedPercent>=0&&w.usedPercent<=100) : [];
  function node(tag,text) {
    const el=document.createElement(tag);
    if(text)el.textContent=text;
    return el;
  }
  function create({open,bridge,signal}) {
    const dialog=$('j-report');
    const sections={},pending=new Set();
    let language='zh';
    const tr=(zh,en)=>language==='en'?en:zh;
    const queryTool=id=>id==='cursor'?tr('Cursor CLI 或 CodexBar','Cursor CLI or CodexBar'):'Antigravity CLI';
    const time=value=>new Intl.DateTimeFormat(language==='en'?'en-GB':'zh-CN',{
      timeZone:'Asia/Hong_Kong',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
    }).format(value);
    open.addEventListener('click',()=>dialog.showModal(),{signal});
    function part(id,w,index,windows,compact=false){
      const billing=id==='cursor'&&w.windowMinutes>10080;
      const duration=billing&&w.windowMinutes%1440?tr('账单周期','Billing cycle'):quota.formatDuration(w.windowMinutes,language,true);
      let label=w.label==='Total'?tr('总额度','Total'):w.label;
      const same=windows.some((other,i)=>i!==index&&other.label===w.label&&other.windowMinutes===w.windowMinutes);
      // Keep the billing period and reset in the report. A pool name alone
      // fits even the 800px footer and stays legible throughout rotation.
      if(billing&&compact&&label&&!same)return label;
      if(same||(!label&&!duration&&windows.length>1)){
        const slot={primary:tr('第一窗','Primary'),secondary:tr('第二窗','Secondary'),tertiary:tr('第三窗','Third')}[w.slot];
        label=[label,slot||'#'+(index+1)].filter(Boolean).join(' · ');
      }
      // Put the period first on the narrow footer. The report keeps the full model name.
      return (compact?[duration,label]:[label,duration]).filter(Boolean).join(' · ');
    }
    function currentIndex(section,windows,now,quiet){
      // Read the observation clock only. No timer, account fetch or animation frame.
      if(quiet||windows.length<2||!Number.isFinite(now)){
        section.startedAt=null;
        return 0;
      }
      // Usage and reset timestamps can change on every heartbeat. Only a
      // change to the ordered pools themselves starts a new rotation.
      const pools=JSON.stringify(windows.map(w=>[w.slot,w.label,w.windowMinutes]));
      if(section.pools!==pools||section.startedAt==null||now<section.startedAt){
        section.pools=pools;
        section.startedAt=now;
      }
      return Math.floor((now-section.startedAt)/WINDOW_MS)%windows.length;
    }
    for(const [id,provider] of Object.entries(providers)) {
      const section=node('section'), heading=node('header'), date=node('span'), data=node('div');
      heading.append(node('h3',provider),date);
      const action=node('button'),note=node('p');
      note.setAttribute('role','status');
      if(id!=='codex'){
        action.type='button';
        action.addEventListener('click',async()=>{
          if(pending.has(id))return;
          pending.add(id);action.disabled=true;
          write(note,tr('正在查询额度…','Checking quota…'));
          let result;
          try { result=await bridge.refreshQuota(id); } catch { result={ok:false}; }
          pending.delete(id);action.disabled=false;
          const tool=queryTool(id);
          const message=result?.ok?tr('已更新','Updated')
            :result?.reason==='cooldown'?tr('请稍后重试','Try again in a few seconds')
            :result?.reason==='missing'?tr('未找到 '+tool,tool+' was not found')
            :tr('未获得可用额度，请检查 '+tool+' 的登录状态。','No report. Check your sign-in in '+tool+'.');
          write(note,message);
        },{signal});
        heading.append(action);
      }
      section.append(heading,data,note);
      sections[id]={date,data,action};
      $('j-report-data').append(section);
    }
    function show(id,report,now,quiet) {
      const windows=measured(report).sort((a,b)=>(a.windowMinutes||Infinity)-(b.windowMinutes||Infinity));
      const {data,action,date}=sections[id], cell=$('j-'+id);
      const index=currentIndex(sections[id],windows,now,quiet);
      const title=providers[id], current=windows[index];
      const value=current?fmt(current.usedPercent):'—';
      const stale=Boolean(current&&report.stale);
      const period=current?part(id,current,index,windows,true):'';
      const caption=windows.length===1&&period===tr('总额度','Total')?'':period;
      const position=windows.length>1?(index+1)+'/'+windows.length:'';
      let info=cell.querySelector('small');
      if(!info){info=node('small');cell.append(info);}
      write(cell.querySelector('b'),value+(stale?' *':''));
      write(info,current?caption||tr('剩余','Left'):providers[id]);
      if(cell.dataset.position!==position)cell.dataset.position=position;
      cell.dataset.stale=String(stale);
      // The outer arc belongs to the number on screen. A second reported
      // window appears on the inner track. Absent observations have no arc.
      cell.dataset.available=String(!!current);
      cell.dataset.multiple=String(windows.length>1);
      const other=windows.length>1?windows[(index+1)%windows.length]:null;
      for(const [selector,w] of [['.j-gauge',current],['.j-gauge.j-inner',other]]){
        const circle=cell.querySelector(selector);
        const left=w?100-w.usedPercent:0;
        const dash=left>0?String(left)+' 100':'0 100';
        if(circle.getAttribute('stroke-dasharray')!==dash)circle.setAttribute('stroke-dasharray',dash);
        circle.setAttribute('opacity',left>0?'1':'0');
      }
      cell.title=[title,position,period,current?tr('剩余 ','Remaining ')+value:tr('暂无记录','No report'),stale&&tr('已过期','Stale')].filter(Boolean).join(' · ');
      const tool=queryTool(id);
      write(action,tr('查询额度','Check quota'));
      action.title=tr('通过本机 '+tool+' 查询，可能联网','Check with '+tool+' on this Mac. This may use the network.');
      const source=id==='codex'?tr('会话日志','Session logs'):id==='cursor'&&report?.source==='cursor-cli'?'Cursor CLI'
        :report?.source==='agy-usage'?'Antigravity CLI'
        :report?.source==='agy-statusline'?tr('Antigravity 状态栏','Antigravity status line'):'CodexBar';
      const stamp=current&&Number.isFinite(report.observedAt)?time(report.observedAt):'';
      const cadence=id==='cursor'&&tr('每 30 秒自动查询','Checks every 30 seconds');
      write(date,[current&&source,stamp,stale&&tr('过期','Stale'),cadence].filter(Boolean).join(' · '));
      const signature=JSON.stringify([language,windows]);
      if(sections[id].signature===signature)return;
      sections[id].signature=signature;
      const rows=document.createDocumentFragment();
      if(!current)rows.append(node('p',id==='codex'?tr('等待本机 Codex 会话报告额度。','Waiting for a local Codex quota report.')
        :id==='cursor'?tr('还没有 Cursor 额度记录。请确认已登录 Cursor CLI 或 CodexBar。','No Cursor report yet. Check your sign-in in Cursor CLI or CodexBar.')
        :tr('暂无本地记录。可用 '+tool+' 查询。','No local report. Check with '+tool+'.')));
      for(const [i,w] of windows.entries()){
        const row=node('div'),meter=node('meter');
        meter.max=100;meter.value=100-w.usedPercent;meter.setAttribute('aria-hidden','true');
        row.className='j-quota-row';
        row.append(node('span',part(id,w,i,windows)||tr('剩余额度','Remaining')),meter,node('strong',fmt(w.usedPercent)),
          node('span',Number.isFinite(w.resetAt)?tr('重置 ','Resets ')+time(w.resetAt):tr('未报告重置时间','Reset time unknown')));
        rows.append(row);
      }
      data.replaceChildren(rows);
    }
    function update(snapshot,lang,quiet=false) {
      language=lang;
      const stats=snapshot.activityStats, tokens=snapshot.tokenUsage;
      const activity=key=>!stats?.error&&Number.isSafeInteger(stats?.[key])?String(stats[key]):'—';
      const partial=tokens?.error||tokens?.importing;
      const amount=key=>tokens?.available===true?root.OfficeHomeTokenUsage.formatTokens(tokens[key])+(partial?' *':''):'—';
      for(const [id,label,value] of [
        ['active',tr('今日活跃','Active today'),activity('total')],
        ['today',tr('今日 Token','Today · tokens'),amount('dailyTokens')],
        ['week',tr('本周 Token','Week · tokens'),amount('weeklyTokens')]]) {
        const cell=$('j-'+id);write(cell.firstElementChild,label);write(cell.lastElementChild,value);
      }
      const usage=$('j-usage');
      const history=tr('使用记录','Usage history');
      const activityDetail=tr('主任务 '+activity('roots')+' · 子任务 '+activity('helpers'),'Main '+activity('roots')+' · Subtasks '+activity('helpers'));
      usage.title=history+' · '+activityDetail+'\n'+$('home-token-state').textContent;
      usage.setAttribute('aria-label',history+' · '+usage.textContent+' · '+activityDetail);
      const remaining=tr('剩余额度','Remaining quota');
      open.title=remaining;
      write($('j-report-title'),remaining);
      dialog.querySelector('[data-close-dialog]').setAttribute('aria-label',tr('关闭','Close'));
      write($('j-report-note'),tr('时间为香港时间。星号表示记录已过期。查询只读取已登录工具的用量报告，可能联网。','Hong Kong time. An asterisk marks a stale report. Checking uses the signed-in tool and may access the network.'));
      for(const id of Object.keys(providers))show(id,id==='codex'?snapshot.codexQuota:snapshot.providerQuotas?.[id],snapshot.now,quiet);
      open.setAttribute('aria-label',remaining+' · '+[...open.children].map(el=>el.title).join(' · '));
    }
    return {update};
  }
  root.OfficeJarvisStats=Object.freeze({create});
})(window);
