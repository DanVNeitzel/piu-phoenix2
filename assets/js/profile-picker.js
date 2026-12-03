/* READY profile selection and creation use separate native dialogs. */
(function(root){
  'use strict';
  const sound=action=>root.PiuCommandAudio?.play(action);
  const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
  const dialog=make('dialog');dialog.id='local-profile-dialog';dialog.className='local-profile-modal';dialog.setAttribute('aria-labelledby','local-profile-heading');
  dialog.innerHTML='<header><h2 id="local-profile-heading">Escolha seu jogador</h2><button type="button" id="profile-picker-close" aria-label="Fechar">×</button></header><p>Selecione o perfil para jogar neste navegador.</p><div id="local-profile-list"></div><footer><button type="button" id="profile-create-open">Criar novo perfil</button></footer><p id="profile-selection-error" role="alert"></p>';
  const creation=make('dialog');creation.id='local-profile-create-dialog';creation.className='local-profile-modal';creation.setAttribute('aria-labelledby','local-profile-create-heading');
  creation.innerHTML='<header><h2 id="local-profile-create-heading">Criar perfil local</h2><button type="button" id="profile-create-close" aria-label="Voltar à seleção de perfis">×</button></header><p>Escolha seu nome e avatar. Os dados ficam salvos neste navegador, sem senha.</p><form id="local-profile-form"><label>Nome do jogador<input id="local-profile-name" name="name" required maxlength="24" autocomplete="off" placeholder="Seu nome"></label><fieldset><legend>Escolha seu avatar</legend><div id="local-profile-avatars"></div></fieldset><label class="profile-copy"><input type="checkbox" id="local-profile-copy"> Copiar recordes, histórico e contador do jogador original (PIUWeb)</label><div class="profile-create-actions"><button type="button" id="profile-create-back">Voltar</button><button type="submit">Criar e selecionar perfil</button></div></form><p id="local-profile-error" role="alert"></p>';
  document.body.append(dialog,creation);
  let selectedAvatar=PiuProfiles.avatars[0],returnToPicker=false;
  const grid=creation.querySelector('#local-profile-avatars');
  grid.after(make('p','Mais avatares de PHOENIX e PHOENIX 2 estão disponíveis na Game Shop.'));
  for(const [i,path] of PiuProfiles.avatars.entries()){
    const label=make('label'),input=make('input'),image=make('img');
    input.type='radio';input.name='profile-avatar';input.value=path;input.defaultChecked=i===0;input.checked=i===0;input.setAttribute('aria-label','Avatar '+(i+1));
    input.onchange=()=>{selectedAvatar=path;sound('move');};
    image.src=path;image.alt='';image.loading='lazy';label.append(input,image);grid.append(label);
  }
  const ready=make('button');ready.id='ready-local-profile';ready.type='button';ready.onclick=()=>open();
  document.querySelector('#arcade-title .startGameTitle').append(ready);
  function identity(){
    const player=PiuProfiles.current();
    for(const id of ['nameUserGame','nameUserLogin','nameUser']){const el=document.getElementById(id);if(el)el.textContent=player.name;}
    for(const id of ['profileUserGame','arcade-entry-avatar']){const el=document.getElementById(id);if(el)el.src=player.avatar;}
    ready.replaceChildren();const img=make('img');img.src=player.avatar;img.alt='';
    const text=make('span');text.append(make('strong',player.name),make('small','Selecionar perfil'));ready.append(img,text);
    root.PiuFeaturePanels?.paint(ready,player);
  }
  function render(){
    const holder=dialog.querySelector('#local-profile-list');holder.replaceChildren();
    const selected=PiuProfiles.current().id;
    for(const player of [PiuProfiles.get('guest'),...PiuProfiles.list()]){
      const button=make('button');button.type='button';button.dataset.profileId=player.id;button.setAttribute('aria-pressed',String(player.id===selected));
      const image=make('img',undefined,'profile-choice-avatar');image.src=player.avatar;image.alt='';
      const info=make('span',undefined,'profile-choice-identity');
      info.append(make('strong',player.name));
      const title=PiuTitles.equipped(player.id);
      if(title)info.append(make('small',title.name,'profile-choice-title'));
      if(player.id==='guest')info.append(make('small','Jogador original','profile-choice-origin'));
      const rating=make('span',undefined,'profile-choice-rating');
      if(PiuProfiles.hasProgression(player.id))try{
        const {total}=LocalRecords.ability(LocalRecords.read(player.id)),badge=LocalRecords.abilityRank(total);
        if(badge){const icon=make('img',undefined,'profile-choice-badge');icon.src=badge.icon;icon.alt=badge.label;rating.append(icon);}
        const points=make('span');points.append(make('small','PUMBILITY'),make('b',total.toLocaleString((window.PiuI18n?.language || 'pt-BR'))+' pts'),make('small',badge?.label||'Sem faixa'));rating.append(points);
      }catch(_){rating.append(make('small','Pumbility indisponível'));}
      button.append(image,info);
      root.PiuFeaturePanels?.paint(button,player);
      if(PiuProfiles.hasProgression(player.id))button.append(rating);
      button.onclick=()=>{try{PiuProfiles.select(player.id);root.PiuModes.startForProfile();sound('select');dialog.close();}catch(error){dialog.querySelector('#profile-selection-error').textContent=error.message;}};
      holder.append(button);
    }
  }
  function open(){try{render();dialog.querySelector('#profile-selection-error').textContent='';dialog.showModal();sound('open');}catch(error){root.showNotification?.(error.message,'error');}}
  function openCreate(){
    dialog.close();creation.querySelector('form').reset();selectedAvatar=PiuProfiles.avatars[0];
    creation.querySelector('#local-profile-error').textContent='';returnToPicker=true;creation.showModal();sound('open');creation.querySelector('#local-profile-name').focus();
  }
  dialog.querySelector('#profile-picker-close').onclick=()=>{sound('close');dialog.close();};
  dialog.addEventListener('cancel',()=>sound('close'));
  dialog.querySelector('#profile-create-open').onclick=openCreate;
  for(const id of ['profile-create-close','profile-create-back'])creation.querySelector('#'+id).onclick=()=>creation.close();
  creation.addEventListener('close',()=>{if(returnToPicker){returnToPicker=false;open();}});
  creation.querySelector('form').onsubmit=event=>{
    event.preventDefault();
    try{
      PiuProfiles.create(creation.querySelector('#local-profile-name').value,selectedAvatar,creation.querySelector('#local-profile-copy').checked);
      root.PiuModes.startForProfile();sound('select');
      PiuTitles.notify(PiuTitles.recalculate());returnToPicker=false;creation.close();
    }catch(error){creation.querySelector('#local-profile-error').textContent=error.message;}
  };
  root.addEventListener('piu-profile-changed',()=>{identity();root.getInfoPlayer?.();});
  root.addEventListener('piu-shop-changed',identity);
  identity();root.PiuProfilePicker={open,identity};
})(globalThis);
