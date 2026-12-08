"""Verify browser decoding, migrated profiles and actual gameplay after WebP migration."""
import importlib.util
import json
import sys
import unittest
from pathlib import Path
from playwright.sync_api import expect

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec)
spec.loader.exec_module(selection)

class ImageAssets(selection.SelectionBrowserTests):
    def test_all_converted_images_decode_and_legacy_profile_keeps_its_avatar(self):
        missing=[]
        self.page.on('response',lambda response:missing.append(response.url) if response.status==404 and '/assets/' in response.url else None)
        self.load()
        rows=json.loads((selection.ROOT/'scripts/image-optimization-manifest.json').read_text(encoding='utf-8'))
        failures=self.page.evaluate('''async sources=>{
          const failed=[];
          for(let offset=0;offset<sources.length;offset+=6){
            await Promise.all(sources.slice(offset,offset+6).map(async source=>{
              const image=new Image();image.src=source;
              try{await image.decode();if(!image.naturalWidth)failed.push(source);}catch(_){failed.push(source);}
            }));
          }
          return failed;
        }''',[row['target'] for row in rows])
        self.assertEqual(failures,[])
        self.page.evaluate('''()=>{
          const profile=PiuProfiles.create('Avatar legado',PiuProfiles.avatars[0]);
          const key='piu_profile_v1:'+profile.id;
          const old=JSON.parse(localStorage.getItem(key));old.avatar='assets/img/phx2/avatars/01.webp';
          localStorage.setItem(key,JSON.stringify(old));getInfoPlayer();
        }''')
        self.assertTrue(self.page.evaluate("PiuProfiles.current().avatar.endsWith('01.webp')"))
        self.page.locator('#profileUserGame').evaluate('image=>image.decode()')
        self.page.evaluate('PiuTitleUnlock.preview()')
        expect(self.page.locator('#title-unlock')).to_be_visible()
        self.page.locator('#title-unlock img').evaluate_all('images=>Promise.all(images.map(image=>image.decode()))')
        self.assertEqual(missing,[])
        self.assertFalse(self.errors)

    def test_webgl_noteskins_load_without_missing_images(self):
        missing=[]
        self.page.on('response',lambda response:missing.append(response.url) if response.status==404 and any(scope in response.url for scope in ['/assets/','/piured-engine/']) else None)
        for skin in ['PHOENIX2','FIESTA','PRIME2']:
            self.open_frozen_stage('pump-single',False,{'noteskin':skin})
            self.page.wait_for_function('''()=>{
              const images=[];
              engine.scene.traverse(object=>{
                for(const material of [].concat(object.material||[]))if(material.map?.image instanceof HTMLImageElement)images.push(material.map.image);
              });
              return images.length>0&&images.every(image=>image.complete&&image.naturalWidth>0);
            }''')
            # Verify the real texture loader's image elements, without mocking WebGL.
            actual=self.page.evaluate('''()=>{
              const maps=[];
              engine.scene.traverse(object=>{
                for(const material of [].concat(object.material||[]))if(material.map?.image)maps.push(material.map.image);
              });
              return maps.map(image=>({src:image.src,loaded:image.complete&&image.naturalWidth>0}));
            }''')
            self.assertTrue(actual,skin)
            self.assertTrue(all(row['loaded'] for row in actual),(skin,actual))
            self.assertTrue(any('.webp' in row['src'] for row in actual),skin)
            self.assertEqual(missing,[])
        self.assertFalse(self.errors)

if __name__=='__main__':
    suite=unittest.TestSuite(ImageAssets(name) for name in ImageAssets.__dict__ if name.startswith('test_'))
    result=unittest.TextTestRunner(verbosity=2).run(suite)
    sys.exit(not result.wasSuccessful())
