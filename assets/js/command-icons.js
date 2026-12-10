/* Prefer Phoenix command art; render missing labels over the supplied generic frame. */
(function(root){
  'use strict';
  const base='assets/img/phx2/cmd_window/';
  const skins={
    'EXCEED2-OLD':'Old','EXCEED2-FLOWERCARD':'Hwatu','FIESTA-DRUM':'Drum','FIESTA-LIGHTING':'Lightning',
    'FIESTA-MISSILE':'Missile','FIESTA-SOCCER':'Football','FIESTAEX-BASIC':'Basic','NX2-DOG':'Dog',
    'NX2-E-FIRE':'Fire','NX2-E-ICE':'Ice','NX2-E-WIND':'Wind','NX2-SHEEP':'Sheep','NX2-YASANGMA':'Horse',
    'PREMIERE':'REbirth','ZERO-CANOND':'Canon','ZERO-EASY':'Easy','ZERO-MUSICAL':'Music',
    'ZERO-POKER':'Poker','ZERO-SLIME':'Slim',NX:'NX',NX2:'NX2',NXA:'NXA',FIESTA:'Fiesta',FIESTA2:'Fiesta2',
    PRIME:'Prime',PRIME2:'Prime2',XX:'XX',PHOENIX:'Phoenix'
  };
  const modifiers={vanish:'DISPLAY/Display_V.png',fd:'DISPLAY/Display_FD.png',hj:'JUDGE/Judge_HJ.png',randomNote:'DISPLAY/Display_Random.png'};
  const failed=new Set();
  const display={dark:'DISPLAY/Display_DarkBGA.png',VANISH:modifiers.vanish,FD:modifiers.fd,'RANDOM NOTE':modifiers.randomNote,randomNote:modifiers.randomNote};
  function source(category,value){
    let file=null;
    if(category==='noteskin'&&Object.hasOwn(skins,value))file='NOTE SKIN/NoteSkin_'+skins[value]+'.png';
    else if(category==='speed'){
      if(value==='+0.5X')file='SPEED/Speed_+0.5.png';
      else if(Number.isInteger(Number(value))&&Number(value)>=1&&Number(value)<=6)file='SPEED/Speed_'+Number(value)+'x.png';
    }else if(category==='auto'&&[-100,-10,-1,1,10,100].includes(Number(value)))file='AUTO VELOCITY/AutoVelocity_'+Number(value)+'.png';
    else if(category==='display')file=Object.hasOwn(display,value)?display[value]:null;
    else if(category==='judge'&&value==='HJ')file=modifiers.hj;
    else if(category==='modifier')file=Object.hasOwn(modifiers,value)?modifiers[value]:null;
    const path=file?base+file.split('/').map(encodeURIComponent).join('/'):null;
    return root.PiuImageAssets?.resolve(path)||path;
  }
  function apply(element,category,value){
    if(!element)return;
    const exact=source(category,value);
    const fallback=root.PiuImageAssets?.resolve(base+'Generic.png')||base+'Generic.png';
    const path=exact&&!failed.has(exact)?exact:fallback;
    const generic=path===fallback;
    let image=element.querySelector(':scope>.command-icon-art');
    let label=element.querySelector(':scope>.command-icon-label');
    if(failed.has(path)){
      label?.remove();element.classList.remove('has-generic-command-icon');
      element.querySelectorAll(':scope>.command-icon-cover').forEach(node=>node.classList.remove('command-icon-cover'));
      image?.remove();element.classList.remove('has-command-icon');delete element.dataset.commandIcon;return;
    }
    element.classList.toggle('has-generic-command-icon',generic);
    let cover=category==='noteskin'||category==='control'?element.querySelector(':scope>img:not(.command-icon-art)'):null;
    if(generic&&category==='noteskin'&&root.PiuGameSettings){
      if(!cover){cover=document.createElement('img');cover.alt='';element.append(cover);}
      const coverPath=root.PiuGameSettings.skinImage(value);
      if(cover.getAttribute('src')!==coverPath)cover.src=coverPath;
    }
    element.querySelectorAll(':scope>.command-icon-cover').forEach(node=>node.classList.remove('command-icon-cover'));
    if(generic&&cover)cover.classList.add('command-icon-cover');
    if(generic&&!cover){
      if(!label){label=document.createElement('span');label.className='command-icon-label';label.setAttribute('aria-hidden','true');element.append(label);}
      const parts=[...element.childNodes].filter(node=>node!==label&&node!==image)
        .map(node=>node.textContent.trim()).filter(text=>text && !(category==='speed' && text.toUpperCase()==='SPEED'));
      label.textContent=(parts.join(' ') || String(value ?? category)).replace(category==='offset'?/_/g:/[-_]/g,' ').toUpperCase();
      if(category==='stageBreak')label.textContent='STAGE\nBREAK\n'+String(value).toUpperCase();
      if(category==='modifier'&&value==='autoplay')label.textContent='AUTOPLAY\nON';
      if(element.classList.contains('cw-item')&&root.PiuI18n)label.textContent=root.PiuI18n.t(label.textContent);
      label.dataset.length=label.textContent.length>12?'long':label.textContent.length>7?'medium':'short';
      if(category==='noteTiming'&&value==='fast-late')label.replaceChildren(document.createTextNode('FAST/'),document.createElement('wbr'),document.createTextNode('LATE'));
    }else label?.remove();
    if(element.dataset.commandIcon===path&&image)return;
    for(const node of [...element.childNodes]){
      if(node.nodeType===3&&node.textContent.trim()){
        const text=document.createElement('span');text.textContent=node.textContent;node.replaceWith(text);
      }
    }
    if(!image){image=document.createElement('img');image.className='command-icon-art';image.alt='';image.decoding='async';image.draggable=false;element.append(image);}
    element.dataset.commandIcon=path;element.classList.add('has-command-icon');
    image.onerror=()=>{
      failed.add(path);
      if(element.dataset.commandIcon===path){image.remove();delete element.dataset.commandIcon;apply(element,category,value);}
    };
    image.src=path;
  }
  root.PiuCommandIcons={source,apply};
})(globalThis);
