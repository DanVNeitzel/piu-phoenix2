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
        expect(self.page.locator('#online-matching')).to_be_hidden()
        self.page.evaluate("PiuOnline.open('single:10');document.getElementById('matching-search').click()")
        expect(self.page.locator('#online-matching')).to_be_hidden()
        self.assertEqual(self.page.evaluate('networkQueues.length'),0)
        self.page.evaluate("document.getElementById('matching-invitation').click();document.getElementById('invite-create').click()")
        self.assertEqual(self.page.evaluate('networkQueues.length'),0)
        self.context.set_offline(False)
        self.page.wait_for_function('!PiuNetwork.isOffline()')
        self.page.evaluate("PiuOnline.open('single:10')")
        self.page.locator('#matching-search').click()
        expect(self.page.locator('body')).to_have_attribute('data-queue-started','true')
        self.context.set_offline(True)
        expect(self.page.locator('#online-matching')).to_be_hidden()
        self.assertEqual(self.page.evaluate('networkQueues[0].cancelled'),1)
        self.assertFalse(self.errors)

    def test_matching_channel_locks_offline_and_for_downloaded_only_on_desktop_and_mobile(self):
        self.load()
        self.page.evaluate("PiuProfiles.create('Offline channel player',PiuProfiles.avatars[0]);selectChannel(true)")
        for _ in range(20):
            if self.page.locator('#stage .channel-highlight').get_attribute('data-channel-id')=='online-matching':break
            self.page.locator('#arrowChannelRight').click()
        card=self.page.locator('#stage [data-channel-id="online-matching"]')
        for width,height in [(1280,800),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            for mode in ['network','downloads']:
                with self.subTest(width=width,mode=mode):
                    expect(card).to_have_attribute('aria-disabled','false')
                    if mode=='network':self.context.set_offline(True)
                    else:self.page.evaluate('PiuOffline.setOnlyDownloaded(true)')
                    expect(card).to_have_attribute('aria-disabled','true')
                    expect(card.locator('.channel-lock')).to_be_visible()
                    expect(self.page.locator('.channel-wheel-description')).to_contain_text('INDISPONÍVEL NO MODO OFFLINE')
                    self.page.keyboard.press('Enter');card.click(force=True)
                    self.page.evaluate("()=>{const i=songsJson.children.findIndex(s=>s.channelId==='online-matching');change_stage(i);PiuChannels.openMatching(i);PiuOnline.open('single:10');}")
                    expect(self.page.locator('#stage [data-matching-band]')).to_have_count(0)
                    self.assertFalse(self.page.evaluate("!!document.querySelector('#online-matching[open]')"))
                    if mode=='network':
                        self.context.set_offline(False)
                        self.page.wait_for_function('!PiuNetwork.isOffline()')
                    else:self.page.evaluate('PiuOffline.setOnlyDownloaded(false)')
                    expect(card).to_have_attribute('aria-disabled','false')
        self.page.evaluate("PiuChannels.openMatching(songsJson.children.findIndex(s=>s.channelId==='online-matching'));PiuOnline.open('single:10')")
        expect(self.page.locator('#online-matching')).to_be_visible()
        self.page.evaluate('PiuOffline.setOnlyDownloaded(true)')
        expect(self.page.locator('#online-matching')).to_be_hidden()
        expect(self.page.locator('#stage [data-matching-band]')).to_have_count(0)
        self.assertFalse(self.errors)


del base  # Keep unittest from discovering the imported selection suite.

if __name__ == '__main__':
    unittest.main()
