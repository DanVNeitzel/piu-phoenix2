"""Large catalogues, incremental releases, persistent metadata and lazy panels."""
import importlib.util,json
from pathlib import Path
import unittest
from playwright.sync_api import expect

spec=importlib.util.spec_from_file_location('offline_fixture',Path(__file__).with_name('offline-downloads.browser.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
fixture=m.fixture
class PerformanceTests(unittest.TestCase):
    setUpClass=classmethod(m.OfflineTests.setUpClass.__func__)
    tearDownClass=classmethod(m.OfflineTests.tearDownClass.__func__)
    setUp=m.OfflineTests.setUp
    tearDown=m.OfflineTests.tearDown
    load=m.OfflineTests.load

    def test_virtual_channel_wrap_filter_and_mobile_keep_full_selection(self):
        self.load()
        self.page.evaluate("""async()=>{
          const stage=songsJson.children[stageIndex],original=structuredClone(stage.children[0]);
          stage.children=Array.from({length:916},(_,i)=>({...structuredClone(original),name:'Song '+i,path:'Songs/Unique'+i}));
          await renderChannelSongs(stage,915);
        }""")
        expect(self.page.locator('#online-song .listSong')).to_have_count(13)
        expect(self.page.locator('#desktop-footer')).to_contain_text('916 / 916')
        self.page.locator('#arrowSongRight').click()
        self.page.wait_for_function('songIndex===0&&chart_level!==null')
        self.page.locator('#arrowSongLeft').click()
        self.page.wait_for_function('songIndex===915&&chart_level!==null')
        self.page.set_viewport_size({'width':390,'height':844})
        self.page.locator('#arrowSongRight').click()
        self.page.wait_for_function('songIndex===0&&chart_level!==null')
        self.page.evaluate("renderChannelSongs(songsJson.children[stageIndex],20,new Set(songsJson.children[stageIndex].children.filter((s,i)=>i%2===0).map(s=>s.path)))")
        self.page.locator('#arrowSongRight').click()
        self.page.wait_for_function('songIndex===22&&chart_level!==null')
        expect(self.page.locator('#desktop-footer')).to_contain_text('/ 458')
        expect(self.page.locator('#online-song .listSong')).to_have_count(13)
        self.assertFalse(self.errors)

    def test_panels_load_on_first_open_and_retry_without_duplicate_initialization(self):
        requested=[];self.page.on('request',lambda r:requested.append(r.url))
        self.load()
        for source in ['app-settings.js','audio-calibration.js','local-backup.js','player-panels.js']:
            self.assertFalse(any(source in url for url in requested),source)
        pattern='**/audio-calibration.js*';self.page.route(pattern,lambda route:route.abort())
        self.page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('settingsMenu')).show()")
        retry=self.page.get_by_role('button',name='Tentar novamente',exact=True)
        expect(retry).to_be_visible()
        self.page.unroute(pattern);retry.click()
        expect(self.page.locator('#settingsMenu')).to_have_class(__import__('re').compile(r'\bshow\b'))
        expect(self.page.locator('#offline-prepare')).to_be_visible()
        self.page.evaluate("bootstrap.Modal.getInstance(document.getElementById('settingsMenu')).hide()")
        expect(self.page.locator('#settingsMenu')).to_be_hidden()
        self.page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('settingsMenu')).show()")
        expect(self.page.locator('#offline-downloads')).to_have_count(1)
        self.assertEqual(self.page.locator('script[src*="app-settings.js"]').count(),1)
        self.assertFalse(self.errors)

    def test_release_reuses_unchanged_files_and_repairs_missing_cached_file(self):
        self.load();self.page.evaluate('PiuOffline.prepare()')
        self.page.wait_for_function('!!navigator.serviceWorker.controller')
        self.page.evaluate("""async()=>{
          window.reusedCounts=[];
          navigator.serviceWorker.addEventListener('message',e=>{if(e.data.type==='piu:offline-progress')reusedCounts.push(e.data.reused||0);});
          const name=(await caches.keys()).find(n=>n.includes(':shell:'));
          await (await caches.open(name)).delete(new URL('assets/sounds/PHOENIX_2_RESULT_GRADE.mp3',location.href));
        }""")
        parts=json.loads((fixture.ROOT/'changelog.json').read_text(encoding='utf-8'))['version'].split('.')
        parts[-1]=str(int(parts[-1])+1);self.server.release='.'.join(parts)
        self.page.evaluate('PiuOffline.prepare()')
        self.page.wait_for_function('reusedCounts.some(n=>n>100)')
        self.assertGreater(self.page.evaluate('Math.max(...reusedCounts)'),700)
        actual=self.page.evaluate("""async version=>{
          const name=(await caches.keys()).find(n=>n.endsWith(':shell:'+version));const cache=await caches.open(name);
          return {index:await (await cache.match(new URL('index.html',location.href))).text(),
            repaired:!!await cache.match(new URL('assets/sounds/PHOENIX_2_RESULT_GRADE.mp3',location.href))};
        }""",self.server.release)
        self.assertTrue(actual['repaired']);self.assertIn(self.server.release,actual['index'])
        self.assertFalse(self.errors)

    def test_persistent_index_skips_cold_scan_and_invalidates_partially_evicted_song(self):
        self.load();self.page.evaluate('PiuOffline.prepare()')
        self.page.evaluate('PiuOffline.download(songsJson.children[0].children.slice(0,2),resources)')
        self.page.wait_for_function('!!navigator.serviceWorker.controller')
        self.context.add_init_script("""window.metadataReads=0;window.metadataKeys=0;
          const match=Cache.prototype.match,keys=Cache.prototype.keys;
          Cache.prototype.match=function(req,...rest){if(String(req?.url||req).endsWith('__offline__/record'))metadataReads++;return match.call(this,req,...rest);};
          Cache.prototype.keys=function(...args){metadataKeys++;return keys.apply(this,args);};""")
        self.page.reload();self.page.evaluate('PiuOffline.initialized')
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),2)
        self.assertEqual(self.page.evaluate('[metadataReads,metadataKeys]'),[0,0])
        missing=self.page.evaluate("""async()=>{
          const row=PiuOffline.list()[0],audio=row.files.find(f=>f.url.endsWith('.wav')).url;
          await (await caches.open(row.cacheName)).delete(audio);return audio;
        }""")
        self.context.set_offline(True)
        self.page.evaluate('address=>fetch(address).catch(()=>null)',missing)
        self.page.wait_for_function('PiuOffline.list().length===1')
        self.assertFalse(self.errors)

    def test_download_metadata_migrates_and_falls_back_without_indexeddb(self):
        self.load();self.page.evaluate('PiuOffline.prepare()')
        self.page.evaluate('PiuOffline.download(songsJson.children[0].children.slice(0,2),resources)')
        self.page.evaluate("""async()=>{for(const row of await PiuOfflineIndex.list('piu-offline:'))await PiuOfflineIndex.remove(row.cacheName);} """)
        self.page.reload();self.page.evaluate('PiuOffline.initialized')
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),2)
        self.assertEqual(self.page.evaluate("PiuOfflineIndex.list('piu-offline:').then(rows=>rows.filter(r=>r.kind==='song').length)"),2)
        self.context.add_init_script("Object.defineProperty(window,'indexedDB',{get:()=>undefined})")
        self.context.set_offline(True);self.page.reload();self.page.evaluate('PiuOffline.initialized')
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'),2)
        self.assertFalse(self.errors)

if __name__=='__main__':unittest.main()
