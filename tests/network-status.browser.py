"""Run with: python tests/network-status.browser.py (Playwright Chromium)."""
import importlib.util
from pathlib import Path
import unittest
from playwright.sync_api import expect

spec = importlib.util.spec_from_file_location('selection_fixture', Path(__file__).with_name('selection.browser.py'))
fixture = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fixture)
base = fixture.SelectionBrowserTests


class NetworkTests(unittest.TestCase):
    setUpClass = classmethod(base.setUpClass.__func__)
    tearDownClass = classmethod(base.tearDownClass.__func__)
    setUp = base.setUp
    tearDown = base.tearDown
    load = base.load

    def test_connection_returns_without_navigation_or_selection_loss(self):
        self.load()
        selection = self.page.evaluate('[stageIndex,songIndex,chart_level]')
        self.page.evaluate('window.networkSentinel=123')
        self.context.set_offline(True)
        expect(self.page.locator('#network-status')).to_contain_text('Sem internet')
        self.assertTrue(self.page.evaluate('PiuNetwork.isOffline()'))
        self.context.set_offline(False)
        expect(self.page.locator('#network-status')).to_contain_text('Conexão restabelecida')
        self.assertFalse(self.page.evaluate('PiuNetwork.isOffline()'))
        self.assertEqual(self.page.evaluate('[stageIndex,songIndex,chart_level]'), selection)
        self.assertEqual(self.page.evaluate('networkSentinel'), 123)
        self.assertFalse(self.errors)

    def test_server_failure_is_not_reported_as_offline_and_retry_recovers(self):
        self.load()
        self.page.route('**/changelog.json?network-check=*', lambda route: route.fulfill(status=503, body='Unavailable'))
        self.page.evaluate("PiuNetwork.reportFailure(new TypeError('Failed to fetch'))")
        expect(self.page.locator('#network-status')).to_contain_text('Não foi possível verificar')
        self.assertFalse(self.page.evaluate('PiuNetwork.isOffline()'))
        self.page.unroute('**/changelog.json?network-check=*')
        self.page.locator('#network-status-retry').focus()
        self.page.keyboard.press('Enter')
        expect(self.page.locator('#network-status')).to_contain_text('Conexão restabelecida')
        self.assertFalse(self.errors)

    def test_dismiss_notice_preserves_offline_detection_and_returns_on_new_outage(self):
        self.load()
        selection=self.page.evaluate('[stageIndex,songIndex,chart_level]')
        self.page.set_viewport_size({'width':390,'height':844})
        self.context.set_offline(True)
        dismiss=self.page.get_by_role('button',name='Dispensar aviso de conexão')
        expect(dismiss).to_be_visible()
        bounds=dismiss.bounding_box()
        self.assertGreaterEqual(bounds['width'],44)
        self.assertGreaterEqual(bounds['height'],44)
        dismiss.click()
        expect(self.page.locator('#network-status')).to_be_hidden()
        self.assertTrue(self.page.evaluate('PiuNetwork.isOffline()'))
        self.page.evaluate("PiuNetwork.reportFailure(new TypeError('Failed to fetch'))")
        expect(self.page.locator('#network-status')).to_be_hidden()
        self.assertEqual(self.page.evaluate('[stageIndex,songIndex,chart_level]'),selection)
        self.context.set_offline(False)
        self.page.wait_for_function('!PiuNetwork.isOffline()')
        expect(self.page.locator('#network-status')).to_be_hidden()
        self.context.set_offline(True)
        expect(dismiss).to_be_visible()
        dismiss.focus()
        self.page.keyboard.press('Escape')
        expect(self.page.locator('#network-status')).to_be_hidden()
        self.assertTrue(self.page.evaluate('PiuNetwork.isOffline()'))
        self.assertFalse(self.errors)

    def test_catalogue_retry_uses_same_page(self):
        self.page.route('**/songs.json', lambda route: route.abort())
        self.page.goto(self.origin+'/index.html?library=local')
        self.page.locator('#arcade-insert').click()
        self.page.evaluate('loginContinue(false);window.networkSentinel=321')
        expect(self.page.locator('#stage button')).to_have_text('Tentar novamente')
        self.page.unroute('**/songs.json')
        self.page.locator('#stage button').focus()
        self.page.keyboard.press('Enter')
        self.page.wait_for_function('selsong?.levels.length && chart_level!==null')
        self.assertEqual(self.page.evaluate('networkSentinel'),321)
        self.assertFalse(self.errors)

    def test_loaded_audio_keeps_playing_offline(self):
        self.load()
        self.page.evaluate('play()')
        self.page.wait_for_url('**/localStage.html')
        self.page.wait_for_function("typeof engine!=='undefined' && engine?.song?.context?.state==='running' && engine.song.source")
        self.page.evaluate('window.originalAudio=engine.song.context;window.networkSentinel=456')
        self.context.set_offline(True)
        expect(self.page.locator('#network-status')).to_contain_text('Sem internet')
        self.assertTrue(self.page.evaluate("engine.song.context===originalAudio && originalAudio.state==='running' && networkSentinel===456"))
        self.context.set_offline(False)
        expect(self.page.locator('#network-status')).to_contain_text('Conexão restabelecida')
        self.assertTrue(self.page.evaluate("engine.song.context===originalAudio && originalAudio.state==='running'"))
        self.assertFalse(self.errors)

    def test_online_search_is_blocked_and_pending_queue_cancels_on_disconnect(self):
        self.server.meter=10
        self.load()
        self.page.evaluate("""()=>{
          PiuProfiles.select(PiuProfiles.create('Network Player',PiuProfiles.avatars[0]).id);
          window.networkQueues=[];
          PiuSignaling.Queue=class {
            constructor(){this.cancelled=0;networkQueues.push(this);}
            find(){document.body.dataset.queueStarted='true';return new Promise(()=>{});}
            async cancel(){this.cancelled++;}
          };
          PiuOnline.open('single:10');
        }""")
        self.context.set_offline(True)
        self.page.locator('#matching-search').click()
        expect(self.page.locator('#matching-status')).to_contain_text('Sem internet')
        self.assertEqual(self.page.evaluate('networkQueues.length'),0)
        self.page.locator('#matching-invitation').click()
        self.page.locator('#invite-create').click()
        expect(self.page.locator('#invite-status')).to_contain_text('Sem internet')
        self.context.set_offline(False)
        self.page.wait_for_function('!PiuNetwork.isOffline()')
        expect(self.page.locator('#invite-status')).not_to_contain_text('Sem internet')
        self.page.evaluate("PiuOnline.open('single:10')")
        self.page.locator('#matching-search').click()
        expect(self.page.locator('body')).to_have_attribute('data-queue-started','true')
        self.context.set_offline(True)
        expect(self.page.locator('#online-matching')).to_have_attribute('data-phase','select')
        expect(self.page.locator('#matching-search')).to_be_enabled()
        self.assertEqual(self.page.evaluate('networkQueues[0].cancelled'),1)
        expect(self.page.locator('#matching-status')).to_contain_text('Sem internet')
        self.assertFalse(self.errors)


del base  # Keep unittest from discovering the imported selection suite.

if __name__ == '__main__':
    unittest.main()
