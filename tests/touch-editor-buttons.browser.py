"""Exercise touchpad +/- controls, persistence, repeat cancellation and accessible labels."""
import importlib.util
import sys
import unittest
from pathlib import Path
from playwright.sync_api import expect

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec);spec.loader.exec_module(selection)

class TouchButtons(selection.SelectionBrowserTests):
    def test_buttons_update_all_properties_and_enforce_limits(self):
        self.page.set_viewport_size({'width':390,'height':844})
        self.open_frozen_stage('pump-single',True)
        expect(self.page.locator('#touch-editor input[type=range]')).to_have_count(0)
        expect(self.page.locator('.te-stepper')).to_have_count(8)
        keys=['size','x','y','opacity','fieldWidth','lifeWidth','lifeHeight','fieldY']
        for key in keys:
            control=self.page.locator('#te-'+key)
            value=int(control.input_value());limit=int(control.get_attribute('max'))
            delta=-1 if value==limit else 1
            self.page.locator('#te-'+key+('-minus' if delta<0 else '-plus')).click()
            expect(control).to_have_value(str(value+delta))
            expected=('+' if value+delta>0 and key in ['x','y','fieldY'] else '')+str(value+delta)+'%'
            expect(self.page.locator('#te-'+key+'-value')).to_have_text(expected)
        self.page.locator('#te-size').evaluate("input=>{input.value=Number(input.max)-1;input.dispatchEvent(new Event('input',{bubbles:true}));}")
        self.page.locator('#te-size-plus').click()
        expect(self.page.locator('#te-size-value')).to_have_text('300%')
        expect(self.page.locator('#te-size-plus')).to_be_disabled()
        self.page.locator('#te-x').evaluate("input=>{input.value=-44;input.dispatchEvent(new Event('input',{bubbles:true}));}")
        self.page.locator('#te-x-minus').click()
        expect(self.page.locator('#te-x-value')).to_have_text('-45%')
        expect(self.page.locator('#te-x-minus')).to_be_disabled()
        self.page.locator('#te-save').click()
        saved=self.page.evaluate("PiuTouchLayout.read('pump-single')")
        self.assertEqual(saved['portrait']['size'],3)
        self.assertEqual(saved['portrait']['x'],-.45)
        self.assertEqual(saved['landscape']['size'],1)
        self.assertEqual(self.page.evaluate("PiuTouchLayout.read('pump-double').portrait.size"),1)
        self.assertFalse(self.errors)

    def test_hold_stops_on_release_and_cancel_does_not_save(self):
        self.page.set_viewport_size({'width':390,'height':844})
        self.open_frozen_stage('pump-single',True)
        plus=self.page.locator('#te-size-plus');plus.hover();self.page.mouse.down()
        self.page.wait_for_timeout(600)
        self.page.mouse.up()
        value=int(self.page.locator('#te-size').input_value());self.assertGreater(value,100)
        self.page.wait_for_timeout(200)
        expect(self.page.locator('#te-size')).to_have_value(str(value))
        plus.hover();self.page.mouse.down()
        self.page.locator('#te-cancel').evaluate('button=>button.click()')
        self.page.mouse.up()
        self.page.wait_for_timeout(450)
        expect(self.page.locator('#touch-editor')).to_be_hidden()
        expect(self.page.locator('#te-size')).to_have_value(str(value))
        self.assertEqual(self.page.evaluate("PiuTouchLayout.read('pump-single').portrait.size"),1)
        self.assertFalse(self.errors)

    def test_responsive_controls_and_translated_accessible_names(self):
        self.page.set_viewport_size({'width':390,'height':844})
        self.open_frozen_stage('pump-single',True)
        for language,name in [('en','Increase Pad size'),('es','Aumentar Tamaño del pad'),('pt-BR','Aumentar Tamanho do pad')]:
            self.page.evaluate('(language)=>PiuI18n.setLanguage(language)',language)
            expect(self.page.locator('#te-size-plus')).to_have_accessible_name(name)
        for width,height in [(390,844),(320,568),(844,390),(568,320)]:
            self.page.set_viewport_size({'width':width,'height':height})
            fits=self.page.locator('.te-stepper').evaluate_all("""rows=>rows.every(row=>{
              const r=row.getBoundingClientRect();
              return [...row.querySelectorAll('button')].every(button=>{const b=button.getBoundingClientRect();return b.width>=44&&b.height>=44&&b.left>=r.left&&b.right<=r.right+.5&&b.right<=innerWidth;});
            })""")
            self.assertTrue(fits,(width,height))
        self.page.set_viewport_size({'width':390,'height':844})
        self.page.evaluate("PiuI18n.setLanguage('en')")
        self.page.locator('.te-content').evaluate('node=>node.scrollTop=0')
        self.page.screenshot(path=str(selection.ROOT/'output/touch-editor-buttons.png'))
        self.assertFalse(self.errors)

for name in dir(selection.SelectionBrowserTests):
    if name.startswith('test_'):setattr(TouchButtons,name,None)

if __name__=='__main__':unittest.main()
