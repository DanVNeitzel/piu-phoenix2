"""Check wide and portrait song selection layouts."""
import importlib.util
import sys
import unittest
from pathlib import Path
from playwright.sync_api import expect

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec);spec.loader.exec_module(selection)

class WideSelection(selection.SelectionBrowserTests):
    def test_portrait_command_icons_stay_inside_the_rail(self):
        self.page.set_viewport_size({'width':390,'height':844})
        self.load()
        for width,height in [(390,844),(320,568),(768,1024)]:
            self.page.set_viewport_size({'width':width,'height':height})
            for extra in [False,True]:
                self.page.evaluate('(extra)=>PiuGameSettings.apply({...PiuGameSettings.read(),autoplay:extra,vanish:extra,fd:extra,hj:extra,bga:extra?"dark":"on"})',extra)
                self.page.wait_for_timeout(100)
                clipped=self.page.locator('#desktop-options').evaluate("""rail=>{
                  const r=rail.getBoundingClientRect();
                  return [...rail.querySelectorAll('button:not([hidden])')].filter(button=>{
                    const b=button.getBoundingClientRect();
                    const art=button.querySelector('.command-icon-art')?.getBoundingClientRect();
                    return b.left<r.left||b.right>r.right+.5||art&&(art.left<r.left||art.right>r.right+.5);
                  }).map(button=>button.getAttribute('aria-label'));
                }""")
                self.assertEqual(clipped,[],(width,height,extra,clipped))
                self.assertTrue(self.page.locator('#desktop-options').evaluate('rail=>{rail.scrollTop=rail.scrollHeight;const r=rail.getBoundingClientRect(),last=[...rail.querySelectorAll("button:not([hidden])")].at(-1).getBoundingClientRect();return last.bottom<=r.bottom+.5}'))
        self.page.set_viewport_size({'width':390,'height':844})
        self.page.evaluate('PiuGameSettings.apply({...PiuGameSettings.read(),autoplay:false,vanish:false,fd:false,hj:false,bga:"on"})')
        self.page.locator('#desktop-options').evaluate('rail=>rail.scrollTop=0')
        self.page.screenshot(path=str(selection.ROOT/'output/selection-portrait-icons.png'))
        self.assertFalse(self.errors)

    def test_wide_song_selection(self):
        self.server.meter=10
        self.page.set_viewport_size({'width':1054,'height':450})
        self.load()
        self.page.evaluate("PiuProfiles.create('SIRDANIEL',PiuProfiles.avatars[0]);localStorage.setItem(PiuProfiles.storageKey('last_playCount'),'1');getInfoPlayer()")
        self.page.wait_for_timeout(300)
        actual=self.page.evaluate("""() => {
          const rect=s=>document.querySelector(s).getBoundingClientRect();
          const player=rect('#playerLog'),options=rect('#desktop-options'),title=rect('.songDetails');
          const card=rect('#online-song .active'),level=rect('#level'),footer=rect('#desktop-footer');
          const buttons=[...document.querySelectorAll('#desktop-options button:not([hidden])')];
          return {
            header:player.left>80&&player.left<95&&player.width>400&&player.width<430,
            rows:buttons.every(button=>Math.abs(button.getBoundingClientRect().y-options.y)<1),
            separated:player.bottom<options.top&&title.bottom<card.top&&card.bottom<level.top&&level.bottom<footer.top,
            center:Math.abs(card.x+card.width/2-innerWidth/2)<2,
            cards:[...document.querySelectorAll('#online-song .listSong')].map(e=>e.getBoundingClientRect()).filter(r=>r.left>=innerWidth*.054&&r.right<=innerWidth*.946).length,
            name:document.getElementById('nameUserGame').scrollWidth<=document.getElementById('nameUserGame').clientWidth,
            square:Math.abs(rect('#level .active').width-rect('#level .active').height)<1,
            viewport:document.documentElement.scrollWidth<=innerWidth&&footer.bottom<=innerHeight
          };
        }""")
        for key in ['header','rows','separated','center','name','square','viewport']:self.assertTrue(actual[key],(key,actual))
        self.assertEqual(actual['cards'],7,actual)
        for button,expected in [('#arrowSongLeft',11),('#arrowSongRight',0)]:
            self.page.locator(button).click()
            self.page.wait_for_function('(index)=>songIndex===index && chart_level!==null',arg=expected)
            self.page.wait_for_timeout(250)
            self.assertAlmostEqual(self.page.locator('#online-song .active').evaluate('node=>{const r=node.getBoundingClientRect();return r.x+r.width/2}'),527,delta=2)
        self.page.locator('#online-song .active:not(.wheel-ghost)').click()
        expect(self.page.locator('#confirmPlayModal')).to_be_visible()
        expect(self.page.locator('#ps-player-slot #playerLog')).to_be_visible()
        self.page.locator('#ps-back').click()
        expect(self.page.locator('#confirmPlayModal')).to_be_hidden()
        expect(self.page.locator('#selector #playerLog')).to_be_visible()
        for locale in ['en','es','pt-BR']:
            self.page.evaluate('(language)=>PiuI18n.setLanguage(language)',locale)
            self.assertTrue(self.page.locator('#desktop-footer').evaluate('node=>node.scrollWidth<=node.clientWidth'))
        self.page.screenshot(path=str(selection.ROOT/'output/selection-wide.png'))
        for width,height in [(1280,800),(844,390),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.wait_for_timeout(150)
            self.assertEqual(self.page.evaluate("getComputedStyle(document.body).getPropertyValue('--wide-song-card').trim()"),'')
            expect(self.page.locator('#online-song .active:not(.wheel-ghost)')).to_be_in_viewport()
        self.assertFalse(self.errors)

    def test_wide_selection_preserves_extra_modifiers_and_basic_levels(self):
        self.server.mode_charts=True
        self.page.set_viewport_size({'width':1054,'height':450})
        self.load()
        self.page.evaluate("PiuGameSettings.apply({...PiuGameSettings.read(),autoplay:true,hj:true,vanish:true,fd:true,bga:'dark',rush:1.2})")
        self.assertTrue(self.page.locator('#desktop-options').evaluate('node=>{const r=node.getBoundingClientRect();return r.right<=innerWidth&&r.bottom<document.querySelector("#online-song").getBoundingClientRect().top}'))
        self.page.evaluate('PiuModes.startBasic()')
        self.page.wait_for_function('chart_level!==null')
        expect(self.page.locator('#level .listStep')).to_have_count(3)
        expect(self.page.locator('#level .active')).to_be_in_viewport()
        self.assertFalse(self.errors)

for name in dir(selection.SelectionBrowserTests):
    if name.startswith('test_'):setattr(WideSelection,name,None)

if __name__=='__main__':unittest.main()
