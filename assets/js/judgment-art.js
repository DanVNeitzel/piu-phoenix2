/* Shared framing for the supplied transparent judgment artwork. */
(function(root){
  'use strict';
  const grades={
    p:{label:'PERFECT',size:[2172,724],crop:[76,229,2045,281]},
    gr:{label:'GREAT',size:[2172,724],crop:[187,198,1785,348]},
    go:{label:'GOOD',size:[2132,738],crop:[153,189,1818,388]},
    b:{label:'BAD',size:[2172,724],crop:[137,123,1913,523]},
    m:{label:'MISS',size:[2167,726],crop:[166,133,1851,462]}
  };
  for(const art of Object.values(grades))art.src='assets/img/phx2/'+art.label+'.webp?v=0.8.193';
  function decorate(){
    document.querySelectorAll('[data-judgment-art]').forEach(holder=>{
      const art=grades[holder.dataset.judgmentArt];if(!art)return;
      const [sourceWidth,sourceHeight]=art.size,[x,y,width,height]=art.crop;
      const frame=document.createElement('span');frame.className='judgment-art';frame.setAttribute('translate','no');
      frame.style.setProperty('--judgment-ratio',String(width/height));
      const image=document.createElement('img');image.dataset.src=art.src;image.alt=art.label;image.draggable=false;
      image.style.cssText=`width:${sourceWidth/width*100}%;height:${sourceHeight/height*100}%;left:${-x/width*100}%;top:${-y/height*100}%`;
      frame.append(image);holder.replaceChildren(frame);
    });
  }
  function prepare(){
    return Promise.all([...document.querySelectorAll('[data-judgment-art] img[data-src]')].map(image=>{
      if(!image.getAttribute('src'))image.src=image.dataset.src;
      return image.decode().catch(()=>{});
    }));
  }
  root.PiuJudgmentArt={grades,decorate,prepare};
  decorate();
})(globalThis);
