"""Run with: python tests/song-launch.browser.py."""
import importlib.util
import sys
import re
import unittest
from datetime import datetime, timezone, timedelta
from pathlib import Path
from playwright.sync_api import expect

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec)
spec.loader.exec_module(selection)


class SongLaunch(selection.SelectionBrowserTests):
    def open_confirmation(self):
        self.server.mode_charts=True
        self.load()
        self.page.locator('#online-song .active:not(.wheel-ghost)').click()
        expect(self.page.locator('#confirmPlayModal')).to_be_visible()
        self.page.locator('#ps-background').evaluate('image=>image.decode()')
        moment=datetime(2026,12,5,12,tzinfo=timezone.utc)
        self.page.clock.install(time=moment)
        self.page.clock.pause_at(moment+timedelta(seconds=1))

    def test_banner_and_selected_level_stay_visible_for_three_seconds_then_navigate(self):
        self.open_confirmation()
        self.page.locator('#ps-levels [data-chart="4"]').click()
        self.page.route('**/localStage.html',lambda route:route.fulfill(body='<html><body>Gameplay</body></html>',content_type='text/html'))
        self.page.evaluate("""()=>{
          const original=play;
          window.launchPlayCalls=0;
          window.play=()=>{launchPlayCalls++;sessionStorage.setItem('launchElapsed',String(performance.now()-window.launchClicked));return original()};
          window.launchClicked=performance.now();
        }""")
        self.page.locator('#ps-confirm').click()
        expect(self.page.locator('#ps-launch')).to_be_visible()
        expect(self.page.locator('#ps-launch-badge .ps-large-level')).to_have_class(re.compile('ps-double'))
        expect(self.page.locator('#ps-launch-badge .level-art-fallback').last).to_have_text('08')
        for width,height in [(1920,1080),(1280,800),(1054,450),(844,390),(768,1024),(390,844),(320,568)]:
            self.page.set_viewport_size({'width':width,'height':height})
            bounds=self.page.evaluate("""()=>{
              const image=document.querySelector('.ps-launch-art').getBoundingClientRect();
              const badge=document.querySelector('#ps-launch-badge').getBoundingClientRect();
              const source=document.getElementById('ps-launch-image');
              return {fills:Math.abs(image.left)<1&&Math.abs(image.top)<1&&Math.abs(image.width-innerWidth)<1&&Math.abs(image.height-innerHeight)<1,
                proportionalCrop:getComputedStyle(source).objectFit==='cover',
                readable:badge.width>=88&&badge.width<=220&&Math.abs(badge.width-badge.height)<1,
                bottomRight:badge.left>image.left+image.width/2&&badge.top>image.top+image.height/2&&badge.right<=image.right&&badge.bottom<=image.bottom};
            }""")
            self.assertTrue(all(bounds.values()),(width,height,bounds))
        self.page.evaluate('PiuPrestart.start();PiuPrestart.start()')
        self.page.clock.run_for(2900)
        self.assertEqual(self.page.evaluate('launchPlayCalls'),0)
        expect(self.page.locator('#ps-launch')).to_be_visible()
        self.page.clock.run_for(200)
        self.page.wait_for_url('**/localStage.html')
        elapsed=float(self.page.evaluate("sessionStorage.getItem('launchElapsed')"))
        self.assertGreaterEqual(elapsed,3000)
        self.assertLess(elapsed,3100)
        saved=self.page.evaluate("JSON.parse(sessionStorage.getItem('piu_single_config'))")
        self.assertEqual(saved['chartLevel'],4)
        self.assertFalse(self.errors)

    def test_failed_navigation_restores_confirmation_and_allows_retry(self):
        self.open_confirmation()
        self.page.evaluate('window.play=()=>false')
        self.page.locator('#ps-confirm').click()
        self.page.clock.run_for(3100)
        expect(self.page.locator('#ps-launch')).to_be_hidden()
        expect(self.page.locator('#ps-confirm')).to_be_enabled()
        expect(self.page.locator('#ps-error')).to_be_visible()
        self.assertFalse(self.page.locator('#ps-screen').evaluate('screen=>screen.inert'))
        self.page.locator('#ps-confirm').click()
        expect(self.page.locator('#ps-launch')).to_be_visible()
        self.assertFalse(self.errors)


for name in dir(selection.SelectionBrowserTests):
    if name.startswith('test_'):setattr(SongLaunch,name,None)

if __name__=='__main__':unittest.main()
