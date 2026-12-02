/* Local cosmetic wallet. A single locked write commits balance, ownership and receipts. */
(function(root){
  'use strict';
  const catalog=Object.freeze([
    {id:'frame-neon',kind:'frame',name:'Moldura Neon',price:40,color:'#a4ff42',description:'Contorno verde luminoso para seu avatar.'},
    {id:'frame-fire',kind:'frame',name:'Moldura Chama',price:80,color:'#ff7a38',description:'Contorno laranja para seu avatar.'},
    {id:'frame-ice',kind:'frame',name:'Moldura Polar',price:80,color:'#65e9ff',description:'Contorno azul para seu avatar.'},
    {id:'theme-circuit',kind:'theme',name:'Circuito Azul',price:60,color:'#3bd7ff',description:'Luzes azuis na seleção e nos resultados.'},
    {id:'theme-sunset',kind:'theme',name:'Horizonte Violeta',price:80,color:'#d688ff',description:'Luzes violetas na seleção e nos resultados.'}
  ].map(item=>Object.freeze(item)));
  function owner(id=root.PiuProfiles.current().id){if(!root.PiuProfiles.hasProgression(id))throw new Error('A Game Shop exige um perfil local.');return id;}
  const storageKey=id=>root.PiuProfiles.storageKey('piu_game_shop_v1',owner(id));
  function read(id){
    const raw=root.localStorage.getItem(storageKey(id));if(!raw)return {balance:0,owned:[],equipped:{frame:null,theme:null},receipts:{}};
    const value=JSON.parse(raw),known=id=>catalog.some(item=>item.id===id);
    if(!value||!Number.isSafeInteger(value.balance)||value.balance<0||!Array.isArray(value.owned)||!value.owned.every(known)||!value.equipped||!value.receipts||Array.isArray(value.receipts)||typeof value.receipts!=='object')throw new Error('Dados da loja inválidos. Nenhum dado foi alterado.');
    for(const kind of ['frame','theme'])if(value.equipped[kind]!==null&&!catalog.some(item=>item.kind===kind&&item.id===value.equipped[kind]&&value.owned.includes(item.id)))throw new Error('Item equipado inválido.');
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
    if(!['frame','theme'].includes(kind))throw new Error('Categoria inválida.');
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
  root.PiuShop={catalog,read,buy,equip,award};
  if(typeof module!=='undefined')module.exports=root.PiuShop;
})(globalThis);
