"""Selection, playback configuration and download identity share media routing."""
import importlib.util
from pathlib import Path
import urllib.request
import unittest

spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

class LibraryMedia(m.SelectionBrowserTests):
    def test_tilde_chart_selection_preview_and_download_use_same_origin(self):
        self.load();requests=[]
        with urllib.request.urlopen(self.origin+'/piu-songs/Songs/Test0/Test0.ssc') as response:ssc=response.read()
        def media(route):
            address=route.request.url;requests.append(address)
            if address.endswith('.ssc'):body,kind=ssc,'text/plain'
            elif address.endswith('.wav'):body,kind=self.server.audio,'audio/wav'
            else:body,kind=(m.ROOT/'favicon.png').read_bytes(),'image/png'
            route.fulfill(status=200,body=body,content_type=kind,headers={'Access-Control-Allow-Origin':'*'})
        self.context.route('https://raw.githubusercontent.com/danvneitzel/piu-songs/main/**',media)
        actual=self.page.evaluate("""async()=>{
          const stage=songsJson.children[stageIndex],entry=stage.children[0],before=PiuLibrary.songKey(entry);
          entry.path='./Songs/19-XX/Test ~Remix~';
          for(const file of entry.children)file.path=entry.path+'/'+file.name;
          resources='https://danvneitzel.github.io/piu-songs/';
          await renderChannelSongs(stage,0);
          const config=createSingleConfig();
          return {ssc:config.sscpath,audio:config.mp3path,banner:config.record.banner_path,
            source:config.sscContent,download:PiuOffline.chartURL(entry,resources),record:config.record.ssc,
            library:config.selection.library,preview:actualMusic.src};
        }""")
        prefix='https://raw.githubusercontent.com/danvneitzel/piu-songs/main/Songs/19-XX/Test%20~Remix~/'
        for key in ['ssc','audio','banner','download','preview']:self.assertTrue(actual[key].startswith(prefix),(key,actual))
        self.assertEqual(actual['ssc'],actual['download'])
        self.assertEqual(actual['record'],'./Songs/19-XX/Test ~Remix~/Test0.ssc')
        self.assertEqual(actual['library'],'https://danvneitzel.github.io/piu-songs/')
        self.assertIn('#NOTES:',actual['source'])
        self.assertTrue(any(url.endswith('.ssc') for url in requests))
        self.assertFalse(self.errors)

for name in dir(m.SelectionBrowserTests):
    if name.startswith('test_'):setattr(LibraryMedia,name,None)

if __name__=='__main__':unittest.main()
