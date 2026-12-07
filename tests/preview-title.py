"""Serve the in-game title example: python tests/preview-title.py (port 8771)."""
import runpy
from functools import partial
from pathlib import Path
import io
import wave

ROOT=Path(__file__).resolve().parents[1]
fixture=runpy.run_path(str(ROOT/'tests/preview-results.py'))['fixture']
DEMO='''
<script src="tests/fixtures/online-result-preview.js"></script>
<style>#title-demo-controls{position:fixed;left:12px;bottom:12px;z-index:19000;display:flex;gap:12px;align-items:center;background:#05111eee;border:1px solid #9bff41;border-radius:8px;padding:10px;color:white;font:14px Arial}#title-demo-controls button{padding:8px;color:#07110b;background:#b1ff42;border:0;border-radius:4px;font-weight:bold}#title-demo-controls label{margin:0}</style>
<style>#title-demo-controls{max-width:calc(100vw - 24px);box-sizing:border-box;flex-wrap:wrap;opacity:1;transition:transform .45s ease-in-out,opacity .2s ease}#title-demo-controls.is-raised{transform:translateY(calc(-100dvh + 100% + 24px))}#title-demo-controls.is-playing{opacity:0;pointer-events:none}#title-demo-controls button:disabled{opacity:.6}@media(prefers-reduced-motion:reduce){#title-demo-controls{transition:none}}</style>
<aside id="title-demo-controls"><span>Demonstração · dados fictícios</span><button type="button" id="title-demo-replay">Repetir sequência</button><label><input type="checkbox" id="title-demo-loop" checked> Repetir automaticamente</label><span id="title-demo-status">Carregando…</span></aside>
<script>
window.addEventListener('load',async()=>{
 try{
  await initializeResultPreview();
  const profile=PiuProfiles.list().find(p=>p.name==='Jogador de demonstração')||PiuProfiles.create('Jogador de demonstração',PiuProfiles.avatars[0]);
  PiuProfiles.select(profile.id);
  let timer,startTimer,showingSequence=false,sawTitle=false;
  const controls=document.getElementById('title-demo-controls'),button=document.getElementById('title-demo-replay');
  function setBusy(busy){
   controls.classList.toggle('is-playing',busy);controls.inert=busy;
   controls.setAttribute('aria-hidden',String(busy));button.disabled=busy;
  }
  function finished(){
   showingSequence=false;setBusy(false);
   timer=setTimeout(()=>{if(document.getElementById('title-demo-loop').checked)replay();},2800);
  }
  const titleScreen=document.getElementById('title-unlock');
  const observer=new MutationObserver(()=>{
   if(!showingSequence)return;
   if(titleScreen.open)sawTitle=true;
   else if(sawTitle||!document.body.classList.contains('results-active')||PiuResults.isLeaving())finished();
  });
  observer.observe(titleScreen,{attributes:true,attributeFilter:['open']});
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  observer.observe(document.getElementById('performance'),{attributes:true,attributeFilter:['class']});
  function replay(){
   clearTimeout(timer);clearTimeout(startTimer);showingSequence=false;sawTitle=false;setBusy(true);
   const config={...createSingleConfig(),playMode:'full',autoplay:false};
   PiuResults.show({...config.record,title:'Demonstração de conquista',artist:'PIUWEB PHOENIX 2',config,previousBest:null,score:985000,
    performance:{p:300,gr:4,go:0,b:0,m:0,maxCombo:304},ability:{total:12500,gain:31},coins:25});
   showingSequence=true;PiuTitleUnlock.show([{id:'demo-title',name:'[S] INTERMEDIATE LV.1'}]);
   document.getElementById('title-demo-status').textContent='Pontuação → Pumbility → novo título';
  }
  button.onclick=()=>{
   clearTimeout(timer);clearTimeout(startTimer);showingSequence=false;PiuTitleUnlock.cancel();
   controls.classList.add('is-raised');setBusy(true);
   document.getElementById('title-demo-status').textContent='A sequência começa em 2 segundos…';
   startTimer=setTimeout(replay,2000);
  };
  document.getElementById('title-demo-loop').onchange=event=>{if(event.target.checked)replay();else clearTimeout(timer);};
  replay();
 }catch(error){document.getElementById('title-demo-status').textContent=error.message;}
});
</script>
'''

class Handler(fixture.Handler):
    def do_GET(self):
        if self.path.split('?')[0]=='/__title_example':
            html=(ROOT/'index.html').read_text(encoding='utf-8')
            html=html.replace('</body>',DEMO+'</body>')
            return self.send(html,'text/html; charset=utf-8')
        super().do_GET()

server=fixture.SelectionHTTPServer(('127.0.0.1',8771),partial(Handler,directory=str(ROOT)))
audio=io.BytesIO()
with wave.open(audio,'wb') as sound:
    sound.setnchannels(1);sound.setsampwidth(2);sound.setframerate(8000);sound.writeframes(b'\0\0'*8000*20)
server.audio=audio.getvalue()
for key,value in dict(empty=False,delay=0,charts=[],phoenix_pack=None,difficulty_style=None,meter=10,mode_charts=False,index_requests=[],index_delay=0,index_error=0).items():
    setattr(server,key,value)
print('Demonstração: http://127.0.0.1:8771/__title_example?library=local',flush=True)
server.serve_forever()
