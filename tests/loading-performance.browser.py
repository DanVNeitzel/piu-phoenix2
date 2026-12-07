"""Loading boundaries, optimized media and on-demand sharing: run with Python/Playwright."""
import importlib.util
import json
import sys
import unittest
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec)
spec.loader.exec_module(selection)


class Loading(selection.SelectionBrowserTests):
    def show_result(self):
        self.page.evaluate("""()=>{
          const config=createSingleConfig();
          PiuResults.show({...config.record,config,previousBest:null,score:970000,
            performance:{p:100,gr:4,go:1,b:0,m:0,maxCombo:100}});
          PiuResults.finishCount();
        }""")

    def test_opening_defers_results_next_stage_and_capture_library(self):
        requested=[]
        self.page.on('request',lambda request:requested.append(urlsplit(request.url).path))
        self.page.goto(self.origin+'/index.html?library=local',wait_until='networkidle',timeout=30000)
        self.page.wait_for_function("document.getElementById('arcade-opening-video')?.readyState>=2")
        forbidden=['html2canvas.min.js','NEXT_STAGE.webp','NEXT_STAGE_bg.webp','PHOENIX2_NEXT_STAGE.webp',
                   'PHOENIX_2_NEXT_STAGE.mp3','PERFECT.webp','GREAT.webp','GOOD.webp','BAD.webp','MISS.webp','grades/f.webp']
        for filename in forbidden:
            self.assertFalse(any(path.endswith('/'+filename) for path in requested),filename)
        self.assertTrue(any(path.endswith('/mainLogo_phx2.webp') for path in requested))
        video=self.page.locator('#arcade-opening-video').evaluate("v=>({width:v.videoWidth,height:v.videoHeight,muted:v.muted,playing:!v.paused,time:v.currentTime})")
        self.assertEqual((video['width'],video['height']),(1920,1080))
        self.assertTrue(video['muted'] and video['playing'])
        self.page.wait_for_timeout(300)
        self.assertGreater(self.page.locator('#arcade-opening-video').evaluate('v=>v.currentTime'),video['time'])
        resources=self.page.evaluate('performance.getEntriesByType("resource").map(r=>({url:r.name,bytes:r.encodedBodySize,type:r.initiatorType}))')
        resources=[r for r in resources if r['url'].startswith(self.origin+'/')]
        output=selection.ROOT/'output/loading-optimization';output.mkdir(parents=True,exist_ok=True)
        (output/'initial-load.json').write_text(json.dumps({'bytes':sum(r['bytes'] for r in resources),'resources':resources},indent=2),encoding='utf-8')
        self.page.screenshot(path=str(output/'opening-optimized.png'))
        self.assertFalse(self.errors)

    def test_song_confirmation_prepares_art_without_waiting_for_it(self):
        self.load()
        self.page.locator('#online-song .active:not(.wheel-ghost)').click()
        expect(self.page.locator('#confirmPlayModal')).to_be_visible()
        blocked=[]
        self.context.route('**/assets/img/phx2/NEXT_STAGE_bg.webp*',lambda route:blocked.append(route))
        self.page.evaluate('window.play=()=>false')
        self.page.locator('#ps-confirm').click()
        expect(self.page.locator('#ps-launch')).to_be_visible()
        self.page.wait_for_function("document.querySelector('#next-stage img').hasAttribute('src')")
        self.page.wait_for_function("[...document.querySelectorAll('[data-judgment-art] img')].every(image=>image.hasAttribute('src'))")
        self.assertTrue(blocked)
        # Asset downloads must not hold the three-second banner indefinitely.
        expect(self.page.locator('#ps-launch')).to_be_hidden(timeout=5000)
        for route in blocked:route.abort()
        self.assertFalse(self.errors)

    def test_share_library_loads_on_demand_and_can_retry_after_failure(self):
        self.load();self.show_result()
        self.assertEqual(self.page.evaluate('typeof html2canvas'),'undefined')
        pattern='**/html2canvas.min.js*'
        self.context.route(pattern,lambda route:route.abort())
        self.page.locator('#resultExport').click()
        expect(self.page.locator('#result-share-loading')).to_be_hidden()
        expect(self.page.locator('#resultExport')).to_be_enabled()
        self.context.unroute(pattern)
        self.page.locator('#resultExport').click()
        expect(self.page.locator('#result-share-preview')).to_be_visible(timeout=15000)
        self.assertTrue(self.page.locator('#result-share-image').evaluate('image=>image.complete&&image.naturalWidth>0'))
        self.assertEqual(self.page.locator('script[src*="html2canvas.min.js"]').count(),1)
        self.assertFalse(self.errors)


for name in dir(selection.SelectionBrowserTests):
    if name.startswith('test_'):setattr(Loading,name,None)

if __name__=='__main__':unittest.main()
