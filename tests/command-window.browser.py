"""Command labels fit their artwork and offset has no range input."""
import importlib.util
import sys
import unittest
from pathlib import Path
from playwright.sync_api import expect

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec);spec.loader.exec_module(selection)

class Commands(selection.SelectionBrowserTests):
    def test_labels_fit_the_icon_frames_in_all_languages(self):
        self.load()
        self.page.evaluate("PiuProfiles.create('Comandos',PiuProfiles.avatars[0]);PiuGameSettings.apply({...PiuGameSettings.read(),touch:true})")
        for width,height in [(390,844),(568,280),(1054,450),(1280,800)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
            for language in ['en','pt-BR','es']:
                self.page.evaluate('(language)=>PiuI18n.setLanguage(language)',language)
                for category,count in [('touch',2),('display',6),('noteTiming',3),('offset',5),('noteskin',1)]:
                    self.page.evaluate('(category)=>{PiuCommand.close();PiuCommand.open(category)}',category)
                    self.page.locator('#cw-choices .is-current').click()
                    self.page.evaluate('document.fonts.ready')
                    for index in range(count):
                        self.page.wait_for_timeout(30)
                        failures=self.page.locator('#cw-choices .has-generic-command-icon').evaluate_all("""buttons=>buttons.flatMap(button=>{
                          const art=button.querySelector('.command-icon-art').getBoundingClientRect();
                          const label=button.querySelector('.command-icon-label');
                          if(!label)return [];
                          const r=label.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(label);
                          const outside=r.left<art.left+art.width*.08-1||r.right>art.right-art.width*.08+1||r.top<art.top||r.bottom>art.bottom;
                          const clipped=label.scrollWidth>label.clientWidth+1||label.scrollHeight>label.clientHeight+1;
                          const textOutside=[...range.getClientRects()].some(t=>t.width>0&&(t.left<r.left-1||t.right>r.right+1||t.top<r.top-1||t.bottom>r.bottom+1));
                          return outside||clipped||textOutside?[{text:label.textContent,outside,clipped,textOutside,font:getComputedStyle(label).fontSize,art:art.toJSON(),label:r.toJSON()}]:[];
                        })""")
                        self.assertEqual(failures,[],(width,height,language,category,index,failures))
                        if width==390 and language=='en' and index==1 and category in ['touch','display','noteTiming']:
                            self.page.locator('#arcade-command').screenshot(path=str(selection.ROOT/f'output/command-window-{category}.png'))
                        if index+1<count:self.page.keyboard.press('ArrowRight')
        self.assertFalse(self.errors)

    def test_offset_buttons_and_numeric_entry_without_a_slider(self):
        self.load()
        self.page.evaluate("PiuProfiles.create('Offset',PiuProfiles.avatars[0]);PiuI18n.setLanguage('en')")
        for width,height in [(390,844),(844,390),(1280,800),(1054,450)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
            self.page.evaluate("PiuCommand.close();PiuGameSettings.setOffset(.023);PiuCommand.open('offset')")
            self.page.locator('#cw-choices .is-current').click()
            expect(self.page.locator('#arcade-command input[type=range]')).to_have_count(0)
            self.page.keyboard.press('ArrowRight');self.page.locator('#cw-choices .is-current').click()
            self.assertAlmostEqual(self.page.evaluate('PiuGameSettings.read().offset'),.033)
            self.page.keyboard.press('ArrowLeft');self.page.locator('#cw-choices .is-current').click()
            self.assertEqual(self.page.evaluate('PiuGameSettings.read().offset'),0)
            self.page.keyboard.press('ArrowLeft')
            expect(self.page.locator('#cw-choices .is-current .command-icon-label')).to_have_text('-0.01S')
            self.page.locator('#cw-choices .is-current').click()
            self.assertAlmostEqual(self.page.evaluate('PiuGameSettings.read().offset'),-.01)
            if width<1024:
                self.page.locator('#cw-readout input[type=number]').fill('-0.247')
                self.page.keyboard.press('Enter')
                self.assertAlmostEqual(self.page.evaluate('PiuGameSettings.read().offset'),-.247)
            if width==390:self.page.locator('#arcade-command').screenshot(path=str(selection.ROOT/'output/command-window-offset.png'))
        self.assertFalse(self.errors)

for name in dir(selection.SelectionBrowserTests):
    if name.startswith('test_'):setattr(Commands,name,None)

if __name__=='__main__':unittest.main()
