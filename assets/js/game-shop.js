/* Local cosmetic wallet. A single locked write commits balance, ownership and receipts. */
(function(root){
  'use strict';
  const kinds=Object.freeze(['frame','theme','avatar','card','skin']);
  const characters=[['freedom-dive','FREEDOM DiVE','PHOENIX 2'],['haraguro','SUPER HARAGURO POP','PHOENIX 2'],['rendezvous','Crash-Landing Rendezvous','PHOENIX 2'],['nyan-turne','Nyan-turne','PHOENIX'],['curiosity-rabbit','Curiosity Overdrive · Coelha','PHOENIX'],['curiosity-cat','Curiosity Overdrive · Gato','PHOENIX'],['euphorianic','Euphorianic','PHOENIX'],['punishment','Punishment Restaurant','PHOENIX 2']];
  const catalog=Object.freeze([
    {id:'frame-neon',kind:'frame',name:'Moldura Neon',price:40,color:'#a4ff42',description:'Contorno verde luminoso para seu avatar.'},
    {id:'frame-fire',kind:'frame',name:'Moldura Chama',price:80,color:'#ff7a38',description:'Contorno laranja para seu avatar.'},
    {id:'frame-ice',kind:'frame',name:'Moldura Polar',price:80,color:'#65e9ff',description:'Contorno azul para seu avatar.'},
    {id:'theme-circuit',kind:'theme',name:'Circuito Azul',price:60,color:'#3bd7ff',description:'Luzes azuis na seleção e nos resultados.'},
    {id:'theme-sunset',kind:'theme',name:'Horizonte Violeta',price:80,color:'#d688ff',description:'Luzes violetas na seleção e nos resultados.'},
    ...Array.from({length:9},(_,i)=>{const number=String(i+31);return {id:'avatar-classic-'+number,kind:'avatar',name:'Avatar clássico '+number,price:60,avatar:'assets/img/phx2/avatars/'+number+'.png',description:'Coleção clássica · avatar de perfil.'};}),
    ...characters.map(([id,name,collection])=>({id:'avatar-'+id,kind:'avatar',name,collection,price:160,avatar:'assets/img/phx2/avatars/shop/'+id+'.png',description:collection+' · retrato inspirado no personagem do banner.'})),
    {id:'frame-pulse',kind:'frame',name:'Neon Pulsante',price:120,color:'#a4ff42',motion:'pulse',description:'Luz neon com pulsação suave.'},
    {id:'frame-electric',kind:'frame',name:'Eletricidade',price:140,color:'#68dbff',motion:'electric',description:'Descargas azuis ao redor do avatar.'},
    {id:'frame-flames',kind:'frame',name:'Chamas Vivas',price:140,color:'#ff8139',motion:'flames',description:'Brilho quente de chamas em movimento.'},
    {id:'frame-particles',kind:'frame',name:'Partículas Estelares',price:160,color:'#d7afff',motion:'particles',description:'Partículas luminosas na moldura.'},
    {id:'card-circuit',kind:'card',name:'Cartão Circuito',price:100,color:'#58d9ff',description:'Circuitos azuis atrás da sua identidade, inclusive online.'},
    {id:'card-sakura',kind:'card',name:'Cartão Sakura',price:100,color:'#ff9bda',description:'Pétalas e tons rosados no cartão de jogador.'},
    {id:'card-festival',kind:'card',name:'Cartão Festival',price:120,color:'#ffd36d',description:'Confetes dourados para celebrar suas partidas.'},
    {id:'skin-glacial',kind:'skin',name:'PHOENIX2 Glacial',price:150,color:'#9deaff',tint:[0.86,0.96,1],description:'Acabamento frio sutil, mantendo as cores de cada direção. Usa PHOENIX2.'},
    {id:'skin-solar',kind:'skin',name:'PHOENIX2 Solar',price:150,color:'#ffdda0',tint:[1,0.96,0.86],description:'Acabamento dourado sutil, mantendo as cores de cada direção. Usa PHOENIX2.'}
  ].map(item=>Object.freeze(item.avatar?{...item,avatar:root.PiuImageAssets?.resolve(item.avatar)||item.avatar}:item)));
  root.PiuLocalData.register(key=>/^piu_game_shop_v1(?::player:[a-zA-Z0-9-]+)?$/.test(key),value=>{
    const known=id=>catalog.some(item=>item.id===id);
    return value && Number.isSafeInteger(value.balance) && value.balance>=0 && Array.isArray(value.owned) &&
      value.owned.every(known) && value.equipped && typeof value.equipped==='object' && !Array.isArray(value.equipped) &&
      value.receipts && typeof value.receipts==='object' && !Array.isArray(value.receipts) &&
      Object.values(value.receipts).every(n=>Number.isSafeInteger(n)&&n>=0) && kinds.every(kind=>
        value.equipped[kind]==null || catalog.some(item=>item.kind===kind&&item.id===value.equipped[kind]&&value.owned.includes(item.id)));
  });
  function owner(id=root.PiuProfiles.current().id){if(!root.PiuProfiles.hasProgression(id))throw new Error('A Game Shop exige um perfil local.');return id;}
  const storageKey=id=>root.PiuProfiles.storageKey('piu_game_shop_v1',owner(id));
  function read(id){
    id=owner(id);
    const raw=root.localStorage.getItem(storageKey(id));
    const value=raw?JSON.parse(raw):{balance:0,owned:[],equipped:{frame:null,theme:null},receipts:{}},known=id=>catalog.some(item=>item.id===id);
    if(!value||!Number.isSafeInteger(value.balance)||value.balance<0||!Array.isArray(value.owned)||!value.owned.every(known)||!value.equipped||!value.receipts||Array.isArray(value.receipts)||typeof value.receipts!=='object')throw new Error('Dados da loja inválidos. Nenhum dado foi alterado.');
    for(const kind of kinds){
      if(value.equipped[kind]===undefined)value.equipped[kind]=null;
      if(value.equipped[kind]!==null&&!catalog.some(item=>item.kind===kind&&item.id===value.equipped[kind]&&value.owned.includes(item.id)))throw new Error('Item equipado inválido.');
    }
    // Existing profiles retain their original avatar without a purchase.
    const legacy=catalog.find(item=>item.kind==='avatar'&&item.avatar===root.PiuProfiles.get?.(id)?.avatar);
    if(legacy&&!value.owned.includes(legacy.id))value.owned.push(legacy.id);
    return value;
  }
  async function change(id,operation){
    id=owner(id);const key=storageKey(id);
    const run=()=>{const value=read(id),result=operation(value);root.localStorage.setItem(key,JSON.stringify(value));root.dispatchEvent?.(new Event('piu-shop-changed'));return result;};
    return root.navigator?.locks?.request?root.navigator.locks.request(key,run):run();
  }
  async function buy(itemId,id){
    const item=catalog.find(item=>item.id===itemId);if(!item)throw new Error('Item não encontrado.');
    return change(id,state=>{if(state.owned.includes(itemId))throw new Error('Você já possui este item.');if(state.balance<item.price)throw new Error('Moedas insuficientes.');state.balance-=item.price;state.owned.push(itemId);return item;});
  }
  async function equip(kind,itemId,id){
    if(!kinds.includes(kind))throw new Error('Categoria inválida.');
    return change(id,state=>{if(itemId!==null&&!catalog.some(item=>item.kind===kind&&item.id===itemId&&state.owned.includes(itemId)))throw new Error('Compre este item antes de equipar.');state.equipped[kind]=itemId;});
  }
  async function award(result){
    const id=result.config?.profileId,perf=result.performance;
    if(!id||!root.PiuProfiles.hasProgression(id)||result.autoplay||result.config.autoplay||result.config.hj||result.config.touchPreview||(result.config.playback??1)!==1||!result.passed||root.LocalRecords.isBroken(result)||!perf||root.LocalRecords.judgments(perf)<=0)return 0;
    if(!['p','gr','go','b','m','maxCombo'].every(key=>Number.isSafeInteger(perf[key])&&perf[key]>=0)||perf.maxCombo>root.LocalRecords.judgments(perf))return 0;
    if(typeof result.playId!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,99}$/.test(result.playId))throw new Error('Identificador da partida inválido.');
    const coins=20+(root.LocalRecords.score(perf)>=950000?5:0);
    return change(id,state=>{if(Object.hasOwn(state.receipts,result.playId))return 0;if(!Number.isSafeInteger(state.balance+coins))throw new Error('Limite de moedas atingido.');state.balance+=coins;state.receipts[result.playId]=coins;return coins;});
  }
  function sanitizeAppearance(value){return Object.fromEntries(['frame','card'].map(kind=>[kind,catalog.some(item=>item.kind===kind&&item.id===value?.[kind])?value[kind]:null]));}
  function decorate(profile){
    if(profile.id==='guest')return profile;
    const state=read(profile.id),avatar=catalog.find(item=>item.kind==='avatar'&&item.id===state.equipped.avatar);
    return {...profile,avatar:avatar?.avatar||profile.avatar,title:root.PiuTitles?.equipped(profile.id)?.name||'',cosmetics:sanitizeAppearance(state.equipped)};
  }
  function palette(itemId,id){const state=read(id);return catalog.find(item=>item.kind==='skin'&&item.id===itemId&&state.owned.includes(itemId));}
  root.PiuShop={catalog,kinds,read,buy,equip,award,decorate,sanitizeAppearance,palette};
  if(typeof module!=='undefined')module.exports=root.PiuShop;
})(globalThis);
