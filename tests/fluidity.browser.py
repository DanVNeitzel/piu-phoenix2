"""Selection caching, worker fallback and strict offline network regressions.

Set PIU_BROWSER_EXECUTABLE to the installed Brave executable to run in Brave.
"""
import importlib.util
from pathlib import Path
import unittest
from playwright.sync_api import expect

spec = importlib.util.spec_from_file_location('offline_fixture', Path(__file__).with_name('offline-downloads.browser.py'))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class Fluidity(unittest.TestCase):
    setUpClass = classmethod(m.OfflineTests.setUpClass.__func__)
    tearDownClass = classmethod(m.OfflineTests.tearDownClass.__func__)
    setUp = m.OfflineTests.setUp
    tearDown = m.OfflineTests.tearDown
    load = m.OfflineTests.load

    def test_worker_preserves_metadata_and_cached_selection_avoids_main_thread_parser(self):
        self.load()
        actual = self.page.evaluate("""async()=>{
          const text=chartCache.get(libraryUrl(sscpath));
          const expected=PiuCoop.parse(text,sscParser);
          for(const level of expected.levels)delete level.NOTES;
          const canonical=value=>JSON.stringify(value,(_,v)=>v instanceof Set?[...v]:v);
          const original=sscParser.parse;
          sscParser.parse=()=>{throw Error('Selection parsed on main thread');};
          try{
            const first=await PiuChartMetadata.load('worker-parity',text);
            const second=await PiuChartMetadata.load('worker-parity',text);
            await changeOnlineSong(1);await changeOnlineSong(0);await changeOnlineSong(1);
            return {equal:canonical(first)===canonical(expected),same:first===second,
              set:first.levels[0].SPECIALNOTES instanceof Set,index:songIndex,ready:chart_level!==null};
          }finally{sscParser.parse=original;}
        }""")
        self.assertEqual(actual, {'equal': True, 'same': True, 'set': True, 'index': 1, 'ready': True})
        self.assertFalse(self.errors)

    def test_blocked_worker_falls_back_and_rapid_selection_keeps_last_song(self):
        self.context.add_init_script("window.Worker=class{constructor(){throw Error('Blocked by browser')}}")
        self.load()
        self.page.evaluate('Promise.all([changeOnlineSong(1),changeOnlineSong(2),changeOnlineSong(0)])')
        self.page.wait_for_function('songIndex===0&&chart_level!==null')
        self.assertFalse(self.errors)

    def test_failed_worker_download_falls_back_without_unhandled_error(self):
        self.context.route('**/assets/js/chart-worker.js*', lambda route: route.abort())
        self.load()
        self.page.evaluate('changeOnlineSong(1)')
        self.page.wait_for_function('songIndex===1&&chart_level!==null')
        self.assertFalse(self.errors)

    def test_current_fluidity_release_notes_have_english_and_spanish_translations(self):
        self.load()
        missing = self.page.evaluate("""async()=>{
          const notes=(await (await fetch('changelog.json')).json()).updates[0];
          const texts=[notes.category,...notes.items];
          return texts.filter(text=>!PiuDictionaries[text]?.en||!PiuDictionaries[text]?.es);
        }""")
        self.assertEqual(missing, [])

    def test_virtual_wheel_reuses_neighbors_and_wraps_without_duplicate_cards(self):
        self.load()
        actual = self.page.evaluate("""async()=>{
          const stage=songsJson.children[stageIndex],original=structuredClone(stage.children[0]);
          stage.children=Array.from({length:916},(_,i)=>({...structuredClone(original),name:'Song '+i,path:'Songs/Unique'+i}));
          await renderChannelSongs(stage,40);
          const before=new Set(document.querySelectorAll('#online-song .listSong'));
          await changeOnlineSong(41);
          const after=[...document.querySelectorAll('#online-song .listSong')];
          const kept=after.filter(card=>before.has(card)).length;
          await changeOnlineSong(915);PiuSongWindow.move(1);
          return {kept,count:after.length,unique:new Set(after.map(c=>c.dataset.songIndex)).size};
        }""")
        self.assertEqual(actual, {'kept': 12, 'count': 13, 'unique': 13})
        self.page.wait_for_function('songIndex===0&&chart_level!==null')
        self.page.set_viewport_size({'width': 390, 'height': 844})
        self.page.locator('#arrowSongLeft').click()
        self.page.wait_for_function('songIndex===915&&chart_level!==null')
        self.assertFalse(self.errors)

    def test_offline_reload_effects_probes_and_cache_misses_never_reach_network(self):
        self.load()
        self.page.evaluate('PiuOffline.prepare()')
        self.page.evaluate('PiuOffline.download(songsJson.children[0].children.slice(0,3),resources)')
        self.page.wait_for_function('!!navigator.serviceWorker.controller')
        requests = []
        self.context.on('request', lambda r: requests.append((r.url, bool(r.service_worker))))
        self.context.set_offline(True)
        self.page.reload()
        self.page.wait_for_function('chart_level!==null')
        self.page.evaluate('PiuOpening.close();loginContinue(false)')
        statuses = self.page.evaluate("""async()=>{
          window.dispatchEvent(new Event('focus'));
          const addresses=['assets/not-downloaded.webp','changelog.json?network-check=test',
            'changelog.json?version-check=test','api/signaling/state'];
          return Promise.all(addresses.map(async path=>(await fetch(path)).status));
        }""")
        self.assertEqual(statuses, [503, 503, 503, 503])
        # The four explicit probes above are page requests served by the SW.
        # A request with a service_worker owner would be an actual fetch to network.
        self.assertFalse([url for url, worker in requests if worker])
        self.assertFalse([url for url, _ in requests if 'version-check=' in url and 'version-check=test' not in url])
        favicon = self.page.evaluate("fetch('favicon.png').then(r=>r.status)")
        self.assertEqual(favicon, 200)
        calls = self.page.evaluate("""async()=>{
          let calls=0;const original=window.fetch;
          window.fetch=(...args)=>{calls++;return original(...args);};
          try{
            window.PIU_ONLINE_SIGNALING_URL='http://127.0.0.1:1';
            const queue=new PiuSignaling.Queue();queue.token='offline-test';
            await queue.request('state').catch(()=>{});await queue.cancel();
            await new PiuOnlineTransport.Connection('http://127.0.0.1:1').request('state').catch(()=>{});
            return calls;
          }finally{window.fetch=original;}
        }""")
        self.assertEqual(calls, 0)
        self.assertFalse(self.errors)


if __name__ == '__main__':
    unittest.main()
