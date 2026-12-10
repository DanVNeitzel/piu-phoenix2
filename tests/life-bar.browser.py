"""Original life effects with only the supplied border changed."""
import importlib.util
import base64
from pathlib import Path
import unittest
spec=importlib.util.spec_from_file_location('selection_fixture',Path(__file__).with_name('selection.browser.py'))
fixture=importlib.util.module_from_spec(spec);spec.loader.exec_module(fixture)
base=fixture.SelectionBrowserTests
class LifeBarTests(unittest.TestCase):
    setUpClass=classmethod(base.setUpClass.__func__)
    tearDownClass=classmethod(base.tearDownClass.__func__)
    setUp=base.setUp
    tearDown=base.tearDown
    load=base.load
    open_frozen_stage=base.open_frozen_stage

    def test_original_effects_and_new_border_in_single_and_double(self):
        output=fixture.ROOT/'output/life-bar';output.mkdir(parents=True,exist_ok=True)
        for style in ['pump-single','pump-double']:
            self.open_frozen_stage(style,False)
            self.page.wait_for_function("""()=>{let ready=true;engine.stage._playerStages[0]._lifeBar.object.traverse(o=>{if(o.material?.map&&!o.material.map.image?.complete)ready=false;});return ready;}""")
            actual=self.page.evaluate("""()=>{
              const life=engine.stage._playerStages[0]._lifeBar,meter=life._bar;
              const frame=life._front.object.material.map;
              const tip=meter._tip,pulse=meter._pulse,fx=meter._barFX;
              life.setCombo(0);life.setsize(.5);
              tip.update(.016);const a=tip.object.material.opacity;tip.update(.016);const b=tip.object.material.opacity;
              pulse._beatManager={currentBPM:120,currentAudioTimeReal:0};pulse.update(.016);const start=pulse.object.children[0].scale.x;
              pulse._beatManager.currentAudioTimeReal=.25;pulse.update(.016);const end=pulse.object.children[0].scale.x;
              life.setsize(1);const full=fx._blink;fx.update(.016);const c=fx.object.material.opacity;fx.update(.016);const d=fx.object.material.opacity;
              life.setsize(.2);const low=meter._barFXRed._blink&&tip.object.material.map.offset.y===0;
              life.setsize(.5);const normal=!meter._barFXRed._blink&&!fx._blink&&tip.object.material.map.offset.y===.5;
              const width=meter.barXSize,renderer=engine.renderer,scene=new THREE.Scene();
              const camera=new THREE.OrthographicCamera(-width*.56,width*.56,.43,-.43,.1,10);camera.position.z=2;
              const target=new THREE.WebGLRenderTarget(1024,192),previous=renderer.getRenderTarget();
              const color=renderer.getClearColor(new THREE.Color()).clone(),alpha=renderer.getClearAlpha();
              const shots=[];
              for(const value of [1,.5,.2]){
                life.setsize(value);tip.object.material.opacity=1;fx.update(.016);
                scene.clear();const clone=life.object.clone(true);clone.position.set(0,0,0);scene.add(clone);
                renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera);
                const pixels=new Uint8Array(1024*192*4);renderer.readRenderTargetPixels(target,0,0,1024,192,pixels);
                const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=192;
                const ctx=canvas.getContext('2d'),image=ctx.createImageData(1024,192);
                for(let y=0;y<192;y++)image.data.set(pixels.subarray(y*1024*4,(y+1)*1024*4),(191-y)*1024*4);
                ctx.putImageData(image,0,0);shots.push({value,png:canvas.toDataURL()});
              }
              renderer.setRenderTarget(previous);renderer.setClearColor(color,alpha);target.dispose();
              return {source:frame.image.src,repeat:[frame.repeat.x,frame.repeat.y],
                fillSource:meter._bar.material.map.image.src,fillRepeat:meter._bar.material.map.repeat.x,
                tip:[a,b],pulse:[start,end],flash:[c,d],full,low,normal,shots};
            }""")
            self.assertTrue(actual['source'].endswith('barra_double.png'))
            self.assertAlmostEqual(actual['repeat'][0],2146/2172)
            self.assertAlmostEqual(actual['repeat'][1],116/724)
            self.assertIn('LifeMeterBar_S_Bar',actual['fillSource'])
            self.assertGreater(actual['fillRepeat'],0)
            self.assertEqual(sorted(actual['tip']),[0,1])
            self.assertNotEqual(*actual['pulse'])
            self.assertEqual(sorted(actual['flash']),[0,1])
            self.assertTrue(actual['full'] and actual['low'] and actual['normal'])
            for shot in actual['shots']:
                (output/(style+'-'+str(shot['value'])+'.png')).write_bytes(base64.b64decode(shot['png'].split(',')[1]))
        self.assertFalse(self.errors)
del base
if __name__=='__main__':unittest.main()
