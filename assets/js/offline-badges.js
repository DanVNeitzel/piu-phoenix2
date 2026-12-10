/* Badges stay available before the optional download manager is opened. */
(function(root){
  'use strict';
  function paint(){
    if(typeof songsJson==='undefined'||!songsJson||!root.PiuOffline)return;
    for(const node of document.querySelectorAll('#online-song .listSong')){
      const stage=songsJson.children[Number(node.dataset.stageIndex??stageIndex)];
      const entry=stage?.children[Number(node.dataset.songIndex??node.dataset.idx)];
      const saved=!!entry&&root.PiuOffline.has(entry,resources);
      node.classList.toggle('is-downloaded',saved);
      let badge=node.querySelector('.offline-song-badge');
      if(saved&&!badge){badge=document.createElement('span');badge.className='offline-song-badge';badge.textContent='OFFLINE';node.append(badge);}
      if(!saved)badge?.remove();
    }
  }
  for(const event of ['piu:stagechange','piu:songchange'])document.addEventListener(event,paint);
  root.addEventListener('piu:downloadschange',paint);void root.PiuOffline.initialized.then(paint);
})(globalThis);
