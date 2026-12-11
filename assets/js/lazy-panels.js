/* Load optional panels once, preserving Bootstrap's first-open behavior. */
(function(root){
  'use strict';
  const address=new URL(document.currentScript.src),base=new URL('../../',address),version=address.searchParams.get('v');
  const groups={settings:{css:['assets/app-settings.css'],js:['assets/js/audio-calibration.js','assets/js/app-settings.js','assets/js/performance-test.js','assets/js/local-backup.js','assets/js/offline-downloads-ui.js']},
    players:{css:['assets/player-panels.css'],js:['assets/js/player-panels.js']}};
  const resources=new Map(),loaded=new Set();let revision=0,notice;
  function resource(path,css){
    if(resources.has(path))return resources.get(path);
    const pending=new Promise((resolve,reject)=>{
      const node=document.createElement(css?'link':'script'),url=new URL(path,base);url.searchParams.set('v',version);
      if(css){node.rel='stylesheet';node.href=url.href;}else{node.src=url.href;node.async=false;}
      node.onload=resolve;node.onerror=()=>{node.remove();resources.delete(path);reject(new Error('Não foi possível carregar o painel.'));};document.head.append(node);
    });resources.set(path,pending);return pending;
  }
  async function load(name){
    if(loaded.has(name))return;
    const group=groups[name];await Promise.all(group.css.map(path=>resource(path,true)));
    for(const path of group.js)await resource(path,false);
    loaded.add(name);
  }
  document.addEventListener('show.bs.modal',event=>{
    const name={settingsMenu:'settings',keyMapMenu:'settings',historyModal:'players',playerDetailsWindow:'players'}[event.target.id];
    if(!name||loaded.has(name))return;
    event.preventDefault();event.stopImmediatePropagation();
    const current=++revision,modal=event.target,trigger=event.relatedTarget;
    if(!notice){notice=document.createElement('aside');notice.setAttribute('role','status');notice.style.cssText='position:fixed;bottom:16px;right:16px;z-index:99999;padding:12px;background:#10251b;color:#efffdc;border:1px solid #a2d85a;border-radius:6px';document.body.append(notice);}
    notice.hidden=false;notice.textContent='Carregando painel…';
    const resume=async()=>{
      try{await load(name);if(current!==revision)return;notice.hidden=true;bootstrap.Modal.getOrCreateInstance(modal).show(trigger);}
      catch(_){if(current!==revision)return;notice.textContent='Não foi possível carregar o painel. ';const retry=document.createElement('button');retry.textContent='Tentar novamente';retry.onclick=resume;notice.append(retry);retry.focus();}
    };void resume();
  },true);
  root.PiuLazyPanels={load};
})(globalThis);
