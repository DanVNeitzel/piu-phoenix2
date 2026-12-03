/* Profile goals and local cosmetic shop. */
(function(root){
  'use strict';
  const make=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
  const fmt=value=>Number(value).toLocaleString((window.PiuI18n?.language || 'pt-BR')),score=value=>String(value).padStart(7,'0');
  const shop=document.createElement('section');shop.id='game-shop';shop.setAttribute('aria-labelledby','shop-title');
  shop.innerHTML='<header><div><span>PIUWEB · COSMÉTICOS LOCAIS</span><h2 id="shop-title">GAME SHOP</h2></div></header><p id="shop-balance" role="status"></p><p class="feature-muted">Ganhe 20 moedas por Stage Pass em velocidade normal, mais 5 com score a partir de 950.000. AUTOPLAY, HJ, treino e partidas abandonadas não rendem moedas.</p><div class="shop-items"></div><p id="shop-message" role="status"></p><p class="feature-muted">As compras usam apenas moedas do jogo. Saldo, itens e metas ficam neste navegador e pertencem ao perfil selecionado.</p>';
  let busy=false;
  const filter=make('select');filter.id='shop-category';filter.setAttribute('aria-label','Categoria da loja');
  for(const [value,label]of [['','Todos os itens'],['avatar','Avatares'],['frame','Molduras'],['card','Cartões de jogador'],['skin','Noteskins'],['theme','Temas']]){const option=make('option','',label);option.value=value;filter.append(option);}
  filter.onchange=()=>renderShop();shop.querySelector('.shop-items').before(filter);
  function paint(node,profile){
    if(!node)return;
    const appearance=PiuShop.sanitizeAppearance(profile?.cosmetics),frame=PiuShop.catalog.find(item=>item.id===appearance.frame);
    node.classList.add('cosmetic-card');node.dataset.cosmeticCard=appearance.card||'';node.dataset.cosmeticMotion=frame?.motion||'';node.dataset.cosmeticFrame=frame?.id||'';
    node.style.setProperty('--cosmetic-color',frame?.color||'transparent');
    for(const image of node.querySelectorAll(':scope>img,#profileUserGame'))image.classList.add('cosmetic-avatar');
    if(node.matches('.matching-player,.result-best-heading,#resultRivalSummary')){
      node.querySelector('.cosmetic-title')?.remove();
      if(profile?.title&&!node.querySelector('#resultRivalTitle')){const title=make('small','cosmetic-title',profile.title);node.querySelector('strong')?.append(title);}
    }
  }
  function apply(){
    let state=null;try{if(PiuProfiles.hasProgression())state=PiuShop.read();}catch{}
    const frame=PiuShop.catalog.find(item=>item.id===state?.equipped.frame),theme=PiuShop.catalog.find(item=>item.id===state?.equipped.theme);
    document.body.dataset.shopFrame=frame?.id||'';document.body.dataset.shopTheme=theme?.id||'';
    document.body.style.setProperty('--shop-frame',frame?.color||'transparent');document.body.style.setProperty('--shop-accent',theme?.color||'#a4ff42');
    const profile=PiuProfiles.current();
    for(const selector of ['#playerLog','.pp-identity','.result-player-heading','#ready-local-profile'])for(const node of document.querySelectorAll(selector))paint(node,profile);
    if(shop.isConnected&&!busy)renderShop();
  }
  async function transact(action){
    if(busy)return;const item=document.activeElement?.closest('[data-item]')?.dataset.item;busy=true;renderShop();
    try{await action();shop.querySelector('#shop-message').textContent='Pronto! Item atualizado no seu perfil.';apply();}
    catch(error){shop.querySelector('#shop-message').textContent=error.message;}
    finally{busy=false;renderShop();if(shop.isConnected&&item)shop.querySelector('[data-item="'+item+'"] button')?.focus();}
  }
  function renderShop(){
    const grid=shop.querySelector('.shop-items');grid.replaceChildren();
    if(!PiuProfiles.hasProgression())return;
    let state;try{state=PiuShop.read();}catch(error){shop.querySelector('#shop-message').textContent=error.message;return;}
    shop.querySelector('#shop-balance').textContent=fmt(state.balance)+' MOEDAS · '+PiuProfiles.current().name;
    for(const item of PiuShop.catalog){
      if(filter.value&&item.kind!==filter.value)continue;
      const owned=state.owned.includes(item.id),equipped=state.equipped[item.kind]===item.id;
      const card=make('article','shop-item');card.dataset.item=item.id;
      const preview=make('div','shop-preview '+item.kind);preview.style.setProperty('--preview-color',item.color);preview.setAttribute('aria-hidden','true');
      const image=document.createElement('img');image.src=item.avatar||PiuProfiles.current().avatar;image.alt='';image.loading='lazy';preview.append(image);
      if(item.kind==='frame')paint(preview,{cosmetics:{frame:item.id}});
      if(item.kind==='card'){paint(preview,{cosmetics:{card:item.id}});const identity=make('span','');identity.append(make('strong','',PiuProfiles.current().name),make('small','',root.PiuTitles?.equipped()?.name||'BEGINNER'));preview.append(identity);}
      if(item.kind==='skin'){image.remove();const arrows=make('span','shop-arrows','↙ ↖ ◆ ↗ ↘');preview.append(arrows);preview.dataset.palette=item.id;}
      card.append(preview,make('h3','',item.name),make('p','',item.description),make('strong','',owned?'Adquirido':fmt(item.price)+' moedas'));
      const button=make('button','',equipped?'Equipado':owned?'Equipar':'Comprar');button.type='button';button.disabled=busy||equipped||!owned&&state.balance<item.price;
      button.onclick=()=>transact(()=>owned?PiuShop.equip(item.kind,item.id):PiuShop.buy(item.id));card.append(button);grid.append(card);
    }
    const reset=make('button','shop-reset','Restaurar visual padrão');reset.type='button';reset.disabled=busy;reset.onclick=()=>transact(async()=>{for(const kind of PiuShop.kinds)await PiuShop.equip(kind,null);});grid.append(reset);
  }
  function shopCard(){
    shop.querySelector('#shop-message').textContent='';renderShop();return shop;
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
    badge.hidden=!(result.coins>0);badge.textContent=result.coins>0?'+'+result.coins+' MOEDAS · GAME SHOP':'';
    let skin=document.getElementById('resultSkinVariant');if(!skin){skin=make('p','result-coins');skin.id='resultSkinVariant';badge.after(skin);}
    const variant=PiuShop.catalog.find(item=>item.kind==='skin'&&item.id===result.config?.noteskinVariant);skin.hidden=!variant;skin.textContent=variant?.name||'';apply();
  }
  root.addEventListener('piu-profile-changed',apply);
  root.addEventListener('piu-shop-changed',apply);root.addEventListener('storage',apply);
  root.PiuFeaturePanels={goalsCard,shopCard,apply,showReward,paint};apply();
})(globalThis);
