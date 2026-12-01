/* Only map commands with an exact, implemented counterpart in the Phoenix icon set. */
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
    return file?base+file.split('/').map(encodeURIComponent).join('/'):null;
  }
  function apply(element,category,value){
    if(!element)return;
    const path=source(category,value);
    let image=element.querySelector(':scope>.command-icon-art');
    if(!path||failed.has(path)){
      image?.remove();element.classList.remove('has-command-icon');delete element.dataset.commandIcon;return;
    }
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
      if(element.dataset.commandIcon===path){image.remove();element.classList.remove('has-command-icon');delete element.dataset.commandIcon;}
    };
    image.src=path;
  }
  root.PiuCommandIcons={source,apply};
})(globalThis);
