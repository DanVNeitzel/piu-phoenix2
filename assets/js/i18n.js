/* Local dictionaries are loaded once. Only changed UI subtrees are revisited. */
(function(root){
  'use strict';
  const dictionaries=root.PiuDictionaries;
  const languages=['pt-BR','en','es'],key='piu_language';
  let language='pt-BR',titleSource=null;
  try{const saved=localStorage.getItem(key);if(languages.includes(saved))language=saved;}catch(_){}
  const sources=new WeakMap(),cache=new Map();
  const attributes=['aria-label','title','placeholder','alt'];
  const excluded='script,style,textarea,code,pre,.material-symbols-outlined,.fa-solid,[translate="no"],[data-i18n-ignore],#nameUserGame,#nameUserLogin,#nameUser,#arcade-entry-name,#matching-self-name,#matching-rival-name,#resultRivalName,#resultPlayerName,#resultRivalSummary>strong,#ps-title,#ps-artist,#performanceSong,#resultTitle,#resultArtist,#t,#d,#c,.song-name,.song-title,.song-artist,.pp-identity h3,.profile-choice-identity>strong,#ready-local-profile strong,.ph-identity h3,.pp-ability-list li strong,.goal-row h4,.goal-active h4,.pp-local-ranking td:first-child strong';
  const templates=Object.keys(dictionaries).filter(text=>/\{\d+\}/.test(text)).sort((a,b)=>b.replace(/\{\d+\}/g,'').length-a.replace(/\{\d+\}/g,'').length).map(text=>{
    const slots=[];
    const numericFirst=/^\{\d+\} (?:música|moeda|song|coin|point|ponto|moneda|canci|punto|favorite|favorito|jogador|player|jugador)/i.test(text);
    const pattern=text.split(/(\{\d+\})/).map(part=>{
      if(/^\{\d+\}$/.test(part)){slots.push(part);return numericFirst&&slots.length===1?'([+−\\d.,]+)':'(.+?)';}
      return part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    }).join('');
    const localizeSlots=/^(Contador de FPS|Orientação salva|Tecla de|Indisponível:|Não foi possível|Resultado online indisponível)/.test(dictionaries[text]['pt-BR']);
    return {text,slots,localizeSlots,pattern:new RegExp('^'+pattern+'$')};
  });
  function translate(text,depth=0){
    if(typeof text!=='string'||!text.trim())return text;
    if(!/[a-zA-Z\u00c0-\u00ff]/.test(text))return text;
    if(cache.has(text))return cache.get(text);
    const trimmed=text.trim().replace(/\s+/g,' ');
    let result=dictionaries[trimmed]?.[language];
    if(result===undefined&&depth<3){
      for(const item of templates){
        const match=item.pattern.exec(trimmed);if(!match)continue;
        result=dictionaries[item.text][language]||item.text;
        result=result.replace(/\{\d+\}/g,slot=>{
          const value=match[item.slots.indexOf(slot)+1]||slot;
          return item.localizeSlots?translate(value,depth+1):value;
        });break;
      }
    }
    if(result===undefined){if(cache.size>4000)cache.clear();cache.set(text,text);return text;}
    result=text.slice(0,text.indexOf(text.trim()))+result+text.slice(text.indexOf(text.trim())+text.trim().length);
    if(cache.size>4000)cache.clear();cache.set(text,result);return result;
  }
  function paint(node,attribute){
    const current=attribute?node.getAttribute(attribute):node.nodeValue;
    if(!current)return;
    let state=sources.get(node);if(!state){state={};sources.set(node,state);}
    const slot=attribute||'text';
    if(!state[slot]||state[slot].rendered!==current)state[slot]={source:current,rendered:current};
    const entry=state[slot],value=translate(entry.source);
    entry.rendered=value;
    if(value!==current){if(attribute)node.setAttribute(attribute,value);else node.nodeValue=value;}
  }
  function source(node,attribute){
    if(!node)return '';
    const current=attribute?node.getAttribute(attribute):node.textContent;
    const entry=sources.get(node)?.[attribute||'text'];
    return entry?.rendered===current?entry.source:current;
  }
  function apply(node=document.body){
    if(!node)return;
    if(node.nodeType===3){if(node.parentElement&&!node.parentElement.closest(excluded))paint(node);return;}
    if(node.nodeType!==1||node.closest(excluded))return;
    for(const attribute of attributes)paint(node,attribute);
    for(const child of node.childNodes)apply(child);
  }
  function setLanguage(value,persist=true){
    if(!languages.includes(value))return false;
    if(persist){try{localStorage.setItem(key,value);}catch(_){return false;}}
    language=value;cache.clear();document.documentElement.lang=value;
    titleSource??=document.title;document.title=translate(titleSource);
    for(const [name,text]of Object.entries({channels:'CANAIS','selected-level':'NÍVEL SELECIONADO','selected-difficulty':'DIFICULDADE SELECIONADA','before-play':'ANTES DESTA PARTIDA','your-play':'SUA JOGADA',rival:'RIVAL','auto-velocity':'VELOCIDADE AUTOMÁTICA','note-timing':'TEMPO DOS ACERTOS'})){
      document.documentElement.style.setProperty('--i18n-'+name,JSON.stringify(translate(text)));
    }
    apply();document.querySelectorAll('[data-language]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.language===value)));
    root.dispatchEvent(new CustomEvent('piu:languagechange',{detail:{language:value}}));return true;
  }
  const observer=new MutationObserver(records=>{
    const pending=new Set();
    for(const record of records){
      if(record.type==='characterData')pending.add(record.target);
      else if(record.type==='attributes'){
        if(!record.target.closest(excluded))paint(record.target,record.attributeName);
      }else for(const node of record.addedNodes)pending.add(node);
    }
    for(const node of pending)if(node.isConnected)apply(node);
  });
  function start(){setLanguage(language,false);observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});}
  root.PiuI18n={t:translate,apply,source,setLanguage,get language(){return language;},languages};
  document.documentElement.lang=language;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
  root.addEventListener('storage',event=>{if(event.key===key)setLanguage(languages.includes(event.newValue)?event.newValue:'pt-BR',false);});
})(globalThis);
