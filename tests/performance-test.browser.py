"""Settings benchmark, real engine measurement, cancellation and offline support."""
import importlib.util
from pathlib import Path
import unittest
from playwright.sync_api import expect

spec=importlib.util.spec_from_file_location('offline_fixture',Path(__file__).with_name('offline-downloads.browser.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

class Benchmark(m.OfflineTests):
    def open_settings(self):
        self.page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('settingsMenu')).show()")
        expect(self.page.locator('#performance-start')).to_be_visible()

    def test_actual_scene_reports_fps_and_does_not_save_game_data(self):
        requests=[];self.page.on('request',lambda request:requests.append(request.url))
        self.context.route('**/assets/js/performance-metrics.js*',lambda route:route.abort())
        self.load();self.open_settings()
        self.assertFalse(any('performance-test.html' in url for url in requests))
        before=self.page.evaluate('JSON.stringify({...localStorage})')
        self.page.locator('#performance-start').click()
        expect(self.page.locator('.performance-dialog')).to_be_visible()
        self.page.wait_for_function("document.getElementById('performance-live')?.textContent.includes('FPS atual')",timeout=45000)
        self.page.screenshot(path=str(m.fixture.ROOT/'output/performance-test-desktop.png'))
        expect(self.page.locator('#performance-result')).to_contain_text('FPS médio',timeout=20000)
        expect(self.page.locator('.performance-dialog')).to_have_count(0)
        expect(self.page.locator('#performance-start')).to_be_enabled()
        self.assertEqual(self.page.evaluate('JSON.stringify({...localStorage})'),before)
        self.assertIsNone(self.page.evaluate("sessionStorage.getItem('piu_single_result')"))
        self.assertFalse(any('/assets/js/performance-metrics.js' in url for url in requests))
        self.assertTrue(any('/assets/build/performance-scene.js' in url for url in requests))
        self.assertFalse(self.errors)

    def test_mobile_can_cancel_loading_and_retry(self):
        self.page.set_viewport_size({'width':390,'height':844})
        self.load();self.open_settings()
        self.page.locator('#performance-start').click()
        expect(self.page.get_by_role('button',name='Cancelar teste')).to_be_visible()
        self.page.get_by_role('button',name='Cancelar teste').click()
        expect(self.page.locator('#performance-result')).to_contain_text('Teste cancelado')
        self.page.locator('#performance-start').click()
        self.page.keyboard.press('Escape')
        expect(self.page.locator('.performance-dialog')).to_have_count(0)
        expect(self.page.locator('#performance-start')).to_be_enabled()
        self.assertFalse(self.errors)

    def test_prepared_interface_can_measure_offline(self):
        self.page.set_viewport_size({'width':390,'height':844})
        self.load();self.page.evaluate('PiuOffline.prepare()')
        self.page.wait_for_function('!!navigator.serviceWorker.controller')
        self.context.set_offline(True);self.page.reload();self.open_settings()
        self.page.locator('#performance-start').click()
        expect(self.page.locator('#performance-result')).to_contain_text('FPS médio',timeout=45000)
        self.page.screenshot(path=str(m.fixture.ROOT/'output/performance-test-mobile-result.png'))
        self.assertFalse(self.errors)

    def test_failed_resources_allow_retry_and_english_labels(self):
        self.load();self.open_settings();self.page.evaluate("PiuI18n.setLanguage('en')")
        expect(self.page.locator('#performance-start')).to_have_text('Test performance')
        self.server.fail_graphics=True
        self.page.locator('#performance-start').click()
        expect(self.page.locator('#performance-result')).to_contain_text('The test could not finish',timeout=20000)
        expect(self.page.locator('.performance-dialog')).to_have_count(0)
        self.server.fail_graphics=False
        self.page.locator('#performance-start').click()
        expect(self.page.get_by_role('button',name='Cancel test',exact=True)).to_be_visible()
        self.page.get_by_role('button',name='Cancel test',exact=True).click()
        expect(self.page.locator('#performance-result')).to_contain_text('Test cancelled.')
        self.assertFalse(self.errors)

for name in dir(m.OfflineTests):
    if name.startswith('test_'):setattr(Benchmark,name,None)

if __name__=='__main__':unittest.main()
