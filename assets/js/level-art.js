/* Dedicated Phoenix digits and mode labels, retaining readable text and a load-error fallback. */
(function(root){
  'use strict';
  const base='assets/img/phx2/levels_numbers/';
  function render(target,value,files,kind){
    target.classList.remove('has-level-number','has-level-mode');
    if(!files){target.textContent=value;return;}
    const text=document.createElement('span');text.className='level-art-fallback';text.textContent=value;
    const art=document.createElement('span');art.className='level-'+kind+'-art';art.setAttribute('aria-hidden','true');
    target.classList.add('has-level-'+kind);
    for(const file of files){
      const image=document.createElement('img');image.alt='';image.decoding='async';image.draggable=false;
      image.onerror=()=>{
        if(!target.contains(art))return;
        target.classList.remove('has-level-'+kind);target.textContent=value;
      };
      image.src=root.PiuImageAssets?.resolve(base+file)||base+file;art.append(image);
    }
    target.replaceChildren(text,art);
  }
  function number(target,value){
    const text=String(value);
    render(target,text,/^\d{1,3}$/.test(text)?[...text].map(digit=>'s_num_'+digit+'.png'):null,'number');
  }
  function mode(target,label){
    render(target,label,label==='SINGLE'?['s_text.png']:label==='DOUBLE'?['d_text.png']:null,'mode');
    if(label==='SINGLE'||label==='DOUBLE')target.dataset.levelMode=label;
    else delete target.dataset.levelMode;
  }
  function badge(container,modeNode,valueNode,label,value){
    mode(modeNode,label);number(valueNode,value);
    modeNode.classList.add('level-badge-mode');valueNode.classList.add('level-badge-value');
    container.classList.toggle('has-level-art-badge',['SINGLE','DOUBLE'].includes(label)&&/^\d{1,3}$/.test(String(value)));
  }
  root.PiuLevelArt={number,mode,badge};
})(globalThis);
