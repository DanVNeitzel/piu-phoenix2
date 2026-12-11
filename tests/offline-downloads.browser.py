"""Real service worker/cache tests: python tests/offline-downloads.browser.py."""
import importlib.util
import json
import hashlib
from pathlib import Path
import unittest
from functools import partial
from threading import Thread, Lock
import time
from playwright.sync_api import expect

spec=importlib.util.spec_from_file_location('selection_fixture',Path(__file__).with_name('selection.browser.py'))
fixture=importlib.util.module_from_spec(spec)
spec.loader.exec_module(fixture)
base=fixture.SelectionBrowserTests
original_get=fixture.Handler.do_GET


def offline_get(self):
    if self.path.startswith('/game/'):
        self.path=self.path[len('/game'):]
    path=fixture.urlparse(self.path).path
    release=getattr(self.server,'release',None)
    if getattr(self.server,'legacy_art',False) and path=='/piu-songs/songs.json':
        data=fixture.catalog(self.server.empty)
        for stage in data['children'][0]['children']:
            for song in stage['children']:
                for file in song.get('children',[]):
                    if file['name']=='Title.PNG' and 'path' in file:file['name']='Title.webp';file['path']=file['path'].replace('Title.PNG','Title.webp')
        self.send(json.dumps(data),'application/json')
    elif getattr(self.server,'legacy_art',False) and path.endswith('.ssc'):
        send=self.send
        self.send=lambda data,kind:send(data.replace('#BACKGROUND:Title.PNG;','#BACKGROUND:Missing-wide.png;'),kind)
        try:original_get(self)
        finally:self.send=send
    elif getattr(self.server,'legacy_art',False) and path.startswith('/piu-songs/') and path.endswith(('.PNG','.png','.webp')):
        self.server.art_requests.append(path)
        if path.endswith('/Title.webp'):self.send((fixture.ROOT/'favicon.png').read_bytes(),'image/png')
        else:self.send_error(404)
    elif getattr(self.server,'remote_library',None) and path=='/Demo/SongPicker/Utils.js':
        content=(fixture.ROOT/'Demo/SongPicker/Utils.js').read_text(encoding='utf-8').replace('https://danvneitzel.github.io/piu-songs/',self.server.remote_library+'/piu-songs/')
        self.send(content,'application/javascript')
    elif release and path in ['/offline-manifest.json','/sw.js','/index.html','/localStage.html','/performance-test.html']:
        original=json.loads((fixture.ROOT/'changelog.json').read_text(encoding='utf-8'))['version']
        content=(fixture.ROOT/path.lstrip('/')).read_text(encoding='utf-8').replace(original,release)
        if path=='/offline-manifest.json':
            manifest=json.loads(content)
            for item in manifest['shell']:
                source=item['url'].split('?')[0]
                if source in ['index.html','localStage.html','performance-test.html']:
                    body=(fixture.ROOT/source).read_text(encoding='utf-8').replace(original,release).encode('utf-8')
                    item['hash']=hashlib.sha256(body).hexdigest()
            content=json.dumps(manifest)
        self.send(content,'application/json' if path.endswith('.json') else 'application/javascript' if path.endswith('.js') else 'text/html')
    elif getattr(self.server,'broken_audio',False) and path.endswith('Test1.wav'):
        self.send_error(503)
    elif any(path.endswith(f'/Test{index}.wav') for index in getattr(self.server,'missing_audio',set())):
        self.server.missing_attempts+=1
        self.send_error(404)
    elif getattr(self.server,'transient_audio',False) and path.endswith('Test0.wav'):
        self.server.transient_attempts+=1
        if self.server.transient_attempts<3:self.send_error(503)
        else:original_get(self)
    elif getattr(self.server,'missing_art',False) and path.endswith('/Title.PNG'):
        self.send_error(404)
    elif getattr(self.server,'fail_shell',False) and path=='/assets/js/next-stage.js':
        self.send_error(503)
    elif getattr(self.server,'fail_graphics',False) and path=='/piured-engine/shaders/receptor.frag':
        self.send_error(503)
    elif getattr(self.server,'audio_delay',0) and path.endswith('.wav'):
        with self.server.audio_lock:
            self.server.audio_active+=1
            self.server.audio_requests+=1
            self.server.audio_peak=max(self.server.audio_peak,self.server.audio_active)
        try:
            time.sleep(self.server.audio_delay)
            original_get(self)
        finally:
            with self.server.audio_lock:self.server.audio_active-=1
    else:
        original_get(self)


