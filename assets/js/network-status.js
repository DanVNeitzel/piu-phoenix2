/* Connection notices never reload the page or stop a loaded song. */
(function(root){
  'use strict';
  let state=navigator.onLine===false?'offline':'online',host,message,probe=null,revision=0,hideTimer;
  const offlineText='Sem internet. Alguns recursos estão indisponíveis.';
  function render(){
    if(!host)return;
    host.hidden=state==='online';
    message.textContent=state==='offline'?offlineText:state==='uncertain'
      ?'Não foi possível verificar a conexão. Tente novamente.'
      :'Conexão restabelecida.';
    host.querySelector('button').hidden=state==='recovered';
  }
  function setState(next){
    if(state===next)return;
    clearTimeout(hideTimer);state=next;render();
    root.dispatchEvent(new CustomEvent('piu:networkchange',{detail:{state}}));
    if(next==='recovered')hideTimer=setTimeout(()=>setState('online'),4000);
  }
  async function check(){
    if(navigator.onLine===false){setState('offline');return false;}
    if(probe)return probe;
    const current=revision,controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),7000);
    probe=(async()=>{
      try{
        const url=new URL('changelog.json',location.href);url.searchParams.set('network-check',Date.now());
        const response=await fetch(url,{cache:'no-store',signal:controller.signal});
        if(!response.ok)throw new Error('HTTP '+response.status);
        if(current===revision)setState(state==='online'?'online':'recovered');
        return true;
      }catch(_){
        if(current===revision)setState(navigator.onLine===false?'offline':'uncertain');
        return false;
      }finally{
        clearTimeout(timeout);probe=null;
        if(current!==revision&&navigator.onLine!==false)queueMicrotask(check);
      }
    })();
    return probe;
  }
  function reportFailure(error){
    // HTTP, parsing and CORS failures do not prove that the device is offline.
    if(navigator.onLine===false)setState('offline');
    else if(error?.name==='TypeError'||error?.name==='AbortError')void check();
  }
  root.PiuNetwork={check,reportFailure,isOffline:()=>navigator.onLine===false||state==='offline',offlineText};
  root.addEventListener('offline',()=>{revision++;setState('offline');});
  root.addEventListener('online',()=>{revision++;void check();});
  root.addEventListener('keydown',event=>{
    if((!host?.contains(event.target)&&!event.target.closest?.('[data-network-retry]'))||event.key==='Tab')return;
    event.stopImmediatePropagation();
    if(['Enter',' '].includes(event.key)){
      event.preventDefault();if(!event.repeat)event.target.closest('button')?.click();
    }
  },true);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state!=='online')void check();});
  function mount(){
    host=document.createElement('aside');host.id='network-status';host.hidden=true;
    host.setAttribute('role','status');host.setAttribute('aria-live','polite');host.setAttribute('aria-atomic','true');
    message=document.createElement('span');const retry=document.createElement('button');
    retry.type='button';retry.textContent='Verificar conexão';
    retry.onclick=async()=>{retry.disabled=true;await check();retry.disabled=false;};
    host.append(message,retry);document.body.append(host);render();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(globalThis);
