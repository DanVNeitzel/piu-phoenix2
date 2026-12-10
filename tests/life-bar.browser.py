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

    def test_gradient_has_no_transparent_seam_at_either_end(self):
        for style in ['pump-single','pump-double']:
            self.open_frozen_stage(style,False)
            self.page.wait_for_function("engine.stage._playerStages[0]._lifeBar._bar._bar.material.map.image?.complete")
            actual=self.page.evaluate("""()=>{
              const life=engine.stage._playerStages[0]._lifeBar,mesh=life._bar._bar;
              life.setsize(1);
              const width=mesh.geometry.parameters.width,height=mesh.geometry.parameters.height*mesh.scale.y;
              const scene=new THREE.Scene(),copy=new THREE.Mesh(mesh.geometry,mesh.material);copy.scale.y=mesh.scale.y;scene.add(copy);
              const camera=new THREE.OrthographicCamera(-width/2,width/2,height/2,-height/2,.1,10);camera.position.z=1;
              const renderer=engine.renderer,target=new THREE.WebGLRenderTarget(2048,64),previous=renderer.getRenderTarget();
              const color=renderer.getClearColor(new THREE.Color()).clone(),alpha=renderer.getClearAlpha();
              renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera);
              const pixels=new Uint8Array(2048*64*4);renderer.readRenderTargetPixels(target,0,0,2048,64,pixels);
              const edges=[0,1,2,2045,2046,2047].map(x=>pixels[(32*2048+x)*4+3]);
              renderer.setRenderTarget(previous);renderer.setClearColor(color,alpha);target.dispose();
              return edges;
            }""")
            self.assertTrue(all(alpha==255 for alpha in actual),(style,actual))
        self.assertFalse(self.errors)

    def test_electric_fill_covers_left_edge_of_new_frame_in_every_animation_frame(self):
        for style in ['pump-single','pump-double']:
            self.open_frozen_stage(style,False)
            self.page.wait_for_function("engine.stage._playerStages[0]._lifeBar._electric._texture.image?.complete")
            actual=self.page.evaluate("""()=>{
              const life=engine.stage._playerStages[0]._lifeBar,fx=life._electric;
              life.setsize(1);life.setCombo(150);
              const width=fx.object.geometry.parameters.width,height=fx.object.geometry.parameters.height;
              const scene=new THREE.Scene();scene.add(new THREE.Mesh(fx.object.geometry,fx.object.material));
              const camera=new THREE.OrthographicCamera(-width/2,width/2,height/2,-height/2,.1,10);camera.position.z=1;
              const renderer=engine.renderer,target=new THREE.WebGLRenderTarget(1024,128),previous=renderer.getRenderTarget();
              const color=renderer.getClearColor(new THREE.Color()).clone(),alpha=renderer.getClearAlpha();
              let minimum=255;
              for(let frame=0;frame<24;frame++){
                fx.object.material.uniforms.electricFrame.value=frame;
                renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera);
                const pixels=new Uint8Array(1024*128*4);renderer.readRenderTargetPixels(target,0,0,1024,128,pixels);
                for(const x of [.013,.016,.02,.03])for(const y of [.23,.48,.72]){
                  minimum=Math.min(minimum,pixels[(Math.floor(y*128)*1024+Math.floor(x*1024))*4+3]);
                }
              }
              renderer.setRenderTarget(previous);renderer.setClearColor(color,alpha);target.dispose();
              return {minimum};
            }""")
            self.assertGreaterEqual(actual['minimum'],203,style)
        self.assertFalse(self.errors)
del base
if __name__=='__main__':unittest.main()
