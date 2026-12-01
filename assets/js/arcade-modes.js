/* The full catalog is unlocked for the current browser tab. */
(function(root){
  'use strict';
  const storageKey = 'piu_full_mode';
  const sequence = 'zqsecesqz';
  const dialog = document.getElementById('full-mode-dialog');
  const progress = document.getElementById('full-mode-progress');
  const titleButton = document.getElementById('title-full-mode');
  let full = false;
  try { full = sessionStorage.getItem(storageKey) === 'true'; } catch (_) {}
  let position = 0, lastInput = 0;

  function renderMode(){
    document.body.dataset.playMode = full ? 'full' : 'basic';
    titleButton.textContent = full ? 'FULL MODE DESBLOQUEADO' : 'DESBLOQUEAR FULL MODE';
    titleButton.disabled = full;
  }
  function renderProgress(){
    dialog.querySelectorAll('#full-mode-sequence li').forEach((step,index)=>{
      step.classList.toggle('is-complete',index < position);
      step.classList.toggle('is-next',index === position);
    });
    progress.textContent = position + ' de ' + sequence.length + ' passos';
  }
  function open(){
    if (full || dialog.open) return;
    position = 0;
    renderProgress();
    dialog.showModal();
  }
  function unlock(){
    full = true;
    try { sessionStorage.setItem(storageKey,'true'); } catch (_) {}
    if (dialog.open) dialog.close();
    renderMode();
    document.dispatchEvent(new Event('piu:playmodechange'));
    if (song && Number.isInteger(songIndex) && !blockSelectSong.classList.contains('hide')) {
      changeOnlineSong(songIndex,chart_level);
    }
    const message = document.getElementById('full-mode-notice');
    message.hidden = false;
    setTimeout(()=>{message.hidden = true;},2400);
  }
  function startBasic(){
    const changed=full;
    full=false;position=0;lastInput=0;
    try{sessionStorage.removeItem(storageKey);}catch(_){}
    if(dialog.open)dialog.close();
    document.getElementById('full-mode-notice').hidden=true;
    renderMode();
    if(!changed)return;
    document.dispatchEvent(new Event('piu:playmodechange'));
    if(songsJson){
      const initial=PiuLibrary.initialStage(songsJson,'phoenix2');
      selectionReady=change_stage(initial);
    }
  }
  function startFull(){
    const changed=!full;
    full=true;position=0;lastInput=0;
    try{sessionStorage.setItem(storageKey,'true');}catch(_){}
    if(dialog.open)dialog.close();
    document.getElementById('full-mode-notice').hidden=true;
    renderMode();
    if(!changed)return;
    document.dispatchEvent(new Event('piu:playmodechange'));
    if(song&&Number.isInteger(songIndex)&&!blockSelectSong.classList.contains('hide')){
      selectionReady=changeOnlineSong(songIndex,chart_level);
    }
  }
  function startForProfile(){
    if(root.PiuProfiles.hasProgression())startFull();else startBasic();
  }
  function input(key){
    if (full) return false;
    const now = performance.now();
    if (!dialog.open && now-lastInput > 1800) position = 0;
    lastInput = now;
    const matched = key === sequence[position];
    position = matched ? position+1 : key === sequence[0] ? 1 : 0;
    if (position === sequence.length) unlock();
    else if(dialog.open) renderProgress();
    return matched;
  }
  titleButton.addEventListener('click',open);
  dialog.addEventListener('click',event=>{
    const key=event.target.closest('[data-step]')?.dataset.step;
    if(key)input(key);
  });
  dialog.addEventListener('close',()=>{position=0;});
  window.addEventListener('blur',()=>{if(!dialog.open)position=0;});
  window.addEventListener('keydown',event=>{
    if(full || event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.isComposing ||
       event.target.closest('input,select,textarea,[contenteditable]')) return;
    const songs = document.body.classList.contains('desktop-song-select');
    const opening = document.body.classList.contains('arcade-opening-active') &&
      !document.body.classList.contains('arcade-opening-entering');
    if (!dialog.open && ((!songs && !opening) || document.querySelector('.modal.show,dialog[open]'))) {
      position=0;
      return;
    }
    const oldPosition = position;
    const key = event.key.toLowerCase();
    const matched = input(key);
    // Keep the first Z available for ordinary song navigation.
    if ((dialog.open && 'zqsec'.includes(key)) || (matched && (!songs || oldPosition > 0))) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },true);
  renderMode();
  root.PiuModes = {
    isBasic:()=>!full,
    startBasic,
    startForProfile,
    open,
    difficulty:index=>document.querySelector(`#level .listStep[data-idx="${index}"]`)?.dataset.basicDifficulty,
    charts:items=>full ? items : items.filter(({level})=>level.STEPSTYPE === 'pump-single' && !level.COOP).slice(0,3)
  };
})(globalThis);
