/* The two-second main-process sample is the only source of system values.
   Keep missing readings distinct from an idle device reporting zero. */
(function(root){
  'use strict';
  function rate(value){
    if(!Number.isFinite(value)||value<0)return ['—',''];
    const units=['B/s','KB/s','MB/s','GB/s','TB/s'];
    let i=0;
    while(value>=999.5&&i<units.length-1){value/=1000;i++;}
    const digits=i===0||value>=99.95?0:value>=9.995?1:2;
    return [value.toFixed(digits),units[i]];
  }
  function set(node,text){if(node.textContent!==text)node.textContent=text;}
  function update(sample,now,lang){
    const fresh=sample&&sample.observedAt<=now&&now-sample.observedAt<6500;
    for(const metric of ['cpu','gpu','memory','read','write']){
      const row=document.getElementById('j-'+metric);
      const value=fresh?sample[metric]:null;
      if(metric==='cpu'||metric==='gpu'||metric==='memory'){
        const n=Number.isFinite(value)&&value>=0&&value<=100?Math.round(value):null;
        const [key,,label]=row.children;
        if(metric==='memory')set(key,lang==='en'?'MEM':'内存');
        set(label,n===null?'—':n+'%');
        const cells=n?Math.max(1,Math.round(n*12/100)):0;
        const fill=(cells*100/12)+'%';
        if(row.style.getPropertyValue('--fill')!==fill)row.style.setProperty('--fill',fill);
        const level=n===null?'unknown':n>=95?'critical':n>=85?'high':'normal';
        if(row.dataset.level!==level)row.dataset.level=level;
      }else{
        const [,key,label,unit]=row.children;
        const [speed,suffix]=rate(value);
        set(key,metric==='read'?(lang==='en'?'READ':'读取'):(lang==='en'?'WRITE':'写入'));
        set(label,speed);
        set(unit,suffix);
      }
    }
  }
  const api=Object.freeze({rate,update});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.OfficeJarvisSystem=api;
})(globalThis);
