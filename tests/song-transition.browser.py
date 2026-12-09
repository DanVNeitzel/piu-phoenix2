"""Directional song feedback with real selection handlers in an isolated browser."""
import importlib.util
import re
import sys
import unittest
from pathlib import Path
from playwright.sync_api import expect

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec)
spec.loader.exec_module(selection)


class SongTransition(selection.SelectionBrowserTests):
    def test_next_previous_and_wrap_keep_the_selected_song(self):
        self.load()
        effect=self.page.locator('#song-transition')
        self.page.wait_for_function("[...document.querySelectorAll('#song-transition img')].every(img=>img.complete&&img.naturalWidth>0)")
        expect(effect).to_be_hidden()
        for key,index,direction,word in [('ArrowRight',1,'next','NEXT'),('ArrowLeft',0,'previous','PREVIOUS'),
                                         ('ArrowLeft',11,'previous','PREVIOUS'),('ArrowRight',0,'next','NEXT')]:
            self.page.keyboard.press(key)
            expect(effect).to_be_visible()
            expect(effect).to_have_attribute('data-direction',direction)
            expect(effect).to_have_class(re.compile(r'\bhas-art\b'))
            expect(effect.locator('span')).to_have_text(word)
            self.assertEqual(self.page.evaluate('songIndex'),index)
        expect(effect).to_be_hidden(timeout=2000)
        self.page.wait_for_function('selsong?.meta.TITLE==="Test 0"')
        self.aligned()
        self.assertFalse(self.errors)

    def test_click_and_mobile_controls_and_no_animation_queue(self):
        self.load()
        effect=self.page.locator('#song-transition')
        for width,height in [(1280,800),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.locator('#arrowSongRight').click()
            expect(effect).to_have_attribute('data-direction','next')
            expect(effect).to_be_visible()
            self.page.screenshot(path=str(selection.ROOT/f'output/song-next-{width}.png'))
            self.page.locator('#arrowSongLeft').click()
            expect(effect).to_have_attribute('data-direction','previous')
            self.assertEqual(effect.evaluate('node=>getComputedStyle(node).pointerEvents'),'none')
        self.page.evaluate("""()=>{
          for(let n=0;n<20;n++)document.getElementById(n%2?'arrowSongLeft':'arrowSongRight').click();
        }""")
        expect(effect).to_be_hidden(timeout=2000)
        self.assertEqual(self.page.evaluate('songIndex'),0)
        self.assertEqual(self.page.locator('#song-transition').count(),1)
        self.assertFalse(self.errors)

    def test_reduced_motion_and_channel_leave_cancel_effect(self):
        self.load()
        self.page.emulate_media(reduced_motion='reduce')
        self.page.keyboard.press('ArrowRight')
        expect(self.page.locator('#song-transition')).to_be_hidden()
        self.assertEqual(self.page.evaluate('songIndex'),1)
        self.page.emulate_media(reduced_motion='no-preference')
        self.page.keyboard.press('ArrowLeft')
        expect(self.page.locator('#song-transition')).to_be_visible()
        self.page.evaluate('selectChannel(true)')
        expect(self.page.locator('#song-transition')).to_be_hidden()
        self.assertFalse(self.errors)

    def test_unavailable_art_keeps_text_and_chart_navigation(self):
        self.context.route('**/phx2_next.webp',lambda route:route.abort())
        self.load()
        self.page.keyboard.press('ArrowRight')
        expect(self.page.locator('#song-transition .song-transition-label')).to_be_visible()
        self.page.wait_for_function('selsong?.meta.TITLE==="Test 1"')
        self.assertFalse(self.errors)

    def test_card_click_and_touch_scroll_follow_the_direction(self):
        self.load()
        cards=self.page.locator('#online-song .listSong:not(.wheel-ghost)')
        cards.nth(4).evaluate('node=>node.click()')
        expect(self.page.locator('#song-transition')).to_have_attribute('data-direction','next')
        cards.nth(2).evaluate('node=>node.click()')
        expect(self.page.locator('#song-transition')).to_have_attribute('data-direction','previous')
        self.page.set_viewport_size({'width':390,'height':844})
        self.aligned()
        self.page.evaluate("""()=>{
          const wheel=document.getElementById('online-song');
          wheel.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true}));
          const target=wheel.querySelectorAll('.listSong:not(.wheel-ghost)')[5];
          wheel.scrollTo({left:target.offsetLeft-(wheel.clientWidth-target.offsetWidth)/2,behavior:'instant'});
          window.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',bubbles:true}));
        }""")
        self.page.wait_for_function('songIndex===5')
        expect(self.page.locator('#song-transition')).to_have_attribute('data-direction','next')
        expect(self.page.locator('#song-transition')).to_be_visible()
        self.assertFalse(self.errors)


if __name__=='__main__':
    suite=unittest.TestSuite(SongTransition(name) for name in SongTransition.__dict__ if name.startswith('test_'))
    result=unittest.TextTestRunner(verbosity=2).run(suite)
    sys.exit(not result.wasSuccessful())
