"""Mixed WebP/PNG level art and graceful missing-art fallback."""
import importlib.util
from pathlib import Path
import unittest
from playwright.sync_api import expect

spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

class DifficultyArtwork(m.SelectionBrowserTests):
    def test_mixed_art_formats_and_missing_images_keep_level_labels(self):
        requested=[]
        def art(route):
            url=route.request.url;requested.append(url)
            if url.endswith(('_lv_01.webp','_lv_02.png')):
                route.fulfill(status=200,body=(m.ROOT/'favicon.png').read_bytes(),content_type='image/png')
            else:route.fulfill(status=404,body='Not found')
        self.context.route('**/difficulty-zone/**/img/*',art)
        for style in ['pump-single','pump-double','pump-halfdouble']:
            self.server.difficulty_style=style;self.load()
            if style=='pump-double':self.page.evaluate("songsJson.levelArtworkExtension='png'")
            self.page.evaluate('change_stage(3)')
            for level,ext in [(1,'webp'),(2,'png')]:
                image=self.page.locator(f'#stage [data-level="{level}"] .channel-level-image')
                expect(image).to_have_attribute('src',__import__('re').compile(r'\.'+ext+'$'))
                self.assertTrue(image.evaluate('img=>img.complete&&img.naturalWidth>0'))
            missing=self.page.locator('#stage [data-level="3"]')
            expect(missing.locator('img')).to_have_count(0)
            expect(missing.locator('strong')).to_have_text('03')
        self.assertFalse(self.errors)
        for mode in ['single','double','halfdouble']:
            for ext in ['webp','png']:
                self.assertTrue(any(f'/{mode}/img/' in url and url.endswith('_lv_03.'+ext) for url in requested))

for name in dir(m.SelectionBrowserTests):
    if name.startswith('test_'):setattr(DifficultyArtwork,name,None)

if __name__=='__main__':unittest.main()
