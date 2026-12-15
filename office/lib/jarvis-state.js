/* Project observed facts into a particle form. The session store owns time,
   completion and loss of signal. Animation never feeds back into those facts. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./scene-model.js'));
  else root.OfficeJarvisState = factory(root.OfficeScene);
})(typeof globalThis === 'object' ? globalThis : this, function (Scene) {
  'use strict';

  // Speed scales the motion clock only. Tasks can share a silhouette without
  // sharing a label, especially user input vs. an outstanding tool call.
  function form(kind, zh, en, tint, speed, priority = 50) {
    return { kind, zh, en, tint, speed, priority };
  }
  const forms = {
    planning: form('think', '思考中', 'Thinking', 'ice', .86),
    designing: form('think', '设计中', 'Designing', 'violet', .94),
    coding: form('code', '写代码', 'Coding', 'mint', 1.08),
    reading: form('read', '阅读中', 'Reading', 'ice', .72),
    searching: form('search', '检索中', 'Searching', 'violet', 1.16),
    running: form('run', '运行工具', 'Running tool', 'ice', 1.1),
    testing: form('test', '测试中', 'Testing', 'violet', 1.24),
    building: form('build', '构建中', 'Building', 'mint', 1),
    'waiting-tool': form('run', '等工具返回', 'Awaiting tool', 'ice', .5),
    'waiting-user': form('wait', '等你回复', 'Waiting for you', 'amber', .44, 90),
    approval: form('wait', '等待审批', 'Needs approval', 'amber', .44, 90),
    error: form('error', '遇到问题', 'Error', 'coral', .38, 100),
    stale: form('stale', '信号中断', 'Signal lost', 'dim', 0, 30),
    idle: form('idle', '待机', 'Idle', 'dim', .28, 10),
    unknown: form('idle', '观察中', 'Observing', 'dim', .18, 10)
  };

  function currentForm(session) {
    if (session.disconnected || session.status === 'stale') return forms.stale;
    if (session.activity === 'error') return forms.error;
    if (Scene.needsAttention(session) || session.status === 'waiting' && session.activity !== 'waiting-tool') {
      return /permissionrequest|approval/i.test(session.evidence?.rawEvent || '') ? forms.approval : forms['waiting-user'];
    }
    if (!session.activity && session.status === 'idle') return forms.idle;
    return Object.hasOwn(forms, session.activity) ? forms[session.activity] : forms.unknown;
  }

  function describe(session, language = 'zh') {
    if (!session || typeof session.id !== 'string' || !session.id || Scene.isClosed(session)) return null;
    const { kind, zh, en, tint, speed, priority } = currentForm(session);
    const name = Scene.providerName(session.provider);
    return {
      id: session.id,
      parentId: typeof session.parentId === 'string' && session.parentId || null,
      kind, label: language === 'en' ? en : zh, priority, tint,
      provider: typeof name === 'string' ? name.replace(/ \(experimental\)$/, '') : 'Agent',
      speed
    };
  }

  function visible(sessions, language = 'zh') {
    const result = [];
    if (!Array.isArray(sessions)) return result;
    for (const session of sessions) {
      const state = describe(session, language);
      if (state) result.push(state);
    }
    return result;
  }

  // Selected phrases from the user's bilingual spinner list. These are
  // decoration after the observed action, never a replacement for evidence.
  const phrases = {
    coding: [['精雕细琢中','Crafting'],['敲敲打打中','Tinkering'],['锻造中','Forging'],['量体裁衣中','Tailoring']],
    designing: [['构建蓝图中','Architecting'],['构思中','Ideating'],['打草稿中','Sketching'],['编舞中','Choreographing']],
    planning: [['酝酿中','Brewing'],['凝神细想中','Contemplating'],['细细琢磨中','Mulling'],['大胆假设中','Hypothesizing'],['畅想中','Envisioning']],
    searching: [['抽丝剥茧中','Unravelling'],['破解谜题中','Puzzling'],['洞穴探险中','Spelunking']],
    reading: [['细读中','Perusing'],['渗透吸收中','Osmosing'],['破译中','Deciphering']],
    testing: [['试图证伪中','Falsifying'],['验证结果中','Verifying'],['检查状态中','Checking']],
    running: [['运算中','Computing'],['律动中','Grooving'],['绕轨道中','Orbiting'],['咀嚼数据中','Crunching']],
    building: [['凝聚中','Coalescing'],['结晶中','Crystallizing'],['成形中','Forming'],['统筹编排中','Orchestrating']]
  };
  function phrase(activity, index, language) {
    const list=Object.hasOwn(phrases,activity)&&phrases[activity];
    return list&&Number.isFinite(index)?list[Math.abs(Math.floor(index))%list.length][language==='en'?1:0]:'';
  }
  function paletteFor(preference, phase) {
    if(['ice','ember','ink'].includes(preference))return preference;
    if(phase==='morning'||phase==='afternoon')return 'ink';
    return phase==='dawn'||phase==='sunset'?'ember':'ice';
  }
  function createIdentities() {
    const ids=new Map(), labels=new Map();
    function update(items) {
      const groups=new Map();
      for(const item of items){
        if(!groups.has(item.provider))groups.set(item.provider,[]);
        groups.get(item.provider).push(item);
      }
      labels.clear();
      for(const [provider,group] of groups) {
        const assigned=new Set(group.map(item=>ids.get(item.id)).filter(v=>v?.provider===provider).map(v=>v.n));
        let next=1;
        for(const item of group) {
          if(ids.get(item.id)?.provider!==provider) {
            while(assigned.has(next))next++;
            ids.set(item.id,{provider,n:next});assigned.add(next++);
          }
          const ordinal=group.length===1?'':String(ids.get(item.id).n).padStart(2,'0');
          labels.set(item.id,{provider,ordinal});
        }
      }
      for(const key of ids.keys())if(!labels.has(key))ids.delete(key);
    }
    return { update, label:id=>labels.get(id) };
  }
  // Follow observed ancestry, including nested helpers. Missing ancestors
  // and cycles stay in the roster without creating fictional main sessions.
  function families(items) {
    const byId=new Map(items.map(s=>[s.id,s]));
    const mains=new Map(items.filter(s=>!s.parentId).map(s=>[s.id,{...s,children:[],alert:null}]));
    const orphaned=[];
    for(const child of items) {
      if(!child.parentId)continue;
      let parent=byId.get(child.parentId);
      const visited=new Set([child.id]);
      while(parent?.parentId&&!visited.has(parent.id)) {
        visited.add(parent.id);
        parent=byId.get(parent.parentId);
      }
      const main=mains.get(parent?.id);
      if(!main){orphaned.push(child);continue;}
      main.children.push(child);
      if(child.priority>main.priority) {
        main.priority=child.priority;
        if(child.priority>=90)main.alert=child;
      }
    }
    return {mains:[...mains.values()],orphaned};
  }
  // A completed turn can remain open in the roster for hours. Retain idle
  // ancestors as anchors only when they have work underneath them. Resolve
  // descendants before pruning so an idle intermediate never breaks a link.
  function projection(sessions, attendance, language) {
    const all=visible(sessions,language);
    const present=new Set(attendance.present.map(item=>item.id));
    const standby=new Set(attendance.standby);
    const participating=new Set(sessions.filter(session=>{
      if (!present.has(session.id) || Scene.isClosed(session)) return false;
      if (session.attention || session.activeTools>0 || Scene.needsAttention(session)) return true;
      if (standby.has(session.id)) return false;
      if (session.status!=='idle' || session.activity && session.activity!=='idle') return true;
      return session.events?.at(-1)?.event==='session-start';
    }).map(s=>s.id));
    const groups=families(all);
    const mains=[];
    let children=groups.orphaned.filter(child=>participating.has(child.id)).length;
    for(const family of groups.mains){
      family.children=family.children.filter(s=>participating.has(s.id));
      if(!participating.has(family.id)&&!family.children.length)continue;
      children+=family.children.length;
      mains.push(family);
    }
    return {mains,children,attention:all.filter(s=>s.priority>=90).length};
  }
  return Object.freeze({ describe, visible, phrase, paletteFor, createIdentities, families, projection });
});