fixture.Handler.do_GET=offline_get


class OfflineTests(unittest.TestCase):
    setUpClass=classmethod(base.setUpClass.__func__)
    tearDownClass=classmethod(base.tearDownClass.__func__)
    tearDown=base.tearDown
    load=base.load

    def setUp(self):
        fixture.SelectionBrowserTests.setUp(self)
        self.server.broken_audio=False
        self.server.missing_audio=set()
        self.server.missing_attempts=0
        self.server.fail_shell=False
        self.server.fail_graphics=False
        self.server.release=None
        self.server.remote_library=None
        self.server.missing_art=False
        self.server.transient_audio=False
        self.server.transient_attempts=0
        self.server.legacy_art=False
        self.server.art_requests=[]
        self.server.audio_delay=0
        self.server.audio_lock=Lock()
        self.server.audio_active=0
        self.server.audio_peak=0
        self.server.audio_requests=0
        # SW fetches intentionally use the real HTTP server, not page.route mocks.
        self.page.set_default_timeout(20000)

    def settings(self):
        self.page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('settingsMenu')).show()")
        expect(self.page.locator('#offline-channels input')).not_to_have_count(0)

    def assert_receptors_render(self):
        self.page.wait_for_function("engine.stage._playerStages[0].padReceptors['0']._receptor.material.uniforms.textureReceptor.value.image?.complete")
        actual=self.page.evaluate("""()=>{
          const mesh=engine.stage._playerStages[0].padReceptors['0']._receptor;
          const material=mesh.material,renderer=engine.renderer;
          const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-2.5,2.5,.5,-.5,.1,10);
          camera.position.z=2;scene.add(new THREE.Mesh(mesh.geometry,material));
          const target=new THREE.WebGLRenderTarget(256,128),previous=renderer.getRenderTarget();
          const color=renderer.getClearColor(new THREE.Color()).clone(),alpha=renderer.getClearAlpha();
          renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera);
          const pixels=new Uint8Array(256*128*4);renderer.readRenderTargetPixels(target,0,0,256,128,pixels);
          renderer.setRenderTarget(previous);renderer.setClearColor(color,alpha);target.dispose();
          let visible=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>0&&Math.max(pixels[i],pixels[i+1],pixels[i+2])>30)visible++;
          return {vertex:material.vertexShader,fragment:material.fragmentShader,visible};
        }""")
        self.assertIn('gl_Position',actual['vertex'])
        self.assertIn('textureReceptor',actual['fragment'])
        self.assertGreater(actual['visible'],100,'Offline receptors must produce visible pixels')

    def test_channels_download_once_reopen_offline_play_and_remove(self):
        self.server.difficulty_style='pump-single'
        self.load()
        self.page.evaluate("localStorage.setItem('offline-test-record','keep')")
        self.settings()
        expect(self.page.locator('#offline-song-downloads')).to_be_hidden()
        expect(self.page.locator('[data-offline-channel="arcade-mix"]')).to_be_disabled()
        expect(self.page.locator('#offline-download-channels')).to_be_disabled()
        expect(self.page.locator('#offline-download-song')).to_be_disabled()
        message=self.page.evaluate("PiuOffline.download(songsJson.children[0].children.slice(0,1),resources).then(()=> 'success',error=>error.message)")
        self.assertIn('Baixe a interface',message)
        self.page.locator('#offline-prepare').click()
        expect(self.page.locator('#offline-song-downloads')).to_be_hidden()
        expect(self.page.locator('#offline-download-channels')).to_be_disabled()
        expect(self.page.locator('#offline-download-song')).to_be_disabled()
        expect(self.page.locator('[data-offline-channel="arcade-mix"]')).to_be_enabled(timeout=120000)
        expect(self.page.locator('#offline-song-downloads')).to_be_visible()
        expect(self.page.locator('#offline-prepare')).to_be_disabled()
        self.page.locator('[data-offline-channel="arcade-mix"]').check()
        self.page.locator('[data-offline-channel="difficulty-single"]').check()
        self.page.locator('#offline-download-channels').click()
        expect(self.page.locator('#offline-progress-text')).to_have_text('Download concluído: 12 músicas baixadas.',timeout=120000)
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),12)
        self.assertEqual(len(set(self.page.evaluate('PiuOffline.list().map(record=>record.chart)'))),12)
        expect(self.page.locator('#offline-count')).to_have_text('12')
        self.page.wait_for_function('!!navigator.serviceWorker.controller')
        self.context.set_offline(True)
        # A cold page load cannot use the normal browser HTTP cache.
        self.page.goto(self.origin+'/index.html?library=local&offline-test=1')
        self.page.wait_for_function('selsong?.levels.length && chart_level!==null')
        self.page.locator('#arcade-insert').click()
        self.page.evaluate('loginContinue(false)')
        self.assertTrue(self.page.evaluate('PiuOffline.isFiltered()'))
        expect(self.page.locator('#online-song .active .offline-song-badge')).to_have_text('OFFLINE')
        self.assertEqual(self.page.evaluate('localStorage.getItem("offline-test-record")'),'keep')
        # Media elements issue Range requests, unlike the full-buffer audio decoder.
        result=self.page.evaluate("""async()=>{
          const audio=PiuOffline.list()[0].files.find(file=>file.url.endsWith('.wav')).url;
          const response=await fetch(audio,{headers:{Range:'bytes=0-15'}});
          return {status:response.status,length:(await response.arrayBuffer()).byteLength,range:response.headers.get('Content-Range')};
        }""")
        self.assertEqual(result['status'],206)
        self.assertEqual(result['length'],16)
        self.assertTrue(result['range'].startswith('bytes 0-15/'))
        self.page.evaluate('play()')
        self.page.wait_for_url('**/localStage.html')
        self.page.wait_for_function("typeof engine!=='undefined' && engine?.song?.context?.state==='running' && engine.stage?._playerStages[0]",timeout=25000)
        self.assert_receptors_render()
        self.assertFalse(self.errors)
        self.page.goto(self.origin+'/index.html?library=local')
        self.page.wait_for_function('selsong?.levels.length && chart_level!==null')
        self.page.locator('#arcade-insert').click()
        self.page.evaluate('loginContinue(false)')
        self.settings()
        self.page.locator('#offline-saved summary').click()
        self.page.locator('#offline-list button').first.click()
        expect(self.page.locator('#offline-count')).to_have_text('11')
        expect(self.page.locator('#offline-progress-text')).to_contain_text('recordes foram mantidos')
        self.assertEqual(self.page.evaluate('localStorage.getItem("offline-test-record")'),'keep')
        selected=self.page.locator('#offline-list input[type=checkbox]')
        selected.nth(0).check();selected.nth(1).check()
        self.assertTrue(self.page.locator('#offline-select-all').evaluate('input=>input.indeterminate'))
        self.page.locator('#offline-remove-selected').click()
        expect(self.page.locator('#offline-count')).to_have_text('9')
        expect(self.page.locator('#offline-progress-text')).to_contain_text('2 downloads removidos')
        self.assertEqual(self.page.evaluate('localStorage.getItem("offline-test-record")'),'keep')
        # Save desktop/mobile evidence of the channel picker and download manager.
        output=fixture.ROOT/'output'/'offline-downloads'
        output.mkdir(parents=True,exist_ok=True)
        self.page.locator('#offline-downloads').scroll_into_view_if_needed()
        self.page.screenshot(path=str(output/'desktop.png'))
        self.page.set_viewport_size({'width':390,'height':844})
        self.page.locator('#offline-downloads').scroll_into_view_if_needed()
        self.page.screenshot(path=str(output/'mobile.png'))
        self.page.locator('#offline-select-all').check()
        self.page.locator('#offline-remove-selected').click()
        expect(self.page.locator('#offline-count')).to_have_text('0')
        self.assertTrue(self.page.evaluate('PiuOffline.isReady()'))
        self.assertEqual(self.page.evaluate('localStorage.getItem("offline-test-record")'),'keep')

    def test_failed_song_is_not_marked_and_retry_keeps_completed_songs(self):
        self.load()
        self.page.evaluate('PiuOffline.prepare()')
        self.server.broken_audio=True
        self.page.evaluate("window.downloadResult=PiuOffline.download(songsJson.children[0].children.slice(0,2),resources)")
        # evaluate waits for promises; the full interface has now been installed.
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),1)
        self.assertEqual(self.page.evaluate('downloadResult'),1)
        self.assertIn('Test1.wav (HTTP 503)',self.page.evaluate('PiuOffline.lastDownloadReport().failed[0].message'))
        self.assertEqual(self.page.evaluate('PiuOffline.lastDownloadReport().failed[0].title'),'Test 1')
        self.assertTrue(self.page.evaluate('PiuOffline.lastDownloadReport().finished'))
        self.assertEqual(self.page.evaluate("PiuOffline.list()[0].title"),'Test 0')
        self.server.broken_audio=False
        self.page.evaluate('PiuOffline.download(songsJson.children[0].children.slice(0,2),resources)')
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),2)
        self.assertEqual(self.page.evaluate("(async()=>{const names=await caches.keys();return names.filter(name=>name.includes(':song:')).length;})()"),2)
        self.context.set_offline(True)
        self.page.reload()
        self.page.wait_for_function('songsJson?.children[0].children.length===2')
        self.assertFalse(self.errors)

    def test_offline_result_theme_is_prepared_before_reveal_and_plays_without_new_download(self):
        self.load()
        self.page.evaluate('PiuOffline.prepare()')
        self.page.evaluate('PiuOffline.download(songsJson.children[0].children.slice(0,1),resources)')
        self.page.wait_for_function('!!navigator.serviceWorker.controller')
        self.context.set_offline(True)
        self.page.wait_for_function("PiuResultAssets.audio('theme').readyState>=3",timeout=15000)
        self.page.evaluate('PiuResultAssets.prepare()')
        before=self.page.evaluate("performance.getEntriesByType('resource').filter(r=>r.name.includes('PHOENIX_2_RESULT_GRADE.mp3')).length")
        self.page.evaluate("""()=>{
          window.preparedTheme=PiuResultAssets.audio('theme');
          const config=createSingleConfig();window.resultShownAt=performance.now();
          PiuResults.show({...config.record,config,previousBest:null,performance:{p:100,gr:0,go:0,b:0,m:0,maxCombo:100}});
        }""")
        self.page.wait_for_function("!preparedTheme.paused&&preparedTheme.currentTime>0",timeout=1500)
        self.assertLess(self.page.evaluate('performance.now()-resultShownAt'),1500)
        self.assertEqual(self.page.evaluate("performance.getEntriesByType('resource').filter(r=>r.name.includes('PHOENIX_2_RESULT_GRADE.mp3')).length"),before)
        self.page.wait_for_function("[...document.querySelectorAll('[data-judgment-art] img')].every(image=>image.complete&&image.naturalWidth>0)")
        self.page.evaluate("""()=>{
          const config=createSingleConfig();
          sessionStorage.setItem('piu_single_result',JSON.stringify({...config.record,config,previousBest:null,
            performance:{p:100,gr:0,go:0,b:0,m:0,maxCombo:100}}));
        }""")
        self.page.reload(wait_until='domcontentloaded')
        self.page.wait_for_function("document.body.classList.contains('results-active')")
        self.page.wait_for_function("PiuResultAssets.audio('theme').readyState>=3",timeout=1500)
        # A fresh document may require a real gesture despite having buffered audio.
        if self.page.evaluate("PiuResultAssets.audio('theme').paused"):
            self.page.locator('#score').click()
        self.page.wait_for_function("(()=>{const audio=PiuResultAssets.audio('theme');return audio.readyState>=3&&!audio.paused&&audio.currentTime>0;})()",timeout=1500)
        self.page.wait_for_function("!document.documentElement.classList.contains('restoring-result')")
        self.page.evaluate('PiuResults.close()')
        self.page.mouse.click(10,10)
        self.assertTrue(self.page.evaluate("PiuResultAssets.audio('theme').paused"))
        self.assertFalse(self.errors)

    def test_failed_interface_install_is_not_reported_ready(self):
        self.load()
        self.server.fail_shell=True
        message=self.page.evaluate("PiuOffline.prepare().then(()=> 'success',error=>error.message)")
        self.assertIn('não foi',message.lower())
        self.assertFalse(self.page.evaluate('PiuOffline.isReady()'))
        self.assertEqual(self.page.evaluate("(async()=> (await caches.keys()).filter(name=>name.includes(':shell:')).length)()"),0)
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),0)

    def test_cancel_and_quota_preserve_completed_downloads_and_player_data(self):
        self.load()
        self.page.evaluate('PiuOffline.prepare()')
        self.page.evaluate("""async()=>{
          localStorage.setItem('offline-player-data','keep');
          const put=Cache.prototype.put;
          Cache.prototype.put=function(key,response){if(String(key).endsWith('.wav'))throw new DOMException('Full','QuotaExceededError');return put.call(this,key,response);};
          try{await PiuOffline.download(songsJson.children[0].children.slice(0,1),resources);}
          catch(error){window.quotaMessage=error.message;}
          finally{Cache.prototype.put=put;}
        }""")
        self.assertIn('Espaço insuficiente',self.page.evaluate('quotaMessage'))
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),0)
        self.page.evaluate("""async()=>{
          const cancel=event=>{if(event.detail.text==='Baixando músicas…'&&event.detail.done===1)PiuOffline.cancel();};
          addEventListener('piu:downloadprogress',cancel);
          try{await PiuOffline.download(songsJson.children[0].children,resources);}
          catch(error){window.cancelMessage=error.message;}
          finally{removeEventListener('piu:downloadprogress',cancel);}
        }""")
        self.assertIn('cancelado',self.page.evaluate('cancelMessage'))
        completed=self.page.evaluate('PiuOffline.list().length')
        self.assertGreaterEqual(completed,1)
        self.assertLessEqual(completed,3)
        self.assertEqual(self.page.evaluate("(async()=> (await caches.keys()).filter(name=>name.includes(':song:')).length)()"),completed)
        self.assertEqual(self.page.evaluate('localStorage.getItem("offline-player-data")'),'keep')

    def test_interface_update_preserves_music_and_can_reopen_offline(self):
        self.load()
        self.page.evaluate('PiuOffline.prepare()')
        self.page.evaluate('PiuOffline.download(songsJson.children[0].children.slice(0,1),resources)')
        self.page.wait_for_function('!!navigator.serviceWorker.controller')
        version=json.loads((fixture.ROOT/'changelog.json').read_text(encoding='utf-8'))['version']
        parts=version.split('.')
        parts[-1]=str(int(parts[-1])+1)
        self.server.release='.'.join(parts)
        self.page.evaluate('PiuOffline.prepare()')
        self.page.evaluate('PiuOffline.activateUpdate()')
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),1)
        self.context.set_offline(True)
        self.page.reload()
        self.page.wait_for_function('selsong?.levels.length && chart_level!==null')
        expect(self.page.locator('[data-app-version]').first).to_have_text('v'+self.server.release)
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),1)
        self.page.locator('#arcade-insert').click()
        self.page.evaluate('loginContinue(false);play()')
        self.page.wait_for_url('**/localStage.html')
        self.page.wait_for_function("typeof engine!=='undefined' && engine?.stage?._playerStages[0]",timeout=25000)
        self.assert_receptors_render()
        self.assertFalse(self.errors)

    def test_subdirectory_and_selected_skin_are_available_offline(self):
        self.page.goto(self.origin+'/game/index.html?library=local')
        self.page.wait_for_function('selsong?.levels.length && chart_level!==null')
        self.page.locator('#arcade-insert').click()
        self.page.evaluate("loginContinue(false);PiuGameSettings.apply({...PiuGameSettings.read(),skin:'FIESTA2'})")
        self.page.evaluate('PiuOffline.prepare()')
        self.page.evaluate('PiuOffline.download(songsJson.children[0].children.slice(0,2),resources)')
        self.assertEqual(self.page.evaluate("(async()=> (await navigator.serviceWorker.getRegistration()).scope)()"),self.origin+'/game/')
        self.assertEqual(self.page.evaluate("(async()=> (await caches.keys()).filter(name=>name.includes(':skin:')).length)()"),1)
        self.context.set_offline(True)
        self.page.reload()
        self.page.wait_for_function('selsong?.levels.length && chart_level!==null')
        self.assertEqual(self.page.evaluate("PiuOffline.resolveSkin('FIESTA2')"),'FIESTA2')
        self.assertEqual(self.page.evaluate("PiuOffline.resolveSkin('NX2-DOG')"),'PHOENIX2')
        self.page.locator('#arcade-insert').click()
        self.page.evaluate('loginContinue(false);play()')
        self.page.wait_for_url('**/game/localStage.html')
        self.page.wait_for_function("typeof engine!=='undefined' && engine?.song?.context?.state==='running' && !document.documentElement.classList.contains('stage-loading')",timeout=25000)
        self.assertEqual(self.page.evaluate('config.noteskin'),'FIESTA2')
        self.assert_receptors_render()
        self.assertFalse(self.errors)

    def test_cancel_during_interface_preparation_cleans_partial_cache(self):
        self.load()
        result=self.page.evaluate("""async()=>{
          const cancel=event=>{if(event.detail.text==='Preparando o jogo para uso offline…'&&event.detail.done>=5)PiuOffline.cancel();};
          addEventListener('piu:downloadprogress',cancel);
          try{await PiuOffline.prepare();return 'success';}
          catch(error){return error.message;}
          finally{removeEventListener('piu:downloadprogress',cancel);}
        }""")
        self.assertIn('cancelado',result)
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),0)
        self.assertEqual(self.page.evaluate("(async()=> (await caches.keys()).filter(name=>name.includes(':shell:')).length)()"),0)

    def test_external_library_with_cors_reopens_and_plays_offline(self):
        class CorsHandler(fixture.Handler):
            def end_headers(self):
                self.send_header('Access-Control-Allow-Origin','*')
                super().end_headers()
        library_server=fixture.SelectionHTTPServer(('127.0.0.1',0),partial(CorsHandler,directory=str(fixture.ROOT)))
        for name in ['empty','delay','charts','difficulty_style','meter','mode_charts','phoenix_pack','index_requests','index_delay','index_error','audio']:
            setattr(library_server,name,getattr(self.server,name))
        Thread(target=library_server.serve_forever,daemon=True).start()
        self.server.remote_library=f'http://127.0.0.1:{library_server.server_port}'
        try:
            self.page.goto(self.origin+'/index.html')
            self.page.wait_for_function('selsong?.levels.length && chart_level!==null')
            self.assertEqual(self.page.evaluate('resources'),self.server.remote_library+'/piu-songs/')
            self.page.locator('#arcade-insert').click()
            self.page.evaluate('loginContinue(false)')
            self.page.evaluate('PiuOffline.prepare()')
            self.page.evaluate('PiuOffline.download(songsJson.children[0].children.slice(0,1),resources)')
            self.context.set_offline(True)
            self.page.reload()
            self.page.wait_for_function('selsong?.levels.length && chart_level!==null')
            self.assertEqual(self.page.evaluate('PiuOffline.list().length'),1)
            self.page.locator('#arcade-insert').click()
            self.page.evaluate('loginContinue(false);play()')
            self.page.wait_for_url('**/localStage.html')
            self.page.wait_for_function("typeof engine!=='undefined' && engine?.song?.context?.state==='running' && !document.documentElement.classList.contains('stage-loading')",timeout=25000)
            self.assertFalse(self.errors)
        finally:
            library_server.shutdown()
            library_server.server_close()

    def test_download_controls_translate_and_keep_keyboard_access(self):
        self.load()
        self.settings()
        self.page.evaluate("PiuI18n.setLanguage('en')")
        expect(self.page.locator('#offline-downloads h3')).to_have_text('Offline downloads')
        expect(self.page.locator('#offline-download-channels')).to_have_text('Download selected channels')
        expect(self.page.locator('#offline-download-channels')).to_be_disabled()
        self.page.locator('#offline-prepare').click()
        expect(self.page.locator('[data-offline-channel="arcade-mix"]')).to_be_enabled(timeout=120000)
        self.page.locator('[data-offline-channel="arcade-mix"]').focus()
        self.page.keyboard.press('Space')
        expect(self.page.locator('[data-offline-channel="arcade-mix"]')).to_be_checked()
        expect(self.page.locator('#offline-download-channels')).to_be_enabled()
        self.page.keyboard.press('Escape')
        expect(self.page.locator('#settingsMenu')).to_be_hidden()
        self.assertFalse(self.errors)

    def test_missing_art_does_not_block_song(self):
        self.load()
        self.page.evaluate('PiuOffline.prepare()')
        self.server.missing_art=True
        self.page.evaluate('PiuOffline.download(songsJson.children[0].children.slice(0,1),resources)')
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),1)
        self.assertEqual(self.page.evaluate('PiuOffline.list()[0].omittedImages.length'),1)
        self.context.set_offline(True)
        self.page.reload()
        self.page.wait_for_function('selsong?.levels.length && chart_level!==null')
        self.page.locator('#arcade-insert').click()
        self.page.evaluate('loginContinue(false);play()')
        self.page.wait_for_url('**/localStage.html')
        self.page.wait_for_function("typeof engine!=='undefined' && engine?.song?.context?.state==='running' && !document.documentElement.classList.contains('stage-loading')",timeout=25000)
        self.assertFalse(self.errors)

    def test_transient_audio_failure_retries_before_completing(self):
        self.load()
        self.page.evaluate('PiuOffline.prepare()')
        self.server.transient_audio=True
        self.page.evaluate('PiuOffline.download(songsJson.children[0].children.slice(0,1),resources)')
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),1)
        self.assertEqual(self.server.transient_attempts,3)
        self.assertFalse(self.errors)

    def test_old_png_header_uses_published_webp_and_missing_background_is_optional(self):
        self.server.legacy_art=True
        self.load()
        self.page.evaluate('PiuOffline.prepare()')
        self.page.evaluate('PiuOffline.download(songsJson.children[0].children.slice(0,1),resources)')
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),1)
        self.assertEqual(self.page.evaluate('PiuOffline.list()[0].omittedImages.length'),1)
        self.assertTrue(self.page.evaluate("PiuOffline.list()[0].files.some(file=>file.url.endsWith('/Title.webp'))"))
        self.assertFalse(any(path.endswith('/Title.PNG') for path in self.server.art_requests))
        self.assertFalse(any(path.endswith('/Missing-wide.png') for path in self.server.art_requests))
        self.assertFalse(self.errors)

    def test_missing_graphics_shows_load_error_instead_of_an_invisible_receptor(self):
        self.load()
        self.server.fail_graphics=True
        self.page.evaluate('play()')
        self.page.wait_for_url('**/localStage.html')
        expect(self.page.locator('#game-status')).to_contain_text('recursos gráficos (HTTP 503)')
        self.assertTrue(self.page.evaluate('engine===null && !gameplayProtected'))
        self.assertFalse(self.errors)

    def test_downloads_overlap_with_bounded_concurrency_and_skip_completed_songs(self):
        self.load()
        self.page.evaluate('PiuOffline.prepare()')
        self.page.evaluate("stopMusicPreview();actualMusic.removeAttribute('src');actualMusic.load()")
        self.server.audio_delay=.35
        result=self.page.evaluate("""async()=>{
          window.downloadProgress=[];window.cacheScans=0;
          const keys=CacheStorage.prototype.keys;
          CacheStorage.prototype.keys=function(){cacheScans++;return keys.call(this);};
          const progress=event=>{if(event.detail.text==='Baixando músicas…')downloadProgress.push(event.detail.done);};
          addEventListener('piu:downloadprogress',progress);
          try{return await PiuOffline.download(songsJson.children[0].children.slice(0,6),resources);}
          finally{CacheStorage.prototype.keys=keys;removeEventListener('piu:downloadprogress',progress);}
        }""")
        self.assertEqual(result,6)
        self.assertGreaterEqual(self.server.audio_peak,2,'Music transfers should overlap')
        self.assertLessEqual(self.server.audio_peak,3,'Keep network and memory use bounded')
        self.assertLessEqual(self.page.evaluate('cacheScans'),6,'Do not rescan every completed song')
        self.assertEqual(self.page.evaluate('downloadProgress'),list(range(7)))
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),6)
        requests=self.server.audio_requests
        result=self.page.evaluate('PiuOffline.download(songsJson.children[0].children.slice(0,6),resources)')
        self.assertEqual(result,0)
        self.assertEqual(self.server.audio_requests,requests)
        self.assertFalse(self.errors)

    def test_missing_audio_continues_the_channel_and_retries_only_failed_songs(self):
        self.load()
        self.settings()
        self.page.locator('#offline-prepare').click()
        expect(self.page.locator('[data-offline-channel="arcade-mix"]')).to_be_enabled(timeout=120000)
        self.server.missing_audio={1}
        self.server.audio_delay=.15
        self.page.locator('[data-offline-channel="arcade-mix"]').check()
        self.page.locator('#offline-download-channels').click()
        expect(self.page.locator('#offline-progress-text')).to_contain_text('11 músicas baixadas e 1 com falha',timeout=120000)
        expect(self.page.locator('#offline-count')).to_have_text('11')
        expect(self.page.locator('#offline-failure-count')).to_have_text('1')
        expect(self.page.locator('#offline-failure-list li')).to_have_count(1)
        expect(self.page.locator('#offline-failure-list')).to_contain_text('Test1.wav (HTTP 404)')
        self.assertEqual(self.server.missing_attempts,1)
        self.assertTrue(self.page.evaluate('PiuOffline.lastDownloadReport().finished'))
        self.assertEqual(self.page.evaluate('PiuOffline.lastDownloadReport().processed'),12)
        self.assertFalse(self.page.evaluate('PiuOffline.has(songsJson.children[0].children[1],resources)'))
        self.assertEqual(self.page.evaluate("(async()=> (await caches.keys()).filter(name=>name.includes(':song:')).length)()"),11)
        requests=self.server.audio_requests
        self.server.missing_audio.clear()
        self.page.locator('#offline-retry-failed').click()
        expect(self.page.locator('#offline-progress-text')).to_have_text('Download concluído: 1 música baixada.')
        expect(self.page.locator('#offline-count')).to_have_text('12')
        expect(self.page.locator('#offline-failures')).to_be_hidden()
        self.assertEqual(self.server.audio_requests,requests+1)
        self.assertEqual(self.page.evaluate('PiuOffline.lastDownloadReport().failed.length'),0)
        self.assertFalse(self.errors)


del base

if __name__=='__main__':
    unittest.main()
