/* Profile goals and local cosmetic shop. Existing avatars and noteskins stay available. */
(function(root){
  'use strict';
  const make=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
  const fmt=value=>Number(value).toLocaleString('pt-BR'),score=value=>String(value).padStart(7,'0');
  const dialog=document.createElement('dialog');dialog.id='game-shop';dialog.setAttribute('aria-labelledby','shop-title');
  dialog.innerHTML='<header><div><span>PIUWEB · COSMÉTICOS LOCAIS</span><h2 id="shop-title">GAME SHOP</h2></div><form method="dialog"><button aria-label="Fechar Game Shop">×</button></form></header><p id="shop-balance" role="status"></p><p class="feature-muted">Ganhe 20 moedas por Stage Pass em velocidade normal, mais 5 com score a partir de 950.000. AUTOPLAY, HJ, treino e partidas abandonadas não rendem moedas.</p><div class="shop-items"></div><p id="shop-message" role="status"></p><p class="feature-muted">As compras usam apenas moedas do jogo. Saldo, itens e metas ficam neste navegador e pertencem ao perfil selecionado.</p>';
  document.body.append(dialog);
  let busy=false,returnFocus=null;
  function apply(){
    let state=null;try{if(PiuProfiles.hasProgression())state=PiuShop.read();}catch{}
    const frame=PiuShop.catalog.find(item=>item.id===state?.equipped.frame),theme=PiuShop.catalog.find(item=>item.id===state?.equipped.theme);
    document.body.dataset.shopFrame=frame?.id||'';document.body.dataset.shopTheme=theme?.id||'';
    document.body.style.setProperty('--shop-frame',frame?.color||'transparent');document.body.style.setProperty('--shop-accent',theme?.color||'#a4ff42');
  }
  async function transact(action){
    if(busy)return;busy=true;renderShop();
    try{await action();document.getElementById('shop-message').textContent='Pronto! Item atualizado no seu perfil.';apply();root.PiuPlayerPanels?.profile();}
    catch(error){document.getElementById('shop-message').textContent=error.message;}
    finally{busy=false;renderShop();}
  }
  function renderShop(){
    const grid=dialog.querySelector('.shop-items');grid.replaceChildren();
    if(!PiuProfiles.hasProgression()){dialog.close();return;}
    let state;try{state=PiuShop.read();}catch(error){document.getElementById('shop-message').textContent=error.message;return;}
    document.getElementById('shop-balance').textContent=fmt(state.balance)+' MOEDAS · '+PiuProfiles.current().name;
    for(const item of PiuShop.catalog){
      const owned=state.owned.includes(item.id),equipped=state.equipped[item.kind]===item.id;
      const card=make('article','shop-item');card.dataset.item=item.id;
      const preview=make('div','shop-preview '+item.kind);preview.style.setProperty('--preview-color',item.color);preview.setAttribute('aria-hidden','true');
      const image=document.createElement('img');image.src=PiuProfiles.current().avatar;image.alt='';preview.append(image);
      card.append(preview,make('h3','',item.name),make('p','',item.description),make('strong','',owned?'Adquirido':fmt(item.price)+' moedas'));
      const button=make('button','',equipped?'Equipado':owned?'Equipar':'Comprar');button.type='button';button.disabled=busy||equipped||!owned&&state.balance<item.price;
      button.onclick=()=>transact(()=>owned?PiuShop.equip(item.kind,item.id):PiuShop.buy(item.id));card.append(button);grid.append(card);
    }
    const reset=make('button','shop-reset','Restaurar visual padrão');reset.type='button';reset.disabled=busy;reset.onclick=()=>transact(async()=>{await PiuShop.equip('frame',null);await PiuShop.equip('theme',null);});grid.append(reset);
  }
  function shopCard(){
    const card=make('section','pp-section feature-card');card.setAttribute('aria-label','Game Shop');
    let balance=0;try{balance=PiuShop.read().balance;}catch(error){card.append(make('p','pp-error',error.message));}
    card.append(make('h3','','Game Shop'),make('p','',fmt(balance)+' moedas · Molduras e temas para seu perfil.'));
    const button=make('button','feature-action','Abrir Game Shop');button.type='button';button.id='open-game-shop';button.onclick=()=>{if(!PiuProfiles.hasProgression())return;returnFocus=button;document.getElementById('shop-message').textContent='';renderShop();if(!dialog.open)dialog.showModal();};card.append(button);return card;
  }
  function goalsCard(records){
    const card=make('section','pp-section feature-card');card.id='pumbility-goals';card.setAttribute('aria-label','Metas de Pumbility');card.append(make('h3','','Metas de Pumbility'));
    try{
      const active=PiuGoals.active(records);
      if(active){
        const box=make('article','goal-active');box.dataset.complete=String(active.completed);
        box.append(make('strong','',active.completed?'META CONCLUÍDA!':'SUA META'),make('h4','',active.title),make('p','',active.type.replace('pump-','').toUpperCase()+' '+active.level+' · '+score(active.currentScore)+' / '+score(active.targetScore)));
        const progress=document.createElement('progress');progress.max=1;progress.value=active.progress;progress.setAttribute('aria-label','Progresso da meta');box.append(progress);
        const clear=make('button','feature-action','Remover meta');clear.type='button';clear.onclick=()=>{PiuGoals.clear();root.PiuPlayerPanels.profile();};box.append(clear);card.append(box);
      }
      const goals=PiuGoals.suggestions(records).slice(0,6);
      card.append(make('p','feature-muted','Sugestões a partir dos seus recordes. O ganho considera a substituição de charts no Top 50 e o arredondamento do cálculo atual.'));
      for(const goal of goals){
        const row=make('article','goal-row');row.dataset.key=goal.key;
        row.append(make('h4','',goal.record.title),make('p','',goal.record.type.replace('pump-','').toUpperCase()+' '+goal.record.level+' · Atual '+score(goal.record.score)),make('strong','',goal.grade+' · Meta '+score(goal.targetScore)+' · +'+fmt(goal.gain)+' pts estimados'));
        const button=make('button','feature-action',active?.key===goal.key?'Meta selecionada':'Definir meta');button.type='button';button.disabled=active?.key===goal.key;button.onclick=()=>{try{PiuGoals.choose(goal.key);root.PiuPlayerPanels.profile();}catch(error){showNotification(error.message,'error');}};row.append(button);card.append(row);
      }
      if(!goals.length)card.append(make('p','','Conclua charts Single ou Double em velocidade normal para receber sugestões. Charts com score máximo ou sem ganho possível não geram novas metas.'));
    }catch(error){card.append(make('p','pp-error',error.message));}
    return card;
  }
  function showReward(result){
    let badge=document.getElementById('resultCoins');if(!badge){badge=make('p','result-coins');badge.id='resultCoins';document.querySelector('#performance .result-controls').prepend(badge);}
    badge.hidden=!(result.coins>0);badge.textContent=result.coins>0?'+'+result.coins+' MOEDAS · GAME SHOP':'';apply();
  }
  dialog.addEventListener('close',()=>{const target=returnFocus?.isConnected?returnFocus:document.getElementById('open-game-shop');target?.focus();});
  root.addEventListener('piu-profile-changed',()=>{if(dialog.open)dialog.close();apply();});
  root.addEventListener('piu-shop-changed',apply);root.addEventListener('storage',apply);
  root.PiuFeaturePanels={goalsCard,shopCard,apply,showReward};apply();
})(globalThis);
