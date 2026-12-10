"""Verify the shared life meter through rendered WebGL pixels."""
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

    def test_single_and_double_share_frame_spectrum_and_proportional_fill(self):
        output=fixture.ROOT/'output/life-bar';output.mkdir(parents=True,exist_ok=True)
        spectra=[]
        for style in ['pump-single','pump-double']:
            self.open_frozen_stage(style,False)
            self.page.wait_for_function("engine.stage._playerStages[0]._lifeBar._bar._frameTexture.image?.complete")
            self.page.wait_for_function("engine.stage._playerStages[0]._lifeBar._bar._tip.material.map.image?.complete")
            actual=self.page.evaluate("""()=>{
              const bar=engine.stage._playerStages[0]._lifeBar,mesh=bar._bar._bar;
              const width=mesh.geometry.parameters.width,height=mesh.geometry.parameters.height;
              const renderer=engine.renderer,scene=new THREE.Scene();
              scene.add(new THREE.Mesh(mesh.geometry,mesh.material));
              const camera=new THREE.OrthographicCamera(-width/2,width/2,height/2,-height/2,.1,10);camera.position.z=1;
              const target=new THREE.WebGLRenderTarget(1024,96),previous=renderer.getRenderTarget();
              const color=renderer.getClearColor(new THREE.Color()).clone(),alpha=renderer.getClearAlpha();
              const results=[];
              for(const life of [1,.5,.2,0]){
                bar.setsize(life);renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera);
                const pixels=new Uint8Array(1024*96*4);renderer.readRenderTargetPixels(target,0,0,1024,96,pixels);
                const sample=(x,y=.5)=>[...pixels.slice((Math.floor(y*96)*1024+Math.floor(x*1024))*4,(Math.floor(y*96)*1024+Math.floor(x*1024))*4+4)];
                const samples=[.08,.17,.4,.6,.8,.95].map(x=>sample(x)),rail=sample(.5,.88);
                const extras=[bar._bar._tip.clone(),bar._bar._fullGlow.clone(),bar._bar._markerGlow.clone()];scene.add(...extras);
                renderer.clear();renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,1024,96,pixels);
                scene.remove(...extras);
                const markerX=bar._bar._tip.position.x/width+.5;
                const markerWidth=bar._bar._tip.geometry.parameters.width*bar._bar._tip.scale.x/width;
                const marker=sample(markerX-markerWidth*.12);
                const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=96;const ctx=canvas.getContext('2d'),image=ctx.createImageData(1024,96);
                for(let y=0;y<96;y++)image.data.set(pixels.subarray(y*1024*4,(y+1)*1024*4),(95-y)*1024*4);
                ctx.putImageData(image,0,0);
                const clock=bar._bar._fullGlow.material.uniforms.glowTime;
                const before=clock.value;bar._bar.update(.05);
                results.push({life,fill:mesh.material.uniforms.lifeFill.value,samples,rail,marker,
                  markerX,markerVisible:bar._bar._tip.visible,fullGlow:bar._bar._fullGlow.visible,
                  animates:clock.value>before,png:canvas.toDataURL()});
              }
              bar.setsize(-1);const minimum=bar.barSize;bar.setsize(2);const maximum=bar.barSize;
              renderer.setRenderTarget(previous);renderer.setClearColor(color,alpha);target.dispose();
              return {results,minimum,maximum,source:bar._bar._frameTexture.image.src,
                sourceSize:[bar._bar._frameTexture.image.width,bar._bar._frameTexture.image.height]};
            }""")
            self.assertEqual((actual['minimum'],actual['maximum']),(0,1))
            self.assertTrue(actual['source'].endswith('barra_double.png'))
            self.assertEqual(actual['sourceSize'],[2172,724])
            for item in actual['results']:
                self.assertEqual(item['life'],item['fill'])
                self.assertEqual(item['markerVisible'],item['life']>0)
                self.assertEqual(item['fullGlow'],item['life']==1)
                self.assertEqual(item['animates'],item['life']==1)
                if item['life']>0:self.assertGreater(item['marker'][2],item['marker'][0])
                self.assertGreater(item['rail'][1],item['rail'][0])
                for x,pixel in zip([.08,.17,.4,.6,.8,.95],item['samples']):
                    if x<item['life']:self.assertGreater(max(pixel[:3]),140)
                    else:self.assertLess(max(pixel[:3]),30)
                (output/(style+'-'+str(item['life'])+'.png')).write_bytes(base64.b64decode(item['png'].split(',')[1]))
            spectra.append(actual['results'][0]['samples'])
            self.page.emulate_media(reduced_motion='reduce')
            self.assertTrue(self.page.evaluate("""()=>{
              const meter=engine.stage._playerStages[0]._lifeBar._bar;
              meter.setsize(1);meter.update(.1);const first=meter._fullGlow.material.uniforms.glowTime.value;
              meter.update(.1);return meter._fullGlow.visible&&first===0&&meter._fullGlow.material.uniforms.glowTime.value===0;
            }"""))
            self.page.emulate_media(reduced_motion='no-preference')
        for single,double in zip(*spectra):
            self.assertLess(max(abs(a-b) for a,b in zip(single,double)),35)
        self.assertFalse(self.errors)

    def test_marker_and_bar_effects_change_rendered_frames_without_texture_uploads(self):
        for style in ['pump-single','pump-double']:
            self.open_frozen_stage(style,False)
            self.page.wait_for_function("engine.stage._playerStages[0]._lifeBar._bar._tip.material.map.image?.complete")
            self.page.wait_for_function("engine.stage._playerStages[0]._lifeBar._bar._frameTexture.image?.complete")
            actual=self.page.evaluate("""()=>{
              const meter=engine.stage._playerStages[0]._lifeBar._bar;
              meter._beatManager={currentBPM:120,currentAudioTimeReal:0};
              const mesh=meter._bar,width=mesh.geometry.parameters.width,height=mesh.geometry.parameters.height;
              const renderer=engine.renderer,scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-width/2,width/2,height/2,-height/2,.1,10);
              camera.position.z=1;const target=new THREE.WebGLRenderTarget(512,64),previous=renderer.getRenderTarget();
              const color=renderer.getClearColor(new THREE.Color()).clone(),alpha=renderer.getClearAlpha();
              const versions=[meter._frameTexture.version,meter._tip.material.map.version];
              const changes=[];
              for(const life of [.5,1]){
                meter.setsize(life);const frames=[];
                for(const t of [0,.08,.16]){
                  meter._beatManager.currentAudioTimeReal=t;meter.update(.08);
                  scene.clear();scene.add(meter.object.clone(true));renderer.setRenderTarget(target);
                  renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera);
                  const pixels=new Uint8Array(512*64*4);renderer.readRenderTargetPixels(target,0,0,512,64,pixels);frames.push(pixels);
                }
                changes.push(frames[0].reduce((sum,value,i)=>sum+(Math.abs(value-frames[2][i])>4?1:0),0));
              }
              const uploads=[meter._frameTexture.version-versions[0],meter._tip.material.map.version-versions[1]];
              meter.setsize(0);const empty=!meter._tip.visible&&!meter._markerGlow.visible&&!meter._fullGlow.visible;
              renderer.setRenderTarget(previous);renderer.setClearColor(color,alpha);target.dispose();
              return {changes,uploads,empty};
            }""")
            self.assertTrue(all(changed>100 for changed in actual['changes']),actual)
            self.assertEqual(actual['uploads'],[0,0])
            self.assertTrue(actual['empty'])
        self.assertFalse(self.errors)

del base
if __name__=='__main__':unittest.main()
