"""Run: python tests/gameplay-bga.browser.py. Uses an isolated browser profile."""
import importlib.util
import sys
import unittest
from pathlib import Path
from playwright.sync_api import expect

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec)
spec.loader.exec_module(selection)

class GameplayBga(selection.SelectionBrowserTests):
    def open_game(self,mode,previous='on'):
        self.load()
        self.page.evaluate('''({mode,previous})=>{
          const config=createSingleConfig();config.autoplay=true;config.bga=mode;
          localStorage.setItem('last_bga',previous);
          sessionStorage.setItem('piu_single_config',JSON.stringify(config));
        }''',{'mode':mode,'previous':previous})
        self.page.goto(self.origin+'/localStage.html')
        self.page.wait_for_function("typeof engine!=='undefined'&&engine?.song?.source",timeout=20000)
        if self.page.locator('#start-game').count():self.page.locator('#start-game').click()
        self.page.wait_for_function('engine.song.readyToStart&&engine.song.getCurrentAudioTime(config.chartLevel)>0',timeout=15000)

    def test_on_plays_behind_notes_pauses_resumes_and_releases_on_exit(self):
        self.open_game('on','off')
        video=self.page.locator('#game-bga-video')
        self.page.wait_for_function("document.getElementById('game-bga-video')?.currentTime>.1")
        actual=video.evaluate('video=>({muted:video.muted,loop:video.loop,inline:video.playsInline,width:video.videoWidth,height:video.videoHeight,fit:getComputedStyle(video).objectFit})')
        self.assertEqual(actual,{'muted':True,'loop':True,'inline':True,'width':1280,'height':720,'fit':'cover'})
        self.assertEqual(self.page.evaluate('engine.renderer.getClearAlpha()'),0)
        self.assertTrue(self.page.evaluate('!engine.stage._bg||!engine.stage._bg.object.visible'))
        self.assertTrue(self.page.evaluate("Number(getComputedStyle(engine.renderer.domElement).zIndex)>Number(getComputedStyle(document.getElementById('game-bga')).zIndex)"))
        expect(self.page.locator('#game-bga')).to_have_attribute('aria-hidden','true')
        expect(video).to_have_css('pointer-events','none')
        for width,height in [(1280,800),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.assertTrue(video.evaluate('video=>{const r=video.getBoundingClientRect();return r.width===innerWidth&&r.height===innerHeight}'))
            self.page.screenshot(path=str(selection.ROOT/f'output/bga-gameplay-{width}.png'))
        self.page.locator('#game-pause-button').click()
        self.page.wait_for_function("engine.paused&&document.getElementById('game-bga-video').paused")
        before=video.evaluate('video=>video.currentTime')
        self.page.wait_for_timeout(250)
        self.assertAlmostEqual(video.evaluate('video=>video.currentTime'),before,places=2)
        self.page.locator('#game-resume').click()
        self.page.wait_for_function('(before)=>document.getElementById("game-bga-video").currentTime>before+.1',arg=before)
        # Invoke the actual abandonment path while keeping the test page available for cleanup assertions.
        actual=self.page.evaluate('''()=>{
          const video=document.getElementById('game-bga-video');
          window.returnFromOnlineBattle=()=>{};leaveGame();
          return {connected:video.isConnected,paused:video.paused,source:video.getAttribute('src')};
        }''')
        self.assertEqual(actual,{'connected':False,'paused':True,'source':None})
        self.assertFalse(self.errors)

    def test_video_delivers_regular_frames_during_gameplay(self):
        self.open_game('on')
        self.page.wait_for_function("document.getElementById('game-bga-video')?.currentTime>.1")
        metrics=self.page.evaluate('''()=>new Promise(resolve=>{
          const video=document.getElementById('game-bga-video'),samples=[];
          function frame(now,metadata){
            samples.push(metadata.mediaTime);
            if(samples.length>1&&metadata.mediaTime-samples[0]>=3){
              const gaps=samples.slice(1).map((time,i)=>time-samples[i]);
              const sorted=[...gaps].sort((a,b)=>a-b);
              resolve({fps:(samples.length-1)/(samples.at(-1)-samples[0]),
                medianInterval:sorted[Math.floor(sorted.length/2)],maxInterval:Math.max(...gaps),samples:samples.length});
            }else video.requestVideoFrameCallback(frame);
          }
          video.requestVideoFrameCallback(frame);
        })''')
        print('BGA frame cadence:',metrics)
        self.assertGreaterEqual(metrics['fps'],24,metrics)
        self.assertLess(metrics['medianInterval'],.04,metrics)
        self.assertLess(metrics['maxInterval'],.2,metrics)
        self.assertFalse(self.errors)

    def test_off_shows_the_song_banner_without_downloading_video(self):
        requested=[]
        self.page.on('request',lambda request:requested.append(request.url) if 'bga-phoenix2.mp4' in request.url else None)
        self.open_game('off','on')
        expect(self.page.locator('#game-bga-video')).to_have_count(0)
        self.assertTrue(self.page.evaluate('!engine.stage._bg||!engine.stage._bg.object.visible'))
        self.assertEqual(self.page.evaluate('engine.renderer.getClearAlpha()'),0)
        image=self.page.evaluate('engine.renderer.domElement.style.backgroundImage')
        self.assertIn(self.page.evaluate('config.record.banner_path||config.record.background_path'),image)
        self.assertNotIn('gradient',image)
        self.assertEqual(requested,[])
        self.assertFalse(self.errors)

    def test_dark_plays_video_with_a_separate_dark_layer_and_follows_pause(self):
        self.open_game('dark','on')
        video=self.page.locator('#game-bga-video')
        self.page.wait_for_function("document.getElementById('game-bga-video')?.currentTime>.1")
        expect(self.page.locator('#game-bga')).to_have_attribute('data-mode','dark')
        self.assertEqual(self.page.locator('#game-bga').evaluate("node=>getComputedStyle(node,'::after').backgroundColor"),'rgba(0, 0, 0, 0.65)')
        self.assertEqual(self.page.evaluate("getComputedStyle(engine.renderer.domElement).filter"),'none')
        self.assertEqual(self.page.evaluate('engine.renderer.domElement.style.backgroundImage'),'')
        self.assertTrue(self.page.evaluate("Number(getComputedStyle(engine.renderer.domElement).zIndex)>Number(getComputedStyle(document.getElementById('game-bga')).zIndex)"))
        self.page.screenshot(path=str(selection.ROOT/'output/bga-dark-gameplay.png'))
        self.page.locator('#game-pause-button').click()
        self.page.wait_for_function("document.getElementById('game-bga-video').paused&&engine.paused")
        before=video.evaluate('video=>video.currentTime')
        self.page.wait_for_timeout(200)
        self.assertAlmostEqual(video.evaluate('video=>video.currentTime'),before,places=2)
        self.page.locator('#game-resume').click()
        self.page.wait_for_function('(before)=>document.getElementById("game-bga-video").currentTime>before+.1',arg=before)
        self.assertFalse(self.errors)

    def test_touchpad_preview_uses_dark_video_and_releases_it_when_disposed(self):
        self.open_frozen_stage('pump-single',True,{'bga':'dark'})
        expect(self.page.locator('#game-bga')).to_have_attribute('data-mode','dark')
        self.page.wait_for_function("document.getElementById('game-bga-video').readyState>=2")
        actual=self.page.evaluate('''()=>{
          const video=document.getElementById('game-bga-video');disposePreview();
          return {connected:video.isConnected,paused:video.paused,source:video.getAttribute('src')};
        }''')
        self.assertEqual(actual,{'connected':False,'paused':True,'source':None})
        self.assertFalse(self.errors)

    def test_failed_video_keeps_the_static_fallback_and_does_not_stop_the_song(self):
        self.context.route('**/assets/videos/bga-phoenix2.mp4*',lambda route:route.abort())
        self.open_game('on')
        expect(self.page.locator('#game-bga')).not_to_have_class('is-ready')
        self.assertIn('mainLogo_phx2.webp',self.page.locator('#game-bga').evaluate('node=>getComputedStyle(node).backgroundImage'))
        self.assertGreater(self.page.evaluate('engine.song.getCurrentAudioTime(config.chartLevel)'),0)
        self.assertFalse(self.errors)

if __name__=='__main__':
    suite=unittest.TestSuite(GameplayBga(name) for name in GameplayBga.__dict__ if name.startswith('test_'))
    result=unittest.TextTestRunner(verbosity=2).run(suite)
    sys.exit(not result.wasSuccessful())
