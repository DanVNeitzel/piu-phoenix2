"""Run: python tests/title-unlock.browser.py. Captures preview without player data."""
import importlib.util
import io
import sys
import unittest
from pathlib import Path
from PIL import Image
from playwright.sync_api import expect

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec)
spec.loader.exec_module(selection)


class TitleUnlock(selection.SelectionBrowserTests):
    def test_preview_layout_and_animation_capture(self):
        self.page.set_viewport_size({'width':960,'height':600})
        self.page.goto(self.origin+'/title-preview.html')
        screen=self.page.locator('#title-unlock')
        expect(screen).to_be_visible()
        screen.locator('img').evaluate_all('images=>Promise.all(images.map(image=>image.decode()))')
        self.page.clock.install()
        self.page.clock.pause_at(self.page.evaluate('Date.now()')+100)
        # Restart for a deterministic capture from the beginning.
        self.page.evaluate('PiuTitleUnlock.cancel();PiuTitleUnlock.preview()')
        expect(screen).to_be_visible()
        frames=[]
        for i in range(28):
            screen.evaluate('(node,time)=>node.getAnimations({subtree:true}).forEach(animation=>{animation.pause();animation.currentTime=time})',i*160)
            frames.append(Image.open(io.BytesIO(self.page.screenshot())).convert('RGB'))
        output=selection.ROOT/'output'
        output.mkdir(exist_ok=True)
        frames[10].save(output/'title-unlock-preview.png')
        frames[0].save(output/'title-unlock-preview.gif',save_all=True,append_images=frames[1:],duration=160,loop=0)
        for width,height in [(1920,1080),(1280,800),(844,390),(390,844),(320,568)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.evaluate('PiuTitleUnlock.cancel();PiuTitleUnlock.preview()')
            expect(screen).to_be_visible()
            screen.locator('img').evaluate_all('images=>Promise.all(images.map(image=>image.decode()))')
            screen.evaluate('node=>node.getAnimations({subtree:true}).forEach(animation=>{animation.pause();animation.currentTime=1500})')
            bounds=screen.locator('.title-unlock-name').evaluate('node=>{const r=node.getBoundingClientRect();return {x:r.x,right:r.right,y:r.y,bottom:r.bottom,scroll:node.scrollWidth,width:node.clientWidth,font:getComputedStyle(node).fontSize}}')
            if width==390:self.page.screenshot(path=str(output/'title-unlock-mobile.png'))
            self.assertTrue(bounds['x']>=0 and bounds['right']<=width and bounds['y']>=0 and bounds['bottom']<=height and bounds['scroll']<=bounds['width'],(width,height,bounds))
            self.assertTrue(screen.locator('img').evaluate_all('images=>images.every(image=>image.complete&&image.naturalWidth>0)'))
            self.assertEqual(screen.locator('.title-unlock-background').evaluate('node=>Math.round(node.getBoundingClientRect().left)'),0)
            if height>width:
                self.assertTrue(screen.evaluate('''node=>{
                  const rect=selector=>node.querySelector(selector).getBoundingClientRect();
                  const scene=rect('.title-unlock-scene'),heading=rect('.title-unlock-heading'),name=rect('.title-unlock-name'),player=rect('.title-unlock-player'),character=rect('.title-unlock-character');
                  return scene.height===innerHeight&&heading.bottom<name.top&&name.bottom<=player.top+1&&player.bottom<=character.top+1&&character.bottom<=innerHeight+1&&node.querySelector('.title-unlock-character').currentSrc.endsWith('chibi_phoenix_2_mobile.webp');
                }'''))
        self.assertFalse(self.errors)

    def test_mobile_exit_directions_and_fades(self):
        self.page.set_viewport_size({'width':390,'height':844})
        self.page.goto(self.origin+'/title-preview.html')
        screen=self.page.locator('#title-unlock')
        expect(screen).to_be_visible()
        screen.locator('img').evaluate_all('images=>Promise.all(images.map(image=>image.decode()))')
        self.page.clock.install()
        self.page.clock.pause_at(self.page.evaluate('Date.now()')+100)
        def sample(time):
            screen.evaluate('(node,time)=>node.getAnimations({subtree:true}).forEach(animation=>{animation.pause();animation.currentTime=time})',time)
            return screen.evaluate('''node=>{
              const heading=node.querySelector('.title-unlock-heading'),character=node.querySelector('.title-unlock-character');
              return {heading:heading.getBoundingClientRect().left,character:character.getBoundingClientRect().left,
                characterRight:character.getBoundingClientRect().right,player:Number(getComputedStyle(node.querySelector('.title-unlock-player')).opacity),
                background:Number(getComputedStyle(node.querySelector('.title-unlock-scene'),'::before').opacity),
                opacity:getComputedStyle(node).opacity,transform:getComputedStyle(node).transform};
            }''')
        held=sample(1500)
        exiting=sample(4100)
        self.assertGreater(exiting['heading'],held['heading'])
        self.assertLess(exiting['character'],held['character'])
        self.assertTrue(0<exiting['player']<1)
        self.assertTrue(0<exiting['background']<1)
        self.assertEqual(exiting['opacity'],'1')
        self.assertEqual(exiting['transform'],'none')
        gone=sample(4400)
        self.assertGreaterEqual(gone['heading'],390)
        self.assertLessEqual(gone['characterRight'],0)
        self.assertEqual(gone['player'],0)
        self.assertEqual(gone['background'],0)
        self.assertFalse(self.errors)

    def test_real_grant_queue_keyboard_and_no_repeat(self):
        self.load()
        self.page.evaluate("""()=>{
          PiuProfiles.create('Conquista',PiuProfiles.avatars[0]);
          localStorage.setItem(PiuProfiles.storageKey('last_playCount'),'100');
          const ids=PiuTitles.recalculate();PiuTitles.notify(ids);PiuTitles.notify(ids);
          window.titleShortcutHits=0;
          document.addEventListener('keydown',()=>titleShortcutHits++);
        }""")
        screen=self.page.locator('#title-unlock')
        expect(screen).to_be_visible()
        expect(screen.locator('.title-unlock-name')).to_have_text('GOLD MEMBER')
        self.page.keyboard.press('Enter')
        expect(screen).not_to_be_visible()
        self.assertEqual(self.page.evaluate('titleShortcutHits'),0)
        self.assertEqual(self.page.evaluate('PiuTitles.recalculate().length'),0)
        self.page.evaluate("PiuTitleUnlock.show([{id:'one',name:'ONE'},{id:'two',name:'TWO'}])")
        expect(screen.locator('.title-unlock-name')).to_have_text('ONE')
        self.page.keyboard.press('Enter')
        expect(screen.locator('.title-unlock-name')).to_have_text('TWO')
        self.page.keyboard.press('Escape')
        expect(screen).not_to_be_visible()
        self.page.clock.install()
        self.page.evaluate('PiuTitleUnlock.preview()')
        expect(screen).to_be_visible()
        self.page.clock.run_for(4500)
        expect(screen).not_to_be_visible()
        self.assertFalse(self.errors)

    def test_title_waits_for_result_images_and_award_animation(self):
        self.load()
        self.page.evaluate('''()=>{
          const decode=HTMLImageElement.prototype.decode;
          window.releaseTitleResultArt=[];
          HTMLImageElement.prototype.decode=function(){
            if(this.id==='gradeResult')return new Promise(resolve=>releaseTitleResultArt.push(resolve));
            return decode.call(this);
          };
          const config=createSingleConfig();
          PiuResults.show({...config.record,config,previousBest:null,score:985000,
            performance:{p:300,gr:4,go:0,b:0,m:0,maxCombo:304}});
          PiuTitleUnlock.preview();
        }''')
        screen=self.page.locator('#title-unlock')
        expect(screen).not_to_be_visible()
        self.page.evaluate('''()=>{
          PiuResults.finishCount();
          document.getElementById('performance').getAnimations({subtree:true}).forEach(animation=>{
            if(Number.isFinite(animation.effect.getComputedTiming().endTime)){animation.pause();animation.currentTime=0;}
          });
        }''')
        self.page.wait_for_function('releaseTitleResultArt.length>=2')
        expect(screen).not_to_be_visible()
        self.page.evaluate('releaseTitleResultArt.forEach(resolve=>resolve())')
        self.page.wait_for_timeout(80)
        expect(screen).not_to_be_visible()
        self.page.evaluate("document.getElementById('performance').getAnimations({subtree:true}).filter(animation=>Number.isFinite(animation.effect.getComputedTiming().endTime)).forEach(animation=>animation.finish())")
        expect(screen).to_be_visible()
        self.assertFalse(self.errors)

    def test_title_waits_for_pumbility_and_cancels_when_result_closes(self):
        self.load()
        self.page.evaluate('''()=>{
          PiuProfiles.create('Conquista após promoção',PiuProfiles.avatars[0]);
          const config=createSingleConfig();
          window.titlePromotionFixture={...config.record,config,previousBest:null,score:985000,
            performance:{p:300,gr:4,go:0,b:0,m:0,maxCombo:304},ability:{total:12500,gain:31}};
          PiuResults.show(titlePromotionFixture);PiuTitleUnlock.preview();PiuResults.finishCount();
        }''')
        screen=self.page.locator('#title-unlock')
        expect(self.page.locator('#resultAbilityPromotion')).to_be_visible()
        expect(screen).not_to_be_visible()
        expect(self.page.locator('#resultAbilityPromotion')).to_be_hidden()
        expect(screen).to_be_visible()
        self.page.keyboard.press('Escape')
        self.page.evaluate('PiuResults.show(titlePromotionFixture);PiuTitleUnlock.preview();PiuResults.finishCount();PiuResults.close()')
        self.page.wait_for_timeout(2700)
        expect(screen).not_to_be_visible()
        self.assertFalse(self.errors)

    def test_waits_for_presentation_and_reduced_motion(self):
        self.load()
        self.page.set_viewport_size({'width':390,'height':844})
        self.page.emulate_media(reduced_motion='reduce')
        self.page.evaluate("""()=>{
          document.body.classList.add('results-active');
          PiuResults.whenPresentationFinished=()=>new Promise(resolve=>window.finishTitlePresentation=()=>resolve(true));
          PiuTitleUnlock.preview();
        }""")
        screen=self.page.locator('#title-unlock')
        expect(screen).not_to_be_visible()
        self.page.evaluate('finishTitlePresentation()')
        expect(screen).to_be_visible()
        self.assertEqual(screen.locator('.title-unlock-character').evaluate('node=>getComputedStyle(node).animationName'),'none')
        self.assertEqual(screen.locator('.title-unlock-scene').evaluate('node=>getComputedStyle(node,"::before").animationName'),'none')
        self.page.keyboard.press('Escape')
        expect(screen).not_to_be_visible()
        self.assertFalse(self.errors)


if __name__=='__main__':
    suite=unittest.TestSuite(TitleUnlock(name) for name in TitleUnlock.__dict__ if name.startswith('test_'))
    result=unittest.TextTestRunner(verbosity=2).run(suite)
    sys.exit(not result.wasSuccessful())
