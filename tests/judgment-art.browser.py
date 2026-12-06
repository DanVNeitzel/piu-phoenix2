"""Run with: python tests/judgment-art.browser.py."""
import importlib.util
import sys
import tempfile
import unittest
from pathlib import Path
from playwright.sync_api import expect

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec)
spec.loader.exec_module(selection)
OUTPUT=Path(tempfile.gettempdir())/'piuweb-judgment-art'


class JudgmentArt(selection.SelectionBrowserTests):
    def test_result_uses_supplied_art_without_overlapping_counts(self):
        self.load()
        self.page.evaluate("""()=>{
          const config=createSingleConfig(),performance={p:300,gr:20,go:5,b:2,m:1,maxCombo:300};
          PiuResults.show({...config.record,config,previousBest:null,score:970000,performance});
          PiuResults.finishCount();
        }""")
        images=self.page.locator('#performance [data-judgment-art] img')
        expect(images).to_have_count(5)
        for image in images.all():
            image.evaluate('image=>image.decode()')
        OUTPUT.mkdir(exist_ok=True)
        for width,height in [(1280,800),(1054,450),(844,390),(390,844),(320,568)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.wait_for_timeout(100)
            actual=self.page.locator('#performance [data-judgment-art]').evaluate_all("""holders=>holders.map(holder=>{
              const frame=holder.querySelector('.judgment-art'),image=frame.querySelector('img');
              const f=frame.getBoundingClientRect(),h=holder.getBoundingClientRect();
              return {name:image.alt,loaded:image.complete&&image.naturalWidth>0,
                fits:f.width>0&&f.height>0&&f.left>=h.left-1&&f.right<=h.right+1&&f.top>=h.top-1&&f.bottom<=h.bottom+1};
            })""")
            self.assertTrue(all(row['loaded'] and row['fits'] for row in actual),(width,height,actual))
            if width in (1280,390):self.page.screenshot(path=str(OUTPUT/f'result-{width}.png'))
        expect(self.page.locator('#perfect')).to_have_text('300')
        self.page.locator('#resultExport').click()
        expect(self.page.locator('#result-share-preview')).to_be_visible(timeout=15000)
        self.assertTrue(self.page.locator('#result-share-image').evaluate('image=>image.complete&&image.naturalWidth>0'))
        self.assertFalse(self.errors)

    def test_gameplay_switches_preloaded_textures_without_recreating_geometry(self):
        self.open_frozen_stage('pump-single',False,{'noteskin':'PHOENIX2'})
        self.page.wait_for_function("Object.values(engine.stage._playerStages[0].judgment._judgment._banner.object.userData.judgmentMaps).every(map=>map.image?.complete)")
        OUTPUT.mkdir(exist_ok=True)
        actual=self.page.evaluate("""()=>{
          const judgment=engine.stage._playerStages[0].judgment,banner=judgment._judgment._banner,mesh=banner.object;
          const geometry=mesh.geometry.uuid,stats=JSON.stringify(judgment.stats),rows=[];
          engine.renderer.render(engine.scene,engine.camera);
          const texturesBefore=engine.renderer.info.memory.textures;
          for(const [grade,art] of Object.entries(PiuJudgmentArt.grades)){
            banner.setGrade(grade);mesh.geometry.computeBoundingBox();
            const size=mesh.geometry.boundingBox.getSize(new THREE.Vector3());
            rows.push({grade,source:mesh.material.map.image.src,ratio:size.x/size.y,
              expected:art.crop[2]/art.crop[3],sameGeometry:geometry===mesh.geometry.uuid});
            engine.renderer.render(engine.scene,engine.camera);
          }
          return {rows,sameStats:stats===JSON.stringify(judgment.stats),
            preloaded:texturesBefore===engine.renderer.info.memory.textures};
        }""")
        for row in actual['rows']:
            self.assertIn('/assets/img/phx2/',row['source'])
            self.assertAlmostEqual(row['ratio'],row['expected'],places=5)
            self.assertTrue(row['sameGeometry'])
        self.assertTrue(actual['sameStats'])
        self.assertTrue(actual['preloaded'])
        for grade in ['p','gr','go','b','m']:
            self.page.evaluate("""grade=>{
              const banner=engine.stage._playerStages[0].judgment._judgment._banner;
              banner.setGrade(grade);banner.object.scale.set(.6,.6,1);banner.object.material.opacity=1;
              engine.renderer.render(engine.scene,engine.camera);
            }""",grade)
            self.page.screenshot(path=str(OUTPUT/f'game-{grade}.png'))
        self.assertFalse(self.errors)


for name in dir(selection.SelectionBrowserTests):
    if name.startswith('test_'):setattr(JudgmentArt,name,None)

if __name__=='__main__':unittest.main()
