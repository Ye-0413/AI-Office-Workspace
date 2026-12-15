'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const script=fs.readFileSync(require.resolve('../renderer/jarvis-stats.js'),'utf8');
const start=Date.parse('2026-12-10T00:00:11Z');
const report=(...windows)=>({available:true,observedAt:start,windows});
const week={slot:'secondary',windowMinutes:10080,usedPercent:75};
const short={slot:'primary',windowMinutes:300,usedPercent:10};

// Exercise the full footer and detail renderer with no timers or network.
function fixture(){
  class Element {
    constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent='';}
    get firstElementChild(){return this.children[0];}
    get lastElementChild(){return this.children.at(-1);}
    append(...nodes){this.children.push(...nodes);}
    replaceChildren(fragment){this.children=fragment.children;}
    querySelector(tag){return this.children.find(child=>child.tag===tag);}
    getAttribute(key){return this[key];}
    setAttribute(key,value){this[key]=value;}
    addEventListener(event,action){this[event]=action;}
  }
  const cells={},queries=[];
  const get=id=>cells[id]??=new Element(id);
  const document={getElementById:get,createElement:tag=>new Element(tag),createDocumentFragment:()=>new Element('fragment')};
  const window={OfficeHomeCodexQuota:require('../renderer/home-codex-quota.js'),OfficeHomeTokenUsage:require('../renderer/home-token-usage.js')};
  vm.runInNewContext(script,{document,window});
  get('j-report').append(new Element('[data-close-dialog]'));
  for(const [group,ids] of [['usage',['active','today','week']],['quotas',['codex','antigravity','cursor']]]){
    for(const id of ids){
      const cell=get('j-'+id);
      cell.append(new Element('span'),new Element('b'));
      if(group==='quotas')cell.append(new Element('.j-gauge'),new Element('.j-gauge.j-inner'));
      get('j-'+group).append(cell);
    }
  }
  const stats=window.OfficeJarvisStats.create({open:get('j-quotas'),bridge:{refreshQuota(id){queries.push(id);return {ok:true};}}});
  return {get,queries,update:stats.update,read(id){
    const cell=get('j-'+id);
    return [cell.querySelector('b').textContent,cell.querySelector('small').textContent,cell.dataset.position];
  }};
}

test('Jarvis rotates each measured pool on the snapshot clock without changing the source or fetching quota',async()=>{
  const h=fixture();
  const codexQuota=report(week,short);
  const antigravity=report({...short,label:'Gemini 3.1 Pro'},{...short,label:'Claude / GPT',usedPercent:55},{...week,label:'Gemini 3.1 Pro'});
  const cursor=report({label:'Total',usedPercent:80});
  const update=(ms,lang='en')=>h.update({now:start+ms,codexQuota,providerQuotas:{antigravity,cursor}},lang);
  update(0);
  assert.deepEqual(h.read('codex'),['90%','5h','1/2']);
  assert.deepEqual(h.read('antigravity'),['90%','5h · Gemini 3.1 Pro','1/3']);
  assert.equal(codexQuota.windows[0],week);
  const section=h.get('j-report-data').children[1],rows=section.children[1].children;
  assert.equal(rows.length,3);
  update(14999);
  assert.deepEqual(h.read('codex'),['90%','5h','1/2']);
  update(15000);
  assert.deepEqual(h.read('codex'),['25%','7d','2/2']);
  assert.deepEqual(h.read('antigravity'),['45%','5h · Claude / GPT','2/3']);
  assert.match(h.get('j-quotas')['aria-label'],/Claude \/ GPT · Remaining 45%/);
  assert.equal(section.children[1].children,rows,'only the footer changes on a rotation');
  update(30500,'zh');
  assert.deepEqual(h.read('codex'),['90%','5时','1/2']);
  assert.deepEqual(h.read('antigravity'),['25%','7天 · Gemini 3.1 Pro','3/3']);
  assert.deepEqual(h.read('cursor'),['20%','剩余','']);
  update(45000);
  assert.deepEqual(h.read('antigravity'),['90%','5h · Gemini 3.1 Pro','1/3']);
  assert.deepEqual(h.queries,[]);
  await section.firstElementChild.lastElementChild.click();
  assert.deepEqual(h.queries,['antigravity']);
});

test('live percentage changes keep their phase, quiet mode pins the first window and restarts cleanly',()=>{
  const h=fixture();
  const update=(ms,quiet=false)=>h.update({now:start+ms,codexQuota:report(short,{...week,usedPercent:ms/1000})},'en',quiet);
  update(0);update(13000);update(17000);
  assert.deepEqual(h.read('codex'),['83%','7d','2/2']);
  update(19000,true);update(46000,true);
  assert.deepEqual(h.read('codex'),['90%','5h','1/2']);
  update(50000);
  assert.deepEqual(h.read('codex'),['90%','5h','1/2']);
  update(65000);
  assert.deepEqual(h.read('codex'),['35%','7d','2/2']);
  update(0);
  assert.deepEqual(h.read('codex'),['90%','5h','1/2']);
});

test('unknown periods, stale observations and changes to the measured pool set remain distinguishable',()=>{
  const h=fixture();
  const codexQuota={...report({...short,windowMinutes:null},{...week,windowMinutes:null},{usedPercent:101}),stale:true};
  h.update({codexQuota},'en');
  assert.deepEqual(h.read('codex'),['90% *','Primary','1/2']);
  h.update({now:start,codexQuota},'en');
  h.update({now:start+15000,codexQuota},'en');
  assert.deepEqual(h.read('codex'),['25% *','Secondary','2/2']);
  h.update({now:start+16000,codexQuota:report(short,week)},'en');
  assert.deepEqual(h.read('codex'),['90%','5h','1/2']);
  h.update({now:start+32000,codexQuota:{...codexQuota,available:false}},'en');
  assert.deepEqual(h.read('codex'),['—','Codex','']);
  assert.equal(h.get('j-codex').dataset.stale,'false');
});

test('arcs reflect remaining windows, including a real zero and an unavailable report',()=>{
  const h=fixture(), cell=h.get('j-codex');
  const outer=cell.querySelector('.j-gauge'),inner=cell.querySelector('.j-gauge.j-inner');
  const codexQuota=report({usedPercent:100,windowMinutes:300},week);
  h.update({now:start,codexQuota},'zh');
  assert.equal(cell.dataset.available,'true');
  assert.equal(cell.dataset.multiple,'true');
  assert.equal(outer.opacity,'0');
  assert.equal(inner['stroke-dasharray'],'25 100');
  h.update({now:start+15001,codexQuota},'zh');
  assert.equal(outer['stroke-dasharray'],'25 100');
  assert.equal(outer.opacity,'1');
  assert.equal(inner.opacity,'0');
  h.update({now:start+17000},'zh');
  assert.equal(cell.dataset.available,'false');
  assert.equal(cell.dataset.multiple,'false');
  assert.equal(outer.opacity,'0');
  assert.equal(inner.opacity,'0');
});
