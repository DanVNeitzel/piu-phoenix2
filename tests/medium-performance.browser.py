"""Gameplay work, HiDPI buffers and selective result artwork."""
import importlib.util
from pathlib import Path
import unittest

spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec);spec.loader.exec_module(selection)

class MediumPerformance(selection.SelectionBrowserTests):
    def test_large_chart_initializes_every_note_without_per_frame_note_callbacks(self):
        updates=[]
        for count in [50,500]:
            measures=[ '\n'.join(['10000','01000','00100','00010'][:min(4,count-i)]) for i in range(0,count,4)]
            ssc='#TITLE:Performance;\n#MUSIC:Test0.wav;\n#BPMS:0=120;\n#OFFSET:0;\n#NOTEDATA:;\n#STEPSTYPE:pump-single;\n#METER:10;\n#NOTES:\n'+',\n'.join(measures)+'\n;'
            self.open_frozen_stage('pump-single',False,{'sscContent':ssc})
            actual=self.page.evaluate("""()=>({
              initialized:engine._readyList.filter(o=>o instanceof StepNote).length,
              unpressed:engine._readyList.filter(o=>o instanceof StepNote).every(n=>n.pressed===false),
              callbacks:engine._updateList.filter(o=>o instanceof StepNote).length,
              total:engine._updateList.length})""")
            self.assertEqual(actual['initialized'],count);self.assertTrue(actual['unpressed'])
            self.assertEqual(actual['callbacks'],0);updates.append(actual['total'])
        self.assertEqual(updates[0],updates[1]);self.assertFalse(self.errors)

    def test_hidpi_buffer_is_bounded_and_resize_preserves_css_layout(self):
        self.context.close()
        self.context=self.browser.new_context(viewport={'width':1920,'height':1080},device_scale_factor=3)
        self.context.add_init_script("sessionStorage.setItem('piu_arcade_started','1');sessionStorage.setItem('piu_play_mode','full');localStorage.setItem('piu_default_library','local');window.requestAnimationFrame=window.requestAnimationFrame.bind(window);")
        self.page=self.context.new_page();self.page.on('pageerror',lambda error:self.errors.append(str(error)))
        self.open_frozen_stage('pump-single',False)
        for width,height in [(1920,1080),(3840,2160),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.wait_for_function('engine.camera.aspect===innerWidth/innerHeight')
            actual=self.page.evaluate("""()=>{const c=engine.renderer.domElement,r=c.getBoundingClientRect();return {
              pixels:c.width*c.height,width:r.width,height:r.height,ratio:engine.renderer.getPixelRatio()};}""")
            self.assertLessEqual(actual['pixels'],(1920*1080 if width<1024 else 3840*2160))
            self.assertAlmostEqual(actual['width'],width,delta=1);self.assertAlmostEqual(actual['height'],height,delta=1)
            self.assertLessEqual(actual['ratio'],2)
        self.assertFalse(self.errors)

    def test_result_warming_defers_award_variants_until_the_result_is_known(self):
        self.load();requested=[]
        self.page.on('request',lambda request:requested.append(request.url))
        self.page.evaluate('PiuResultAssets.prepare()')
        self.assertFalse(any('/grades/' in url or '/plates/' in url for url in requested))
        self.page.evaluate("""()=>{const config=createSingleConfig();PiuResults.show({...config.record,config,
          previousBest:null,score:1000000,performance:{p:100,gr:0,go:0,b:0,m:0,maxCombo:100}});PiuResults.finishCount();}""")
        self.page.wait_for_function("['gradeResult','plateResult'].every(id=>{const image=document.getElementById(id);return !image.hidden&&image.complete&&image.naturalWidth>0;})")
        awards={url.split('?')[0].split('/')[-1] for url in requested if '/grades/' in url or '/plates/' in url}
        self.assertEqual(awards,{'sss_plus.webp','2_pg.webp'})
        self.assertFalse(self.errors)

for name in dir(selection.SelectionBrowserTests):
    if name.startswith('test_'):setattr(MediumPerformance,name,None)

if __name__=='__main__':unittest.main()
