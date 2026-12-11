"""Run with: python tests/result-return.browser.py."""
import importlib.util
import sys
import unittest
from pathlib import Path
from playwright.sync_api import expect

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec)
spec.loader.exec_module(selection)


class ResultReturn(selection.SelectionBrowserTests):
    def seed_result(self):
        if not hasattr(self,'result_fixture'):
            self.result_fixture=self.page.evaluate("""()=>{
              const config=createSingleConfig();
              return {...config.record,config,previousBest:null,score:970000,
                performance:{p:100,gr:4,go:1,b:0,m:0,maxCombo:100}};
            }""")
        self.page.evaluate("result=>sessionStorage.setItem('piu_single_result',JSON.stringify(result))",self.result_fixture)

    def test_opening_never_appears_while_result_scripts_are_loading(self):
        self.load()
        for width,height in [(1280,800),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.seed_result()
            blocked=[]
            pattern='**/assets/build/selection-ui.js*'
            self.context.route(pattern,lambda route:blocked.append(route))
            self.page.reload(wait_until='commit')
            self.page.wait_for_function('!!document.querySelector(".black_screen")')
            expect(self.page.locator('html')).to_have_class('restoring-result')
            expect(self.page.locator('.black_screen')).not_to_be_visible()
            self.assertEqual(self.page.locator('body').evaluate('body=>getComputedStyle(body).visibility'),'hidden')
            self.page.wait_for_timeout(150)
            self.assertFalse(self.page.evaluate('document.body.classList.contains("results-active")'))
            for route in blocked:route.continue_()
            self.page.wait_for_load_state('domcontentloaded')
            expect(self.page.locator('#performance')).to_be_visible()
            self.assertFalse(self.page.locator('html').evaluate('html=>html.classList.contains("restoring-result")'))
            self.assertIsNone(self.page.evaluate("sessionStorage.getItem('piu_single_result')"))
            self.context.unroute(pattern)
        self.assertFalse(self.errors)

    def test_guard_is_active_before_first_external_script(self):
        self.load();self.seed_result()
        blocked=[]
        self.context.route('**/assets/js/i18n-dictionary.js*',lambda route:blocked.append(route))
        self.page.reload(wait_until='commit')
        self.page.wait_for_function('document.documentElement.classList.contains("restoring-result")')
        self.assertEqual(self.page.evaluate('document.readyState'),'loading')
        for route in blocked:route.continue_()
        self.page.wait_for_load_state('domcontentloaded')
        expect(self.page.locator('#performance')).to_be_visible()
        self.assertFalse(self.errors)

    def test_normal_opening_and_malformed_result_do_not_get_stuck(self):
        self.page.goto(self.origin+'/index.html?library=local')
        expect(self.page.locator('#arcade-insert')).to_be_visible()
        self.assertFalse(self.page.locator('html').evaluate('html=>html.classList.contains("restoring-result")'))
        self.page.evaluate("sessionStorage.setItem('piu_single_result','invalid-json')")
        self.page.reload()
        expect(self.page.locator('#arcade-insert')).to_be_visible()
        self.assertEqual(self.page.locator('body').evaluate('body=>getComputedStyle(body).visibility'),'visible')
        self.assertFalse(self.errors)


for name in dir(selection.SelectionBrowserTests):
    if name.startswith('test_'):setattr(ResultReturn,name,None)

if __name__=='__main__':unittest.main()
