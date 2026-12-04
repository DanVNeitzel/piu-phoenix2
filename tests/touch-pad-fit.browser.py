"""Pads can grow to the portrait screen edges without clipping or overlapping sides."""
import importlib.util
import sys
import unittest
from pathlib import Path

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec);spec.loader.exec_module(selection)

class PadFit(selection.SelectionBrowserTests):
    def test_enlarged_portrait_pads_fill_available_width(self):
        for style in ['pump-single','pump-double','pump-halfdouble']:
            self.page.set_viewport_size({'width':390,'height':844})
            self.open_frozen_stage(style,True)
            for width,height in [(390,844),(320,568),(768,1024)]:
                with self.subTest(style=style,width=width,height=height):
                    self.page.set_viewport_size({'width':width,'height':height})
                    self.page.locator('#te-size').evaluate("input=>{input.value=300;input.dispatchEvent(new Event('input',{bubbles:true}));}")
                    self.page.wait_for_timeout(100)
                    boxes=self.page.evaluate("engine.stage._playerStages[0].keyListener.getVisiblePads().map(pad=>PiuGameplayLayout.bounds(pad.object,engine))")
                    self.assertAlmostEqual(min(box['left'] for box in boxes),0,delta=1,msg=boxes)
                    self.assertAlmostEqual(max(box['right'] for box in boxes),width,delta=1,msg=boxes)
                    for box in boxes:
                        self.assertGreaterEqual(box['top'],-1,boxes)
                        self.assertLessEqual(box['bottom'],height+1,boxes)
                    if len(boxes)>1:self.assertLessEqual(boxes[0]['right'],boxes[1]['left'],boxes)
            if style=='pump-single':
                self.page.set_viewport_size({'width':390,'height':844})
                self.page.locator('#te-size').evaluate("input=>{input.value=300;input.dispatchEvent(new Event('input',{bubbles:true}));}")
                self.page.wait_for_timeout(100)
                self.page.locator('#te-toggle').click()
                self.page.screenshot(path=str(selection.ROOT/'output/touch-pad-full-width.png'))
        self.assertFalse(self.errors)

    def test_large_pads_remain_inside_short_landscape_screens(self):
        for style in ['pump-single','pump-double','pump-halfdouble']:
            self.page.set_viewport_size({'width':844,'height':390})
            self.open_frozen_stage(style,True)
            for width,height in [(844,390),(568,320)]:
                self.page.set_viewport_size({'width':width,'height':height})
                self.page.locator('#te-size').evaluate("input=>{input.value=300;input.dispatchEvent(new Event('input',{bubbles:true}));}")
                self.page.wait_for_timeout(100)
                boxes=self.page.evaluate("engine.stage._playerStages[0].keyListener.getVisiblePads().map(pad=>PiuGameplayLayout.bounds(pad.object,engine))")
                for box in boxes:
                    self.assertGreaterEqual(box['left'],-1,boxes);self.assertLessEqual(box['right'],width+1,boxes)
                    self.assertGreaterEqual(box['top'],-1,boxes);self.assertLessEqual(box['bottom'],height+1,boxes)
                self.assertLessEqual(boxes[0]['right'],boxes[1]['left'],boxes)
        self.assertFalse(self.errors)

for name in dir(selection.SelectionBrowserTests):
    if name.startswith('test_'):setattr(PadFit,name,None)

if __name__=='__main__':unittest.main()
