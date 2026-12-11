/* Optional settings panel; scene is loaded only after an explicit click. */
(function(root){
  'use strict';
  const script=new URL(document.currentScript.src),base=new URL('../../',script);
  const panel=document.getElementById('settingsMenu'),card=document.createElement('section');
  card.className='settings-card settings-benchmark';
  card.innerHTML='<h3>Teste de desempenho</h3><p>Mede a fluidez com notas e efeitos PHOENIX 2 em Double. São 2 segundos de aquecimento e 10 de medição.</p><button type="button" id="performance-start" class="settings-secondary">Testar desempenho</button><div id="performance-result" role="status" aria-live="polite"><p>O resultado estima a fluidez desta cena. Música, BGA, bateria e outros aplicativos podem alterar o desempenho.</p></div>';
  panel.querySelector('.settings-data').before(card);
  const button=card.querySelector('button'),output=card.querySelector('#performance-result');
  let active=null;
  const say=text=>{output.textContent=text;root.PiuI18n?.apply(output);};
  function stop(message){
    if(!active)return;
    const {dialog,timer}=active;active=null;clearTimeout(timer);
    dialog.close();dialog.remove();button.disabled=false;if(message)say(message);
    button.focus({preventScroll:true});
  }
  button.addEventListener('click',()=>{
    if(active)return;
    button.disabled=true;
    const token=root.crypto?.randomUUID?.()||Date.now()+'-'+Math.random(),dialog=document.createElement('dialog');dialog.className='performance-dialog';
    dialog.setAttribute('aria-label','Teste de desempenho');
    dialog.innerHTML='<iframe title="Cena de teste de desempenho"></iframe><div class="performance-controls"><strong>Teste de desempenho</strong><output id="performance-live" aria-live="off">Carregando cena…</output><button type="button">Cancelar teste</button></div>';
    const address=new URL('performance-test.html',base);address.searchParams.set('v',script.searchParams.get('v'));address.searchParams.set('token',token);
    const frame=dialog.querySelector('iframe');frame.src=address.href;
    panel.append(dialog);
    active={dialog,frame,token,timer:setTimeout(()=>stop('Não foi possível concluir o teste. Tente novamente.'),60000)};
    dialog.addEventListener('cancel',event=>{event.preventDefault();stop('Teste cancelado.');});
    dialog.querySelector('button').onclick=()=>stop('Teste cancelado.');
    dialog.showModal();dialog.querySelector('button').focus();
  });
  addEventListener('message',event=>{
    const data=event.data;
    if(!active||event.origin!==location.origin||event.source!==active.frame.contentWindow||data?.type!=='piu-performance'||data.token!==active.token)return;
    if(data.error){stop('Não foi possível concluir o teste: '+data.error);return;}
    if(data.cancelled){stop('Teste interrompido. Mantenha a tela visível e na mesma orientação para medir novamente.');return;}
    if(data.progress){
      active.dialog.querySelector('output').textContent=data.warm?'Aquecendo…':`FPS atual: ${data.fps.toFixed(1)} · ${data.remaining} s restantes`;
    }
    if(data.result){
      const r=data.result,labels={good:'Boa fluidez para esta cena.',fair:'Fluidez moderada. Pode apresentar quedas durante a partida.',limited:'Desempenho limitado nesta cena. Feche outros aplicativos e tente novamente.'};
      stop();output.replaceChildren();
      for(const text of [labels[r.quality],`FPS médio: ${r.fps.toFixed(1)} · FPS nas quedas (1%): ${r.low.toFixed(1)}`,
        `Frames acima de 34 ms: ${r.drops.toFixed(1)}% · Resolução: ${r.width} × ${r.height}`,
        'PHOENIX 2 · Double · efeitos ativos. Estimativa gráfica; músicas e BGAs podem ter desempenho diferente.']){
        const line=document.createElement('p');line.textContent=text;output.append(line);
      }
      root.PiuI18n?.apply(output);
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('Teste interrompido. Mantenha a tela visível para medir novamente.');});
  panel.addEventListener('hidden.bs.modal',()=>stop('Teste cancelado.'));
  root.PiuI18n?.apply(card);
})(globalThis);
