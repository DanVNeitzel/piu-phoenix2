/* READY profile chooser. Uses the same identity throughout selection and results. */
(function(root){
  'use strict';
  const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
  const dialog=make('dialog');dialog.id='local-profile-dialog';dialog.setAttribute('aria-labelledby','local-profile-heading');
  dialog.innerHTML='<header><h2 id="local-profile-heading">Escolha seu jogador</h2><button type="button" id="profile-picker-close" aria-label="Fechar">×</button></header><p>Perfis salvos somente neste navegador, sem senha.</p><div id="local-profile-list"></div><form id="local-profile-form"><h3>Criar perfil local</h3><label>Nome do jogador<input id="local-profile-name" name="name" required maxlength="24" autocomplete="off" placeholder="Seu nome"></label><fieldset><legend>Escolha seu avatar</legend><div id="local-profile-avatars"></div></fieldset><label class="profile-copy"><input type="checkbox" id="local-profile-copy"> Copiar recordes, histórico e contador do jogador original (PIUWeb)</label><button type="submit">Criar e selecionar perfil</button></form><p id="local-profile-error" role="alert"></p>';
  document.body.append(dialog);
  let selectedAvatar=PiuProfiles.avatars[0];
  const grid=dialog.querySelector('#local-profile-avatars');
  for(const [i,path] of PiuProfiles.avatars.entries()){
    const label=make('label'),input=make('input'),image=make('img');
    input.type='radio';input.name='profile-avatar';input.value=path;input.checked=i===0;input.setAttribute('aria-label','Avatar '+(i+1));
    input.onchange=()=>selectedAvatar=path;
    image.src=path;image.alt='';image.loading='lazy';label.append(input,image);grid.append(label);
  }
  const ready=make('button');ready.id='ready-local-profile';ready.type='button';ready.onclick=()=>open();
  document.querySelector('#arcade-title .startGameTitle').append(ready);
  function identity(){
    const player=PiuProfiles.current();
    for(const id of ['nameUserGame','nameUserLogin','nameUser']){const el=document.getElementById(id);if(el)el.textContent=player.name;}
    for(const id of ['profileUserGame','arcade-entry-avatar']){const el=document.getElementById(id);if(el)el.src=player.avatar;}
    ready.replaceChildren();const img=make('img');img.src=player.avatar;img.alt='';
    const text=make('span');text.append(make('strong',player.name),make('small','Selecionar ou criar perfil'));ready.append(img,text);
  }
  function render(){
    const holder=dialog.querySelector('#local-profile-list');holder.replaceChildren();
    for(const player of [{id:'guest',name:'PIUWeb · jogador original',avatar:'assets/img/avatar/default.png'},...PiuProfiles.list()]){
      const button=make('button');button.type='button';button.setAttribute('aria-pressed',String(player.id===PiuProfiles.current().id));
      const image=make('img');image.src=player.avatar;image.alt='';button.append(image,make('span',player.name));
      button.onclick=()=>{try{PiuProfiles.select(player.id);dialog.close();}catch(error){errorText(error);}};holder.append(button);
    }
    dialog.querySelector('#local-profile-copy').checked=PiuProfiles.list().length===0;
  }
  function errorText(error){dialog.querySelector('#local-profile-error').textContent=error.message;}
  function open(){try{render();dialog.querySelector('#local-profile-error').textContent='';dialog.showModal();}catch(error){root.showNotification?.(error.message,'error');}}
  dialog.querySelector('#profile-picker-close').onclick=()=>dialog.close();
  dialog.querySelector('form').onsubmit=event=>{
    event.preventDefault();
    try{
      PiuProfiles.create(dialog.querySelector('#local-profile-name').value,selectedAvatar,dialog.querySelector('#local-profile-copy').checked);
      PiuTitles.notify(PiuTitles.recalculate());dialog.querySelector('#local-profile-name').value='';dialog.close();
    }catch(error){errorText(error);}
  };
  root.addEventListener('piu-profile-changed',()=>{identity();root.getInfoPlayer?.();});
  identity();root.PiuProfilePicker={open,identity};
})(globalThis);
