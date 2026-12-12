"""Run with: python tests/selection.browser.py (requires Playwright Chromium)."""
import io
import json
import re
import subprocess
import time
import unittest
import wave
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
TRACKS = 12


def track(index):
    folder = f'Songs/Test{index}'
    return {'name': f'Test {index}', 'path': folder, 'children': [
        {'name': f'Test{index}.ssc', 'path': f'{folder}/Test{index}.ssc', 'type': 'file'},
        {'name': f'Test{index}.wav', 'path': f'{folder}/Test{index}.wav', 'type': 'file'},
        {'name': 'Title.PNG', 'path': f'{folder}/Title.PNG', 'type': 'file'}
    ]}


def catalog(empty=False):
    return {'children': [{'name': 'Songs', 'children': [
        {'name': 'Arcade Mix', 'channelId': 'arcade-mix', 'children': [] if empty else [track(i) for i in range(TRACKS)]},
        {'name': 'Empty', 'channelId': 'empty', 'children': []},
        {'name': 'No charts', 'channelId': 'no-charts', 'children': [{'name': 'Artwork only', 'children': [{'name': 'Title.PNG'}]}]},
        {'name': 'Difficulty Zone Single', 'channelId': 'difficulty-single', 'children': []}
    ]}]}


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionAbortedError, ConnectionResetError):
            pass

    def send(self, data, content_type):
        if isinstance(data, str):
            data = data.encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        path = urlparse(self.path).path
        if path == '/piu-songs/songs.json':
            data=catalog(self.server.empty)
            if self.server.phoenix_pack:
                pack={'name':'22-PHOENIX 2','path':'./Songs/22-PHOENIX 2','children':[track(10),track(11)]}
                if self.server.phoenix_pack == 'with-id':
                    pack['channelId']='phoenix2'
                data['children'][0]['children'].append(pack)
            if self.server.difficulty_style:
                mode={'pump-single':'single','pump-double':'double','pump-halfdouble':'half-double'}[self.server.difficulty_style]
                data['children'][0]['children'][3]={'name':'Difficulty Zone '+mode,'channelId':'difficulty-'+mode,'children':[track(i) for i in range(4)]}
            self.send(json.dumps(data), 'application/json')
        elif path.startswith('/piu-songs/difficulty-zone/') and path.endswith('.json'):
            self.server.index_requests.append(path)
            time.sleep(self.server.index_delay)
            if self.server.index_error:
                self.send_error(self.server.index_error)
                return
            wanted='27-plus' if self.server.meter>=27 else str(self.server.meter)
            entries=[{'songPath':track(i)['path']} for i in range(4)] if path.endswith('/'+wanted+'.json') else []
            self.send(json.dumps(entries), 'application/json')
        elif path.endswith('.ssc'):
            index = int(re.search(r'Test(\d+)\.ssc', path).group(1))
            self.server.charts.append(index)
            time.sleep(self.server.delay)
            chart=f'''#NOTEDATA:;\n#STEPSTYPE:{self.server.difficulty_style or 'pump-single'};
              #DESCRIPTION:Test;\n#DIFFICULTY:Easy;\n#METER:{self.server.meter};\n#CREDIT:Test;
              #NOTES:\n00000\n00000\n00100\n00000\n;'''
            extra=''
            if self.server.mode_charts:
                extra=''.join(chart.replace('#METER:8;',f'#METER:{meter};') for meter in (3,5,18))
                extra+=chart.replace('pump-single','pump-double').replace('00000','0000000000').replace('00100','0010000000')
            self.send(f'''#TITLE:Test {index};\n#ARTIST:PIUWeb;\n#MUSIC:Test{index}.wav;
              #BANNER:Title.PNG;\n#BACKGROUND:Title.PNG;\n#BPMS:0=120;\n#OFFSET:0;
              '''+chart+(chart if self.server.difficulty_style else '')+extra, 'text/plain')
        elif path.startswith('/piu-songs/') and path.endswith('.PNG'):
            self.send((ROOT / 'favicon.png').read_bytes(), 'image/png')
        elif path.endswith('.wav'):
            self.send(self.server.audio, 'audio/wav')
        else:
            super().do_GET()


class SelectionHTTPServer(ThreadingHTTPServer):
    request_queue_size = 128


class SelectionBrowserTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = SelectionHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT)))
        audio = io.BytesIO()
        with wave.open(audio, 'wb') as sound:
            sound.setnchannels(1)
            sound.setsampwidth(2)
            sound.setframerate(8000)
            sound.writeframes(b'\0\0' * 8000 * 20)
        cls.server.audio = audio.getvalue()
        Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.origin = f'http://127.0.0.1:{cls.server.server_port}'
        cls.playwright = sync_playwright().start()
        import os
        cls.browser = cls.playwright.chromium.launch(executable_path=os.environ.get('PIU_BROWSER_EXECUTABLE'))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        self.server.empty = False
        self.server.delay = 0
        self.server.charts = []
        self.server.difficulty_style = None
        self.server.meter = 8
        self.server.mode_charts = False
        self.server.phoenix_pack = None
        self.server.index_requests = []
        self.server.index_delay = 0
        self.server.index_error = 0
        self.context = self.browser.new_context(viewport={'width': 1280, 'height': 800})
        self.context.add_init_script("sessionStorage.setItem('piu_full_mode','true')")
        self.context.route('https://**/*', lambda route: route.abort())
        self.page = self.context.new_page()
        self.page.set_default_timeout(6000)
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))

    def tearDown(self):
        self.context.close()

    def load(self):
        self.page.goto(self.origin + '/index.html?library=local')
        self.page.wait_for_function("typeof songsJson!=='undefined' && songsJson?.children.length")
        if not self.server.empty:
            self.page.wait_for_function("selsong?.levels.length && chart_level!==null")
        self.page.locator('#arcade-insert').click()
        self.page.evaluate('loginContinue(false)')

    def test_basic_mode_limits_charts_and_unlocks_using_keys_or_touch(self):
        self.server.mode_charts = True
        for touch in (False, True):
            with self.browser.new_context(viewport={'width':568,'height':320},has_touch=touch) as context:
                context.route('https://**/*', lambda route: route.abort())
                page=context.new_page()
                page.goto(self.origin+'/index.html?library=local')
                page.locator('#arcade-insert').click()
                expect(page.locator('body')).to_have_attribute('data-play-mode','basic')
                levels=page.locator('#level .listStep')
                expect(levels).to_have_count(3)
                palettes=levels.evaluate_all("""nodes=>nodes.map(node=>[
                  node.dataset.basicDifficulty,getComputedStyle(node,'::after').backgroundImage])""")
                self.assertEqual([label for label,_ in palettes],['EASY','NORMAL','HARD'])
                self.assertEqual(len({color for _,color in palettes if color.startswith('radial-gradient')}),3)
                self.assertEqual(page.evaluate("""() => {
                  const {playMode,basicDifficulty}=createSingleConfig();
                  return [playMode,basicDifficulty];
                }"""),['basic','EASY'])
                if touch:
                    page.locator('#title-full-mode').tap()
                    pad=page.locator('#full-mode-pad')
                    pad.locator('[data-step=z]').tap()
                    pad.locator('[data-step=s]').tap()
                    expect(page.locator('#full-mode-progress')).to_have_text('0 de 9 passos')
                    for key in 'zqsecesqz':
                        pad.locator(f'[data-step={key}]').tap()
                    expect(page.locator('#full-mode-dialog')).to_be_hidden()
                    page.evaluate('loginContinue(false)')
                else:
                    page.evaluate('loginContinue(false)')
                    expect(page.locator('#desktop-options [data-command-category="speed"]')).to_be_visible()
                    expect(page.locator('#playerAbilityBadge')).to_be_hidden()
                    for key in 'zqsecesqz':
                        page.keyboard.press(key)
                expect(page.locator('body')).to_have_attribute('data-play-mode','full')
                expect(page.locator('#playerAbilityBadge')).to_be_hidden()
                page.evaluate("PiuProfiles.create('Full Mode Player',PiuProfiles.avatars[0])")
                expect(page.locator('#playerAbilityBadge')).to_be_visible()
                expect(levels).to_have_count(5)
                self.assertIn('Circle_Single_Diff_Eval',levels.first.evaluate("node=>getComputedStyle(node,'::after').backgroundImage"))
                expect(page.locator('#desktop-options')).to_be_visible()
                page.reload()
                expect(page.locator('body')).to_have_attribute('data-play-mode','full')

    def test_profile_modals_selection_creation_and_avatars_play_effects_and_choose_mode(self):
        self.server.mode_charts=True
        self.page.goto(self.origin+'/index.html?library=local')
        self.page.wait_for_function('chart_level!==null')
        self.page.evaluate("""()=>{
          window.savedPlayer=PiuProfiles.create('Saved Player',PiuProfiles.avatars[0]).id;
          PiuModes.startBasic();
          window.profileSounds=[];
          const play=HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play=function(){
            if(this.src.includes('/PHOENIX_2_CW_'))profileSounds.push(this.src.split('/').pop());
            return play.call(this);
          };
        }""")
        self.page.locator('#arcade-insert').click()
        self.page.locator('#ready-local-profile').click()
        self.assertEqual(self.page.evaluate('profileSounds.at(-1)'),'PHOENIX_2_CW_OPEN.mp3')
        self.page.locator('#profile-create-open').click()
        self.assertEqual(self.page.evaluate('profileSounds'),['PHOENIX_2_CW_OPEN.mp3']*2)
        self.page.get_by_role('radio',name='Avatar 3',exact=True).check()
        self.assertEqual(self.page.evaluate('profileSounds.at(-1)'),'PHOENIX_2_CW_MOVE.mp3')
        self.page.locator('#local-profile-name').fill('Saved Player')
        self.page.get_by_role('button',name='Criar e selecionar perfil',exact=True).click()
        expect(self.page.locator('#local-profile-error')).to_contain_text('Já existe')
        self.assertEqual(self.page.evaluate('profileSounds.length'),3)
        self.page.locator('#local-profile-name').fill('Created Player')
        self.page.get_by_role('button',name='Criar e selecionar perfil',exact=True).click()
        self.assertEqual(self.page.evaluate('profileSounds.at(-1)'),'PHOENIX_2_CW_SELECT.mp3')
        expect(self.page.locator('body')).to_have_attribute('data-play-mode','full')
        self.page.wait_for_function('chart_level!==null')
        expect(self.page.locator('#level .listStep')).to_have_count(5)
        self.page.locator('#ready-local-profile').click()
        self.page.locator('#local-profile-list [data-profile-id="guest"]').click()
        expect(self.page.locator('body')).to_have_attribute('data-play-mode','basic')
        self.assertEqual(self.page.evaluate('profileSounds.at(-1)'),'PHOENIX_2_CW_SELECT.mp3')
        self.page.locator('#ready-local-profile').click()
        self.page.locator('#local-profile-list button').filter(has_text='Saved Player').click()
        expect(self.page.locator('body')).to_have_attribute('data-play-mode','full')
        self.assertEqual(self.page.evaluate('profileSounds.at(-1)'),'PHOENIX_2_CW_SELECT.mp3')
        self.page.locator('#ready-local-profile').click()
        self.page.locator('#profile-picker-close').click()
        self.assertEqual(self.page.evaluate('profileSounds.at(-1)'),'PHOENIX_2_CW_CLOSE.mp3')
        self.assertFalse(self.errors)

    def test_saved_created_profile_enters_full_without_requiring_unlock_sequence(self):
        self.server.mode_charts=True
        self.page.goto(self.origin+'/index.html?library=local')
        self.page.wait_for_function('chart_level!==null')
        self.page.evaluate("PiuProfiles.create('Selected Player',PiuProfiles.avatars[0]);PiuModes.startBasic()")
        self.page.locator('#arcade-insert').click()
        expect(self.page.locator('body')).to_have_attribute('data-play-mode','basic')
        self.page.locator('#btnModalLogin').click()
        self.page.evaluate("soundGame.dispatchEvent(new Event('ended'))")
        self.page.wait_for_function("!document.body.classList.contains('arcade-opening-active')")
        expect(self.page.locator('body')).to_have_attribute('data-play-mode','full')
        self.page.wait_for_function('chart_level!==null')
        self.assertEqual(self.page.evaluate('createSingleConfig().playMode'),'full')
        self.assertEqual(self.page.evaluate("sessionStorage.getItem('piu_full_mode')"),'true')
        expect(self.page.locator('#level .listStep')).to_have_count(5)
        self.assertFalse(self.errors)

    def test_selecting_piuweb_resets_full_mode_and_restores_basic_catalogue(self):
        self.server.mode_charts=True
        self.server.phoenix_pack='with-id'
        self.page.goto(self.origin+'/index.html?library=local')
        self.page.wait_for_function('chart_level!==null')
        self.page.evaluate("PiuProfiles.create('Named Player',PiuProfiles.avatars[0])")
        self.page.locator('#arcade-insert').click()
        self.page.locator('#ready-local-profile').click()
        self.page.locator('#local-profile-list button').filter(has_text='Named Player').click()
        expect(self.page.locator('body')).to_have_attribute('data-play-mode','full')
        self.page.locator('#ready-local-profile').click()
        self.page.locator('#local-profile-list [data-profile-id="guest"]').click()
        expect(self.page.locator('body')).to_have_attribute('data-play-mode','basic')
        self.assertIsNone(self.page.evaluate("sessionStorage.getItem('piu_full_mode')"))
        self.page.wait_for_function("chart_level!==null && createSingleConfig().selection.channelName==='22-PHOENIX 2'")
        expect(self.page.locator('#level .listStep')).to_have_count(3)
        expect(self.page.locator('#title-full-mode')).to_be_enabled()
        self.assertEqual(self.page.evaluate('PiuProfiles.current().id'),'guest')
        # The code remains available after entering Basic; selecting PIUWeb resets it again.
        self.page.locator('#title-full-mode').click()
        for key in 'zqsecesqz':self.page.locator('#full-mode-pad [data-step="'+key+'"]').click()
        expect(self.page.locator('body')).to_have_attribute('data-play-mode','full')
        self.page.locator('#ready-local-profile').click()
        self.page.locator('#local-profile-list [data-profile-id="guest"]').click()
        expect(self.page.locator('body')).to_have_attribute('data-play-mode','basic')
        self.assertFalse(self.errors)

    def test_piuweb_entry_starts_basic_even_with_full_mode_already_unlocked(self):
        self.server.mode_charts=True
        self.server.phoenix_pack='with-id'
        self.page.goto(self.origin+'/index.html?library=local')
        self.page.wait_for_function('chart_level!==null')
        self.page.locator('#arcade-insert').click()
        expect(self.page.locator('body')).to_have_attribute('data-play-mode','full')
        self.page.locator('#btnModalLogin').click()
        self.page.evaluate("soundGame.dispatchEvent(new Event('ended'))")
        self.page.wait_for_function("!document.body.classList.contains('arcade-opening-active')")
        expect(self.page.locator('body')).to_have_attribute('data-play-mode','basic')
        self.page.wait_for_function("chart_level!==null && createSingleConfig().selection.channelName==='22-PHOENIX 2'")
        self.assertEqual(self.page.evaluate('createSingleConfig().playMode'),'basic')
        expect(self.page.locator('#level .listStep')).to_have_count(3)
        self.assertFalse(self.errors)

    def test_basic_catalog_loads_phoenix_2_by_id_or_folder_name(self):
        for kind in ('with-id','legacy'):
            self.server.phoenix_pack = kind
            with self.browser.new_context() as context:
                context.route('https://**/*',lambda route:route.abort())
                context.add_init_script("localStorage.setItem('piu_last_channel_id','arcade-mix')")
                page=context.new_page()
                page.goto(self.origin+'/index.html?library=local')
                page.wait_for_function('chart_level!==null')
                self.assertEqual(page.evaluate('createSingleConfig().selection.channelName'),'22-PHOENIX 2')
                self.assertEqual(page.evaluate('selsong.meta.TITLE'),'Test 10')
                self.assertEqual(page.evaluate("localStorage.getItem('piu_last_channel_id')"),'arcade-mix')
                page.evaluate('changeOnlineSong(1)')
                expect(page.locator('#t')).to_have_text('Test 11')
                page.reload()
                page.wait_for_function('chart_level!==null')
                self.assertEqual(page.evaluate('selsong.meta.TITLE'),'Test 11')
                self.assertEqual(page.evaluate("localStorage.getItem('piu_last_channel_id')"),'arcade-mix')

    def test_basic_command_window_only_changes_its_own_speed(self):
        for width,height,touch in [(1280,800,False),(844,390,True),(390,844,True)]:
            with self.browser.new_context(viewport={'width':width,'height':height},has_touch=touch) as context:
                context.route('https://**/*',lambda route:route.abort())
                context.add_init_script("""(() => {
                  for (const [key,value] of Object.entries({last_speed:'4',piu_autoplay:'true',last_playback:'1.2',
                    piu_scroll_mode:'auto',piu_note_timing:'ms'})) localStorage.setItem(key,value);
                })()""")
                page=context.new_page()
                page.goto(self.origin+'/index.html?library=local')
                page.wait_for_function('chart_level!==null')
                page.evaluate('loginContinue(false)')
                rail=page.locator('#desktop-options')
                expect(rail.locator('button:visible')).to_have_count(1)
                expect(rail.locator('#desktop-speed')).to_have_text('X2')
                self.assertEqual(page.evaluate("""() => {
                  const {speed,scrollMode,autoplay,playback,noteTiming}=createSingleConfig();
                  return [speed,scrollMode,autoplay,playback,noteTiming];
                }"""),[2,'multiplier',False,1,'off'])
                page.evaluate("PiuCommand.open('autoplay')")
                self.assertFalse(page.evaluate('PiuCommand.isOpen()'))
                rail.locator('[data-command-category="speed"]').click()
                panel=page.locator('#arcade-command')
                expect(panel).to_be_visible()
                expect(panel).to_have_attribute('data-category','speed')
                expect(panel.locator('#cw-tabs button')).to_have_count(0)
                expect(panel.locator('#cw-readout strong')).to_have_text('2X')
                panel.locator('#cw-choices').get_by_text('2.5X',exact=True).click()
                panel.locator('#cw-choices').get_by_text('3X',exact=True).click()
                panel.locator('#cw-choices .is-current').click()
                expect(panel.locator('#cw-readout strong')).to_have_text('3X')
                panel.locator('#cw-close').click()
                self.assertEqual(page.evaluate('createSingleConfig().speed'),3)
                self.assertEqual(page.evaluate("localStorage.getItem('last_speed')"),'4')
                page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('confirmPlayModal')).show()")
                rail.locator('[data-command-category="speed"]').click()
                expect(panel.locator('#cw-readout strong')).to_have_text('3X')
                panel.locator('#cw-close').click()
                page.locator('#ps-back').click()
                page.reload()
                page.wait_for_function('chart_level!==null')
                self.assertEqual(page.evaluate('PiuScroll.state().multiplier'),3)
                for key in 'zqsecesqz':
                    page.keyboard.press(key)
                expect(page.locator('body')).to_have_attribute('data-play-mode','full')
                self.assertEqual(page.evaluate('PiuScroll.state().mode'),'auto')
                self.assertEqual(page.evaluate('PiuScroll.state().multiplier'),4)

    def test_dedicated_level_digits_and_single_double_labels_render_with_text_fallback(self):
        self.server.mode_charts=True
        self.server.meter=12
        self.load()
        orb=self.page.locator('#level .listStep').first
        expect(orb.locator('.level-number-art img')).to_have_count(2)
        self.assertEqual(orb.locator('.level-number-art img').evaluate_all('nodes=>nodes.map(e=>e.getAttribute("src").split("/").pop())'),['s_num_1.png','s_num_2.png'])
        self.page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('confirmPlayModal')).show()")
        expect(self.page.locator('#ps-type .level-mode-art img')).to_have_attribute('src','assets/img/phx2/levels_numbers/s_text.webp')
        expect(self.page.locator('#ps-level')).to_have_text('12')
        expect(self.page.locator('#ps-level .level-number-art img')).to_have_count(2)
        self.page.locator('#ps-levels .ps-double').click()
        expect(self.page.locator('#ps-type .level-mode-art img')).to_have_attribute('src','assets/img/phx2/levels_numbers/d_text.webp')
        self.page.wait_for_function("Array.from(document.querySelectorAll('#ps-type img,#ps-level img')).every(e=>e.complete&&e.naturalWidth>0)")
        for width,height in [(1280,800),(844,390),(390,844),(320,568)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.assertTrue(self.page.evaluate("""()=>{
              const orb=document.getElementById('ps-large-level').getBoundingClientRect();
              return [...document.querySelectorAll('#ps-large-level .level-number-art,#ps-large-level .level-mode-art')].every(image=>{
                const r=image.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=orb.left-1&&r.right<=orb.right+1&&r.top>=orb.top-1&&r.bottom<=orb.bottom+1;
              });
            }"""))
        self.page.evaluate("""()=>{
          const config=createSingleConfig();PiuResults.show({...config.record,config,score:970000,
            performance:{p:10,gr:0,go:0,b:0,m:0,maxCombo:10},previousBest:null});PiuResults.finishCount();
        }""")
        expect(self.page.locator('#stepType .level-mode-art img')).to_have_attribute('src','assets/img/phx2/levels_numbers/d_text.webp')
        expect(self.page.locator('#songLevel .level-number-art img')).to_have_count(2)
        self.page.evaluate("document.querySelector('#songLevel .level-number-art img').dispatchEvent(new Event('error'))")
        expect(self.page.locator('#songLevel')).to_have_text('12')
        expect(self.page.locator('#songLevel img')).to_have_count(0)
        self.page.evaluate("document.querySelector('#stepType .level-mode-art img').dispatchEvent(new Event('error'))")
        expect(self.page.locator('#stepType')).to_have_text('DOUBLE')
        self.assertFalse(self.errors)

    def test_result_and_history_badges_share_selected_level_proportions(self):
        self.load()
        self.page.evaluate("""()=>{
          const config=createSingleConfig();
          for(const type of ['pump-single','pump-double'])PiuProfiles.appendHistory({...config.record,type,
            title:type==='pump-single'?'Single demo':'Double demo',level:'08',score:970000,date:new Date().toISOString()});
          PiuResults.show({...config.record,config,level:'08',score:970000,previousBest:null,
            performance:{p:10,gr:0,go:0,b:0,m:0,maxCombo:10}});PiuResults.finishCount();
        }""")
        def proportions(selector):
            return self.page.locator(selector).evaluate("""badge=>{
              const b=badge.getBoundingClientRect(),value=badge.querySelector('.level-badge-value').getBoundingClientRect();
              const mode=badge.querySelector('.level-badge-mode').getBoundingClientRect();
              return {x:(value.left+value.width/2-b.left)/b.width,y:(value.top-b.top)/b.height,
                height:value.height/b.height,modeY:(mode.top-b.top)/b.height,modeHeight:mode.height/b.height};
            }""")
        for width,height in [(1280,800),(844,390),(390,844),(320,568)]:
            self.page.set_viewport_size({'width':width,'height':height})
            actual=proportions('#resultLevelBadge')
            for key,expected in [('x',.535),('y',.33),('height',.37),('modeY',.20),('modeHeight',.12)]:
                self.assertAlmostEqual(actual[key],expected,delta=.015)
        self.page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('historyModal')).show()")
        for width,height in [(1280,800),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            for selector,label in [('.ph-card:nth-child(1) .ph-orb','DOUBLE'),('.ph-card:nth-child(2) .ph-orb','SINGLE')]:
                actual=proportions(selector)
                for key,expected in [('x',.535),('y',.33),('height',.37),('modeY',.20),('modeHeight',.12)]:
                    self.assertAlmostEqual(actual[key],expected,delta=.015)
                expect(self.page.locator(selector)).to_have_attribute('aria-label',label+' 8')
                self.assertIn('bg_'+label.lower()+'.png',self.page.locator(selector).evaluate('e=>getComputedStyle(e).backgroundImage'))
        self.assertFalse(self.errors)

    def test_basic_level_selection_keeps_large_choices_and_controls_inside_the_viewport(self):
        self.server.mode_charts = True
        with self.browser.new_context(reduced_motion='reduce') as context:
            context.route('https://**/*',lambda route:route.abort())
            page=context.new_page()
            page.goto(self.origin+'/index.html?library=local')
            page.wait_for_function('chart_level!==null')
            page.evaluate("""() => {
              loginContinue(false);
              bootstrap.Modal.getOrCreateInstance(document.getElementById('confirmPlayModal')).show();
            }""")
            levels=page.locator('#ps-levels .ps-orb')
            expect(levels).to_have_count(3)
            expect(page.locator('#confirmPlayModal .ps-records')).to_be_hidden()
            for width,height in [(1280,800),(844,390),(568,320),(390,844),(320,568)]:
                page.set_viewport_size({'width':width,'height':height})
                bounds=page.evaluate("""() => {
                  const bounds=id=>document.getElementById(id).getBoundingClientRect();
                  const levels=[...document.querySelectorAll('#ps-levels .ps-orb')].map(el=>el.getBoundingClientRect());
                  const title=bounds('ps-title'),confirm=bounds('ps-confirm');
                  return {
                    inside:[...levels,confirm,bounds('ps-back'),bounds('ps-cancel'),bounds('ps-next')].every(r=>
                      r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight),
                    size:Math.min(...levels.map(r=>r.width)),
                    separated:levels.every(r=>r.top>=title.bottom&&r.bottom<confirm.top),
                    scroll:document.getElementById('ps-screen').scrollHeight-bounds('ps-screen').height
                  };
                }""")
                self.assertTrue(bounds['inside'] and bounds['separated'] and bounds['scroll']<=1,(width,height,bounds))
                self.assertGreaterEqual(bounds['size'],64)
            levels.nth(1).click()
            expect(levels.nth(1)).to_have_attribute('aria-pressed','true')
            self.assertEqual(page.evaluate('createSingleConfig().basicDifficulty'),'NORMAL')
            page.locator('#ps-next').click()
            expect(levels.nth(2)).to_have_attribute('aria-pressed','true')
            page.locator('#ps-back').click()
            expect(page.locator('#confirmPlayModal')).to_be_hidden()

    def test_opening_first_tap_anywhere_reveals_ready_before_second_activation(self):
        for width,height,touch in [(1280,800,False),(390,844,True),(844,390,True)]:
            with self.browser.new_context(viewport={'width':width,'height':height},has_touch=touch,reduced_motion='reduce') as context:
                context.route('https://**/*',lambda route:route.abort())
                page=context.new_page()
                page.on('pageerror',lambda error:self.errors.append(str(error)))
                page.goto(self.origin+'/index.html?library=local')
                ready=page.locator('#btnModalLogin .arcade-ready')
                expect(ready).to_be_hidden()
                if touch:
                    page.touchscreen.tap(6,height/2)
                else:
                    page.mouse.click(6,height/2)
                expect(ready).to_be_visible()
                expect(ready).to_have_attribute('src','assets/img/phx2/READY.webp')
                expect(page.locator('#selector')).to_have_count(1)
                expect(page.locator('#arcade-title .startGameTitle > #btnModalLogin')).to_be_visible()
                if width < height:
                    layout = page.evaluate("""() => {
                      const rect = selector => document.querySelector('#arcade-title '+selector).getBoundingClientRect();
                      const build = rect('.arcade-build'), logo = rect('.arcade-opening-logo');
                      const pad = rect('#btnModalLogin'), footer = rect('.arcade-opening-footer');
                      return [build.bottom <= logo.top, logo.bottom <= pad.top, pad.bottom <= footer.top];
                    }""")
                    self.assertEqual(layout,[True,True,True])
                self.assertFalse(page.evaluate("document.body.classList.contains('arcade-opening-entering')"))
                glow=page.locator('#btnModalLogin .arcade-pad').evaluate("node=>({filter:getComputedStyle(node).filter,animation:getComputedStyle(node).animationName})")
                self.assertIn('drop-shadow',glow['filter'])
                self.assertEqual(glow['animation'],'none')
                start = page.locator('#btnModalLogin')
                if touch:
                    start.tap()
                else:
                    start.click()
                page.evaluate("soundGame.dispatchEvent(new Event('ended'))")
                page.wait_for_function("!document.body.classList.contains('arcade-opening-active')")
                expect(ready).to_be_hidden()
                expect(page.locator('#selector')).to_be_visible()
        self.assertFalse(self.errors)

    def test_ready_profiles_save_results_to_the_selected_player(self):
        self.page.goto(self.origin+'/index.html?library=local')
        self.page.wait_for_function("typeof chart_level!=='undefined' && chart_level!==null")
        self.page.locator('#arcade-insert').click()
        self.page.locator('#ready-local-profile').click()
        self.page.locator('#profile-create-open').click()
        expect(self.page.locator('#local-profile-copy')).not_to_be_checked()
        self.page.locator('#local-profile-name').fill('Ana Local')
        self.page.get_by_role('radio',name='Avatar 3',exact=True).check()
        self.page.get_by_role('button',name='Criar e selecionar perfil').click()
        expect(self.page.locator('#local-profile-dialog')).not_to_be_visible()
        expect(self.page.locator('#ready-local-profile')).to_contain_text('Ana Local')
        profile_id=self.page.evaluate('PiuProfiles.current().id')
        self.page.reload()
        self.page.wait_for_function("typeof chart_level!=='undefined' && chart_level!==null")
        self.page.locator('#arcade-insert').click()
        expect(self.page.locator('#ready-local-profile')).to_contain_text('Ana Local')
        self.page.locator('#btnModalLogin').click()
        self.page.evaluate("soundGame.dispatchEvent(new Event('ended'))")
        self.page.wait_for_function("!document.body.classList.contains('arcade-opening-active')")
        expect(self.page.locator('#nameUserGame')).to_have_text('Ana Local')
        expect(self.page.locator('#profileUserGame')).to_have_attribute('src','assets/img/phx2/avatars/03.webp')
        self.page.evaluate("""()=>{
          localStorage.setItem(PiuProfiles.storageKey('last_playCount'),'99');
          play();
        }""")
        self.page.wait_for_url('**/localStage.html')
        self.page.wait_for_function("typeof engine!=='undefined' && engine?.stage?._playerStages[0]")
        self.assertEqual(self.page.evaluate('config.profileId'),profile_id)
        self.page.evaluate("""()=>{
          engine.paused=false;
          engine._onStageCleared([{p:10,gr:0,go:0,b:0,m:0,maxCombo:10,broken:false}]);
        }""")
        self.page.wait_for_url('**/index.html')
        expect(self.page.locator('#resultPlayerName')).to_have_text('Ana Local')
        expect(self.page.locator('#resultPlayerTitle')).to_have_text('BEGINNER')
        self.assertEqual(self.page.evaluate('LocalRecords.read().length'),1)
        self.assertEqual(self.page.evaluate('getHistory().length'),1)
        self.assertEqual(self.page.evaluate('getHistory()[0].profileId'),profile_id)
        self.assertTrue(self.page.evaluate("PiuTitles.earned('gold-member')"))
        self.page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('playerDetailsWindow')).show()")
        expect(self.page.locator('.pp-title-card').filter(has_text='GOLD MEMBER')).to_be_visible()
        self.page.locator('.pp-title-card').filter(has_text='GOLD MEMBER').get_by_role('button',name='Equipar',exact=True).click()
        expect(self.page.locator('.pp-equipped-title').first).to_have_text('GOLD MEMBER')
        self.page.evaluate("PiuProfiles.select('guest')")
        self.assertEqual(self.page.evaluate('LocalRecords.read().length'),0)
        self.assertEqual(self.page.evaluate('getHistory().length'),0)
        self.assertFalse(self.page.evaluate("PiuTitles.earned('gold-member')"))
        self.page.evaluate("""()=>{
          const other=PiuProfiles.create('Bia Local',PiuProfiles.avatars[1]);
          window.otherId=other.id;
        }""")
        self.assertEqual(self.page.evaluate('LocalRecords.read().length'),0)
        self.page.evaluate('id=>PiuProfiles.select(id)',profile_id)
        self.assertEqual(self.page.evaluate('LocalRecords.read().length'),1)
        self.assertEqual(self.page.evaluate('PiuTitles.equipped().name'),'GOLD MEMBER')
        self.assertFalse(self.errors)

    def test_normal_clear_unlocks_rating_title_and_recalculation_keeps_one_grant(self):
        self.server.meter=10
        self.load()
        self.page.evaluate("""()=>{
          PiuProfiles.create('Rating Local',PiuProfiles.avatars[0]);
          const base=createSingleConfig().record;
          const records=Array.from({length:50},(_,i)=>({...base,chart:i,score:i===base.chart?994987:1000000,
            combo:10,grade:'SSS+',date:new Date().toISOString()}));
          LocalRecords.merge(records);
        }""")
        self.assertEqual(self.page.evaluate('LocalRecords.ability().total'),4999)
        self.page.evaluate('play()')
        self.page.wait_for_url('**/localStage.html')
        self.page.wait_for_function("typeof engine!=='undefined' && engine?.stage?._playerStages[0]")
        self.page.evaluate("engine.paused=false;engine._onStageCleared([{p:10,gr:0,go:0,b:0,m:0,maxCombo:10,broken:false}])")
        self.page.wait_for_url('**/index.html')
        self.assertEqual(self.page.evaluate('LocalRecords.ability().total'),5000)
        self.assertTrue(self.page.evaluate("PiuTitles.earned('single-intermediate-1')"))
        self.assertFalse(self.page.evaluate("PiuTitles.earned('double-intermediate-1')"))
        self.assertEqual(self.page.evaluate('PiuTitles.equipped().id'),'beginner')
        self.assertEqual(self.page.evaluate('PiuTitles.recalculate().length'),0)
        self.assertEqual(self.page.evaluate("Object.keys(localStorage).filter(k=>k.includes('piu_title_grant:single-intermediate-1:')).length"),1)
        self.page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('playerDetailsWindow')).show()")
        self.page.locator('#playerDetailsWindow [data-view="titles"]').click()
        self.page.locator('.pp-title-actions select').select_option('locked')
        expect(self.page.locator('.pp-title-card').filter(has_text='DOUBLE MASTER').get_by_role('button')).to_be_disabled()
        self.assertFalse(self.errors)

    def test_piuweb_has_no_rating_or_titles_in_picker_profile_or_game_results(self):
        self.load()
        self.page.evaluate("""()=>{
          const base=createSingleConfig().record;
          LocalRecords.merge(Array.from({length:50},(_,chart)=>({...base,chart,level:'28',score:1000000,
            combo:100,grade:'SSS+',date:new Date().toISOString()})));
          localStorage.setItem('last_playCount','99');
          localStorage.setItem('piu_title_grant:single-master','legacy');
          localStorage.setItem('piu_title_equipped','single-master');
          getInfoPlayer();PiuProfilePicker.open();
        }""")
        guest=self.page.locator('#local-profile-list [data-profile-id="guest"]')
        expect(guest.locator('.profile-choice-title')).to_have_count(0)
        expect(guest.locator('.profile-choice-rating')).to_have_count(0)
        self.page.locator('#profile-picker-close').click()
        expect(self.page.locator('#playerAbilityBadge')).to_be_hidden()
        expect(self.page.locator('#levelUserGame')).to_have_text('SINGLE PLAYER')
        self.page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('playerDetailsWindow')).show()")
        expect(self.page.locator('.pp-ability,.pp-titles,.pp-equipped-title')).to_have_count(0)
        self.page.locator('#playerDetailsWindow .pp-close').click()
        self.page.evaluate('play()')
        self.page.wait_for_url('**/localStage.html')
        self.page.wait_for_function("typeof engine!=='undefined' && engine?.stage?._playerStages[0]")
        self.page.evaluate('engine.paused=false;engine._onStageCleared([{p:10,gr:0,go:0,b:0,m:0,maxCombo:10,broken:false}])')
        self.page.wait_for_url('**/index.html')
        expect(self.page.locator('#resultAbility')).to_be_hidden()
        expect(self.page.locator('#resultAbilityPromotion')).to_be_hidden()
        expect(self.page.locator('#resultPlayerTitle')).to_be_hidden()
        self.assertIsNone(self.page.evaluate('PiuTitles.equipped()'))
        self.assertFalse(self.page.evaluate("PiuTitles.earned('single-master')"))
        self.assertFalse(self.page.evaluate("PiuTitles.earned('gold-member')"))
        self.assertEqual(self.page.evaluate('LocalRecords.ability().total'),0)
        self.assertEqual(self.page.evaluate('getHistory().length'),1)
        self.assertEqual(self.page.evaluate("localStorage.getItem('last_playCount')"),'100')
        self.assertEqual(self.page.evaluate("localStorage.getItem('piu_title_grant:single-master')"),'legacy')
        self.assertFalse(self.errors)

    def test_profile_selection_shows_each_players_title_and_pumbility_and_separate_creation(self):
        self.page.goto(self.origin+'/index.html?library=local')
        self.page.wait_for_function("typeof chart_level!=='undefined' && chart_level!==null")
        self.page.evaluate("""()=>{
          window.ratedPlayer=PiuProfiles.create('Rated Player',PiuProfiles.avatars[2]).id;
          const base=createSingleConfig().record;
          LocalRecords.merge(Array.from({length:50},(_,chart)=>({...base,chart,level:'28',score:1000000,
            combo:100,grade:'SSS+',date:new Date().toISOString()})));
          PiuTitles.recalculate();PiuTitles.equip('single-intermediate-10');
          window.newPlayer=PiuProfiles.create('New Player',PiuProfiles.avatars[1]).id;
        }""")
        rated_id=self.page.evaluate('ratedPlayer')
        new_id=self.page.evaluate('newPlayer')
        self.page.locator('#arcade-insert').click()
        self.page.locator('#ready-local-profile').click()
        rated=self.page.locator('#local-profile-list [data-profile-id="'+rated_id+'"]')
        fresh=self.page.locator('#local-profile-list [data-profile-id="'+new_id+'"]')
        expect(rated).to_contain_text('[S] INTERMEDIATE LV.10')
        expect(rated).to_contain_text('14.000 pts')
        expect(rated.locator('.profile-choice-badge')).to_have_attribute('alt','SILVER 4')
        expect(rated.locator('.profile-choice-avatar')).to_have_attribute('src','assets/img/phx2/avatars/03.webp')
        expect(fresh).to_contain_text('BEGINNER')
        expect(fresh).to_contain_text('0 pts')
        expect(fresh).to_have_attribute('aria-pressed','true')
        self.assertEqual(self.page.evaluate('PiuProfiles.current().id'),new_id)
        expect(self.page.locator('#local-profile-dialog form')).to_have_count(0)
        for width,height in [(1280,800),(844,390),(390,844),(320,568)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.assertTrue(self.page.locator('#local-profile-dialog').evaluate('e=>e.scrollWidth<=e.clientWidth+1'))
        self.page.locator('#profile-create-open').click()
        expect(self.page.locator('#local-profile-create-dialog')).to_be_visible()
        expect(self.page.get_by_role('radio',name='Avatar 1',exact=True)).to_be_checked()
        expect(self.page.locator('#local-profile-dialog')).not_to_be_visible()
        self.page.keyboard.press('Escape')
        expect(self.page.locator('#local-profile-dialog')).to_be_visible()
        expect(self.page.locator('#local-profile-create-dialog')).not_to_be_visible()
        self.page.locator('#profile-create-open').click()
        self.page.locator('#local-profile-name').fill('Created Separately')
        self.page.get_by_role('button',name='Criar e selecionar perfil',exact=True).click()
        expect(self.page.locator('dialog[open]')).to_have_count(0)
        self.assertEqual(self.page.evaluate('PiuProfiles.current().name'),'Created Separately')
        self.page.locator('#ready-local-profile').click()
        rated.click()
        self.assertEqual(self.page.evaluate('PiuProfiles.current().id'),rated_id)
        self.assertEqual(self.page.evaluate('PiuTitles.equipped().id'),'single-intermediate-10')
        self.assertFalse(self.errors)

    def test_history_panel_only_shows_selected_profile_and_refreshes_after_switching(self):
        self.load()
        self.page.evaluate("""()=>{
          PiuProfiles.select('guest');PiuProfiles.appendHistory({title:'Original game',score:900000});
          window.historyA=PiuProfiles.create('Ana History',PiuProfiles.avatars[0]).id;
          for(let i=0;i<25;i++)PiuProfiles.appendHistory({title:'Ana game '+i,score:900000});
          window.historyB=PiuProfiles.create('Bia History',PiuProfiles.avatars[1]).id;
          PiuProfiles.appendHistory({title:'Bia only game',score:970000});
          window.historyEmpty=PiuProfiles.create('Empty History',PiuProfiles.avatars[2]).id;
          PiuProfiles.select(historyA);
          const key=PiuProfiles.storageKey('piu_history');
          const rows=JSON.parse(localStorage.getItem(key));
          rows.push({title:'Foreign game',score:970000,profileId:historyB});localStorage.setItem(key,JSON.stringify(rows));
          bootstrap.Modal.getOrCreateInstance(document.getElementById('historyModal')).show();
        }""")
        expect(self.page.locator('#history-panel-title')).to_have_text('Histórico de partidas · Ana History')
        expect(self.page.locator('#historyContentHolder .ph-card')).to_have_count(20)
        expect(self.page.locator('#ph-summary')).to_contain_text('25 no histórico')
        self.page.locator('#ph-next').click()
        expect(self.page.locator('#historyContentHolder .ph-card')).to_have_count(5)
        self.page.locator('#ph-search').fill('Ana')
        self.page.evaluate('PiuProfiles.select(historyB)')
        expect(self.page.locator('#history-panel-title')).to_have_text('Histórico de partidas · Bia History')
        expect(self.page.locator('#ph-search')).to_have_value('')
        expect(self.page.locator('#ph-page')).to_have_text('1 / 1')
        expect(self.page.locator('#historyContentHolder .ph-card')).to_have_count(1)
        expect(self.page.locator('#historyContentHolder')).to_contain_text('Bia only game')
        expect(self.page.locator('#historyContentHolder')).not_to_contain_text('Ana game')
        self.page.evaluate('PiuProfiles.select(historyEmpty)')
        expect(self.page.locator('#historyContentHolder .ph-card')).to_have_count(0)
        expect(self.page.locator('#historyContentHolder')).to_contain_text('Seu histórico começa aqui')
        self.page.evaluate("PiuProfiles.select('guest')")
        expect(self.page.locator('#historyContentHolder .ph-card')).to_have_count(1)
        expect(self.page.locator('#historyContentHolder')).to_contain_text('Original game')
        self.page.evaluate('PiuProfiles.select(historyA)')
        expect(self.page.locator('#historyContentHolder .ph-card')).to_have_count(20)
        expect(self.page.locator('#historyContentHolder')).not_to_contain_text('Foreign game')
        self.assertFalse(self.errors)

    def test_player_bar_places_ability_points_above_rank_beside_the_avatar(self):
        self.load()
        self.page.evaluate("PiuProfiles.create('Progression player',PiuProfiles.avatars[0])")
        badge=self.page.locator('#playerAbilityBadge')
        expect(badge).to_have_attribute('aria-label','Habilidade local, 0 pontos, sem faixa')
        self.page.evaluate("""() => {
          const {record}=createSingleConfig();
          LocalRecords.merge([{...record,score:1000000,combo:100,grade:'SSS+',date:new Date().toISOString()}]);
          getInfoPlayer();
        }""")
        expect(badge).to_have_attribute('aria-label','Habilidade local, 80 pontos, sem faixa')
        expect(self.page.locator('#playerAbilityRank')).to_be_hidden()
        for width,height in [(1280,800),(844,390),(568,320),(390,844),(320,568)]:
            self.page.set_viewport_size({'width':width,'height':height})
            for surface in ('songs','levels'):
                if surface=='levels':
                    self.page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('confirmPlayModal')).show()")
                self.assertTrue(self.page.evaluate("""() => {
                  const rect=id=>document.getElementById(id).getBoundingClientRect();
                  const bar=rect('playerLog'), badge=rect('playerAbilityBadge'), avatar=rect('profileUserGame');
                  const points=rect('playerAbilityPoints'), rank=document.querySelector('.player-ability-mark').getBoundingClientRect();
                  return badge.width>0 && rank.height>0 && points.bottom<=rank.top+.5 &&
                    badge.right<=avatar.left && badge.top>=bar.top && badge.bottom<=bar.bottom &&
                    badge.left>=0 && avatar.right<=bar.right;
                }"""),(width,height,surface))
            self.page.evaluate('PiuPrestart.close()')
        self.assertFalse(self.errors)

    def aligned(self):
        self.page.wait_for_function("""()=>{
          const wheel=document.querySelector('#online-song');
          const selected=wheel.querySelector('.listSong.active:not(.wheel-ghost)');
          if(!selected || wheel.classList.contains('song-wheel-moving'))return false;
          const a=wheel.getBoundingClientRect(),b=selected.getBoundingClientRect();
          return Math.abs((a.left+a.width/2)-(b.left+b.width/2))<2;
        }""")
        self.assertEqual(self.page.locator('#online-song .listSong.active').count(), 1)
        self.assertEqual(self.page.locator('#online-song .wheel-ghost.active').count(), 0)

    def open_frozen_stage(self, style, touch, modifiers=None):
        self.load()
        self.page.evaluate("""({style,touch,modifiers})=>{
          const config=createSingleConfig();
          const width=style==='pump-halfdouble'?6:style==='pump-double'?10:5;
          const rows=Array.from({length:width},(_,i)=>'0'.repeat(i)+'1'+'0'.repeat(width-i-1)).join('\\n');
          config.sscContent='#TITLE:Test;\\n#ARTIST:PIUWeb;\\n#MUSIC:Test0.wav;\\n#BPMS:0=120;\\n#OFFSET:0;\\n'+
            '#NOTEDATA:;\\n#STEPSTYPE:'+style+';\\n#METER:8;\\n#DESCRIPTION:Test;\\n#DIFFICULTY:Easy;\\n#NOTES:\\n'+rows+'\\n;';
          config.chartLevel=0;config.record.type=style;config.useTouchInput=touch;config.touchLayout=PiuTouchLayout.read(style);
          Object.assign(config,modifiers || {});
          sessionStorage.setItem('piu_touch_preview_config',JSON.stringify(config));
        }""", {'style':style,'touch':touch,'modifiers':modifiers})
        self.page.goto(self.origin+'/localStage.html?preview=touchpad')
        self.page.wait_for_function("typeof engine!=='undefined' && engine?.stage?._playerStages[0]?.padReceptors['0']")

    def test_profile_titles_and_local_ranking_have_separate_tabs(self):
        self.server.meter=10;self.load()
        self.page.evaluate("""()=>{PiuProfiles.create('Jogador das abas',PiuProfiles.avatars[0]);const base=createSingleConfig().record;LocalRecords.merge(Array.from({length:50},(_,i)=>({...base,chart:i,score:1000000,combo:100,grade:'SSS+',date:new Date().toISOString()})));PiuTitles.recalculate();bootstrap.Modal.getOrCreateInstance(document.getElementById('playerDetailsWindow')).show();}""")
        for width,height in [(1280,800),(390,844),(844,390)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.locator('#playerDetailsWindow [data-view="profile"]').click()
            expect(self.page.locator('#playerDetailsWindow [data-view="profile"]')).to_have_attribute('aria-pressed','true')
            expect(self.page.locator('.pp-ability')).to_be_visible()
            expect(self.page.locator('#pumbility-goals,#game-shop')).to_have_count(0)
            expect(self.page.locator('.pp-titles,.pp-local-ranking')).to_have_count(0)
            self.page.locator('#playerDetailsWindow [data-view="titles"]').click()
            expect(self.page.locator('.pp-titles')).to_be_visible()
            expect(self.page.locator('#pumbility-goals,.pp-local-ranking')).to_have_count(0)
            expect(self.page.locator('#playerDetailsWindow [data-view="titles"]')).to_have_attribute('aria-pressed','true')
            self.page.locator('#playerDetailsWindow [data-view="ranking"]').click()
            expect(self.page.locator('.pp-local-ranking')).to_be_visible()
            expect(self.page.locator('.pp-local-ranking')).to_contain_text('Jogador das abas')
            expect(self.page.locator('.pp-titles,#pumbility-goals')).to_have_count(0)
            self.page.locator('#playerDetailsWindow [data-view="shop"]').click()
            expect(self.page.locator('#game-shop')).to_be_visible()
            expect(self.page.locator('#pumbility-goals,.pp-titles,.pp-local-ranking')).to_have_count(0)
            self.page.locator('#playerDetailsWindow [data-view="goals"]').click()
            expect(self.page.locator('#pumbility-goals')).to_be_visible()
            expect(self.page.locator('#game-shop,.pp-titles,.pp-local-ranking')).to_have_count(0)
            self.page.locator('#playerDetailsWindow [data-view="history"]').click()
            expect(self.page.locator('#historyModal')).to_be_visible()
            self.page.locator('#historyModal [data-view="titles"]').click()
            expect(self.page.locator('#playerDetailsWindow')).to_be_visible()
            expect(self.page.locator('.pp-titles')).to_be_visible()
            self.assertTrue(self.page.locator('#playerDetailsWindow .pp-tabs').evaluate('e=>e.scrollWidth<=e.clientWidth+1'))
        self.page.locator('.pp-title-card button:not([disabled])').first.click()
        self.assertNotEqual(self.page.evaluate('PiuTitles.equipped().id'),'beginner')
        expect(self.page.locator('#playerDetailsWindow [data-view="titles"]')).to_have_attribute('aria-pressed','true')
        self.page.evaluate("PiuProfiles.select('guest')")
        expect(self.page.locator('#playerDetailsWindow [data-view="profile"]')).to_have_attribute('aria-pressed','true')
        expect(self.page.locator('#playerDetailsWindow [data-view="titles"]')).to_be_disabled()
        expect(self.page.locator('#playerDetailsWindow [data-view="ranking"]')).to_be_disabled()
        expect(self.page.locator('#playerDetailsWindow [data-view="goals"]')).to_be_disabled()
        expect(self.page.locator('#playerDetailsWindow [data-view="shop"]')).to_be_disabled()
        expect(self.page.locator('.pp-titles,.pp-local-ranking')).to_have_count(0)
        self.assertFalse(self.errors)

    def test_pumbility_goals_and_game_shop_persist_and_are_isolated_by_profile(self):
        self.load()
        self.page.evaluate("""async()=>{
          const profile=PiuProfiles.create('Loja e metas',PiuProfiles.avatars[0]);window.shopProfile=profile.id;
          const config=createSingleConfig(),record={...config.record,score:900000,combo:90,grade:'A+',date:new Date().toISOString(),playback:1,passed:true};
          LocalRecords.merge([record]);
          const result={config:{profileId:profile.id,playback:1},passed:true,performance:{p:100,gr:0,go:0,b:0,m:0,maxCombo:100}};
          await PiuShop.award({...result,playId:'ui-1'});await PiuShop.award({...result,playId:'ui-2'});
          bootstrap.Modal.getOrCreateInstance(document.getElementById('playerDetailsWindow')).show();
        }""")
        self.page.locator('#playerDetailsWindow [data-view="goals"]').click()
        expect(self.page.locator('#pumbility-goals .goal-row')).not_to_have_count(0)
        self.page.locator('#pumbility-goals .goal-row button').first.click()
        expect(self.page.locator('#pumbility-goals .goal-active')).to_contain_text('SUA META')
        goal=self.page.evaluate('PiuGoals.active()')
        self.assertGreater(goal['targetScore'],goal['currentScore'])
        self.page.locator('#playerDetailsWindow [data-view="shop"]').click()
        expect(self.page.locator('#shop-balance')).to_contain_text('50 MOEDAS')
        self.page.locator('[data-item="frame-neon"] button').click()
        expect(self.page.locator('[data-item="frame-neon"] button')).to_have_text('Equipar')
        expect(self.page.locator('#shop-balance')).to_contain_text('10 MOEDAS')
        self.page.locator('[data-item="frame-neon"] button').click()
        expect(self.page.locator('body')).to_have_attribute('data-shop-frame','frame-neon')
        expect(self.page.locator('[data-item="theme-sunset"] button')).to_be_disabled()
        self.page.locator('#playerDetailsWindow [data-view="profile"]').click()
        self.page.evaluate("""async()=>{const r={config:{profileId:PiuProfiles.current().id},passed:true,performance:{p:100,gr:0,go:0,b:0,m:0,maxCombo:100}};await PiuShop.award({...r,playId:'ui-3'});await PiuShop.award({...r,playId:'ui-4'});}""")
        self.page.locator('#playerDetailsWindow [data-view="shop"]').click()
        self.page.locator('[data-item="theme-circuit"] button').click()
        expect(self.page.locator('[data-item="theme-circuit"] button')).to_have_text('Equipar')
        self.page.locator('[data-item="theme-circuit"] button').click()
        expect(self.page.locator('body')).to_have_attribute('data-shop-theme','theme-circuit')
        self.page.locator('#game-shop .shop-reset').click()
        expect(self.page.locator('body')).to_have_attribute('data-shop-frame','')
        expect(self.page.locator('body')).to_have_attribute('data-shop-theme','')
        self.page.locator('[data-item="frame-neon"] button').click()
        self.page.locator('[data-item="theme-circuit"] button').click()
        expect(self.page.locator('body')).to_have_attribute('data-shop-theme','theme-circuit')
        self.page.locator('#playerDetailsWindow [data-view="profile"]').click()
        self.page.reload();self.page.wait_for_function('chart_level!==null')
        self.page.locator('#arcade-insert').click();self.page.evaluate('loginContinue(false)')
        expect(self.page.locator('body')).to_have_attribute('data-shop-frame','frame-neon')
        self.assertEqual(self.page.evaluate('PiuShop.read().balance'),0)
        expect(self.page.locator('body')).to_have_attribute('data-shop-theme','theme-circuit')
        self.assertEqual(self.page.evaluate('PiuGoals.active().targetScore'),goal['targetScore'])
        self.page.evaluate("""()=>{const active=PiuGoals.active(),records=LocalRecords.read();LocalRecords.merge(records.map(record=>LocalRecords.key(record)===active.key?{...record,score:active.targetScore}:record));bootstrap.Modal.getOrCreateInstance(document.getElementById('playerDetailsWindow')).show();}""")
        self.page.locator('#playerDetailsWindow [data-view="goals"]').click()
        expect(self.page.locator('#pumbility-goals .goal-active')).to_contain_text('META CONCLUÍDA!')
        self.page.locator('#playerDetailsWindow [data-view="shop"]').click()
        self.page.evaluate("PiuProfiles.create('Outro jogador',PiuProfiles.avatars[1])")
        expect(self.page.locator('#game-shop')).to_be_visible()
        expect(self.page.locator('#shop-balance')).to_contain_text('0 MOEDAS')
        self.assertEqual(self.page.evaluate('PiuShop.read().balance'),0)
        self.assertIsNone(self.page.evaluate('PiuGoals.active()'))
        expect(self.page.locator('body')).to_have_attribute('data-shop-frame','')
        self.page.evaluate("PiuProfiles.select('guest')")
        expect(self.page.locator('#game-shop,#pumbility-goals')).to_have_count(0)
        self.assertFalse(self.errors)

    def test_shop_character_avatars_cards_and_animated_frames_persist(self):
        self.load()
        self.page.evaluate("""async()=>{
          const p=PiuProfiles.create('Colecionador',PiuProfiles.avatars[0]);
          localStorage.setItem(PiuProfiles.storageKey('piu_game_shop_v1'),JSON.stringify({balance:1000,owned:[],equipped:{frame:null,theme:null},receipts:{}}));
          bootstrap.Modal.getOrCreateInstance(document.getElementById('playerDetailsWindow')).show();
        }""")
        self.page.locator('#playerDetailsWindow [data-view="shop"]').click()
        self.page.locator('#shop-category').select_option('avatar')
        expect(self.page.locator('.shop-item')).to_have_count(17)
        for item in ['avatar-freedom-dive','avatar-nyan-turne']:
            self.page.locator('[data-item="'+item+'"] button').click()
            self.page.locator('[data-item="'+item+'"] button').click()
        expect(self.page.locator('#profileUserGame')).to_have_attribute('src','assets/img/phx2/avatars/shop/nyan-turne.webp')
        self.page.locator('#shop-category').select_option('frame')
        self.page.locator('[data-item="frame-electric"] button').click()
        self.page.locator('[data-item="frame-electric"] button').click()
        self.page.locator('#shop-category').select_option('card')
        self.page.locator('[data-item="card-sakura"] button').click()
        self.page.locator('[data-item="card-sakura"] button').click()
        expect(self.page.locator('#playerLog')).to_have_attribute('data-cosmetic-card','card-sakura')
        self.assertIn('cosmetic-electric',self.page.locator('#profileUserGame').evaluate('e=>getComputedStyle(e).animationName'))
        self.page.emulate_media(reduced_motion='reduce')
        self.assertEqual(self.page.locator('#profileUserGame').evaluate('e=>getComputedStyle(e).animationName'),'none')
        self.page.locator('#playerDetailsWindow [data-view="profile"]').click()
        expect(self.page.locator('.pp-identity')).to_have_attribute('data-cosmetic-card','card-sakura')
        self.page.reload();self.page.wait_for_function('chart_level!==null')
        self.assertTrue(self.page.evaluate("PiuProfiles.current().avatar.endsWith('/nyan-turne.png')"))
        self.assertEqual(self.page.evaluate('PiuShop.read().balance'),440)
        self.assertFalse(self.errors)

    def test_online_matching_carousel_confirmation_and_back_navigation(self):
        requests=[]
        self.page.on('request',lambda request:requests.append(request.url) if '/api/online/' in request.url else None)
        for width,height in [(1280,800),(390,844),(844,390)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.load()
            self.page.evaluate("PiuProfiles.select((PiuProfiles.list()[0]||PiuProfiles.create('Jogador online',PiuProfiles.avatars[0])).id)")
            self.page.evaluate('selectChannel(true)')
            for _ in range(20):
                if self.page.locator('#stage .channel-highlight').get_attribute('data-channel-id')=='online-matching':break
                self.page.locator('#arrowChannelRight').click()
            self.page.keyboard.press('Enter')
            expect(self.page.locator('#stage [data-matching-band]')).to_have_count(16)
            self.assertTrue(self.page.evaluate('PiuChannels.isMatchingPicker()'))
            self.assertFalse(self.page.evaluate('PiuChannels.isRootPicker()'))
            expect(self.page.locator('#desktop-channel')).to_have_text('ONLINE MATCHING')
            expect(self.page.locator('#desktop-footer')).to_have_text('EVENT')
            expect(self.page.locator('#matching-featured')).to_have_attribute('src','assets/img/phx2/online_matching/single/s_10_11.webp')
            expect(self.page.locator('#stage .channel-highlight .matching-card-caption')).to_have_text('001/016')
            expect(self.page.locator('#matching-orbs .matching-current-orb')).to_have_text('??')
            expect(self.page.locator('#desktop-return')).to_be_enabled()
            expect(self.page.locator('#desktop-options [data-command-category="speed"]')).to_be_visible()
            for key in 'zczczc':self.page.keyboard.press(key)
            self.assertTrue(self.page.evaluate('PiuCommand.isOpen()'))
            self.page.locator('#cw-choices .is-current').click()
            self.page.keyboard.press('ArrowRight')
            self.page.keyboard.press('s')
            self.assertGreater(self.page.evaluate('PiuScroll.state().multiplier'),1)
            self.page.evaluate('PiuCommand.close()')
            self.assertTrue(self.page.evaluate('PiuChannels.isMatchingPicker()'))
            for _ in range(8):self.page.keyboard.press('ArrowRight')
            expect(self.page.locator('#stage .channel-highlight')).to_have_attribute('data-matching-band','double:13')
            self.page.keyboard.press('Enter')
            expect(self.page.locator('#matching-level')).to_have_text('??')
            expect(self.page.locator('#matching-mode')).to_have_text('DOUBLE')
            expect(self.page.locator('#matching-banner')).to_have_attribute('src','assets/img/phx2/online_matching/double/d_13_14.webp')
            self.assertEqual(requests,[], 'confirmation must not start matchmaking before the player confirms')
            self.page.keyboard.press('q')
            expect(self.page.locator('#online-matching')).to_be_hidden()
            expect(self.page.locator('#stage .channel-highlight')).to_have_attribute('data-matching-band','double:13')
            self.page.keyboard.press('Enter')
            expect(self.page.locator('#desktop-channels-right')).to_be_hidden()
            self.page.locator('#matching-close-right').click()
            expect(self.page.locator('#online-matching')).to_be_hidden()
            expect(self.page.locator('#stage .channel-highlight')).to_have_attribute('data-matching-band','double:13')
            self.page.locator('#desktop-channels-right').click()
            self.assertTrue(self.page.evaluate('PiuChannels.isRootPicker()'))
            expect(self.page.locator('#stage .channel-highlight')).to_have_attribute('data-channel-id','online-matching')
        self.assertFalse(self.errors)

    def test_signaling_removes_a_session_that_arrives_after_cancellation(self):
        self.load()
        actual=self.page.evaluate("""async()=>{
          const original=window.fetch,requests=[];
          let deliver;
          window.PIU_ONLINE_SIGNALING_URL=location.origin;
          window.fetch=(url,options)=>{
            requests.push({url,authorization:options.headers.Authorization});
            if(url.endsWith('/session'))return new Promise(resolve=>deliver=resolve);
            return Promise.resolve(new Response('{}',{status:200}));
          };
          try{
            const queue=new PiuSignaling.Queue();
            const result=queue.find('single:10',{name:'Late player'},[]).catch(error=>error.message);
            await queue.cancel();
            deliver(new Response(JSON.stringify({token:'late-session'}),{status:200}));
            return {message:await result,leave:requests.filter(r=>r.url.endsWith('/leave'))};
          }finally{window.fetch=original;}
        }""")
        self.assertEqual(actual['message'],'Busca cancelada.')
        self.assertEqual(len(actual['leave']),1)
        self.assertEqual(actual['leave'][0]['authorization'],'Bearer late-session')
        self.assertFalse(self.errors)

    def test_online_search_disables_both_shifts_and_cancels_after_sixty_seconds(self):
        self.server.meter=10;self.load()
        self.page.evaluate("""()=>{
          PiuProfiles.select((PiuProfiles.list()[0]||PiuProfiles.create('Timed matching',PiuProfiles.avatars[0])).id);
          window.testQueues=[];
          PiuSignaling.Queue=class {
            constructor(){this.cancelled=0;testQueues.push(this);}
            find(){document.body.dataset.testQueueStarted=String(testQueues.length);return new Promise(resolve=>this.resolve=resolve);}
            async cancel(){this.cancelled++;document.body.dataset.testQueueCancelled=String(testQueues.indexOf(this)+1);}
          };
          PiuOnline.open('single:10');
        }""")
        self.page.clock.install(time='2026-12-03T12:00:00')
        self.page.clock.pause_at('2026-12-03T12:00:10')
        self.page.locator('#matching-search').click()
        expect(self.page.locator('body')).to_have_attribute('data-test-queue-started','1')
        for selector in ['#arrowSongLeft','#arrowSongRight','#matching-shift-left','#matching-cancel']:expect(self.page.locator(selector)).to_be_disabled()
        self.page.evaluate("for(const id of ['matching-cancel','matching-shift-left','arrowSongLeft','arrowSongRight'])document.getElementById(id).click()")
        for key in ['z','c','ArrowLeft','ArrowRight']:self.page.keyboard.press(key)
        expect(self.page.locator('#online-matching')).to_have_attribute('data-phase','searching')
        self.page.clock.fast_forward(59999)
        expect(self.page.locator('#online-matching')).to_have_attribute('data-phase','searching')
        self.page.clock.fast_forward(1)
        expect(self.page.locator('#online-matching')).to_have_attribute('data-phase','select')
        expect(self.page.locator('#matching-status')).to_contain_text('60 segundos')
        self.assertEqual(self.page.evaluate('testQueues[0].cancelled'),1)
        for selector in ['#arrowSongLeft','#arrowSongRight','#matching-search']:expect(self.page.locator(selector)).to_be_enabled()
        for selector in ['#matching-shift-left','#matching-cancel']:expect(self.page.locator(selector)).to_be_disabled()
        self.page.locator('#matching-search').click()
        expect(self.page.locator('body')).to_have_attribute('data-test-queue-started','2')
        self.page.clock.fast_forward(30000)
        self.page.locator('#matching-close-right').click()
        expect(self.page.locator('#online-matching')).to_be_hidden()
        expect(self.page.locator('body')).to_have_attribute('data-test-queue-cancelled','2')
        self.assertEqual(self.page.evaluate('testQueues[1].cancelled'),1)
        self.page.clock.fast_forward(60000)
        self.page.evaluate("PiuOnline.open('single:10')")
        self.page.locator('#matching-search').click()
        expect(self.page.locator('body')).to_have_attribute('data-test-queue-started','3')
        self.page.evaluate("""()=>testQueues[2].resolve({
          request:async()=>({status:'matched',confirmed:false,opponent:{name:'Rival',avatar:PiuProfiles.avatars[0]}}),disconnect:()=>{}
        })""")
        expect(self.page.locator('#online-matching')).to_have_attribute('data-phase','matched')
        self.page.clock.fast_forward(60000)
        expect(self.page.locator('#online-matching')).to_have_attribute('data-phase','matched')
        self.assertEqual(self.page.evaluate('testQueues[2].cancelled'),0)
        for selector in ['#arrowSongLeft','#arrowSongRight','#matching-shift-left','#matching-cancel']:expect(self.page.locator(selector)).to_be_disabled()
        self.page.locator('#matching-close-right').click()
        expect(self.page.locator('#arrowSongLeft')).to_be_enabled()
        self.assertFalse(self.errors)

    def test_matching_keeps_red_backs_active_and_lower_shifts_disabled(self):
        self.load()
        self.page.evaluate("PiuProfiles.select((PiuProfiles.list()[0]||PiuProfiles.create('Arrow review',PiuProfiles.avatars[0])).id)")
        for width,height in [(1280,800),(844,390),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            for phase in ['select','searching','matched','preparing']:
                for back in ['#matching-close','#matching-close-right']:
                    with self.subTest(width=width,height=height,phase=phase,back=back):
                        self.page.evaluate("phase=>{PiuOnline.open('single:10');document.getElementById('online-matching').dataset.phase=phase;}",phase)
                        for selector in ['#matching-close','#matching-close-right']:
                            expect(self.page.locator(selector)).to_be_enabled()
                            actual=self.page.locator(selector).evaluate("e=>({filter:getComputedStyle(e).filter,image:getComputedStyle(e).backgroundImage})")
                            self.assertNotIn('grayscale',actual['filter']);self.assertIn('arrow_red_shift_',actual['image'])
                        shifts=[]
                        for selector in ['#matching-shift-left','#matching-cancel']:
                            expect(self.page.locator(selector)).to_be_disabled()
                            actual=self.page.locator(selector).evaluate("e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,filter:getComputedStyle(e).filter})")
                            self.assertIn('grayscale(1)',actual['filter']);shifts.append(actual)
                            if width>=1024:
                                self.assertAlmostEqual(actual['width'],width*.08,delta=1)
                                self.assertAlmostEqual(actual['height'],height*.12,delta=1)
                        self.assertEqual(shifts[0],shifts[1])
                        self.page.evaluate("for(const id of ['matching-shift-left','matching-cancel'])document.getElementById(id).click()")
                        expect(self.page.locator('#online-matching')).to_be_visible()
                        self.page.locator(back).click()
                        expect(self.page.locator('#online-matching')).to_be_hidden()
        self.assertFalse(self.errors)

    def test_desktop_matching_contains_players_and_text_and_uses_modal_shifts(self):
        self.load()
        self.page.evaluate("PiuProfiles.select((PiuProfiles.list()[0]||PiuProfiles.create('Desktop matching',PiuProfiles.avatars[0])).id)")
        self.page.evaluate("selectChannel(true);PiuChannels.openMatching(songsJson.children.findIndex(c=>c.channelId==='online-matching'))")
        for width,height in [(1280,800),(1920,940),(1054,450)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.evaluate("PiuOnline.open('single:10')")
            for phase in ['searching','matched']:
                with self.subTest(width=width,height=height,phase=phase):
                    self.page.evaluate("""phase=>{
                      document.getElementById('online-matching').dataset.phase=phase;
                      for(const who of ['self','rival']){
                        document.getElementById('matching-'+who+'-avatar').src='assets/img/phx2/avatars/01.webp';
                        document.getElementById('matching-'+who+'-name').textContent='ABCDEFGHIJKLMNOPQRSTUVWX';
                        PiuFeaturePanels.paint(document.getElementById('matching-'+who+'-avatar').parentElement,{title:'BEGINNER'});
                      }
                      document.getElementById('matching-phase-status').textContent='Conectando os dois jogadores...';
                      document.getElementById('matching-confirm-hint').textContent='PRESSIONE S / ENTER OU TOQUE EM READY PARA INICIAR';
                    }""",phase)
                    actual=self.page.evaluate("""()=>{
                      const r=s=>document.querySelector(s).getBoundingClientRect();
                      const header=r('#online-matching header'),orbs=r('#matching-orbs');
                      const fits=b=>b.left>=header.left&&b.right<=header.right&&b.top>=header.top&&b.bottom<=header.bottom;
                      return {
                        contained:['.matching-player','.matching-rival','.matching-phase'].every(s=>fits(r(s))),
                        below:orbs.top>=r('.matching-player').bottom,
                        imageFit:getComputedStyle(document.getElementById('matching-self-avatar')).objectFit,
                        shifts:[r('#matching-shift-left'),r('#matching-cancel')].map(b=>({width:b.width,height:b.height,y:b.y}))
                      };
                    }""")
                    self.assertTrue(actual['contained'],actual);self.assertTrue(actual['below'],actual)
                    self.assertEqual(actual['imageFit'],'contain')
                    self.assertEqual(actual['shifts'][0],actual['shifts'][1])
                    for selector in ['#matching-shift-left','#matching-cancel']:
                        expect(self.page.locator(selector)).to_be_visible();expect(self.page.locator(selector)).to_be_disabled()
                    for selector in ['#arrowSongLeft','#arrowSongRight','#arrowChannelLeft','#arrowChannelRight']:expect(self.page.locator(selector)).to_be_hidden()
            self.page.locator('#matching-close-right').click()
        self.assertFalse(self.errors)

    def test_mobile_online_matching_keeps_preview_cards_and_confirmation_separate(self):
        def box(selector):
            return self.page.locator(selector).bounding_box()

        def separated(a,b):
            return a['x']+a['width']<=b['x']+1 or b['x']+b['width']<=a['x']+1 or a['y']+a['height']<=b['y']+1 or b['y']+b['height']<=a['y']+1

        for width,height in [(320,568),(390,844),(568,320),(844,390),(768,1024)]:
            with self.subTest(width=width,height=height):
                self.page.set_viewport_size({'width':width,'height':height});self.load()
                self.page.evaluate("""()=>{
                  PiuProfiles.select((PiuProfiles.list()[0]||PiuProfiles.create('Mobile matching',PiuProfiles.avatars[0])).id);
                  selectChannel(true);PiuChannels.openMatching(songsJson.children.findIndex(c=>c.channelId==='online-matching'));
                }""")
                self.page.wait_for_function("!document.getElementById('stage').classList.contains('channel-wheel-opening')")
                banner,commands=box('#matching-featured'),box('#desktop-options')
                self.assertTrue(separated(banner,commands),'commands cover the preview')
                self.assertGreaterEqual(banner['y'],box('#playerLog')['y']+box('#playerLog')['height'])
                self.assertLessEqual(banner['y']+banner['height'],box('#stage')['y']+1)
                card=box('#stage .channel-highlight')
                self.assertLessEqual(card['y']+card['height'],box('#matching-orbs')['y']+1)
                proportion=self.page.locator('#stage .channel-highlight').evaluate("""node=>{
                  const image=node.querySelector('img'),caption=node.querySelector('.matching-card-caption');
                  return (node.clientHeight-caption.offsetHeight)/node.clientWidth;
                }""")
                self.assertAlmostEqual(proportion,9/16,delta=.03)
                self.page.keyboard.press('Enter')
                self.assertTrue(separated(box('#matching-random'),box('#matching-invitation')))
                self.assertTrue(separated(box('#matching-random'),box('#matching-orbs')))
                if width>height:
                    self.assertGreaterEqual(box('#matching-orbs')['width'],width*.8)
                    self.assertGreaterEqual(box('#matching-orbs .matching-current-orb')['height'],width*.04)
                for phase in ['searching','matched']:
                    self.page.evaluate("""phase=>{
                      document.getElementById('online-matching').dataset.phase=phase;
                      for(const who of ['self','rival']){
                        document.getElementById('matching-'+who+'-avatar').src='assets/img/phx2/avatars/01.webp';
                        document.getElementById('matching-'+who+'-name').textContent='ABCDEFGHIJKLMNOPQRSTUVWX';
                        PiuFeaturePanels.paint(document.getElementById('matching-'+who+'-avatar').parentElement,{title:'BEGINNER'});
                      }
                      document.getElementById('matching-phase-label').textContent=phase==='matched'?'COMPLETE!':'SEARCHING';
                      document.getElementById('matching-confirm-hint').textContent='TOQUE EM READY PARA INICIAR';
                    }""",phase)
                    player=box('.matching-player:not(.matching-rival)')
                    self.assertTrue(separated(player,box('#matching-orbs')),'player card overlaps the level row')
                    self.assertTrue(separated(player,box('#matching-random')),'player card overlaps READY')
                    self.assertTrue(separated(player,commands),'commands cover the player card')
                    image=box('#matching-self-avatar')
                    self.assertAlmostEqual(player['width'],image['width']+4,delta=1)
                    for avatar in ['#matching-self-avatar','#matching-rival-avatar']:
                        self.assertEqual(self.page.locator(avatar).evaluate('e=>getComputedStyle(e).objectFit'),'contain')
                    if width>height:self.assertGreaterEqual(image['height'],height*.25)
                    self.assertTrue(separated(box('.matching-phase'),box('#matching-orbs')))
                self.assertFalse(self.page.evaluate('document.documentElement.scrollWidth>innerWidth'))
        self.assertFalse(self.errors)

    def test_online_matching_stays_locked_for_piuweb_and_unlocks_for_a_profile(self):
        self.load();requests=[]
        self.page.on('request',lambda request:requests.append(request.url) if '/api/signaling/' in request.url or '/api/online/' in request.url else None)
        self.assertEqual(self.page.evaluate('PiuProfiles.current().id'),'guest')
        self.page.evaluate('selectChannel(true)')
        for _ in range(20):
            if self.page.locator('#stage .channel-highlight').get_attribute('data-channel-id')=='online-matching':break
            self.page.locator('#arrowChannelRight').click()
        card=self.page.locator('#stage [data-channel-id="online-matching"]')
        expect(card).to_have_attribute('aria-disabled','true')
        expect(card.locator('.channel-lock')).to_be_visible()
        expect(self.page.locator('.channel-wheel-description')).to_contain_text('CRIE OU SELECIONE UM PERFIL')
        self.page.keyboard.press('Enter');card.click(force=True)
        self.page.evaluate("()=>{const i=songsJson.children.findIndex(s=>s.channelId==='online-matching');change_stage(i);PiuChannels.openMatching(i);PiuOnline.open('single:10');}")
        self.assertTrue(self.page.evaluate('PiuChannels.isRootPicker()'))
        expect(self.page.locator('#stage [data-matching-band]')).to_have_count(0)
        self.assertFalse(self.page.evaluate("!!document.querySelector('#online-matching[open]')"))
        self.page.evaluate("window.allowedProfile=PiuProfiles.create('Jogador habilitado',PiuProfiles.avatars[0]).id")
        expect(card).to_have_attribute('aria-disabled','false')
        card.click();expect(self.page.locator('#stage [data-matching-band]')).to_have_count(16)
        self.page.evaluate("PiuProfiles.select('guest')")
        expect(self.page.locator('#stage [data-matching-band]')).to_have_count(0)
        expect(card).to_have_attribute('aria-disabled','true')
        self.page.evaluate("PiuProfiles.select(allowedProfile);PiuChannels.openMatching(songsJson.children.findIndex(s=>s.channelId==='online-matching'));PiuOnline.open('single:10')")
        expect(self.page.locator('#online-matching')).to_be_visible()
        self.page.evaluate("PiuProfiles.select('guest');document.getElementById('matching-search').click();document.getElementById('matching-invitation').click();document.getElementById('invite-create').click()")
        expect(self.page.locator('#online-matching')).to_be_hidden()
        self.assertTrue(self.page.evaluate('PiuChannels.isRootPicker()'))
        self.assertEqual(requests,[])
        self.assertFalse(self.errors)

    def test_online_results_keep_normal_modifiers_and_restore_the_normal_result(self):
        self.load()
        state={'status':'finished','outcome':'win','opponent':{'name':'Rival Phoenix','avatar':'assets/img/phx2/avatars/02.webp',
          'result':{'p':90,'gr':0,'go':0,'b':0,'m':10,'maxCombo':90}}}
        self.context.route('**/api/online/state',lambda route:route.fulfill(status=200,body=json.dumps(state),content_type='application/json'))
        self.page.evaluate("""()=>{
          PiuGameSettings.apply({...PiuGameSettings.read(),mode:'auto',av:730,skin:'PHOENIX2',bga:'dark',vanish:true,fd:true});
          const config=createSingleConfig();
          window.normalResultFixture={...config.record,config,performance:{p:100,gr:0,go:0,b:0,m:0,maxCombo:100},score:1000000};
          const online={server:location.origin,token:'fixture',band:'single:10',opponentProfile:{name:'Rival Phoenix',avatar:'assets/img/phx2/avatars/02.webp'}};
          const result={...normalResultFixture,config:{...config,online}};
          PiuResults.show(result);PiuOnline.showResult(result);
        }""")
        expect(self.page.locator('#online-match-result')).to_contain_text('VIT\u00d3RIA')
        for width,height in [(1280,800),(390,844),(844,390)]:
            self.page.set_viewport_size({'width':width,'height':height})
            expect(self.page.locator('#performance .result-stage')).to_be_visible()
            expect(self.page.locator('#songSpeed')).to_have_text('730')
            for selector in ['#songSpeed','#bgaStatus','#resultNoteskin']:
                expect(self.page.locator(selector).locator('..')).to_be_visible()
            expect(self.page.locator('#performance [data-active-modifier="vanish"]')).to_be_visible()
            expect(self.page.locator('#performance [data-active-modifier="fd"]')).to_be_visible()
            expect(self.page.locator('#resultBestScore')).to_have_text('0900000')
            expect(self.page.locator('#resultBestPerfect')).to_have_text('090')
            expect(self.page.locator('#resultBestMiss')).to_have_text('010')
            if width<height:
                expect(self.page.locator('#resultRivalName')).to_have_text('Rival Phoenix')
                expect(self.page.locator('.result-best-heading')).to_be_visible()
                self.page.locator('#performance').evaluate('node=>{node.scrollTop=node.scrollHeight}')
                self.assertTrue(self.page.evaluate("""()=>{const grade=document.querySelector('#resultBestGrade').getBoundingClientRect(),footer=document.querySelector('.result-controls').getBoundingClientRect();return grade.top>=0&&grade.bottom<=footer.top;}"""))
        self.page.evaluate('PiuResults.show(normalResultFixture);PiuResults.finishCount()')
        self.assertFalse(self.page.evaluate('PiuOnlineResults.isActive()'))
        expect(self.page.locator('.result-best-heading>strong')).to_have_text('RECORDE PESSOAL')
        expect(self.page.locator('#resultRivalAvatar,#resultRivalSummary,#online-battle-result')).to_have_count(0)
        expect(self.page.locator('#resultRetry')).to_be_visible()
        self.assertFalse(self.errors)

    def test_results_preview_switches_all_viewport_presets(self):
        self.page.goto(self.origin+'/tests/fixtures/results-preview.html')
        expect(self.page.locator('#preview-status')).to_have_text('Pronto para conferir',timeout=25000)
        preview=self.page.frame(url=re.compile(r'/index\.html'))
        self.assertIsNotNone(preview)
        for width,height in [(844,390),(390,844),(1280,800),(1054,450)]:
            with self.subTest(width=width,height=height):
                self.page.get_by_role('combobox',name='Tamanho da tela').select_option(f'{width},{height}')
                preview.wait_for_function('size=>innerWidth===size[0]&&innerHeight===size[1]',arg=[width,height])
                expect(self.page.locator('#preview-dimensions')).to_have_text(f'{width} × {height}')
                self.assertEqual(preview.evaluate("matchMedia('(orientation:portrait)').matches"),width<height)
                expect(preview.locator('#performance')).to_be_visible()
        self.page.get_by_role('button',name='Derrota',exact=True).click()
        expect(preview.locator('#online-match-result')).to_have_text('DERROTA')
        self.page.get_by_role('button',name='Vitória',exact=True).click()
        expect(preview.locator('#online-match-result')).to_have_text('VIT\u00d3RIA')
        self.page.get_by_role('button',name='Resultado normal',exact=True).click()
        expect(preview.locator('#online-rematch')).to_have_count(0)
        expect(preview.locator('#resultRetry')).to_be_visible()
        self.assertFalse(self.errors)

    def test_wide_results_follow_reference_with_side_commands_and_local_ability(self):
        self.load();self.page.emulate_media(reduced_motion='reduce')
        self.page.add_script_tag(path=str(ROOT/'tests/fixtures/online-result-preview.js'))
        for width,height in [(1054,450),(1280,500),(1440,580)]:
            self.page.set_viewport_size({'width':width,'height':height})
            for outcome,timing in [('win',False),('loss',False),('normal',False),('win',True)]:
                with self.subTest(width=width,height=height,outcome=outcome,timing=timing):
                    self.page.evaluate('([s,t])=>showResultPreview(s,t)',[outcome,timing])
                    self.page.wait_for_function("document.getElementById('performance').classList.contains('awards-ready')")
                    actual=self.page.evaluate("""()=>{
                      const r=s=>document.querySelector(s).getBoundingClientRect();
                      const own=r('.result-player-heading'),song=r('.result-titlebar'),other=r('.result-best-heading');
                      const current=r('.result-current'),table=r('.result-judgments'),best=r('.result-best'),mods=r('.result-modifiers');
                      const footer=r('.result-controls'),online=document.getElementById('performance').classList.contains('online-match-results');
                      const targets=['#score','#gradeResult','#resultLevelBadge','#resultAbility','#resultNoteTiming'];
                      return {
                        headerStrip:Math.abs(own.y-song.y)<1&&Math.abs(song.y-other.y)<1&&Math.abs(own.right-song.left)<1&&Math.abs(song.right-other.left)<1,
                        columns:mods.right<=current.left&&current.right<=table.left&&table.right<=best.left,
                        ownAbility:!online||document.querySelector('.result-current').contains(document.getElementById('resultAbility')),
                        clear:targets.every(s=>{const e=document.querySelector(s);if(e.hidden)return true;const b=r(s);return b.top>=0&&b.left>=0&&b.right<=innerWidth+1&&b.bottom<=footer.top+1;}),
                        noOverflow:document.getElementById('performance').scrollWidth<=innerWidth+1&&document.getElementById('performance').scrollHeight<=innerHeight+1
                      };
                    }""")
                    for key,value in actual.items():self.assertTrue(value,(key,actual))
        self.assertFalse(self.errors)

    def test_portrait_results_follow_reference_and_allow_smaller_screen_scrolling(self):
        self.load();self.page.emulate_media(reduced_motion='reduce')
        self.page.add_script_tag(path=str(ROOT/'tests/fixtures/online-result-preview.js'))
        for width,height in [(390,844),(320,568)]:
            self.page.set_viewport_size({'width':width,'height':height})
            for outcome in ['normal','win','loss']:
                with self.subTest(width=width,height=height,outcome=outcome):
                    self.page.evaluate('s=>showResultPreview(s)',outcome)
                    self.page.wait_for_function("document.getElementById('performance').classList.contains('awards-ready')")
                    actual=self.page.evaluate("""()=>{
                      const r=s=>document.querySelector(s).getBoundingClientRect();
                      const root=document.getElementById('performance'),own=r('.result-current'),other=r('.result-best'),table=r('.result-comparison');
                      const online=root.classList.contains('online-match-results');
                      const primary=r(online?'#online-rematch':'#resultNext'),secondary=r(online?'#resultNext':'#resultRetry'),share=r('#resultExport');
                      return {
                        primaryAbove:primary.bottom<=secondary.top&&Math.abs(secondary.y-share.y)<1&&secondary.right<=share.left,
                        tableBelow:table.top>=own.bottom&&(online?table.top>=other.bottom&&Math.abs(own.y-other.y)<1&&own.right<=other.left:true),
                        fitsWidth:root.scrollWidth<=innerWidth,
                        scroll:root.scrollHeight-root.clientHeight,
                        canScroll:['auto','scroll'].includes(getComputedStyle(root).overflowY),
                        extraOutsideRival:!online||document.querySelector('.result-evaluation').contains(document.getElementById('resultAbility'))
                      };
                    }""")
                    for key in ['primaryAbove','tableBelow','fitsWidth','canScroll','extraOutsideRival']:self.assertTrue(actual[key],(key,actual))
                    if height==844:self.assertLessEqual(actual['scroll'],1,actual)
                    self.page.locator('#resultExport').scroll_into_view_if_needed()
                    expect(self.page.locator('#resultExport')).to_be_in_viewport()
        self.assertFalse(self.errors)

    def test_phone_landscape_results_follow_reference_and_keep_extra_fields_visible(self):
        self.load();self.page.emulate_media(reduced_motion='reduce')
        self.page.add_script_tag(path=str(ROOT/'tests/fixtures/online-result-preview.js'))
        for width,height in [(844,390),(568,320),(915,412)]:
            self.page.set_viewport_size({'width':width,'height':height})
            for outcome,timing in [('win',False),('loss',False),('normal',False),('win',True)]:
                with self.subTest(width=width,height=height,outcome=outcome,timing=timing):
                    self.page.evaluate('([s,t])=>showResultPreview(s,t)',[outcome,timing])
                    self.page.wait_for_function("document.getElementById('performance').classList.contains('awards-ready')")
                    actual=self.page.evaluate("""()=>{
                      const r=s=>document.querySelector(s).getBoundingClientRect();
                      const own=r('.result-player-heading'),song=r('.result-titlebar'),other=r('.result-best-heading');
                      const table=r('.result-judgments'),mods=r('.result-modifiers'),actions=r('.result-actions');
                      const fields=['#score','#gradeResult','#resultLevelBadge','#resultAbility','#resultNoteTiming'];
                      const outside=fields.filter(s=>{const e=document.querySelector(s);if(e.hidden)return false;const b=r(s);return b.left<0||b.right>innerWidth+1||b.top<0||b.bottom>actions.top;});
                      return {
                        headerRow:Math.abs(own.y-song.y)<1&&Math.abs(song.y-other.y)<1&&own.right<song.left&&song.right<other.left,
                        centerStack:table.bottom<=mods.top&&mods.bottom<=actions.top,
                        precisionUnderScore:document.querySelector('.result-current').contains(document.querySelector('.result-accuracy'))&&r('.result-accuracy').top>=r('#score').bottom-1,
                        outside
                      };
                    }""")
                    for key in ['headerRow','centerStack','precisionUnderScore']:self.assertTrue(actual[key],(key,actual))
                    self.assertEqual(actual['outside'],[],actual)
                    if outcome=='normal':
                        expect(self.page.locator('#resultRivalAccuracy')).to_have_count(0)
                    else:
                        expect(self.page.locator('#resultRivalAccuracy')).to_be_visible()
                        expect(self.page.locator('#resultRivalAccuracy strong')).to_have_text('93,55%' if outcome=='loss' else '0,00%')
        self.assertFalse(self.errors)

    def test_desktop_results_follow_the_three_reference_compositions(self):
        self.load();self.page.emulate_media(reduced_motion='reduce')
        self.page.add_script_tag(path=str(ROOT/'tests/fixtures/online-result-preview.js'))
        for width,height in [(1280,800),(1600,720),(1920,1080)]:
            self.page.set_viewport_size({'width':width,'height':height})
            for outcome in ['normal','win','loss']:
                with self.subTest(width=width,height=height,outcome=outcome):
                    self.page.evaluate('outcome=>showResultPreview(outcome)',outcome)
                    self.page.wait_for_function("document.getElementById('performance').classList.contains('awards-ready')")
                    actual=self.page.evaluate("""()=>{
                      const r=s=>document.querySelector(s).getBoundingClientRect();
                      const own=r('.result-player-heading'),song=r('.result-titlebar'),other=r('.result-best-heading');
                      const current=r('.result-current'),table=r('.result-judgments'),best=r('.result-best');
                      const controls=r('.result-controls'),badge=r('#resultLevelBadge'),grade=r('#gradeResult');
                      const online=document.getElementById('performance').classList.contains('online-match-results');
                      return {
                        headerRow:Math.abs(own.y-song.y)<1&&Math.abs(song.y-other.y)<1&&own.right<song.left&&song.right<other.left,
                        badgeInSong:badge.left>=song.left&&badge.right<=song.right&&badge.top>=song.top&&badge.bottom<=song.bottom,
                        largeGrade:grade.height>=150,
                        normalColumns:table.left>=current.right&&best.top>=table.bottom&&best.left>=current.right,
                        onlineColumns:current.right<=table.left&&table.right<=best.left,
                        abilityCentered:!online||document.getElementById('resultAbility').hidden||document.querySelector('.result-comparison').contains(document.getElementById('resultAbility')),
                        footerClear:Math.max(current.bottom,table.bottom,best.bottom)<=controls.top+1,
                        noOverflow:document.getElementById('performance').scrollWidth<=innerWidth+1&&document.getElementById('performance').scrollHeight<=innerHeight+1
                      };
                    }""")
                    for key in ['headerRow','badgeInSong','largeGrade','abilityCentered','footerClear','noOverflow',
                                'normalColumns' if outcome=='normal' else 'onlineColumns']:
                        self.assertTrue(actual[key],(key,actual))
        self.assertFalse(self.errors)

    def test_online_result_layout_mirrors_players_and_places_verdict_below_grade(self):
        self.load();self.page.emulate_media(reduced_motion='reduce')
        self.page.add_script_tag(path=str(ROOT/'tests/fixtures/online-result-preview.js'))
        for width,height in [(568,320),(844,390),(1054,450),(1280,800),(390,844)]:
            for outcome in ['win','loss']:
                with self.subTest(width=width,height=height,outcome=outcome):
                    self.page.set_viewport_size({'width':width,'height':height})
                    self.page.evaluate('outcome=>showResultPreview(outcome)',outcome)
                    expect(self.page.locator('#online-match-result')).to_have_text('VIT\u00d3RIA' if outcome=='win' else 'DERROTA')
                    self.page.wait_for_function("document.getElementById('performance').classList.contains('awards-ready')")
                    actual=self.page.evaluate("""()=>{
                      const rect=selector=>document.querySelector(selector).getBoundingClientRect();
                      const own=rect('.result-player-heading'),rival=rect('.result-best-heading');
                      const style=selector=>getComputedStyle(document.querySelector(selector));
                      const verdict=rect('#online-match-result'),grade=rect('#gradeResult');
                      const table=rect('.result-judgments'),comparison=rect('.result-comparison');
                      const next=rect('#resultNext'),rematch=rect('#online-rematch'),share=rect('#resultExport');
                      const labels=['#songSpeed','.result-stage-break'].map(selector=>{
                        const label=document.querySelector(selector).closest('.result-modifier').querySelector('.command-icon-label');
                        return {border:getComputedStyle(label).borderTopWidth,background:getComputedStyle(label).backgroundColor,clipped:label.scrollHeight>label.clientHeight+1};
                      });
                      const plate=rect('.result-current .result-plate-slot'),pass=rect('#resultOutcome'),record=rect('#resultNewRecord');
                      return {own:{w:own.width,h:own.height},rival:{w:rival.width,h:rival.height},
                        names:[style('#resultPlayerName').font,style('#resultRivalName').font],
                        avatars:[rect('#resultAvatar').width,rect('#resultRivalAvatar').width],
                        mirrored:rect('#resultRivalAvatar').x>rect('#resultRivalName').x,
                        underGrade:verdict.y>=grade.bottom-1&&verdict.bottom<=rect('.result-current .result-plate-slot').y+1,
                        tableCenter:(table.y+table.height/2)-(comparison.y+comparison.height/2),
                        buttonsOrdered:innerWidth<innerHeight
                          ?rematch.bottom<=next.top&&next.right<=share.left&&Math.abs(next.y-share.y)<1
                          :next.right<=rematch.left&&rematch.right<=share.left&&Math.abs(next.y-rematch.y)<1,
                        orange:style('#online-rematch').backgroundImage.includes('237, 139, 46'),labels,
                        statusesSeparate:record.y>=pass.bottom-1&&[pass,record].every(r=>r.right<=plate.left+1||r.left>=plate.right-1||r.y>=plate.bottom-1||r.bottom<=plate.y+1)};
                    }""")
                    for key in ['w','h']:self.assertAlmostEqual(actual['own'][key],actual['rival'][key],delta=1)
                    self.assertEqual(actual['names'][0],actual['names'][1])
                    self.assertEqual(actual['avatars'][0],actual['avatars'][1])
                    for key in ['mirrored','underGrade','buttonsOrdered','orange']:self.assertTrue(actual[key],(key,actual))
                    if width>=1024 and width>height and height<600:
                        self.assertAlmostEqual(actual['tableCenter'],0,delta=1)
                        badge=self.page.locator('#resultLevelBadge').bounding_box();table=self.page.locator('.result-judgments').bounding_box()
                        self.assertLessEqual(badge['y']+badge['height'],table['y'])
                        self.assertTrue(self.page.locator('.result-titlebar').evaluate("e=>e.contains(document.getElementById('resultLevelBadge'))"))
                    if width>height:
                        aligned=self.page.evaluate("""()=>{
                          const a=document.getElementById('score').getBoundingClientRect(),b=document.getElementById('resultBestScore').getBoundingClientRect();
                          const g=document.getElementById('gradeResult').getBoundingClientRect(),r=document.getElementById('resultBestGrade').getBoundingClientRect();
                          return {scoreY:a.y-b.y,gradeY:g.y-r.y,gradeSize:g.height-r.height,height:g.height};
                        }""")
                        for key in ['scoreY','gradeY','gradeSize']:self.assertAlmostEqual(aligned[key],0,delta=1)
                        self.assertGreaterEqual(aligned['height'],min(48,height*.14))
                    for label in actual['labels']:
                        self.assertEqual(label['border'],'0px');self.assertEqual(label['background'],'rgba(0, 0, 0, 0)');self.assertFalse(label['clipped'])
                    if outcome=='win':self.assertTrue(actual['statusesSeparate'])
                    else:expect(self.page.locator('#resultOutcome')).to_be_hidden()
                    expect(self.page.locator('#resultBreakExplanation')).to_be_hidden()
                    expect(self.page.locator('#resultKcal,#resultBestKcal')).to_have_count(0)
                    expect(self.page.locator('.result-judgments')).not_to_contain_text('KCAL')
        self.page.set_viewport_size({'width':568,'height':320})
        self.page.evaluate("showResultPreview('win',true)")
        expect(self.page.locator('#online-rematch')).to_be_enabled()
        self.page.wait_for_function("document.getElementById('performance').classList.contains('awards-ready')")
        self.assertTrue(self.page.evaluate("""()=>{
          const fields=document.querySelector('.result-best'),own=document.getElementById('gradeResult').getBoundingClientRect(),rival=document.getElementById('resultBestGrade').getBoundingClientRect();
          return fields.contains(document.getElementById('resultAbility'))&&fields.contains(document.getElementById('resultNoteTiming'))&&own.height>=44&&Math.abs(own.y-rival.y)<1;
        }"""))
        self.page.locator('#online-rematch').click()
        expect(self.page.locator('#online-rematch')).to_be_disabled()
        expect(self.page.locator('#online-rematch-status')).to_contain_text('Revanche solicitada')
        self.page.evaluate("showResultPreview('normal')")
        expect(self.page.locator('.result-judgments')).not_to_contain_text('KCAL')
        expect(self.page.locator('#online-rematch,#online-match-result,#resultRivalIdentity')).to_have_count(0)
        expect(self.page.locator('.result-best-heading>strong')).to_have_text('RECORDE PESSOAL')
        self.assertFalse(self.errors)

    def test_online_result_counters_and_sounds_match_standard_including_late_rival(self):
        self.load()
        rival_perf={'p':4500,'gr':500,'go':200,'b':100,'m':200,'maxCombo':3500,'kcal':11.234}
        state={'status':'playing','opponent':{'name':'Rival animado','avatar':'assets/img/phx2/avatars/02.webp'}}
        self.context.route('**/api/online/state',lambda route:route.fulfill(status=200,body=json.dumps(state),content_type='application/json'))
        self.page.evaluate("""()=>{
          window.resultSoundEvents=[];
          const play=HTMLMediaElement.prototype.play,pause=HTMLMediaElement.prototype.pause;
          HTMLMediaElement.prototype.play=function(){resultSoundEvents.push({type:'play',src:this.src});if(this.src.endsWith('/_RESULT_GRADE.mp3'))window.countingAudio=this;return play.call(this);};
          HTMLMediaElement.prototype.pause=function(){resultSoundEvents.push({type:'pause',src:this.src});return pause.call(this);};
          window.onlineAnimatedSample=other=>{
            resultSoundEvents.length=0;
            const config={...createSingleConfig(),online:{server:location.origin,token:'animation-fixture',band:'single:10',opponentProfile:{name:'Rival animado'}}};
            const result={...config.record,config,previousBest:null,score:985000,performance:{p:5000,gr:400,go:300,b:100,m:50,maxCombo:4000,kcal:12.345},onlineResult:other?{opponent:{result:other}}:undefined};
            PiuResults.show(result);
            window.ownScoreNode=document.getElementById('score').firstChild;
            PiuOnline.showResult(result);
          };
        }""")
        for availability in ['initial','during-count','late']:
            state.clear();state.update({'status':'playing','opponent':{'name':'Rival animado','avatar':'assets/img/phx2/avatars/02.webp'}})
            if availability!='late':state.update({'status':'finished','outcome':'win','opponent':{**state['opponent'],'result':rival_perf}})
            self.page.evaluate('other=>onlineAnimatedSample(other)',rival_perf if availability=='initial' else None)
            expect(self.page.locator('#performance')).to_have_class(re.compile(r'\bawards-pending\b'))
            self.assertLess(int(self.page.locator('#score').inner_text()),985000)
            self.assertTrue(self.page.evaluate("ownScoreNode===document.getElementById('score').firstChild"))
            self.assertFalse(self.page.evaluate("()=>{const index=resultSoundEvents.findIndex(e=>e.type==='play'&&e.src.endsWith('/_RESULT_GRADE.mp3'));return resultSoundEvents.slice(index+1).some(e=>e.type==='pause'&&e.src.endsWith('/_RESULT_GRADE.mp3'));}"))
            if availability=='late':
                self.page.evaluate('PiuResults.finishCount()')
                expect(self.page.locator('#resultBestScore')).to_have_text('—')
                state.update({'status':'finished','outcome':'win','opponent':{**state['opponent'],'result':rival_perf}})
                expect(self.page.locator('#performance')).to_have_class(re.compile(r'\brival-awards-pending\b'),timeout=4000)
                expect(self.page.locator('#score')).to_have_text('0985000')
            self.page.wait_for_function("(()=>{const n=Number(document.getElementById('resultBestPerfect').textContent);return n>0&&n<4500})()")
            self.page.wait_for_function('window.countingAudio && !countingAudio.paused && countingAudio.currentTime>0',timeout=1500)
            self.assertTrue(self.page.evaluate("ownScoreNode===document.getElementById('score').firstChild"))
            expect(self.page.locator('#resultBestGrade')).to_be_hidden()
            expect(self.page.locator('#score')).to_have_text('0985000',timeout=3500)
            expect(self.page.locator('#resultBestPerfect')).to_have_text('4500',timeout=3500)
            for id,value in [('perfect','5000'),('great','400'),('good','300'),('bad','100'),('miss','050'),('maxCombo','4000'),('resultBestGreat','500'),('resultBestGood','200'),('resultBestBad','100'),('resultBestMiss','200'),('resultBestCombo','3500')]:
                expect(self.page.locator('#'+id)).to_have_text(value)
            expect(self.page.locator('#resultBestGrade')).to_be_visible()
            expect(self.page.locator('#performance')).to_have_class(re.compile(r'\bawards-ready\b'))
            counts=self.page.evaluate("({count:resultSoundEvents.filter(e=>e.type==='play'&&e.src.endsWith('/_RESULT_GRADE.mp3')).length,theme:resultSoundEvents.filter(e=>e.type==='play'&&e.src.endsWith('/PHOENIX_2_RESULT_GRADE.mp3')).length})")
            self.assertEqual(counts,{'count':2 if availability=='late' else 1,'theme':1})
            self.page.evaluate('PiuResults.close()')
        self.assertFalse(self.errors)

    def test_manual_invitation_invalid_codes_and_cancel_close_the_peer(self):
        self.context.add_init_script('window.PIU_WEBRTC_ICE_SERVERS=[]')
        self.server.meter=10;self.load()
        self.page.evaluate("PiuProfiles.create('Jogador convite',PiuProfiles.avatars[0])")
        self.page.evaluate("PiuChannels.openMatching(songsJson.children.findIndex(s=>s.channelId==='online-matching'));PiuOnline.open('single:10')")
        self.page.locator('#matching-invitation').click();self.page.locator('#invite-join').click()
        expect(self.page.locator('#invite-apply')).to_be_visible()
        self.page.locator('#invite-input').fill('invalid invitation')
        self.page.locator('#invite-apply').click()
        expect(self.page.locator('#invite-status')).to_have_attribute('data-error','true')
        expect(self.page.locator('#invite-apply')).to_be_enabled()
        self.page.locator('#matching-close').click()
        self.page.wait_for_function('PiuPeer.current().closed')
        expect(self.page.locator('#online-matching')).to_be_hidden()
        self.assertTrue(self.page.evaluate('PiuChannels.isMatchingPicker()'))
        self.page.evaluate("PiuOnline.open('single:10')")
        self.page.locator('#matching-invitation').click();self.page.locator('#invite-create').click()
        self.page.wait_for_function("document.getElementById('invite-output').value.startsWith('PIU1.')")
        expect(self.page.locator('#invite-output')).to_have_attribute('readonly','')
        self.page.locator('#matching-close').click()
        self.page.wait_for_function('PiuPeer.current().closed && PiuPeer.current().pc.connectionState==="closed"')
        self.assertFalse(self.errors)

    def test_manual_peer_fragments_large_catalogues_and_detects_disconnect(self):
        self.context.add_init_script('window.PIU_WEBRTC_ICE_SERVERS=[]')
        self.load()
        with self.browser.new_context(viewport={'width':390,'height':844}) as remote_context:
            remote_context.add_init_script('window.PIU_WEBRTC_ICE_SERVERS=[]')
            remote_context.route('https://**/*',lambda route:route.abort())
            page=remote_context.new_page();page.on('pageerror',lambda error:self.errors.append(str(error)))
            page.goto(self.origin+'/index.html?library=local');page.wait_for_function("typeof PiuPeer!=='undefined'")
            setup="""name=>{
              const offers=Array.from({length:700},(_,i)=>({key:'x'.repeat(400)+i,songKey:'s'.repeat(250)+i,chart:0,type:'pump-single',meter:10}));
              PiuPeer.create('single:10',{name,avatar:'assets/img/avatar/default.webp'},offers);
            }"""
            self.page.evaluate(setup,'Chunk Host');page.evaluate(setup,'Chunk Guest')
            offer=self.page.evaluate('PiuPeer.current().createOffer()')
            answer=page.evaluate('code=>PiuPeer.current().createAnswer(code)',offer)
            self.page.evaluate('code=>PiuPeer.current().acceptAnswer(code)',answer)
            self.page.wait_for_function("PiuPeer.current().match?.status==='matched'",timeout=20000)
            page.wait_for_function("PiuPeer.current().state?.status==='matched'",timeout=20000)
            self.assertEqual(self.page.evaluate('PiuPeer.current().remote.offers.length'),700)
            self.assertEqual(page.evaluate('PiuPeer.current().remote.offers.length'),700)
            self.page.evaluate("PiuPeer.current().disconnect('Finished transport test')")
            page.wait_for_function("PiuPeer.current().closed && PiuPeer.current().state.status==='cancelled'")
        self.assertFalse(self.errors)

    def test_online_matching_connects_two_browsers_and_compares_results(self):
        self._exercise_online_match()

    def test_online_rematch_reuses_webrtc_and_both_players_can_leave_after_second_round(self):
        with self._signaling_service() as signaling_url:
            self._exercise_online_match(signaling_url,with_rematch=True)

    def test_automatic_matching_connects_two_browsers_without_invitation_codes(self):
        with self._signaling_service() as signaling_url:
            self._exercise_online_match(signaling_url)

    def test_automatic_matching_errors_cancel_and_retry(self):
        with self._signaling_service() as signaling_url:
            self.server.difficulty_style='pump-single';self.server.meter=10
            self.load();self.page.evaluate("PiuProfiles.create('Jogador fila',PiuProfiles.avatars[0]);PiuOnline.open('single:10')")
            self.page.evaluate("window.PIU_ONLINE_SIGNALING_URL=''")
            self.page.locator('#matching-search').click()
            expect(self.page.locator('#matching-status')).to_have_attribute('data-error','true')
            expect(self.page.locator('#matching-invitation')).to_be_visible()
            expect(self.page.locator('#matching-search')).to_be_enabled()
            self.page.evaluate('url=>window.PIU_ONLINE_SIGNALING_URL=url',signaling_url)
            with self.page.expect_response(lambda response:response.url.endswith('/api/signaling/session')) as joined:
                self.page.locator('#matching-search').click()
            token=joined.value.json()['token']
            expect(self.page.locator('#online-matching')).to_have_attribute('data-phase','searching')
            expect(self.page.locator('#matching-phase-label')).to_have_text('BUSCANDO')
            with self.page.expect_response(lambda response:response.url.endswith('/api/signaling/leave')):
                self.page.evaluate("PiuProfiles.select('guest')")
            expect(self.page.locator('#online-matching')).to_be_hidden()
            expired=self.context.request.get(signaling_url+'/api/signaling/state',headers={'Authorization':'Bearer '+token})
            self.assertEqual(expired.status,401)
            self.page.evaluate("PiuProfiles.select(PiuProfiles.list()[0].id);PiuOnline.open('single:10');window.PIU_ONLINE_SIGNALING_URL='http://127.0.0.1:1'")
            self.page.locator('#matching-search').click()
            expect(self.page.locator('#matching-status')).to_have_attribute('data-error','true',timeout=15000)
            expect(self.page.locator('#matching-status')).to_contain_text('Não foi possível acessar')
            expect(self.page.locator('#matching-search')).to_be_enabled()
            expect(self.page.locator('#online-matching')).to_have_attribute('data-phase','select')
            self.assertNotIn(signaling_url,self.page.locator('#online-matching').inner_text())
            self.assertFalse(self.errors)

    @contextmanager
    def _signaling_service(self):
        script="const s=require('./server/online-signaling.cjs').createSignalingService({allowedOrigins:[process.argv[1]]});s.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+s.address().port));"
        service=subprocess.Popen(['node','-e',script,self.origin],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        try:
            signaling_url=service.stdout.readline().strip()
            self.assertRegex(signaling_url,r'^http://127\.0\.0\.1:\d+$')
            yield signaling_url
        finally:
            service.terminate()
            try:service.wait(timeout=10)
            except subprocess.TimeoutExpired:service.kill();service.wait(timeout=10)
            service.stdout.close();service.stderr.close()

    def _exercise_online_match(self,signaling_url=None,with_rematch=False):
        self.context.add_init_script('window.PIU_WEBRTC_ICE_SERVERS=[]')
        if signaling_url:self.context.add_init_script('window.PIU_ONLINE_SIGNALING_URL='+json.dumps(signaling_url))
        api_requests=[];signaling_requests=[]
        self.page.on('request',lambda request:api_requests.append(request.url) if '/api/online/' in request.url else None)
        self.page.on('request',lambda request:signaling_requests.append(request.url) if '/api/signaling/' in request.url else None)
        with self.browser.new_context(viewport={'width':390,'height':844}) as other_context:
            other_context.add_init_script("sessionStorage.setItem('piu_full_mode','true');window.PIU_WEBRTC_ICE_SERVERS=[]")
            if signaling_url:other_context.add_init_script('window.PIU_ONLINE_SIGNALING_URL='+json.dumps(signaling_url))
            other_context.route('https://**/*',lambda route:route.abort())
            other=other_context.new_page();other.set_default_timeout(15000)
            other.on('pageerror',lambda error:self.errors.append(str(error)))
            other.on('request',lambda request:api_requests.append(request.url) if '/api/online/' in request.url else None)
            other.on('request',lambda request:signaling_requests.append(request.url) if '/api/signaling/' in request.url else None)
            rounds=[('pump-single',10,'single',None)] if with_rematch else [('pump-single',10,'single',None),('pump-double',13,'double',None),('pump-single',10,'single',0),('pump-double',13,'double',1)]
            for style,meter,mode,quitter in rounds:
                self.server.difficulty_style=style;self.server.meter=meter
                for page,name in [(self.page,'Online Ana'),(other,'Online Beto')]:
                    page.goto(self.origin+'/index.html?library=local');page.wait_for_function('chart_level!==null')
                    page.locator('#arcade-insert').click()
                    page.evaluate("name=>{const profile=PiuProfiles.list().find(p=>p.name===name);if(profile)PiuProfiles.select(profile.id);else PiuProfiles.create(name,PiuProfiles.avatars[0]);loginContinue(false);}",name)
                    if with_rematch:
                        page.evaluate("""async()=>{
                          localStorage.setItem(PiuProfiles.storageKey('piu_game_shop_v1'),JSON.stringify({balance:1000,owned:[],equipped:{frame:null,theme:null},receipts:{}}));
                          for(const [kind,id]of [['avatar','avatar-freedom-dive'],['frame','frame-electric'],['card','card-circuit'],['skin','skin-glacial']]){await PiuShop.buy(id);await PiuShop.equip(kind,id);}
                        }""")
                    page.evaluate('selectChannel(true)')
                    for _ in range(20):
                        if page.locator('#stage .channel-highlight').get_attribute('data-channel-id')=='online-matching':break
                        page.locator('#arrowChannelRight').click()
                    page.locator('#stage [data-channel-id="online-matching"]').click()
                    expect(page.locator('#stage [data-matching-band]')).to_have_count(16)
                    for _ in range(20):
                        if page.locator('#stage .channel-highlight').get_attribute('data-matching-band')==mode+':'+str(meter):break
                        page.locator('#arrowChannelRight').click()
                    page.locator('#stage .channel-highlight').click()
                    expect(page.locator('#matching-level')).to_have_text('??')
                    expect(page.locator('#desktop-return')).to_be_hidden()
                    expect(page.locator('#arrowChannelRight')).to_be_hidden()
                    self.assertEqual(page.locator('#matching-search').evaluate("e=>getComputedStyle(e).outlineStyle"),'none')
                    page.evaluate("PiuGameSettings.apply({...PiuGameSettings.read(),mode:'auto',av:730,skin:'PHOENIX2',bga:'dark',vanish:true,fd:true})")
                    page.locator('#matching-search' if signaling_url else '#matching-invitation').click()
                    if signaling_url:expect(page.locator('#matching-invite')).to_be_hidden()
                if not signaling_url:
                    self.page.locator('#invite-create').click()
                    self.page.wait_for_function("document.getElementById('invite-output').value.startsWith('PIU1.')")
                    offer=self.page.locator('#invite-output').input_value()
                    other.locator('#invite-join').click();expect(other.locator('#invite-apply')).to_be_visible()
                    other.locator('#invite-input').fill(offer);other.locator('#invite-apply').click()
                    other.wait_for_function("document.getElementById('invite-output').value.startsWith('PIU1.')")
                    answer=other.locator('#invite-output').input_value()
                    self.page.locator('#invite-input').fill(answer);self.page.locator('#invite-apply').click()
                for page in [self.page,other]:
                    expect(page.locator('#online-matching')).to_have_attribute('data-phase','matched',timeout=30000)
                    expect(page.locator('#matching-phase-label')).to_have_text('CONCLUÍDO!')
                    expect(page.locator('#matching-confirm-hint')).to_be_visible()
                    expect(page.locator('#matching-confirm-hint')).to_contain_text('TOQUE EM READY PARA INICIAR')
                    self.assertTrue(page.evaluate("document.querySelector('.matching-player').getBoundingClientRect().bottom < document.querySelector('#matching-random').getBoundingClientRect().top"))
                    self.assertIsNone(page.evaluate("sessionStorage.getItem('piu_single_config')"))
                    self.assertTrue(page.evaluate('actualMusic.paused'))
                self.page.locator('#matching-confirm').click();expect(self.page.locator('#matching-confirm')).to_be_disabled()
                if with_rematch:
                    for page in [self.page,other]:
                        expect(page.locator('.matching-rival')).to_have_attribute('data-cosmetic-card','card-circuit')
                        expect(page.locator('#matching-rival-avatar')).to_have_attribute('src','assets/img/phx2/avatars/shop/freedom-dive.webp')
                expect(self.page.locator('#matching-confirm-hint')).to_contain_text('AGUARDANDO O OUTRO JOGADOR')
                other.locator('#matching-confirm').click()
                games=[]
                for page in [self.page,other]:
                    expect(page.locator('#online-game-frame')).to_be_visible(timeout=25000)
                    page.wait_for_function("document.querySelector('#online-game-frame')?.contentWindow.location.pathname.endsWith('/localStage.html')")
                    game=page.frame(url=re.compile(r'localStage\.html'))
                    game.wait_for_function("typeof engine!=='undefined' && engine?.song?.source",timeout=25000)
                    game.wait_for_function("engine.song.readyToStart || document.querySelector('#start-game')",timeout=25000)
                    if game.locator('#start-game').count():game.locator('#start-game').click()
                    games.append(game)
                for game in games:
                    game.wait_for_function('engine.song.readyToStart',timeout=15000)
                    self.assertFalse(game.evaluate('config.autoplay'))
                    self.assertEqual(game.evaluate('config.record.type'),style)
                    self.assertEqual(game.evaluate('config.online.transport'),'webrtc')
                    if with_rematch:
                        self.assertEqual(game.evaluate('config.noteskinVariant'),'skin-glacial')
                        self.assertEqual(game.evaluate('engine.stage._resourceManager._materialsDict.NOTESKINS.PHOENIX2.SDL.material.userData.shopVariant'),'skin-glacial')
                configs=[game.evaluate('({chart:config.chartLevel,path:config.sscpath,match:config.online.matchId})') for game in games]
                self.assertEqual(configs[0],configs[1])
                starts=[game.evaluate('Date.now()+(engine.song.startTime+engine.song.delay-engine.song.context.currentTime)*1000') for game in games]
                self.assertLess(abs(starts[0]-starts[1]),350)
                for game in games:
                    expect(game.locator('#online-game-curtain')).to_have_attribute('data-phase','countdown')
                    self.assertTrue(game.evaluate("getComputedStyle(document.getElementById('online-game-curtain')).backgroundImage.includes(config.record.banner_path)"))
                signal_count=len(signaling_requests)
                self.page.wait_for_timeout(8500)
                if signaling_url:self.assertEqual(len(signaling_requests),signal_count,'Gameplay must use WebRTC without polling the signaling server')
                for game in games:expect(game.locator('#online-game-curtain')).to_have_count(0)
                if quitter is not None:
                    game=games[quitter];rival=games[1-quitter]
                    expect(game.locator('#game-pause-button svg')).to_be_visible()
                    expect(game.locator('#game-pause-button')).to_have_text('')
                    game.locator('#game-pause-button').click()
                    game.locator('#game-abandon-confirm-button').click()
                    expect(rival.locator('#online-loading-status')).to_have_text(('Online Ana' if quitter==0 else 'Online Beto')+' desistiu da partida.',timeout=8000)
                    self.assertTrue(rival.evaluate('finished && engine.paused'))
                    rival.wait_for_function("engine.song.context.state==='closed'")
                    rival.locator('#online-match-return').click()
                    for page in [self.page,other]:
                        expect(page.locator('#online-game-frame')).to_have_count(0)
                        page.wait_for_function('PiuChannels.isMatchingPicker()')
                        expect(page.locator('#stage .channel-highlight')).to_have_attribute('data-matching-band',mode+':'+str(meter))
                    self.assertFalse(self.errors)
                    continue
                games[0].evaluate("()=>{const j=engine.stage._playerStages[0].judgment;j.stats.p=12;j.updateCombo(12);}")
                expect(games[1].locator('#online-game-status')).to_have_text('012',timeout=6000)
                games[1].evaluate("()=>{const j=engine.stage._playerStages[0].judgment;j.stats.p=24;j.updateCombo(24);}")
                expect(games[0].locator('#online-game-status')).to_have_text('024',timeout=6000)
                for game in games:
                    expect(game.locator('#online-game-status')).to_be_in_viewport()
                    self.assertEqual(game.locator('#online-game-status').evaluate("e=>getComputedStyle(e).position"),'fixed')
                games[0].evaluate('engine.stage._playerStages[0].judgment.updateCombo(0)')
                expect(games[1].locator('#online-game-status')).to_have_text('000',timeout=6000)
                games[0].evaluate("void completeStage([{p:100,gr:0,go:0,b:0,m:0,maxCombo:100}])")
                games[1].evaluate("void completeStage([{p:90,gr:0,go:0,b:0,m:10,maxCombo:90}])")
                for page,verdict in [(self.page,'VIT\u00d3RIA'),(other,'DERROTA')]:
                    expect(page.locator('#online-game-frame')).to_have_count(0,timeout=15000)
                    expect(page.locator('#online-match-result')).to_contain_text(verdict,timeout=15000)
                    expect(page.locator('#performance .result-stage')).to_be_visible()
                    if with_rematch:
                        expect(page.locator('#resultRivalAvatar')).to_have_attribute('src','assets/img/phx2/avatars/shop/freedom-dive.webp')
                        expect(page.locator('.result-best-heading')).to_have_attribute('data-cosmetic-card','card-circuit')
                        expect(page.locator('#resultSkinVariant')).to_have_text('PHOENIX2 Glacial')
                    own=page==self.page
                    expect(page.locator('#score')).to_have_text('1000000' if own else '0900000')
                    expect(page.locator('#resultBestScore')).to_have_text('0900000' if own else '1000000')
                    expect(page.locator('#songSpeed')).to_have_text('730')
                    expect(page.locator('#resultNoteskin').locator('..')).to_be_visible()
                    expect(page.locator('#performance [data-active-modifier="vanish"]')).to_be_visible()
                    if with_rematch:continue
                    page.locator('#resultNext').click();page.wait_for_function('!PiuOnlineResults.isActive() && PiuChannels.isMatchingPicker()')
                    expect(page.locator('#stage .channel-highlight')).to_have_attribute('data-matching-band',mode+':'+str(meter))
                    self.assertIsNone(page.evaluate('selsong'))
                if with_rematch:
                    for page in [self.page,other]:
                        page.evaluate('window.firstPeer=PiuPeer.current();window.firstPC=firstPeer.pc')
                        expect(page.locator('#online-rematch')).to_be_enabled()
                    signal_count=len(signaling_requests)
                    self.page.locator('#online-rematch').click()
                    expect(other.locator('#online-rematch-status')).to_contain_text('O rival quer revanche')
                    expect(self.page.locator('#online-game-frame')).to_have_count(0)
                    other.locator('#online-rematch').click()
                    second_games=[]
                    for page in [self.page,other]:
                        expect(page.locator('#online-game-frame')).to_be_visible(timeout=20000)
                        page.wait_for_function("document.querySelector('#online-game-frame')?.contentWindow.location.pathname.endsWith('/localStage.html')")
                        game=page.frame(url=re.compile(r'localStage\.html'))
                        game.wait_for_function("typeof engine!=='undefined' && engine?.song?.source",timeout=20000)
                        game.wait_for_function("engine.song.readyToStart || document.querySelector('#start-game')",timeout=20000)
                        if game.locator('#start-game').count():game.locator('#start-game').click()
                        second_games.append(game)
                        self.assertTrue(page.evaluate('PiuPeer.current()===firstPeer && PiuPeer.current().pc===firstPC'))
                        self.assertEqual(game.evaluate('config.online.round'),2)
                        self.assertEqual(game.evaluate('config.autoVelocity'),730)
                        self.assertEqual(game.evaluate('config.bga'),'dark')
                        self.assertTrue(game.evaluate('config.vanish && config.fd'))
                        self.assertEqual(game.evaluate('config.online.matchId'),configs[0]['match'])
                        self.assertNotEqual(game.evaluate('config.sscpath'),configs[0]['path'])
                    for game in second_games:game.wait_for_function("!document.body.classList.contains('online-awaiting-start')",timeout=15000)
                    second_games[0].evaluate("()=>{const j=engine.stage._playerStages[0].judgment;j.stats.p=15;j.updateCombo(15);}")
                    expect(second_games[1].locator('#online-game-status')).to_have_text('015',timeout=6000)
                    for game in second_games:game.evaluate("void completeStage([{p:80,gr:20,go:0,b:0,m:0,maxCombo:100}])")
                    for page in [self.page,other]:
                        expect(page.locator('#online-game-frame')).to_have_count(0,timeout=12000)
                        expect(page.locator('#online-match-result')).to_have_text('EMPATE',timeout=12000)
                        self.assertGreaterEqual(page.evaluate('PiuShop.read().balance'),40)
                        expect(page.locator('#resultCoins')).to_be_visible()
                    self.page.locator('#resultNext').click()
                    expect(other.locator('#online-rematch-status')).to_contain_text('O rival saiu')
                    expect(other.locator('#online-rematch')).to_be_disabled()
                    other.locator('#resultNext').click()
                    for page in [self.page,other]:page.wait_for_function('!PiuOnlineResults.isActive() && PiuChannels.isMatchingPicker()')
                    self.assertEqual(len(signaling_requests),signal_count,'Rematch must preserve the original peer without a new search or signaling')
                self.assertFalse(self.errors)
        self.assertEqual(api_requests,[], 'Pages invitation mode must never contact a matchmaking API')
        self.assertTrue(bool(signaling_requests)==bool(signaling_url))

    def test_all_unmapped_noteskins_keep_their_cover_inside_the_generic_frame(self):
        self.load()
        skins=self.page.evaluate("""()=>[...document.querySelectorAll('.noteskin-option')]
          .map(node=>node.value).filter(value=>!PiuCommandIcons.source('noteskin',value))""")
        self.assertTrue({'PUMP-PRIME2-ALT','PUMP-HNS1','PUMP-PSP5'}.issubset(skins))
        for width,height in [(1280,800),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            for skin in skins:
                self.page.evaluate("skin=>PiuGameSettings.apply({...PiuGameSettings.read(),skin})",skin)
                self.page.evaluate('PiuCommand.open("noteskin")')
                self.page.locator('#cw-choices .is-current').click()
                card=self.page.locator('#cw-choices .is-current')
                expect(card).to_have_attribute('data-command-icon','assets/img/phx2/cmd_window/Generic.webp')
                expect(card.locator('.command-icon-cover')).to_be_visible()
                expect(card.locator('.command-icon-label')).to_have_count(0)
                self.assertEqual(card.locator('.command-icon-cover').get_attribute('src'),self.page.evaluate('skin=>PiuGameSettings.skinImage(skin)',skin))
                self.assertTrue(card.locator('.command-icon-cover').evaluate('async img=>{await img.decode();return img.naturalWidth>0}'))
                self.page.evaluate('PiuCommand.close()')
        self.assertFalse(self.errors)

    def test_generic_command_labels_update_and_recover_from_missing_images(self):
        self.load()
        generic='assets/img/phx2/cmd_window/Generic.webp'
        for width,height in [(1280,800),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.evaluate("PiuGameSettings.apply({...PiuGameSettings.read(),skin:'PHOENIX2',speed:3.5,mode:'multiplier',autoplay:true})")
            speed=self.page.locator('#desktop-speed').locator('..')
            expect(speed).to_have_attribute('data-command-icon',generic)
            expect(speed.locator('.command-icon-label')).to_have_text('X3.5')
            expect(self.page.locator('#desktop-noteskin')).to_be_visible()
            expect(self.page.locator('#desktop-noteskin')).to_have_class(re.compile('command-icon-cover'))
            expect(self.page.locator('#desktop-noteskin').locator('..').locator('.command-icon-label')).to_have_count(0)
            self.page.evaluate('PiuScroll.setMultiplier(4.5)')
            expect(speed.locator('.command-icon-label')).to_have_text('X4.5')
            expect(speed.locator('.command-icon-label')).to_have_count(1)
            self.page.evaluate('PiuScroll.setMultiplier(4)')
            expect(speed.locator('.command-icon-label')).to_have_count(0)
            self.page.evaluate('PiuCommand.open("noteTiming")')
            self.page.locator('#cw-choices .is-current').click()
            current=self.page.locator('#cw-choices .is-current')
            expect(current).to_have_attribute('data-command-icon',generic)
            expect(current.locator('.command-icon-label')).to_be_visible()
            self.page.evaluate('PiuCommand.close()')
        self.page.evaluate("""()=>{
          const button=document.querySelector('#desktop-speed').parentElement;
          PiuCommandIcons.apply(button,'speed',4.5);
          button.querySelector('.command-icon-art').dispatchEvent(new Event('error'));
        }""")
        expect(speed).not_to_have_class(re.compile('has-command-icon'))
        expect(speed.locator('.command-icon-label')).to_have_count(0)
        expect(self.page.locator('#desktop-speed')).to_be_visible()
        self.assertFalse(self.errors)

    def test_command_icons_are_consistent_in_selection_window_results_and_fallbacks(self):
        self.load()
        self.page.evaluate("PiuGameSettings.apply({...PiuGameSettings.read(),skin:'PHOENIX',mode:'multiplier',speed:3,bga:'dark',vanish:true,fd:true,hj:true,autoplay:false})")
        speed='assets/img/phx2/cmd_window/SPEED/Speed_3x.webp'
        expect(self.page.locator('#desktop-speed').locator('..')).to_have_attribute('data-command-icon',speed)
        expect(self.page.locator('#desktop-options [data-active-modifier="hj"] img')).to_have_attribute('src','assets/img/phx2/cmd_window/JUDGE/Judge_HJ.webp')
        self.page.evaluate('PiuCommand.open("speed")')
        self.page.locator('#cw-choices .is-current').click()
        expect(self.page.locator('#cw-choices .is-current')).to_have_attribute('data-command-icon',speed)
        # Step through 3.5X to 4X and apply using the actual controls.
        self.page.locator('#cw-choices .cw-item').last.click()
        expect(self.page.locator('#cw-choices .is-current')).to_have_attribute('data-command-icon','assets/img/phx2/cmd_window/Generic.webp')
        expect(self.page.locator('#cw-choices .is-current .command-icon-label')).to_have_text('3.5X')
        self.page.locator('#cw-choices .cw-item').last.click()
        self.page.locator('#cw-choices .is-current').click()
        self.assertEqual(self.page.evaluate('PiuScroll.state().multiplier'),4)
        self.page.evaluate('PiuCommand.close()')
        self.page.evaluate("""()=>{
          const config=createSingleConfig();window.iconConfig=config;
          PiuResults.show({...config.record,config,previousBest:null,performance:{p:100,gr:1,go:0,b:0,m:0,maxCombo:101}});PiuResults.finishCount();
        }""")
        expect(self.page.locator('#songSpeed').locator('..')).to_have_attribute('data-command-icon','assets/img/phx2/cmd_window/SPEED/Speed_4x.webp')
        expect(self.page.locator('#resultNoteskin').locator('..')).to_have_attribute('data-command-icon','assets/img/phx2/cmd_window/NOTE%20SKIN/NoteSkin_Phoenix.webp')
        for key in ['vanish','fd','hj']:
            expect(self.page.locator('#performance [data-active-modifier="'+key+'"]').locator('.command-icon-art')).to_have_count(1)
        for width,height in [(1280,800),(844,390),(390,844),(320,568)]:
            self.page.set_viewport_size({'width':width,'height':height})
            actual=self.page.evaluate("""()=>{
              const rail=document.querySelector('#performance .result-modifiers').getBoundingClientRect(),actions=document.querySelector('#performance .result-actions').getBoundingClientRect();
              const blocks=[...document.querySelectorAll('#performance .result-modifier:not([hidden])')].map(e=>e.getBoundingClientRect());
              return blocks.every(r=>r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth+1&&r.bottom<=actions.top+1);
            }""")
            self.assertTrue(actual,(width,height))
        self.page.evaluate("""()=>{
          PiuGameSettings.apply({...PiuGameSettings.read(),skin:'PHOENIX2',speed:7,bga:'on'});
        }""")
        expect(self.page.locator('#songSpeed').locator('..')).to_have_attribute('data-command-icon','assets/img/phx2/cmd_window/SPEED/Speed_4x.webp')
        self.page.evaluate("document.querySelector('#songSpeed').parentElement.querySelector('.command-icon-art').dispatchEvent(new Event('error'))")
        expect(self.page.locator('#songSpeed').locator('..')).to_have_attribute('data-command-icon','assets/img/phx2/cmd_window/Generic.webp')
        expect(self.page.locator('#songSpeed').locator('..').locator('.command-icon-label')).to_have_text('X4')
        expect(self.page.locator('#songSpeed')).to_be_visible()
        expect(self.page.locator('#songSpeed')).to_have_text('X4')
        self.page.evaluate("""()=>{
          const config={...iconConfig,speed:7,noteskin:'PHOENIX2',bga:'on',vanish:false,fd:false,hj:false};
          PiuResults.show({...config.record,config,previousBest:null,performance:{p:10,gr:0,go:0,b:0,m:0,maxCombo:10}});PiuResults.finishCount();
        }""")
        expect(self.page.locator('#songSpeed')).to_have_text('X7')
        expect(self.page.locator('#resultNoteskin')).to_be_visible()
        for key in ['vanish','fd','hj']:expect(self.page.locator('#performance [data-active-modifier="'+key+'"]').first).to_be_hidden()
        self.assertFalse(self.errors)

    def test_command_blocks_are_shared_across_selection_screens(self):
        self.load()
        page = self.page
        for width,height in [(1280,800),(844,390),(390,844)]:
            page.set_viewport_size({'width':width,'height':height})
            page.evaluate("""() => {
              PiuGameSettings.apply({...PiuGameSettings.read(),speed:4,bga:'dark',autoplay:true});
              window.testCommandRail = document.getElementById('desktop-options');
            }""")

            def snapshot():
                return page.evaluate("""() => {
                  const rail=document.getElementById('desktop-options');
                  if (rail!==window.testCommandRail) return null;
                  return [...rail.querySelectorAll('button:not([hidden])')].map(button=>{
                    const {x,y,width,height}=button.getBoundingClientRect();
                    return [button.dataset.commandCategory,x,y,width,height];
                  });
                }""")

            songs = snapshot()
            autoplay = page.locator('#desktop-options [data-active-modifier="autoplay"]')
            self.assertTrue(autoplay.is_visible())
            page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('confirmPlayModal')).show()")
            expect(page.locator('#confirmPlayModal #desktop-options')).to_be_visible()
            self.assertEqual(snapshot(),songs)
            autoplay.click()
            expect(page.locator('#confirmPlayModal #arcade-command')).to_be_visible()
            self.assertEqual(page.locator('#arcade-command').get_attribute('data-category'),'autoplay')
            page.evaluate('PiuCommand.close();PiuPrestart.close();selectChannel(true)')
            expect(page.locator('body')).to_have_class(re.compile(r'\bdesktop-channel-select\b'))
            self.assertEqual(snapshot(),songs)
            autoplay.click()
            expect(page.locator('#arcade-command')).to_be_visible()
            self.assertTrue(page.evaluate('PiuChannels.isRootPicker()'))
            page.evaluate('PiuCommand.close();choiceChannel()')
            expect(page.locator('body')).to_have_class(re.compile(r'\bdesktop-song-select\b'))
        self.assertFalse(self.errors)

    def test_player_bar_is_shared_by_song_and_level_selection(self):
        self.load()
        page = self.page
        for width, height in [(1522,921),(844,390),(390,844)]:
            page.set_viewport_size({'width':width,'height':height})
            bar = page.locator('#playerLog')
            original = bar.bounding_box()
            styles = lambda: bar.evaluate("""el => {
              const style = selector => getComputedStyle(el.querySelector(selector));
              return [style('#expText').fontFamily,style('#playerSettings span').color];
            }""")
            original_styles = styles()
            page.evaluate("""() => {
              window.testPlayerBar = document.getElementById('playerLog');
              bootstrap.Modal.getOrCreateInstance(document.getElementById('confirmPlayModal')).show();
            }""")
            page.locator('#ps-player-slot #playerLog').wait_for()
            self.assertTrue(page.evaluate("testPlayerBar===document.getElementById('playerLog')"))
            moved = bar.bounding_box()
            self.assertEqual(styles(),original_styles)
            for key in ('x','y','width','height'):
                self.assertAlmostEqual(original[key],moved[key],delta=1,msg=(width,height,key))
            chart = page.evaluate('chart_level')
            if width >= 1024:
                page.locator('#playerSettings').focus()
                page.keyboard.press('Enter')
                page.locator('#settingsMenu.show #settings-changelog').click()
                page.locator('#changelogModal.show').wait_for()
                page.evaluate('closeChangelog()')
                page.wait_for_function("document.activeElement.id==='playerSettings' && PiuPrestart.isOpen()")
                page.locator('#playerHistory').click()
                page.locator('#historyModal.show [data-view="profile"]').click()
                page.locator('#playerDetailsWindow.show .pp-done').click()
                page.locator('#ps-player-slot #playerLog').wait_for()
            else:
                page.locator('#mobile-player-menu-trigger').click()
                page.locator('#mobile-player-menu.show [data-player-action="command"]').click()
                page.locator('#confirmPlayModal #mobile-command[open]').wait_for()
                page.evaluate('PiuMobileCommand.close()')
            self.assertEqual(page.evaluate('chart_level'),chart)
            page.locator('#ps-back').click()
            self.assertEqual(bar.evaluate('el=>el.parentElement.id'),'screenshotShare')
        self.assertFalse(self.errors)

    def test_guided_audio_calibration_tests_offset_before_saving(self):
        for viewport, input_type in [({'width':1280,'height':800}, 'keyboard'),
                                     ({'width':844,'height':390}, 'touch')]:
            self.page.set_viewport_size(viewport)
            self.load()
            self.page.evaluate("""() => {
              PiuGameSettings.setOffset(0.023);
              window.calibrationAudio = [];
              window.AudioContext = class {
                constructor() {
                  this.started = performance.now();
                  this.state = 'suspended';
                  this.clicks = [];
                  calibrationAudio.push(this);
                }
                get currentTime() { return (performance.now() - this.started)/1000; }
                async resume() { this.state = 'running'; }
                async close() { this.state = 'closed'; }
                createGain() {
                  return {connect() {}, gain: {setValueAtTime() {}, exponentialRampToValueAtTime() {}}};
                }
                createOscillator() {
                  return {frequency: {}, connect() {}, start: at => this.clicks.push(at), stop() {}};
                }
              };
              bootstrap.Modal.getOrCreateInstance(document.getElementById('settingsMenu')).show();
            }""")
            self.page.get_by_role('button', name='Calibrar áudio').click()
            self.page.clock.install(time='2026-11-28T12:00:00')
            self.page.clock.pause_at('2026-11-28T12:00:10')
            tap = self.page.get_by_role('button', name='Marcar batida')

            def run(button, raw_ms, count=12):
                self.page.get_by_role('button', name=button).click()
                timeline = self.page.evaluate("""() => {
                    const {started, clicks} = calibrationAudio.at(-1);
                    return {started, clicks};
                }""")
                self.assertEqual(len(timeline['clicks']), 16)
                if input_type == 'touch':
                    self.assertTrue(self.page.locator('.calibration-stage').is_visible())
                    self.assertTrue(tap.is_hidden())
                    self.assertEqual(self.page.locator('.calibration-note').count(), 1)
                    self.assertEqual(self.page.locator('.calibration-stage button').count(), 2)  # Pad and stop.
                    self.page.evaluate("""() => Promise.all([...document.querySelectorAll('.calibration-receptor')].map(el=>{
                      const image = new Image();
                      image.src = getComputedStyle(el).backgroundImage.slice(5,-2);
                      return image.decode();
                    }))""")
                for index, beat in enumerate(timeline['clicks'][4:4 + count]):
                    current = self.page.evaluate('performance.now()')
                    self.page.clock.fast_forward(round(timeline['started'] + beat * 1000 + raw_ms - current))
                    if input_type == 'keyboard':
                        self.page.keyboard.press('Space')
                    else:
                        event = {'pointerType':'touch','isPrimary':True,'button':0}
                        if index == 0:
                            self.page.keyboard.press('Q')
                            self.assertEqual(self.page.locator('.calibration-stage-count').inner_text(),'0 / 12')
                        self.page.get_by_role('button',name='Tocar seta central').dispatch_event('pointerdown',event)
                        self.assertEqual(self.page.locator('.calibration-stage-count').inner_text(),str(index+1)+' / 12')
                self.page.clock.fast_forward(10000)
                self.assertEqual(self.page.evaluate('calibrationAudio.at(-1).state'), 'closed')

            run('Iniciar medição', 117, count=3)
            self.assertTrue(self.page.get_by_text('Poucas batidas registradas', exact=False).is_visible())
            self.assertFalse(self.page.get_by_role('button', name='Salvar offset').is_visible())
            run('Iniciar medição', 117)
            self.assertEqual(self.page.locator('[data-calibration-suggestion]').inner_text(), '+47 ms')
            run('Testar sugestão', 120)
            self.assertIn('atual +27 ms · com a sugestão +3 ms',
                          self.page.locator('.calibration-status').inner_text())
            self.assertEqual(self.page.evaluate('createSingleConfig().offset'), 0.023)
            self.page.get_by_role('button', name='Salvar offset').click()
            self.assertEqual(self.page.evaluate('createSingleConfig().offset'), 0.047)
            self.assertEqual(self.page.evaluate("localStorage.getItem('last_offset')"), '0.047')
            self.page.get_by_role('button', name='Testar sugestão').click()
            self.page.evaluate("bootstrap.Modal.getInstance(document.getElementById('settingsMenu')).hide()")
            self.assertEqual(self.page.evaluate('calibrationAudio.at(-1).state'), 'closed')
            self.page.clock.resume()
        self.assertFalse(self.errors)

    def test_command_category_switch_collapses_details_without_mobile_scroll(self):
        self.load()
        for width,height in [(1280,800),(844,390),(568,280),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.evaluate("() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
            for category in ('offset','noteskin'):
                self.page.evaluate('PiuCommand.close()')
                self.page.evaluate("category=>PiuCommand.open(category)",category)
                self.page.locator('#cw-choices .is-current').click()
                self.assertTrue(self.page.locator('#cw-tabs').is_visible())
                if width < 1024:
                    self.assertTrue(self.page.evaluate("""() => {
                      const content=document.querySelector('.cw-content');
                      const panel=document.querySelector('#mobile-command').getBoundingClientRect();
                      return content.scrollHeight<=content.clientHeight+1
                        && panel.top>=0 && panel.bottom<=innerHeight;
                    }"""),(width,height,category))
            self.page.locator('#cw-tabs button').filter(has_text='RUSH').click()
            self.assertFalse(self.page.locator('#cw-tabs').is_visible())
            self.assertFalse(self.page.locator('#cw-readout').is_visible())
            self.assertEqual(self.page.locator('#cw-choices .is-current').inner_text(),'RUSH')
            self.page.locator('#cw-choices .is-current').click()
            self.assertTrue(self.page.locator('#cw-tabs').is_visible())
            self.page.evaluate('PiuCommand.close()')
        self.assertFalse(self.errors)

    def test_note_timing_command_updates_the_gameplay_and_result(self):
        self.page.set_viewport_size({'width': 568, 'height': 320})
        self.load()
        self.page.evaluate("PiuProfiles.create('Progression player',PiuProfiles.avatars[0])")
        self.assertEqual(self.page.evaluate('createSingleConfig().noteTiming'), 'off')
        self.page.evaluate("PiuCommand.open('noteTiming')")
        choices = self.page.locator('#cw-choices')
        choices.locator('.is-current').click()
        choices.get_by_role('button', name='Mostrar em milissegundos').click()
        choices.locator('.is-current').click()
        self.assertEqual(self.page.evaluate('createSingleConfig().noteTiming'), 'ms')
        self.open_frozen_stage('pump-double', True)
        actual = self.page.evaluate("""() => {
          document.getElementById('touch-editor').close();
          const stage=engine.stage._playerStages[0], queue=stage.stepQueue;
          let time;
          Object.defineProperty(stage.beatManager,'currentAudioTime',{get:()=>time});
          return [-24,0,36].map(ms=>{
            const row=queue.stepQueue[0];
            time=row.timeStamp+ms/1000;
            for(const note of row.stepList) queue.stepPressed(note.kind,note.padId);
            const label=document.getElementById('game-note-timing');
            return [label.textContent,label.dataset.direction,label.hidden];
          });
        }""")
        self.assertEqual(actual,[['-24 ms','fast',False],['0 ms','onTime',False],['+36 ms','late',False]])
        expect(self.page.locator('#game-note-timing')).to_be_hidden()
        self.page.evaluate("""() => {
          engine.paused=false;
          engine._onStageCleared([{...engine.stage._playerStages[0].judgment.stats}]);
        }""")
        self.page.wait_for_url('**/index.html')
        expect(self.page.locator('#resultTimingFast')).to_have_text('1')
        expect(self.page.locator('#resultTimingOnTime')).to_have_text('1')
        expect(self.page.locator('#resultTimingLate')).to_have_text('1')
        expect(self.page.locator('#resultTimingAverage')).to_have_text('+4 ms')
        expect(self.page.locator('#resultAbilityTotal')).to_have_text('80 pts')
        expect(self.page.locator('#resultAbilityGain')).to_have_text('+80')
        expect(self.page.locator('#resultAbilityRank')).to_be_hidden()
        self.assertTrue(self.page.evaluate("""() => {
          const controls=document.querySelector('.result-controls');
          const footer=(getComputedStyle(controls).display==='contents'?document.querySelector('.result-actions'):controls).getBoundingClientRect();
          return ['resultNoteTiming','resultAbility'].every(id=>{
            const box=document.getElementById(id).getBoundingClientRect();
            return box.left>=0 && box.right<=innerWidth && box.top>=0 && box.bottom<=footer.top;
          });
        }"""))
        self.page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('playerDetailsWindow')).show()")
        expect(self.page.locator('.pp-ability-total')).to_have_text('80 pts')
        expect(self.page.locator('.pp-ability-next')).to_have_text('Sem faixa · Bronze em 9.920 pts')
        self.page.locator('.pp-ability-details summary').click()
        expect(self.page.locator('.pp-ability-list li')).to_contain_text('Double 8')
        self.assertFalse(self.errors)

    def test_gameplay_judgment_total_matches_all_miss_and_autoplay_across_frame_rates(self):
        ssc='#TITLE:Deterministic;\n#MUSIC:Test0.wav;\n#BPMS:0=120;\n#OFFSET:0;\n#NOTEDATA:;\n#STEPSTYPE:pump-single;\n#METER:10;\n#NOTES:\n10000\n02000\n00100\n00000\n00010\n03000\n00001\n00000\n;'
        totals=[]
        for fps,autoplay in [(20,False),(60,False),(144,False),(30,True)]:
            self.open_frozen_stage('pump-single',True,{'sscContent':ssc,'autoplay':autoplay})
            actual=self.page.evaluate("""fps=>{
              const stage=engine.stage._playerStages[0],queue=stage.stepQueue;let time=-.1;
              Object.defineProperty(stage.beatManager,'currentAudioTime',{get:()=>time});
              for(let frame=0;frame<=3*fps;frame++){time=frame/fps;queue.update(1/fps);}
              queue.finishAtSongEnd(3);
              const stats=stage.judgment.stats;
              return {p:stats.p,m:stats.m,total:stats.p+stats.gr+stats.go+stats.b+stats.m,remaining:queue.stepQueue.length};
            }""",fps)
            self.assertEqual(actual['remaining'],0)
            self.assertEqual(actual['p' if autoplay else 'm'],12,actual)
            totals.append(actual['total'])
        self.assertEqual(totals,[12]*4)
        self.assertFalse(self.errors)

    def test_autoplay_command_perfects_holds_and_result_without_saved_data(self):
        self.page.set_viewport_size({'width':844,'height':390})
        self.load()
        self.assertFalse(self.page.evaluate('PiuGameSettings.read().autoplay'))
        self.page.evaluate("PiuMobileCommand.open('autoplay')")
        choices = self.page.locator('#mobile-command #cw-choices')
        self.assertEqual(choices.locator('button').count(), 3)
        choices.locator('.is-current').click()
        choices.locator('[data-value="true"]').click()
        choices.locator('.is-current').click()
        self.assertTrue(self.page.evaluate('createSingleConfig().autoplay'))
        self.page.evaluate('PiuMobileCommand.close()')
        for style in ['pump-single','pump-double','pump-halfdouble']:
            width=5 if style=='pump-single' else 10 if style=='pump-double' else 6
            rows=[r+'0'*(width-5) for r in ['11000','20000','01100','00000','00011','30000','10101','00000']]
            ssc='#TITLE:Autoplay;\n#MUSIC:Test0.wav;\n#BPMS:0=120;\n#OFFSET:0;\n#NOTEDATA:;\n#STEPSTYPE:'+style+';\n#METER:10;\n#NOTES:\n'+'\n'.join(rows)+'\n;'
            self.open_frozen_stage(style,True,{'autoplay':True,'hj':True,'noteTiming':'ms','sscContent':ssc})
            actual=self.page.evaluate("""()=>{
              const s=engine.stage._playerStages[0],q=s.stepQueue;
              let time=-.1;
              Object.defineProperty(s.beatManager,'currentAudioTime',{get:()=>time});
              Object.defineProperty(s.beatManager,'currentBeat',{get:()=>time*2});
              s.beatManager.currentBPM=120;s.beatManager.currentTickCount=4;
              for(let i=0;i<200;i++){time+=1/60;q.update(1/60);q.input();}
              return {stats:s.judgment.stats,remaining:q.stepQueue.length,holds:q.activeHolds.asList().length,
                modifier:!document.querySelector('[data-active-modifier="autoplay"]').hidden};
            }""")
            self.assertGreater(actual['stats']['p'],4)
            self.assertEqual([actual['stats'][k] for k in ['gr','go','b','m']],[0,0,0,0])
            self.assertEqual(actual['remaining'],0)
            self.assertEqual(actual['holds'],0)
            self.assertTrue(actual['modifier'])
        self.page.evaluate("""()=>{
          const record={...config.record,score:800000,combo:5,grade:'A',date:new Date().toISOString()};
          LocalRecords.merge([record]);
          localStorage.setItem('piu_history',JSON.stringify([{...record,step_type:record.type,song_level:record.level}]));
          localStorage.setItem('last_playCount','17');
        }""")
        before=self.page.evaluate("Object.fromEntries(['piu_single_records_v1','piu_history','last_playCount'].map(k=>[k,localStorage.getItem(k)]))")
        self.page.evaluate("""()=>{document.getElementById('touch-editor').close();engine.paused=false;
          engine._onStageCleared([{...engine.stage._playerStages[0].judgment.stats}]);}""")
        self.page.wait_for_url('**/index.html')
        expect(self.page.locator('#resultOutcome')).to_have_text('AUTOPLAY')
        self.page.evaluate('PiuResults.finishCount()')
        expect(self.page.locator('#score')).to_have_text('1000000')
        expect(self.page.locator('#resultNewRecord')).to_be_hidden()
        expect(self.page.locator('#resultNoteTiming')).to_be_hidden()
        expect(self.page.locator('#resultAbility')).to_be_hidden()
        expect(self.page.locator('.result-actions>span')).to_have_text('AUTOPLAY · PONTUAÇÃO NÃO SALVA')
        after=self.page.evaluate("Object.fromEntries(['piu_single_records_v1','piu_history','last_playCount'].map(k=>[k,localStorage.getItem(k)]))")
        self.assertEqual(after,before)
        self.assertIsNone(self.page.evaluate("sessionStorage.getItem('piu_single_result')"))
        self.assertFalse(self.errors)

    def test_phoenix2_arrow_motion_is_shared_paused_and_reduced_motion_safe(self):
        self.open_frozen_stage('pump-single',False,{'noteskin':'PHOENIX2'})
        actual=self.page.evaluate("""()=>{
          const s=engine.stage._playerStages[0],rm=s._resourceManager;
          const animations=engine._updateList.filter(o=>o instanceof StepNoteTexture&&o._phoenixClock);
          const materials=rm._materialsDict.NOTESKINS.PHOENIX2;
          const version=materials.SDL.material.map.version;
          const before=animations[0]._phoenixClock.value;engine.render();
          const paused=before===animations[0]._phoenixClock.value;
          for(let i=0;i<30;i++)for(const animation of animations)animation.update(1/60);
          const cap=rm.constructHoldCap('dl','PHOENIX2');
          const result={count:animations.length,paused,moved:animations.every(a=>a._phoenixClock.value>0),
            uploads:materials.SDL.material.map.version-version,
            shared:cap.material.userData.phoenixArrowClock===materials.SDL.material.userData.phoenixArrowClock,
            center:!!materials.SC.material.userData.phoenixArrowClock};
          cap.material.dispose();return result;
        }""")
        self.assertEqual(actual,{'count':4,'paused':True,'moved':True,'uploads':0,'shared':True,'center':False})
        self.page.emulate_media(reduced_motion='reduce')
        self.assertTrue(self.page.evaluate("""()=>{
          const animations=engine._updateList.filter(o=>o instanceof StepNoteTexture&&o._phoenixClock);
          animations.forEach(a=>a.update(.1));return animations.every(a=>a._phoenixClock.value===0);
        }"""))
        self.assertFalse(self.errors)

    def test_phoenix_noteskin_selection_native_assets_hold_ends_and_six_fx_frames(self):
        self.check_native_phoenix_noteskin('PHOENIX')

    def test_phoenix2_noteskin_selection_native_assets_hold_ends_and_six_fx_frames(self):
        self.check_native_phoenix_noteskin('PHOENIX2')

    def check_native_phoenix_noteskin(self, skin):
        self.load()
        selected=self.page.evaluate("""skin=>{
          selectNote(document.querySelector('.noteskin-option[value="'+skin+'"]'));
          return {skin:createSingleConfig().noteskin,cover:PiuGameSettings.skinImage(skin)};
        }""", skin)
        self.assertEqual(selected,{'skin':skin,'cover':'assets/img/CW_settings/noteskin_cover/'+skin+'.png'})
        failures=[]
        self.page.on('response',lambda response:failures.append(response.url) if response.status>=400 and '/'+skin+'/' in response.url else None)
        for style in ['pump-single','pump-double','pump-halfdouble']:
            width=5 if style=='pump-single' else 10 if style=='pump-double' else 6
            rows=['0'*width,'2'*width,'0'*width,'0'*width,'3'*width,'0'*width,'1'*width,'0'*width]
            ssc='#TITLE:PHOENIX;\n#MUSIC:Test0.wav;\n#BPMS:0=120;\n#OFFSET:0;\n#NOTEDATA:;\n#STEPSTYPE:'+style+';\n#METER:10;\n#NOTES:\n'+'\n'.join(rows)+'\n;'
            self.open_frozen_stage(style,True,{'noteskin':skin,'sscContent':ssc})
            self.page.wait_for_function("engine.stage._playerStages[0]._steps.stepList.filter(n=>n instanceof StepHold).every(n=>n._holdCap?.material.map.image?.complete)")
            actual=self.page.evaluate("""()=>{
              const stage=engine.stage._playerStages[0],holds=stage._steps.stepList.filter(n=>n instanceof StepHold);
              const fx=stage.padReceptors['0'].cFX;fx.animate();const frames=[];
              for(let i=0;i<6;i++){fx.update(i===0?0:.06);frames.push(fx._animationPosition);}
              fx.update(.07);
              const ends=holds.map(hold=>({kind:hold.kind,width:hold._holdCap.material.map.image.width,height:hold._holdCap.material.map.image.height,
                y:hold._holdCap.position.y,end:hold._endBeat,repeat:hold._holdCap.material.map.repeat.x,
                bodyEnd:hold._holdExtensible.object.position.y-hold._holdExtensible.object.scale.y/2,
                capStart:hold._holdCap.position.y+hold._holdCap.scale.y/2}));
              return {skin:stage._noteskin,ends,frames,ended:fx.object.material.opacity===0,
                receptor:[stage.padReceptors['0']._receptor.material.uniforms.textureReceptor.value.image.width,
                  stage.padReceptors['0']._receptor.material.uniforms.textureReceptor.value.image.height],
                coverLoaded:document.getElementById('playNoteSkin').complete&&document.getElementById('playNoteSkin').naturalWidth>0};
            }""")
            self.assertEqual(actual['skin'],skin)
            self.assertEqual(len(actual['ends']),width)
            for end in actual['ends']:
                self.assertEqual((end['width'],end['height']),(576,96))
                self.assertAlmostEqual(end['y'],end['end'])
                self.assertAlmostEqual(end['repeat'],1/6)
                self.assertAlmostEqual(end['bodyEnd'],end['capStart'])
            self.assertEqual(actual['frames'],[0,1,2,3,4,5])
            self.assertTrue(actual['ended'] and actual['coverLoaded'])
            self.assertEqual(actual['receptor'],[480,192])
        self.assertEqual(failures,[])
        self.assertFalse(self.errors)

    def test_electric_life_bar_current_combo_layout_pause_and_disposal(self):
        for style in ['pump-single','pump-double','pump-halfdouble']:
            self.open_frozen_stage(style,True)
            for width,height in [(1280,800),(844,390),(390,844)]:
                self.page.set_viewport_size({'width':width,'height':height})
                actual=self.page.evaluate("""()=>{
                  engine.onWindowResize();updateHudLayout();
                  const stage=engine.stage._playerStages[0],bar=stage._lifeBar,fx=bar._electric,judge=stage.judgment;
                  const input=stage.keyListener;
                  input.updateResponsiveLayout();PiuGameplayLayout.apply(engine);input.updateResponsiveLayout();
                  judge.updateCombo(90);const off=!fx.object.visible;
                  const before=PiuGameplayLayout.bounds(bar.object,engine);
                  judge.updateCombo(91);fx.update(.1);const on=fx.object.visible;
                  const after=PiuGameplayLayout.bounds(bar.object,engine);
                  judge.updateCombo(150);judge.miss();const reset={visible:fx.object.visible,combo:judge.comboCount,max:judge.stats.maxCombo};
                  judge.updateCombo(150);judge.bad();const badOff=!fx.object.visible;
                  judge.updateCombo(91);bar.setsize(.2);const low=fx._life;bar.setsize(1);
                  const stats=JSON.stringify(judge.stats),time=fx._time;engine.render();
                  const paused=fx._time===time;fx.update(.1);
                  return {off,on,reset,badOff,low,paused,statsUnchanged:stats===JSON.stringify(judge.stats),
                    drift:Math.max(...['left','right','top','bottom'].map(key=>Math.abs(before[key]-after[key]))),
                    attached:fx.object.parent===bar.object};
                }""")
                self.assertTrue(actual['off'] and actual['on'] and actual['badOff'])
                self.assertEqual(actual['reset'],{'visible':False,'combo':0,'max':150})
                self.assertAlmostEqual(actual['low'],.2)
                self.assertTrue(actual['paused'] and actual['statsUnchanged'] and actual['attached'])
                self.assertLess(actual['drift'],.1)
            self.page.emulate_media(reduced_motion='reduce')
            self.page.wait_for_function("engine.stage._playerStages[0]._lifeBar._electric._motion.matches")
            self.assertTrue(self.page.evaluate("""()=>{const fx=engine.stage._playerStages[0]._lifeBar._electric,time=fx._time;fx.update(.5);return time===fx._time;}"""))
            self.page.emulate_media(reduced_motion='no-preference')
            self.page.evaluate("""()=>{
              window.electricDisposed=false;
              window.lifeFrameDisposed=false;
              engine.stage._playerStages[0]._lifeBar._electric._texture.addEventListener('dispose',()=>window.electricDisposed=true);
              engine.stage._playerStages[0]._lifeBar._front.object.material.map.addEventListener('dispose',()=>window.lifeFrameDisposed=true);
              PiuTouchEditor.cancel();
            }""")
            self.assertTrue(self.page.evaluate('electricDisposed'))
            self.assertTrue(self.page.evaluate('lifeFrameDisposed'))
        self.assertFalse(self.errors)

    def test_electric_life_bar_animation_avoids_canvas_and_texture_uploads(self):
        for style in ['pump-single','pump-double','pump-halfdouble']:
            self.open_frozen_stage(style,True)
            self.page.wait_for_function("engine.stage._playerStages[0]._lifeBar._electric._texture.image?.complete")
            actual=self.page.evaluate("""()=>{
              const fx=engine.stage._playerStages[0]._lifeBar._electric;
              const draw=PiuLifeElectric.draw;let draws=0;
              PiuLifeElectric.draw=(...args)=>{draws++;return draw(...args);};
              const version=fx._texture.version;
              try{
                fx.setCombo(91);
                const frames=new Set();
                for(let i=0;i<180;i++){
                  fx.setLife((i%100)/100);fx.update(1/60);
                  frames.add(fx.object.material.uniforms.electricFrame.value);
                }
                return {draws,uploads:fx._texture.version-version,frames:frames.size,
                  fill:fx.object.material.uniforms.lifeFill.value,
                  hasCanvas:!!fx._canvas,maxSize:Math.max(fx._texture.image.width,fx._texture.image.height)};
              }finally{PiuLifeElectric.draw=draw;}
            }""")
            self.assertEqual(actual['draws'],0)
            self.assertEqual(actual['uploads'],0)
            self.assertFalse(actual['hasCanvas'])
            self.assertEqual(actual['frames'],24)
            self.assertAlmostEqual(actual['fill'],.79)
            self.assertLessEqual(actual['maxSize'],4096)
        self.assertFalse(self.errors)

    def test_half_double_receptors_notes_and_keyboard(self):
        self.open_frozen_stage('pump-halfdouble',False)
        actual=self.page.evaluate("""()=>{
          const stage=engine.stage._playerStages[0],input=stage.keyListener;
          const maps=config.leftKeyMap,right=config.rightKeyMap;
          for(const key of [...Object.values(maps),...Object.values(right)])input.onKeyDown({key:key.toUpperCase()});
          const pressed=input.getPressed().map(([kind,pad])=>pad+':'+kind).sort();
          const notes=stage._steps.stepList.map(step=>({pad:step.padId,kind:step.kind,x:stage._steps.padSteps[step.padId].position.x+step.object.position.x}));
          for(const key of [...Object.values(maps),...Object.values(right)])input.onKeyUp({key:key.toUpperCase()});
          const held=input.pads.flatMap(pad=>['dl','ul','c','ur','dr'].filter(kind=>pad[kind+'KeyHold']));
          return {pressed,notes,held,outerFX:stage.padReceptors['0'].dlTap.object.visible,
            rightFX:stage.padReceptors['1'].drTap.object.visible,
            cropped:stage.padReceptors['0']._receptor.geometry!==stage.padReceptors['1']._receptor.geometry};
        }""")
        expected=['0:c','0:dr','0:ur','1:c','1:dl','1:ul']
        self.assertEqual(actual['pressed'],expected)
        self.assertEqual([note['pad']+':'+note['kind'] for note in actual['notes']],['0:c','0:ur','0:dr','1:dl','1:ul','1:c'])
        for actual_x,expected_x in zip([note['x'] for note in actual['notes']],[-1.96,-1.18,-.4,.4,1.18,1.96]):
            self.assertAlmostEqual(actual_x,expected_x,places=6)
        self.assertEqual(actual['held'],[])
        self.assertFalse(actual['outerFX'])
        self.assertFalse(actual['rightFX'])
        self.assertTrue(actual['cropped'])
        self.assertFalse(self.errors)

    def test_double_99_coop_notes_and_orphan_hold_ends(self):
        ssc='''#TITLE:Double 99;\n#ARTIST:PIUWeb;\n#MUSIC:Test0.wav;\n#BPMS:0=120;\n#OFFSET:0;
          #NOTEDATA:;\n#STEPSTYPE:pump-double;\n#METER:99;\n#DESCRIPTION:CO-OP;\n#DIFFICULTY:Edit;
          #NOTES:\nXYZ0000000\nxyz0000000\n3330000000\n00000123XY\n0000003000\n0000003000\n;'''
        self.open_frozen_stage('pump-double',False,{'sscContent':ssc})
        actual=self.page.evaluate("""()=>{
          const stage=engine.stage._playerStages[0],steps=stage._steps;
          const holds=steps.stepList.filter(step=>step instanceof StepHold);
          const other=sscParser.parse(config.sscContent.replace('XYZ0000000','XYZM000000')).levels[0];
          return {level:engine.song.getLevelDifficulty(0),taps:steps.stepList.filter(step=>step instanceof StepNote).length,
            holds:holds.length,complete:holds.every(hold=>hold._holdExtensible && Number.isFinite(hold.endTimeStamp)),
            ignored:steps.ignoredHoldEnds,rightEnd:holds.find(hold=>hold.padId==='1' && hold.kind==='ul').endTimeStamp,
            special:[...engine.song.levels[0].SPECIALNOTES],otherSpecial:[...other.SPECIALNOTES]};
        }""")
        self.assertEqual(actual['level'],99)
        self.assertEqual(actual['taps'],6)
        self.assertEqual(actual['holds'],4)
        self.assertTrue(actual['complete'])
        self.assertEqual(actual['ignored'],2)
        self.assertAlmostEqual(actual['rightEnd'],4/3,places=6)
        self.assertEqual(actual['special'],[])
        self.assertEqual(actual['otherSpecial'],['M'])
        self.assertFalse(self.errors)

    def test_coop_colored_notes_holds_and_shared_keyboard(self):
        ssc='''#TITLE:CO-OP;\n#MUSIC:Test0.wav;\n#BPMS:0=120;\n#OFFSET:0;
          #NOTEDATA:;\n#STEPSTYPE:pump-double;\n#METER:18;\n#DESCRIPTION:Team;\n#DIFFICULTY:Edit;
          #NOTES:\nXY00000000\nxy00000000\n3300000000\n;'''
        self.open_frozen_stage('pump-double',False,{'sscContent':ssc})
        actual=self.page.evaluate("""()=>{
          const stage=engine.stage._playerStages[0],input=stage.keyListener,maps=PiuCoop.bindings();
          input.onKeyDown({code:maps[0][0]});input.onKeyDown({code:maps[1][0]});
          input.onKeyUp({code:maps[0][0]});const stillHeld=input.isHeld('dl','0');
          input.onKeyUp({code:maps[1][0]});const released=!input.isHeld('dl','0');
          return {coop:config.coop,stillHeld,released,
            taps:stage._steps.stepList.filter(step=>step instanceof StepNote).map(step=>[step.player,step.object.material.color.getHexString()]),
            holds:stage._steps.stepList.filter(step=>step instanceof StepHold).map(step=>[step.stepNote.player,step._holdExtensible.object.material.color.getHexString()])};
        }""")
        self.assertEqual(actual['coop']['players'],[1,2])
        self.assertTrue(actual['stillHeld'])
        self.assertTrue(actual['released'])
        self.assertEqual(actual['taps'],[[1,'ff3030'],[2,'00bfff']])
        self.assertEqual(actual['holds'],actual['taps'])
        expect(self.page.locator('#game-coop>span')).to_have_text(['P1','P2'])
        self.assertFalse(self.errors)

    def test_coop_noteskin_white_borders_gray_receptors_and_vanish(self):
        for owners,vanish in [('XY',False),('XYZ',False),('XYZ1',False),('XY',True)]:
            holds=owners.translate(str.maketrans('XYZ1','xyz2'))
            ssc='#TITLE:CO-OP;\n#MUSIC:Test0.wav;\n#BPMS:0=120;\n#OFFSET:0;\n'+\
                '#NOTEDATA:;\n#STEPSTYPE:pump-double;\n#METER:18;\n#DESCRIPTION:Team;\n#DIFFICULTY:Edit;\n#NOTES:\n'+\
                owners.ljust(10,'0')+'\n'+holds.ljust(10,'0')+'\n'+('3'*len(owners)).ljust(10,'0')+'\n;'
            self.open_frozen_stage('pump-double',False,{'sscContent':ssc,'noteskin':'PRIME','vanish':vanish})
            self.page.wait_for_function("engine.stage._playerStages[0]._steps.stepList[0].object.material.map.image?.complete")
            self.page.wait_for_function("engine.stage._playerStages[0].padReceptors['0']._receptor.material.uniforms.textureReceptor.value.image?.complete")
            actual=self.page.evaluate("""()=>{
              const stage=engine.stage._playerStages[0],renderer=engine.renderer;
              const taps=stage._steps.stepList.filter(step=>step instanceof StepNote);
              function sample(mesh,receptor=false){
                const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(receptor?-2.5:-.5,receptor?2.5:.5,.5,-.5,.1,10);
                camera.position.z=2;
                const copy=new THREE.Mesh(mesh.geometry,mesh.material);scene.add(copy);
                const target=new THREE.WebGLRenderTarget(256,128),previous=renderer.getRenderTarget();
                renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera);
                const pixels=new Uint8Array(256*128*4);renderer.readRenderTargetPixels(target,0,0,256,128,pixels);
                renderer.setRenderTarget(previous);target.dispose();
                let white=0,red=0,blue=0,colored=0;
                for(let i=0;i<pixels.length;i+=4){const [r,g,b]=pixels.slice(i,i+3);
                  if(Math.min(r,g,b)>220)white++;
                  if(r>100 && r>g*2 && r>b*2)red++;
                  if(b>100 && b>r*2)blue++;
                  if(Math.max(r,g,b)-Math.min(r,g,b)>5)colored++;
                }
                return {white,red,blue,colored};
              }
              const shader={uniforms:{},vertexShader:'void main() {}',fragmentShader:`#include <map_fragment>
                #include <alphamap_fragment>`};
              taps[0].object.material.onBeforeCompile(shader,renderer);
              return {skin:stage._noteskin,configured:config.noteskin,owners:taps.map(note=>note.player),
                colors:taps.map(note=>note.object.material.color.getHexString()),
                motion:shader.uniforms.phoenixArrowTime===stage._resourceManager.phoenixArrowClock('dl'),
                capColors:stage._steps.stepList.filter(step=>step instanceof StepHold).map(step=>step._holdCap.material.color.getHexString()),
                red:sample(taps[0].object),blue:sample(taps[1].object),
                receptor:sample(stage.padReceptors['0']._receptor,true)};
            }""")
            self.assertEqual(actual['skin'],'PHOENIX2')
            self.assertEqual(actual['configured'],'PHOENIX2')
            self.assertEqual(actual['owners'],list(range(1,len(owners)+1)))
            self.assertEqual(actual['colors'],['ff3030','00bfff','ffe230','35ed65'][:len(owners)])
            self.assertEqual(actual['capColors'],actual['colors'])
            self.assertTrue(actual['motion'])
            # PHOENIX 2 has a thinner chrome outline than the old FIESTA atlas.
            self.assertGreater(actual['red']['white'],50)
            self.assertGreater(actual['red']['red'],100)
            self.assertGreater(actual['blue']['white'],50)
            self.assertGreater(actual['blue']['blue'],100)
            self.assertGreater(actual['receptor']['white'],100)
            self.assertEqual(actual['receptor']['colored'],0)
        self.assertFalse(self.errors)

    def test_coop_orbs_in_song_selection_and_score_for_each_player_count(self):
        ssc='#TITLE:CO-OP Icons;\n#ARTIST:PIUWeb;\n#MUSIC:Test0.wav;\n#BPMS:0=120;\n#OFFSET:0;\n'
        for notes in ['XY00000000','XYZ0000000','XYZ1000000']:
            ssc+='#NOTEDATA:;\n#STEPSTYPE:pump-double;\n#METER:99;\n#DESCRIPTION:Team;\n#DIFFICULTY:Edit;\n#NOTES:\n'+notes+'\n0000000000\n;\n'
        self.context.route('**/Test0.ssc',lambda route:route.fulfill(status=200,body=ssc,content_type='text/plain'))
        for width,height in [(1280,800),(390,844),(844,390)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.load()
            for count in [2,3,4]:
                orb=self.page.locator(f'#level .circle-coop[data-coop-players="{count}"]')
                orb.click()
                actual=orb.evaluate("node=>({image:getComputedStyle(node).backgroundImage,overlay:getComputedStyle(node,'::after').content})")
                self.assertIn(f'Circle_Coop_x{count}_Diff_Eval.png',actual['image'])
                self.assertEqual(actual['overlay'],'none')
                orb.evaluate("""async node=>{const image=new Image();image.src=getComputedStyle(node).backgroundImage.slice(5,-2);await image.decode();} """)
                self.page.evaluate("""()=>{const config=createSingleConfig();receiveOfflineResult({...config.record,config,score:900000,
                  performance:{p:10,gr:0,go:0,b:0,m:0,maxCombo:10}});} """)
                badge=self.page.locator('#resultLevelBadge')
                expect(badge).to_have_attribute('data-coop-players',str(count))
                actual=badge.evaluate("node=>({image:getComputedStyle(node).backgroundImage,overlay:getComputedStyle(node,'::after').content,size:getComputedStyle(node).backgroundSize,position:getComputedStyle(node).backgroundPosition})")
                self.assertIn(f'bg_co-op_x{count}.png',actual['image'])
                self.assertEqual(actual['overlay'],'none')
                self.assertEqual(actual['size'],'contain')
                self.assertEqual(actual['position'],'50% 50%')
                badge.evaluate("""async node=>{const image=new Image();image.src=getComputedStyle(node).backgroundImage.slice(5,-2);await image.decode();} """)
                self.page.locator('#resultNext').click()
                expect(self.page.locator('#performance')).to_be_hidden()
        self.assertFalse(self.errors)

    def test_result_details_precision_progress_and_empty_best(self):
        self.load()
        for width,height in [(1920,1080),(1280,800),(390,844),(844,390)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.evaluate("""()=>{
              const config=createSingleConfig();config.coop={count:3,players:[1,2,3]};
              PiuResults.show({...config.record,config,score:900000,broken:true,
                performance:{p:80,gr:10,go:5,b:0,m:5,maxCombo:70},
                previousBest:{score:850000,combo:50,performance:{m:8,maxCombo:50},date:'2026-11-26'}});
              PiuResults.finishCount();
            }""")
            expect(self.page.locator('#resultAccuracy')).to_have_text('87,00%')
            expect(self.page.locator('#resultDelta')).to_have_text('+50.000 pts')
            expect(self.page.locator('#resultMissDelta')).to_have_text('−3 misses')
            expect(self.page.locator('#resultComboDelta')).to_have_text('+20 max combo')
            expect(self.page.locator('#resultProgress .is-improved')).to_have_count(2)
            expect(self.page.locator('#resultOutcome')).to_be_hidden()
            expect(self.page.locator('#resultBreakExplanation')).to_be_hidden()
            expect(self.page.locator('.result-stage-break')).to_have_text(re.compile('STAGE BREAK.*OFF'))
            expect(self.page.locator('#resultScoreLabel')).to_have_text('PONTUAÇÃO DA EQUIPE')
            self.page.evaluate("""()=>{const config=createSingleConfig();
              PiuResults.show({...config.record,config,score:1000000,
                performance:{p:10,gr:0,go:0,b:0,m:0,maxCombo:10},previousBest:null});
              PiuResults.finishCount();} """)
            expect(self.page.locator('#resultAccuracy')).to_have_text('100,00%')
            expect(self.page.locator('#resultOutcome')).to_have_text('STAGE PASS')
            expect(self.page.locator('#resultBreakExplanation')).to_be_hidden()
            expect(self.page.locator('#resultBestEmpty')).to_have_text('Primeira partida neste step')
            expect(self.page.locator('#resultBestScore')).to_be_hidden()
            expect(self.page.locator('#resultBestPerfect')).to_be_hidden()
            expect(self.page.locator('#resultProgress')).to_be_hidden()
            # Portrait awards enter from outside the viewport; measure the final layout.
            self.page.wait_for_function("""()=>[...document.querySelectorAll('#performance .result-rank,#performance .result-plate')]
              .every(node=>node.getAnimations().every(animation=>animation.playState!=='running'))""")
            self.assertLessEqual(self.page.locator('#performance').evaluate('node=>node.scrollWidth'),width)
        self.page.evaluate("""()=>{const config=createSingleConfig();
          PiuResults.show({...config.record,config,score:0,
            performance:{p:0,gr:0,go:0,b:0,m:0,maxCombo:0},previousBest:{score:1}});} """)
        expect(self.page.locator('#resultAccuracy')).to_have_text('—')
        expect(self.page.locator('#resultProgress')).to_be_hidden()
        self.assertFalse(self.errors)

    def test_result_extra_fields_and_larger_awards_are_mobile_only(self):
        self.load()
        for autoplay in [True,False]:
            self.page.evaluate("""autoplay=>{const config=createSingleConfig();config.autoplay=autoplay;
              PiuResults.show({...config.record,config,score:1000000,
                performance:{p:390,gr:0,go:0,b:0,m:0,maxCombo:390},previousBest:null});
              PiuResults.finishCount();}""",autoplay)
            for width,height,mobile in [(844,390,True),(1280,800,False),(915,412,True),(390,844,False),(1600,720,False)]:
                self.page.set_viewport_size({'width':width,'height':height})
                self.page.wait_for_function("""()=>document.querySelector('.result-current').contains(document.querySelector('.result-accuracy'))""")
                desktop=width>=1024 and height>=600 and width>height
                badge_parent='.result-titlebar' if mobile or width<height or desktop else '.result-comparison'
                self.page.wait_for_function("""parent=>document.querySelector(parent).contains(document.querySelector('#resultLevelBadge'))""",arg=badge_parent)
                actual=self.page.evaluate("""()=>{
                  const current=document.querySelector('.result-current'),fields=document.querySelector('.result-modifiers');
                  const accuracy=document.querySelector('.result-accuracy'),outcome=document.querySelector('#resultOutcome');
                  return {precisionInFields:fields.contains(accuracy),precisionInCurrent:current.contains(accuracy),
                    outcomeInFields:fields.contains(outcome),outcomeInCurrent:current.contains(outcome),
                    badgePosition:getComputedStyle(document.querySelector('#resultLevelBadge')).position,
                    fieldHidden:document.querySelector('#resultAutoplayModifier').hidden,
                    plateHeight:current.querySelector('.result-plate-slot').getBoundingClientRect().height};
                }""")
                self.assertFalse(actual['precisionInFields'])
                self.assertTrue(actual['precisionInCurrent'])
                self.assertEqual(actual['outcomeInFields'],mobile and autoplay)
                self.assertEqual(actual['outcomeInCurrent'],not (mobile and autoplay))
                self.assertEqual(actual['fieldHidden'],not (mobile and autoplay))
                if width>height:
                    self.assertEqual(actual['badgePosition'],'absolute' if mobile or desktop else 'static')
                    expected=min(60,max(22,height*.075)) if mobile else min(70,max(38,height*.08)) if desktop else min(80,max(44,height*.09))
                    self.assertAlmostEqual(actual['plateHeight'],expected,delta=.1)
        self.assertFalse(self.errors)

    def test_result_counters_update_on_every_high_refresh_frame_and_keep_exact_totals(self):
        self.load()
        actual=self.page.evaluate("""()=>{
          const originalFrame=window.requestAnimationFrame;
          let queued;
          window.requestAnimationFrame=callback=>{
            if(callback.name==='animate'){queued=callback;return 0;}
            return originalFrame(callback);
          };
          const config=createSingleConfig(),perf={p:5000,gr:3000,go:2000,b:1000,m:800,maxCombo:4000};
          PiuResults.show({...config.record,config,previousBest:null,score:985000,performance:perf});
          window.requestAnimationFrame=originalFrame;
          const ids=['score','perfect','great','good','bad','miss','maxCombo'];
          const nodes=ids.map(id=>document.getElementById(id).firstChild);
          const frames=[],start=performance.now();
          // 120 Hz timestamps: every 8.33ms frame must advance all seven counters.
          for(let i=1;i<=20;i++){
            const callback=queued;
            window.requestAnimationFrame=next=>{queued=next;return 0;};
            callback(start+i*1000/120);
            frames.push(ids.map(id=>document.getElementById(id).textContent));
          }
          window.requestAnimationFrame=originalFrame;
          PiuResults.finishCount();
          return {frames,totals:ids.map(id=>document.getElementById(id).textContent),
            sameNodes:ids.every((id,i)=>document.getElementById(id).firstChild===nodes[i])};
        }""")
        for column in range(7):
            self.assertEqual(len({row[column] for row in actual['frames']}),20)
        self.assertTrue(actual['sameNodes'])
        self.assertEqual(actual['totals'],['0985000','5000','3000','2000','1000','800','4000'])
        self.assertFalse(self.errors)

    def test_result_restoration_defers_catalogue_rendering_until_count_finishes(self):
        self.load()
        self.page.evaluate("""()=>{
          const config=createSingleConfig();
          sessionStorage.setItem('piu_single_result',JSON.stringify({...config.record,config,previousBest:null,
            score:985000,performance:{p:300,gr:4,go:0,b:0,m:0,maxCombo:304}}));
        }""")
        self.page.reload()
        expect(self.page.locator('#performance')).to_be_visible()
        self.page.wait_for_function("document.getElementById('score').textContent!=='0000000'")
        self.assertEqual(self.page.locator('#stage .listSong').count(),0)
        expect(self.page.locator('#score')).to_have_text('0985000',timeout=3500)
        self.page.wait_for_function('songsJson?.children.length && chart_level!==null')
        self.assertGreater(self.page.locator('#stage .listSong').count(),0)
        self.page.evaluate('receiveOfflineResult({...createSingleConfig().record,config:createSingleConfig(),previousBest:null,score:970000,performance:{p:10,gr:0,go:0,b:0,m:0,maxCombo:10}})')
        self.page.locator('#resultNext').click()
        expect(self.page.locator('#score')).to_have_text('0970000')
        self.page.wait_for_function("!document.body.classList.contains('results-active')")
        self.assertFalse(self.errors)

    def test_grade_and_plate_enter_together_immediately_after_final_score(self):
        self.load()
        actual=self.page.evaluate("""()=>{
          HTMLImageElement.prototype.decode=()=>new Promise(()=>{});
          const config=createSingleConfig();
          PiuResults.show({...config.record,config,previousBest:null,score:985000,
            performance:{p:300,gr:4,go:0,b:0,m:0,maxCombo:304}});
          const pending=document.getElementById('performance').classList.contains('awards-pending');
          PiuResults.finishCount();
          const ready=document.getElementById('performance').classList.contains('awards-ready');
          return {pending,ready,score:document.getElementById('score').textContent,
            awards:['gradeResult','plateResult'].map(id=>{const node=document.getElementById(id),css=getComputedStyle(node);
              return {hidden:node.hidden,name:css.animationName,duration:css.animationDuration,delay:css.animationDelay};})};
        }""")
        self.assertTrue(actual['pending'])
        self.assertTrue(actual['ready'])
        self.assertEqual(actual['score'],'0985000')
        for award in actual['awards']:
            self.assertFalse(award['hidden'])
            self.assertEqual(award['name'],'result-award-slide')
            self.assertEqual(award['duration'],'0.45s')
            self.assertEqual(award['delay'],'0s')
        self.assertFalse(self.errors)

    def test_result_awards_cannot_wait_forever_for_image_decoding(self):
        self.load()
        self.page.evaluate("PiuProfiles.create('Progression player',PiuProfiles.avatars[0])")
        self.page.evaluate("""()=>{
          const decode=HTMLImageElement.prototype.decode;
          HTMLImageElement.prototype.decode=function(){
            if(this.matches('.result-rank,.result-plate,#resultPromotionRank'))return new Promise(()=>{});
            return decode.call(this);
          };
          const config=createSingleConfig();
          PiuResults.show({...config.record,config,previousBest:null,score:985000,
            performance:{p:300,gr:4,go:0,b:0,m:0,maxCombo:304},ability:{total:12500,gain:31}});
        }""")
        expect(self.page.locator('#score')).to_have_text('0985000',timeout=3500)
        expect(self.page.locator('#performance')).to_have_class(re.compile(r'\bawards-ready\b'),timeout=1500)
        expect(self.page.locator('#resultAbilityPromotion')).to_be_visible()
        self.assertFalse(self.errors)

    def test_result_finishes_when_animation_frames_stop_and_discards_previous_reveal(self):
        self.load()
        self.page.evaluate("PiuProfiles.create('Progression player',PiuProfiles.avatars[0])")
        self.page.evaluate("""()=>{
          const decode=HTMLImageElement.prototype.decode;
          window.releaseOldImages=null;
          HTMLImageElement.prototype.decode=function(){
            if(this.id==='resultPromotionRank')return new Promise(resolve=>{window.releaseOldImages=resolve;});
            return decode.call(this);
          };
          window.resultSample=()=>{const config=createSingleConfig();return {...config.record,config,previousBest:null,
            score:985000,performance:{p:300,gr:4,go:0,b:0,m:0,maxCombo:304}};};
          PiuResults.show({...resultSample(),ability:{total:12500,gain:31}});
        }""")
        self.page.wait_for_function('releaseOldImages!==null')
        self.page.evaluate("""()=>{
          const requestFrame=window.requestAnimationFrame;
          window.requestAnimationFrame=()=>0;
          PiuResults.show({...resultSample(),score:970000});
          releaseOldImages();
          window.requestAnimationFrame=requestFrame;
        }""")
        expect(self.page.locator('#score')).to_have_text('0970000',timeout=3500)
        expect(self.page.locator('#performance')).to_have_class(re.compile(r'\bawards-ready\b'),timeout=1500)
        expect(self.page.locator('#resultAbilityPromotion')).to_be_hidden()
        self.page.evaluate('PiuResults.close()')
        expect(self.page.locator('#performance')).not_to_have_class(re.compile(r'\bawards-ready\b'))
        self.assertFalse(self.errors)

    def test_pumbility_promotion_waits_for_score_and_only_plays_on_full_mode_rank_up(self):
        self.load()
        self.page.evaluate("PiuProfiles.create('Progression player',PiuProfiles.avatars[0])")
        self.page.evaluate("""() => {
          window.promotionPlays=0;
          const originalPlay=HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play=function(){
            if(this.src.endsWith('/PHOENIX_USBRESULT_LEVELUP.wav')){
              window.promotionPlays++;
              window.promotionAudio=this;
            }
            return originalPlay.call(this);
          };
          window.showPromotionSample=(playMode,total,gain,autoplay=false)=>{
            const config={...createSingleConfig(),playMode,autoplay};
            PiuResults.show({...config.record,config,previousBest:null,score:985000,
              performance:{p:300,gr:4,go:0,b:0,m:0,maxCombo:304},ability:{total,gain}});
          };
          showPromotionSample('full',12500,31);
        }""")
        overlay=self.page.locator('#resultAbilityPromotion')
        expect(overlay).to_be_hidden()
        self.assertEqual(self.page.evaluate('promotionPlays'),0)
        expect(overlay).to_be_visible()
        self.assertEqual(self.page.evaluate('promotionPlays'),1)
        self.page.wait_for_function('promotionAudio.currentTime>0 && !promotionAudio.paused')
        expect(self.page.locator('#performance')).to_have_class(re.compile(r'\bawards-ready\b'))
        expect(self.page.locator('#score')).to_have_text('0985000')
        expect(self.page.locator('#resultPromotionRank')).to_have_attribute('alt','SILVER 1')
        expect(self.page.locator('#resultPromotionGain')).to_have_text('+31')
        expect(overlay).to_be_hidden()
        self.assertFalse(self.page.evaluate('promotionAudio.paused'))
        self.page.evaluate('PiuResults.finishCount()')
        expect(overlay).to_be_hidden()
        self.assertEqual(self.page.evaluate('promotionPlays'),1)
        for mode,total,gain,autoplay in [('full',12502,2,False),('basic',12500,31,False),('full',12500,31,True)]:
            self.page.evaluate("params=>{showPromotionSample(...params);PiuResults.finishCount()}",[mode,total,gain,autoplay])
            expect(self.page.locator('#performance')).to_have_class(re.compile(r'\bawards-ready\b'))
            expect(overlay).to_be_hidden()
        self.assertEqual(self.page.evaluate('promotionPlays'),1)
        self.page.evaluate("showPromotionSample('full',12500,31);PiuResults.finishCount()")
        expect(overlay).to_be_visible()
        self.assertEqual(self.page.evaluate('promotionPlays'),2)
        self.page.evaluate('PiuResults.close()')
        self.assertTrue(self.page.evaluate('promotionAudio.paused && promotionAudio.currentTime===0'))
        self.assertFalse(self.errors)

    def test_landscape_results_fit_viewport_without_footer_overlap(self):
        self.load()
        self.page.evaluate("PiuProfiles.create('Progression player',PiuProfiles.avatars[0])")
        self.page.emulate_media(reduced_motion='reduce')
        self.page.add_style_tag(content='#performance *{animation:none!important;transition:none!important}')
        for width,height in [(568,320),(667,375),(844,390),(915,412),(1280,800),(1600,720)]:
            self.page.set_viewport_size({'width':width,'height':height})
            for mode in ['first','best','coop']:
                actual=self.page.evaluate("""mode=>{
                  const config=createSingleConfig();config.autoplay=mode==='first';
                  if(mode==='coop')config.coop={count:4,players:[1,2,3,4]};
                  PiuResults.show({...config.record,title:'INFINITE ENERZY -Overdoze-',artist:'Reku Mochizuki',
                    config,score:1000000,performance:{p:1303,gr:0,go:0,b:0,m:0,maxCombo:1303},
                    ability:mode==='best'?{total:1200,gain:25}:null,
                    noteTiming:mode==='best'?{fast:400,onTime:703,late:200,averageMs:-4}:null,
                    previousBest:mode==='first'?null:{score:920000,combo:1000,plate:'MG',performance:{p:1200,m:8,maxCombo:1000},date:'2026-11-26'}});
                  PiuResults.finishCount();
                  const root=document.getElementById('performance'),footer=document.querySelector(innerWidth<1024?'.result-actions':'.result-controls').getBoundingClientRect();
                  const targets=['#score','#gradeResult','#plateResult','#resultAccuracy','#resultOutcome','#resultLevelBadge',
                    '#perfect','#great','#good','#bad','#miss','#maxCombo','#resultRetry','#resultNext','#resultExport'];
                  if(mode==='first')targets.push('#resultBestEmpty');else targets.push('#resultBestScore','#resultBestGrade','#resultProgress');
                  if(mode==='best')targets.push('#resultAbility','#resultNoteTiming','#resultBestPlate');
                  const outside=targets.filter(sel=>{const el=document.querySelector(sel),r=el.getBoundingClientRect();
                    return r.width<1||r.height<1||r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5;});
                  const table=document.querySelector('.result-judgments').getBoundingClientRect();
                  const current=document.querySelector('.result-current').getBoundingClientRect();
                  const extraBottom=mode==='best'?document.getElementById('resultAbility').getBoundingClientRect().bottom:0;
                  return {outside,gradeHeight:document.getElementById('gradeResult').getBoundingClientRect().height,scroll:root.scrollHeight-root.clientHeight,wide:root.scrollWidth-root.clientWidth,
                    footerOverlap:Math.max(table.bottom,current.bottom,extraBottom)-footer.top};
                }""",mode)
                self.assertEqual(actual['outside'],[],(width,height,mode,actual))
                self.assertGreaterEqual(actual['gradeHeight'],44,(width,height,mode,actual))
                self.assertLessEqual(actual['scroll'],1,(width,height,mode,actual))
                self.assertLessEqual(actual['wide'],1,(width,height,mode,actual))
                self.assertLessEqual(actual['footerOverlap'],0,(width,height,mode,actual))
        self.assertFalse(self.errors)

    def test_result_retry_keeps_complete_config_and_handles_storage_failure(self):
        self.load()
        original=self.page.evaluate("""()=>{
          const config=createSingleConfig();
          Object.assign(config,{speed:3.5,scrollMode:'auto',autoVelocity:650,playback:1.2,offset:17,
            noteskin:'EXCEED2-OLD',bga:'off',vanish:true,fd:true,hj:true,useTouchInput:true,
            coop:{count:2,players:[1,2]},coopBindings:PiuCoop.bindings()});
          PiuResults.show({...config.record,config,broken:true,score:0,
            performance:{p:0,gr:0,go:0,b:0,m:10,maxCombo:0},previousBest:null});
          const original=JSON.parse(JSON.stringify(config));config.speed=1;
          window.originalSetItem=Storage.prototype.setItem;
          Storage.prototype.setItem=function(key,value){if(key==='piu_single_config')throw new Error('Storage unavailable');return originalSetItem.call(this,key,value);};
          return original;
        }""")
        self.page.locator('#resultRetry').click()
        expect(self.page.locator('#resultSaveError')).to_have_text('Não foi possível iniciar novamente. Tente outra vez.')
        expect(self.page.locator('#resultRetry')).to_be_enabled()
        expect(self.page.locator('#resultNext')).to_be_enabled()
        self.page.evaluate('()=>{Storage.prototype.setItem=originalSetItem;}')
        self.context.route('**/localStage.html',lambda route:route.fulfill(status=200,body='<html><body>Nova partida</body></html>',content_type='text/html'))
        self.page.locator('#resultRetry').click()
        self.page.wait_for_url('**/localStage.html')
        saved=self.page.evaluate("JSON.parse(sessionStorage.getItem('piu_single_config'))")
        self.assertEqual(saved,original)
        self.assertIsNone(self.page.evaluate("sessionStorage.getItem('piu_single_result')"))
        self.assertFalse(self.errors)

    def test_result_f_keeps_original_appearance_with_and_without_stage_break(self):
        self.load()
        for width,height in [(1280,800),(390,844),(844,390)]:
            self.page.set_viewport_size({'width':width,'height':height})
            for score in [0,550000]:
                for broken in [False,True]:
                    self.page.evaluate("""({score,broken})=>{
                      const config=createSingleConfig();
                      PiuResults.show({...config.record,config,score,broken,
                        performance:{p:0,gr:0,go:0,b:0,m:10,maxCombo:0},
                        previousBest:{score,broken,performance:{},date:'2026-11-26'}});
                      PiuResults.finishCount();
                    }""",{'score':score,'broken':broken})
                    for selector in ['#gradeResult','#resultBestGrade']:
                        actual=self.page.locator(selector).evaluate("node=>({src:node.src,filter:getComputedStyle(node).filter,broken:node.classList.contains('grade-broken')})")
                        self.assertEqual(actual['broken'],broken and score>=500000)
                        if score==0:
                            self.assertTrue(actual['src'].endswith('/f.png'))
                            self.assertNotIn('grayscale',actual['filter'])
        self.assertFalse(self.errors)

    def test_coop_routes_selection_controls_result_and_return(self):
        ssc='''#TITLE:Mixed;\n#ARTIST:PIUWeb;\n#MUSIC:Test0.wav;\n#BPMS:0=120;\n#OFFSET:0;
          #NOTEDATA:;\n#STEPSTYPE:pump-double;\n#METER:99;\n#DESCRIPTION:Solo;\n#DIFFICULTY:Edit;
          #NOTES:\n1000000000\n0000000000\n;
          #NOTEDATA:;\n#STEPSTYPE:pump-double;\n#METER:18;\n#DESCRIPTION:Team;\n#DIFFICULTY:Edit;
          #NOTES:\nXY00000000\n0000000000\n;'''
        self.context.route('**/Test0.ssc',lambda route:route.fulfill(status=200,body=ssc,content_type='text/plain'))
        self.load()
        expect(self.page.locator('#level .listStep')).to_have_count(2)
        self.page.locator('#level .listStep:not(.circle-coop)').click()
        self.assertEqual(self.page.evaluate('chart_level'),0)
        self.page.locator('#level .circle-coop').click()
        self.assertEqual(self.page.evaluate('chart_level'),1)
        original=self.page.evaluate('createSingleConfig()')
        self.assertEqual(original['selection']['channelId'],'arcade-mix')
        self.assertEqual(original['coop']['count'],2)
        self.page.locator('#song-coop-link').click()
        self.page.wait_for_function('chart_level===1 && channelChartFilter.coop')
        expect(self.page.locator('#level .circle-coop')).to_have_text(re.compile('×2'))
        self.page.evaluate("new bootstrap.Modal(document.getElementById('confirmPlayModal')).show()")
        expect(self.page.locator('#ps-type')).to_have_text('CO-OP')
        expect(self.page.locator('#ps-coop-panel .coop-legend>span')).to_have_text(['P1','P2'])
        for width,height in [(1280,800),(390,844),(844,390)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.locator('#ps-coop-panel button').click()
            expect(self.page.locator('.coop-controls')).to_be_visible()
            expect(self.page.locator('.coop-controls fieldset')).to_have_count(2)
            self.page.locator('.coop-controls fieldset button').first.click()
            self.page.keyboard.press('BracketLeft')
            self.page.get_by_role('button',name='SALVAR E VOLTAR').click()
        saved=self.page.evaluate("""()=>{
          const config=createSingleConfig();
          sessionStorage.setItem('piu_single_result',JSON.stringify({...config.record,config,score:900000,
            performance:{p:10,gr:0,go:0,b:0,m:0,maxCombo:10}}));return config;
        }""")
        self.assertEqual(saved['selection']['channelId'],'co-op')
        self.assertEqual(saved['coop']['count'],2)
        self.assertEqual(saved['coopBindings'][0][0],'BracketLeft')
        self.page.goto(self.origin+'/index.html')
        expect(self.page.locator('#stepType')).to_have_text('CO-OP')
        expect(self.page.locator('#songLevel')).to_have_text('×2')
        self.page.locator('#resultNext').click()
        self.page.wait_for_function('chart_level===1 && channelChartFilter.coop')
        expect(self.page.locator('#level .listStep')).to_have_count(1)
        self.page.evaluate('selectionBack()')
        expect(self.page.locator('.blockSelectChannel')).not_to_have_class(re.compile(r'\bhide\b'))
        self.assertFalse(self.page.evaluate('PiuChannels.isLevelPicker()'))
        self.assertFalse(self.errors)

    def test_coop_channel_keeps_valid_charts_when_an_entry_is_missing(self):
        data=catalog()
        data['children'][0]['children'].append({'name':'CO-OP','channelId':'co-op','children':[track(1),track(2),track(3)]})
        self.context.route('**/piu-songs/songs.json',lambda route:route.fulfill(status=200,body=json.dumps(data),content_type='application/json'))
        ssc='''#TITLE:Team;\n#MUSIC:Test1.wav;\n#BPMS:0=120;\n#OFFSET:0;
          #NOTEDATA:;\n#STEPSTYPE:pump-double;\n#METER:18;\n#DESCRIPTION:Team;\n#DIFFICULTY:Edit;
          #NOTES:\nXY00000000\n0000000000\n;'''
        self.context.route('**/Test1.ssc',lambda route:route.fulfill(status=200,body=ssc,content_type='text/plain'))
        self.context.route('**/Test2.ssc',lambda route:route.fulfill(status=404,body='Not found'))
        for width,height in [(1280,800),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.load()
            self.page.evaluate('selectChannel(true)')
            card=self.page.locator('#stage [data-channel-id="co-op"]')
            card.focus()
            expect(card).to_have_class(re.compile(r'\bchannel-highlight\b'))
            card.click()
            self.page.wait_for_function("selsong?.meta.TITLE==='Team' && chart_level===0 && channelChartFilter?.coop")
            expect(self.page.locator('.blockSelectChannel')).to_have_class(re.compile(r'\bhide\b'))
            expect(self.page.locator('#online-song .listSong:not(.wheel-ghost)')).to_have_count(1)
            expect(self.page.locator('#level .circle-coop')).to_have_count(1)
            self.assertEqual(self.page.evaluate('channelSongCount(stageIndex)'),1)
        self.assertFalse(self.errors)

    def test_coop_failed_downloads_can_retry_without_false_empty_lock(self):
        self.load()
        self.page.evaluate("songsJson.children.find(stage=>stage.channelId==='co-op').children.push(songsJson.children[0].children[1])")
        def failed(route):
            route.fulfill(status=404,body='Not found')
        self.context.route('**/Test1.ssc',failed)
        self.page.evaluate("change_stage(songsJson.children.findIndex(stage=>stage.channelId==='co-op'))")
        expect(self.page.locator('.channel-empty strong')).to_have_text('CO-OP INDISPONÍVEL')
        self.assertEqual(self.page.evaluate('channelSongCount(stageIndex)'),1)
        self.context.unroute('**/Test1.ssc',failed)
        ssc='''#TITLE:Restored;\n#MUSIC:Test1.wav;\n#BPMS:0=120;\n#OFFSET:0;
          #NOTEDATA:;\n#STEPSTYPE:pump-double;\n#METER:18;\n#DESCRIPTION:Team;\n#DIFFICULTY:Edit;
          #NOTES:\nXY00000000\n0000000000\n;'''
        self.context.route('**/Test1.ssc',lambda route:route.fulfill(status=200,body=ssc,content_type='text/plain'))
        self.page.evaluate('change_stage(stageIndex)')
        self.page.wait_for_function("selsong?.meta.TITLE==='Restored' && chart_level===0")
        expect(self.page.locator('#level .circle-coop')).to_have_count(1)
        self.assertFalse(self.errors)

    def test_coop_discovers_charts_outside_the_channel_on_a_fresh_library(self):
        for index,notes in [(7,'XYZ0000000'),(8,'XYZ1000000')]:
            ssc=f'''#TITLE:Team {index};\n#MUSIC:Test{index}.wav;\n#BPMS:0=120;\n#OFFSET:0;
              #NOTEDATA:;\n#STEPSTYPE:pump-double;\n#METER:99;\n#DESCRIPTION:Team;\n#DIFFICULTY:Edit;
              #NOTES:\n{notes}\n0000000000\n;'''
            self.context.route(f'**/Test{index}.ssc',lambda route,request,body=ssc:route.fulfill(status=200,body=body,content_type='text/plain'))
        self.load()
        self.assertEqual(self.page.evaluate('songIndex'),0)
        self.page.evaluate('selectChannel(true)')
        self.page.wait_for_function("songsJson.children.find(stage=>stage.channelId==='co-op').children.length===2")
        card=self.page.locator('#stage [data-channel-id="co-op"]')
        expect(card).to_have_attribute('aria-disabled','false')
        card.focus();card.click()
        self.page.wait_for_function('channelChartFilter?.coop && chart_level===0 && selsong?.levels[0].COOP')
        expect(self.page.locator('#online-song .listSong:not(.wheel-ghost)')).to_have_count(2)
        for index,players in [(7,3),(8,4)]:
            self.page.evaluate("async index=>{const stage=songsJson.children[stageIndex];await changeOnlineSong(stage.children.findIndex(song=>song.name==='Test '+index));}",index)
            self.assertEqual(self.page.evaluate('selsong.levels[chart_level].COOP.count'),players)
            expect(self.page.locator('#level .circle-coop')).to_have_text(re.compile('×'+str(players)))
        self.assertFalse(self.errors)

    def test_native_routine_and_four_player_touch(self):
        header='#TITLE:Team;\n#MUSIC:Test0.wav;\n#BPMS:0=120;\n#OFFSET:0;\n#NOTEDATA:;\n'
        for style,rows,players in [('pump-routine','1000000000\n&\n0000010000\n&\n0000000001',[1,2,3]),
                                   ('pump-double','XYZ1000000',[1,2,3,4])]:
            ssc=header+f'#STEPSTYPE:{style};\n#METER:20;\n#DESCRIPTION:Team;\n#DIFFICULTY:Edit;\n#NOTES:\n{rows}\n;'
            self.open_frozen_stage('pump-double',True,{'sscContent':ssc})
            actual=self.page.evaluate("""()=>({players:config.coop.players,
              owners:engine.stage._playerStages[0]._steps.stepList.map(step=>step.player),
              pads:engine.stage._playerStages[0].keyListener.getPadIds().length})""")
            self.assertEqual(actual['players'],players)
            self.assertEqual(actual['owners'],players)
            self.assertEqual(actual['pads'],2)
        self.assertFalse(self.errors)

    def test_double_difficulty_excludes_coop_by_notes(self):
        self.server.difficulty_style='pump-double'
        self.server.meter=99
        ssc='''#TITLE:Team;\n#MUSIC:Test0.wav;\n#BPMS:0=120;\n#OFFSET:0;
          #NOTEDATA:;\n#STEPSTYPE:pump-double;\n#METER:99;\n#DESCRIPTION:Team;\n#DIFFICULTY:Edit;
          #NOTES:\nXY00000000\n0000000000\n;'''
        self.context.route('**/Test0.ssc',lambda route:route.fulfill(status=200,body=ssc,content_type='text/plain'))
        self.load()
        paths=self.page.evaluate("async ()=>[...await difficultyPaths(songsJson.children[3],{type:'pump-double',mode:'double',level:'27+'})]")
        self.assertEqual(paths,['Songs/Test1','Songs/Test2','Songs/Test3'])
        self.assertFalse(self.errors)

    def test_hold_tail_on_same_line_as_chart_terminator(self):
        ssc='''#TITLE:Inline terminator;\n#MUSIC:Test0.wav;\n#BPMS:0=120;\n#OFFSET:0;
          #NOTEDATA:;\n#STEPSTYPE:pump-double;\n#METER:12;\n#DESCRIPTION:Test;\n#DIFFICULTY:Edit;
          #NOTES:\n2000000000\n3000000000;'''
        self.open_frozen_stage('pump-double',False,{'sscContent':ssc})
        actual=self.page.evaluate("""()=>{
          const steps=engine.stage._playerStages[0]._steps,hold=steps.stepList[0];
          return {rows:engine.song.levels[0].NOTES[0].length,count:steps.stepList.length,
            complete:!!hold._holdExtensible,end:hold.endTimeStamp};
        }""")
        self.assertEqual(actual,{'rows':2,'count':1,'complete':True,'end':1})
        self.assertFalse(self.errors)

    def test_compact_fake_taps_and_holds_load_without_affecting_judgments(self):
        ssc='''#TITLE:Xsanity;\n#MUSIC:Test0.wav;\n#BPMS:0=120;\n#OFFSET:0;
          #NOTEDATA:;\n#STEPSTYPE:pump-double;\n#METER:25;\n#DESCRIPTION:Test;\n#DIFFICULTY:Edit;
          #NOTES:\n{208}{208}20000000\n0000000000\n{308}{308}30000000\n000{108}1{1|n|1|0}0000\n;'''
        self.open_frozen_stage('pump-double',False,{'sscContent':ssc})
        actual=self.page.evaluate("""()=>{
          const stage=engine.stage._playerStages[0],steps=stage._steps;
          const holds=steps.stepList.filter(step=>step instanceof StepHold);
          const judged=stage.stepQueue.stepQueue.flatMap(row=>row.stepList);
          return {width:engine.song.levels[0].NOTES[0].map(row=>row.length),holds:holds.length,
            complete:holds.every(hold=>hold._holdExtensible && Number.isFinite(hold.endTimeStamp)),
            judged:judged.length,fakeJudged:judged.some(step=>step instanceof StepHold?step.stepNote.fake:step.fake),
            ignored:steps.ignoredHoldEnds || 0};
        }""")
        self.assertEqual(actual['width'],[10,10,10,10])
        self.assertEqual(actual['holds'],3)
        self.assertTrue(actual['complete'])
        self.assertEqual(actual['judged'],2)
        self.assertFalse(actual['fakeJudged'])
        self.assertEqual(actual['ignored'],0)
        self.assertFalse(self.errors)

    def test_half_double_touch_six_panels_and_separate_preferences(self):
        self.open_frozen_stage('pump-halfdouble',True)
        for width,height in [(390,844),(844,390),(1280,800)]:
            self.page.set_viewport_size({'width':width,'height':height})
            actual=self.page.evaluate("""()=>{
              const input=engine.stage._playerStages[0].keyListener;
              input.updateResponsiveLayout();PiuGameplayLayout.apply(engine);input.updateResponsiveLayout();
              engine.scene.updateMatrixWorld(true);engine.camera.updateMatrixWorld(true);
              const tiles=input.getVisiblePads().flatMap(pad=>Object.entries(pad._tiles).filter(([,tile])=>tile.object.visible).map(([kind,tile])=>({pad,kind,tile})));
              tiles.forEach(({tile},id)=>{
                const [left,top,right,bottom]=tile.getScreenPositionInPixels();
                input.onTouchDown({changedTouches:[{identifier:id,clientX:(left+right)/2,clientY:(top+bottom)/2}]});
              });
              const pressed=input.getPressed().map(([kind,pad])=>pad+':'+kind).sort();
              const hidden=input.pads[0]._tiles.dl.isTouched(0,0);
              const bounds=tiles.map(({tile})=>tile.getScreenPositionInPixels());
              input.clearTouches();
              return {count:tiles.length,pressed,hidden,bounds};
            }""")
            self.assertEqual(actual['count'],6)
            self.assertEqual(actual['pressed'],['0:c','0:dr','0:ur','1:c','1:dl','1:ul'])
            self.assertFalse(actual['hidden'])
            for left,top,right,bottom in actual['bounds']:
                self.assertGreaterEqual(left,-1)
                self.assertGreaterEqual(top,-1)
                self.assertLessEqual(right,width+1)
                self.assertLessEqual(bottom,height+1)
        saved=self.page.evaluate("""()=>{
          const normal=PiuTouchLayout.defaults(),half=PiuTouchLayout.defaults();
          normal.portrait.opacity=.4;half.portrait.opacity=.7;
          PiuTouchLayout.save(normal);PiuTouchLayout.save(half,'pump-halfdouble');
          return [PiuTouchLayout.read().portrait.opacity,PiuTouchLayout.read('pump-halfdouble').portrait.opacity];
        }""")
        self.assertEqual(saved,[.4,.7])
        self.assertFalse(self.errors)

    def test_single_and_double_keep_full_receptor_geometry(self):
        for style,count in [('pump-single',1),('pump-double',2)]:
            self.open_frozen_stage(style,True)
            actual=self.page.evaluate("""()=>{
              const stage=engine.stage._playerStages[0];
              return {pads:stage.keyListener.pads.length,
                tiles:stage.keyListener.pads.map(pad=>Object.values(pad._tiles).filter(tile=>tile.object.visible).length),
                widths:Object.values(stage.padReceptors).map(receptor=>{
                  const geometry=receptor._receptor.geometry;geometry.computeBoundingBox();
                  return geometry.boundingBox.max.x-geometry.boundingBox.min.x;
                })};
            }""")
            self.assertEqual(actual['pads'],count)
            self.assertEqual(actual['tiles'],[5]*count)
            self.assertEqual(actual['widths'],[5]*count)
        self.assertFalse(self.errors)

    def test_gameplay_hud_side_column_and_right_controls(self):
        self.open_frozen_stage('pump-single',True,{'bga':'off','playback':1.2,'vanish':True,'fd':True,'hj':True,'randomNote':True})
        for width,height in [(1440,900),(390,844),(320,568),(844,390),(568,320)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.evaluate("""()=>{
              engine.onWindowResize();updateHudLayout();
              const input=engine.stage._playerStages[0].keyListener;
              input.updateResponsiveLayout();PiuGameplayLayout.apply(engine);input.updateResponsiveLayout();
            }""")
            actual=self.page.evaluate("""()=>{
              const rect=e=>{const b=e.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom}};
              const stage=engine.stage._playerStages[0];
              const receptors=Object.values(stage.padReceptors).map(r=>PiuGameplayLayout.bounds(r._receptor,engine));
              return {stage:rect(document.querySelector('.options-block-l')),
                modifiers:[...document.querySelectorAll('#game-modifiers>p:not([hidden])')].map(rect),
                control:rect(document.querySelector('#playControlMode')),pause:rect(document.querySelector('#game-pause-button')),
                field:{left:Math.min(...receptors.map(r=>r.left)),right:Math.max(...receptors.map(r=>r.right)),top:Math.min(...receptors.map(r=>r.top)),bottom:Math.max(...receptors.map(r=>r.bottom))},life:PiuGameplayLayout.bounds(stage._lifeBar.object,engine),
                pads:stage.keyListener.getVisiblePads().map(pad=>PiuGameplayLayout.bounds(pad.object,engine))};
            }""")
            self.assertEqual(len(actual['modifiers']),8)
            self.assertAlmostEqual(actual['control']['top'],actual['pause']['top'],delta=1)
            self.assertLess(actual['control']['right'],actual['pause']['left'])
            for icon in actual['modifiers']:
                if width>height and width<1024:
                    self.assertGreater(icon['left'],actual['stage']['right'])
                    self.assertGreaterEqual(icon['top'],actual['stage']['top'])
                else:
                    self.assertGreater(icon['top'],actual['stage']['bottom'])
                self.assertGreaterEqual(icon['left'],0)
                self.assertLessEqual(icon['right'],width)
                self.assertLessEqual(icon['bottom'],height)
                for other in [actual['field'],actual['life'],*actual['pads']]:
                    overlap=min(icon['right'],other['right'])-max(icon['left'],other['left'])>1 and min(icon['bottom'],other['bottom'])-max(icon['top'],other['top'])>1
                    self.assertFalse(overlap,(width,height,icon,other))
        self.assertFalse(self.errors)

    def test_touchpad_can_reach_screen_edges_in_each_style_and_orientation(self):
        for style in ['pump-single','pump-double','pump-halfdouble']:
            self.page.set_viewport_size({'width':844,'height':390})
            self.open_frozen_stage(style,True,{'bga':'dark','vanish':True,'fd':True,'hj':True,'randomNote':True,'playback':1.2})
            for width,height in [(844,390),(568,320),(390,844),(320,568)]:
                self.page.set_viewport_size({'width':width,'height':height})
                for offset in [-.45,.45]:
                    actual=self.page.evaluate("""({style,offset})=>{
                      engine.onWindowResize();updateHudLayout();
                      const prefs=PiuTouchLayout.defaults();prefs.landscape.left.x=-.45;prefs.landscape.right.x=.45;prefs.portrait.x=offset;
                      PiuTouchLayout.save(prefs,style);
                      const input=engine.stage._playerStages[0].keyListener;
                      input.configureResponsive(input.responsiveSize,PiuTouchLayout.read(style));
                      PiuGameplayLayout.apply(engine);input.updateResponsiveLayout();
                      return input.getVisiblePads().map(pad=>PiuGameplayLayout.bounds(pad.object,engine));
                    }""",{'style':style,'offset':offset})
                    left=min(pad['left'] for pad in actual);right=max(pad['right'] for pad in actual)
                    if width>height or offset<0:
                        self.assertAlmostEqual(left,0,delta=1,msg=(style,width,height,actual))
                    if width>height or offset>0:
                        self.assertAlmostEqual(right,width,delta=1,msg=(style,width,height,actual))
                    for pad in actual:
                        self.assertGreaterEqual(pad['top'],-1)
                        self.assertLessEqual(pad['bottom'],height+1)
        self.assertFalse(self.errors)

    def test_touchpad_can_reach_top_and_bottom_without_margins(self):
        for style in ['pump-single','pump-double','pump-halfdouble']:
            self.page.set_viewport_size({'width':844,'height':390})
            self.open_frozen_stage(style,True)
            for width,height in [(844,390),(568,320),(390,844),(320,568)]:
                self.page.set_viewport_size({'width':width,'height':height})
                for offset in [-1,1]:
                    pads=self.page.evaluate("""({style,offset})=>{
                      engine.onWindowResize();updateHudLayout();
                      const prefs=PiuTouchLayout.defaults();prefs.landscape.left.y=offset;prefs.landscape.right.y=offset;prefs.portrait.y=offset;
                      PiuTouchLayout.save(prefs,style);
                      const input=engine.stage._playerStages[0].keyListener;
                      input.configureResponsive(input.responsiveSize,PiuTouchLayout.read(style));
                      PiuGameplayLayout.apply(engine);input.updateResponsiveLayout();
                      return input.getVisiblePads().map(pad=>PiuGameplayLayout.bounds(pad.object,engine));
                    }""",{'style':style,'offset':offset})
                    for pad in pads:
                        self.assertAlmostEqual(pad['top'] if offset<0 else pad['bottom'],0 if offset<0 else height,delta=1,msg=(style,width,height,offset,pad))
                        self.assertGreaterEqual(pad['left'],-1)
                        self.assertLessEqual(pad['right'],width+1)
        self.assertFalse(self.errors)

    def test_touch_editor_saves_resets_and_cancels_per_mode(self):
        profiles=[('pump-single','SINGLE',65,.35),('pump-double','DOUBLE',50,.5),('pump-halfdouble','HALFDOUBLE',25,.75)]
        for style,label,transparency,opacity in profiles:
            self.open_frozen_stage(style,True)
            expect(self.page.locator('#te-title')).to_have_text('Ajustar touchpad · '+label)
            self.page.locator('#te-opacity').evaluate("(e,value)=>{e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}));}",transparency)
            self.page.locator('#te-save').click()
            self.assertAlmostEqual(self.page.evaluate('style=>PiuTouchLayout.read(style).landscape.opacity',style),opacity)
        self.load()
        configurations=self.page.evaluate("""()=>{
          const values=['pump-single','pump-double','pump-halfdouble'].map(style=>{
            selsong.levels[chart_level].STEPSTYPE=style;
            const settings=PiuGameSettings.read(),config=createSingleConfig(settings);
            return {style:settings.touchLayoutStyle,opacity:settings.touchLayout.landscape.opacity,preview:config.touchLayout.landscape.opacity};
          });
          selsong.levels[chart_level].STEPSTYPE='pump-double';
          const double=PiuGameSettings.read();
          selsong.levels[chart_level].STEPSTYPE='pump-halfdouble';
          PiuGameSettings.apply(double);
          return values;
        }""")
        self.assertEqual(configurations,[{'style':style,'opacity':opacity,'preview':opacity} for style,_,_,opacity in profiles])
        for style,label,_,_ in profiles:
            self.open_frozen_stage(style,True)
            expect(self.page.locator('#te-title')).to_have_text('Ajustar touchpad · '+label)
            self.assertEqual(self.page.locator('#te-opacity').input_value(),str(next(p[2] for p in profiles if p[0]==style)))
        self.page.locator('#te-cancel').click()
        self.open_frozen_stage('pump-double',True)
        self.page.locator('#te-reset').click()
        self.page.locator('#te-save').click()
        self.assertEqual(self.page.evaluate("['pump-single','pump-double','pump-halfdouble'].map(style=>PiuTouchLayout.read(style).landscape.opacity)"),[.35,.3,.75])
        self.open_frozen_stage('pump-single',True)
        self.page.locator('#te-opacity').evaluate("e=>{e.value=90;e.dispatchEvent(new Event('input',{bubbles:true}));}")
        self.page.locator('#te-cancel').click()
        self.assertAlmostEqual(self.page.evaluate("PiuTouchLayout.read('pump-single').landscape.opacity"),.35)
        self.assertFalse(self.errors)

    def test_fast_navigation_wrap_clones_and_resize(self):
        self.load()
        self.server.delay = .25
        for _ in range(29):
            self.page.keyboard.press('ArrowRight')
        self.page.wait_for_function('songIndex===5 && selsong?.meta.TITLE==="Test 5"')
        self.aligned()
        self.page.wait_for_function("actualMusic.src.endsWith('Test5.wav')")
        for _ in range(18):
            self.page.keyboard.press('ArrowLeft')
        self.page.wait_for_function('songIndex===11 && selsong?.meta.TITLE==="Test 11"')
        self.aligned()
        # The next clone represents the first real song; it must never become active.
        self.page.locator('#online-song .wheel-ghost').last.evaluate('element=>element.click()')
        self.page.wait_for_function('songIndex===2 && selsong?.meta.TITLE==="Test 2"')
        self.aligned()
        for width, height in [(390, 844), (844, 390), (1280, 800)]:
            self.page.set_viewport_size({'width': width, 'height': height})
            self.aligned()
        self.assertFalse(self.errors)

    def test_touch_scroll_and_late_chart_do_not_pull_selection_back(self):
        self.page.set_viewport_size({'width': 390, 'height': 844})
        self.load()
        self.server.delay = .4
        self.page.locator('#arrowSongRight').click()
        self.page.evaluate("""()=>{
          const wheel=document.querySelector('#online-song');
          wheel.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true}));
          const target=wheel.querySelectorAll('.listSong:not(.wheel-ghost)')[7];
          wheel.scrollTo({left:target.offsetLeft-(wheel.clientWidth-target.offsetWidth)/2,behavior:'instant'});
        }""")
        # Wait for the previous chart to finish while the finger still holds the wheel.
        self.page.wait_for_function('selsong?.meta.TITLE==="Test 1"')
        self.page.evaluate("window.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',bubbles:true}))")
        self.page.wait_for_function('songIndex===7 && selsong?.meta.TITLE==="Test 7"')
        self.aligned()
        self.page.wait_for_function("actualMusic.src.endsWith('Test7.wav')")
        self.assertFalse(self.errors)

    def test_full_mode_channel_list_excludes_basic_mode(self):
        data=catalog()
        data['children'][0]['children'].extend([
            {'name':'BASIC MODE','children':[]},
            {'name':' Basic Mode ','children':[track(0)]},
            {'name':'Basic','channelId':'basic-mode','children':[track(1)]}
        ])
        self.context.route('**/piu-songs/songs.json',lambda route:route.fulfill(
            status=200,body=json.dumps(data),content_type='application/json'))
        for width,height in [(1280,800),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.load()
            expect(self.page.locator('body')).to_have_attribute('data-play-mode','full')
            self.page.evaluate('selectChannel(true)')
            titles=self.page.locator('#stage .listSong').evaluate_all('nodes=>nodes.map(node=>node.title)')
            self.assertIn('Arcade Mix',titles)
            self.assertFalse(any(title.strip().lower() in ('basic mode','basic') for title in titles))
            expect(self.page.locator('#stage [data-channel-id="basic-mode"]')).to_have_count(0)
        self.assertFalse(self.errors)

    def test_series_zone_groups_channels_and_preserves_result_navigation(self):
        ids=['1st-to-zero','nx-to-nxa','fiesta-to-fiesta2','prime','prime2','xx','phoenix','phoenix2']
        labels=['1ST~ZERO','NX~NXA','FIESTA~FIESTA2','PRIME','PRIME 2','XX','PHOENIX','PHOENIX 2']
        data=catalog()
        data['children'][0]['children'].append({'name':'SERIES ZONE','channelId':'series-zone','children':[track(11)]})
        for i,(id,label) in enumerate(zip(ids,labels)):
            data['children'][0]['children'].append({'name':label,'channelId':id,'banner':'Songs/Test0/Title.PNG','children':[] if id=='xx' else [track(i+1)]})
        self.context.route('**/piu-songs/songs.json',lambda route:route.fulfill(status=200,body=json.dumps(data),content_type='application/json'))
        def choose_channel(id):
            for _ in range(20):
                if self.page.locator('#stage .channel-highlight').get_attribute('data-channel-id')==id:
                    break
                self.page.locator('#arrowChannelRight').click()
            if id=='prime':
                self.page.keyboard.press('Enter')
            else:
                self.page.locator(f'#stage [data-channel-id="{id}"]').click(force=id=='xx')
        def check_series_artwork():
            actual=self.page.locator('#stage .listSong').evaluate_all("""nodes=>nodes.map(node=>({
              count:node.querySelectorAll('img').length,path:new URL(node.querySelector('img').src).pathname}))""")
            expected=['Series_Zone_1st_to_ZERO.png','Series_Zone_NX_to_NXA.png','Series_Zone_Fiesta_to_fiesta2.png',
                      'Series_Zone_Prime.png','Series_Zone_Prime2.png','Series_Zone_XX.png','Series_Zone_Phoenix.png','Series_Zone_Phoenix2.png']
            self.assertEqual(actual,[{'count':1,'path':'/assets/img/phx2/channels/'+file} for file in expected])
            self.page.locator('#stage').evaluate("async node=>{await Promise.all([...node.querySelectorAll('img')].map(image=>image.decode()));}")
        for width,height in [(1280,800),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.load()
            self.page.evaluate('selectChannel(true)')
            for id in ids:
                expect(self.page.locator(f'#stage [data-channel-id="{id}"]')).to_have_count(0)
            choose_channel('series-zone')
            self.assertTrue(self.page.evaluate('PiuChannels.isSeriesPicker()'))
            expect(self.page.locator('.blockSelectChannel .card-title')).to_have_text('SERIES ZONE · 1ST~ZERO')
            self.assertEqual(self.page.locator('#stage .listSong').evaluate_all('nodes=>nodes.map(node=>node.dataset.channelId)'),ids)
            check_series_artwork()
            self.assertEqual(self.page.evaluate('channelSongCount(stageIndex)'),7)
            expect(self.page.locator('#stage [data-channel-id="xx"]')).to_have_attribute('aria-disabled','true')
            choose_channel('xx')
            self.assertTrue(self.page.evaluate('PiuChannels.isSeriesPicker()'))
            choose_channel('prime')
            self.page.wait_for_function("songsJson.children[stageIndex].channelId==='prime' && chart_level!==null")
            expect(self.page.locator('.blockSelectChannel')).to_have_class(re.compile(r'\bhide\b'))
            self.page.evaluate("""()=>{const config=createSingleConfig();sessionStorage.setItem('piu_single_result',JSON.stringify({
              ...config.record,config,score:900000,performance:{p:10,gr:0,go:0,b:0,m:0,maxCombo:10}}));} """)
            self.page.goto(self.origin+'/index.html')
            expect(self.page.locator('#performance')).to_be_visible()
            self.page.locator('#resultNext').click()
            expect(self.page.locator('#performance')).to_be_hidden()
            self.page.wait_for_function("songsJson.children[stageIndex].channelId==='prime' && chart_level!==null")
            self.page.locator('#desktop-channels-right').click()
            self.assertTrue(self.page.evaluate('PiuChannels.isSeriesPicker()'))
            expect(self.page.locator('#stage .channel-highlight')).to_have_attribute('data-channel-id','prime')
            check_series_artwork()
            self.page.locator('#desktop-channels-right').click()
            self.assertFalse(self.page.evaluate('PiuChannels.isSeriesPicker()'))
            expect(self.page.locator('#stage .channel-highlight')).to_have_attribute('data-channel-id','series-zone')
            for id in ids:
                expect(self.page.locator(f'#stage [data-channel-id="{id}"]')).to_have_count(0)
        self.assertFalse(self.errors)

    def test_main_channels_disable_back_buttons_and_shortcuts(self):
        for width,height in [(1280,800),(390,844)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.load()
            self.page.evaluate('selectChannel(true)')
            for id in ['desktop-return','desktop-channels-right','btnAllChannels']:
                button=self.page.locator('#'+id)
                expect(button).to_be_disabled()
                expect(button).to_have_attribute('aria-disabled','true')
                self.assertIn('grayscale(1)',button.evaluate('node=>getComputedStyle(node).filter'))
                button.evaluate("node=>node.dispatchEvent(new MouseEvent('click',{bubbles:true}))")
            for key in ['q','e','Escape']:
                self.page.keyboard.press(key)
            self.page.evaluate('selectionBack()')
            self.assertTrue(self.page.evaluate('PiuChannels.isRootPicker()'))
            expect(self.page.locator('.blockSelectSong')).to_have_class(re.compile(r'\bhide\b'))
            # Navigation and confirmation still enter a channel normally.
            card=self.page.locator('#stage [data-idx="0"]')
            card.focus();self.page.keyboard.press('Enter')
            expect(self.page.locator('.blockSelectChannel')).to_have_class(re.compile(r'\bhide\b'))
            expect(self.page.locator('#desktop-channels-right')).to_be_enabled()
            self.page.locator('#desktop-channels-right').click()
            expect(self.page.locator('#desktop-channels-right')).to_be_disabled()
        self.assertFalse(self.errors)

    def test_empty_channels_block_mouse_keyboard_and_direct_entry(self):
        self.load()
        self.page.evaluate('selectChannel(true)')
        for width, height in [(1280, 800), (390, 844)]:
            self.page.set_viewport_size({'width': width, 'height': height})
            for index in ['1', '2', '3', 'favorites']:
                card = self.page.locator(f'#stage [data-idx="{index}"]')
                # Browse into view before focusing: offscreen wheel cards are hidden.
                for _ in range(20):
                    if self.page.locator('#stage .channel-highlight').get_attribute('data-idx')==index:break
                    self.page.locator('#arrowChannelRight').click()
                # A disabled channel remains focusable to explain why it cannot open.
                card.evaluate('element=>element.focus({preventScroll:true})')
                expect(card).to_have_attribute('aria-disabled', 'true')
                expect(card.locator('.channel-lock')).to_be_visible()
                card.scroll_into_view_if_needed()
                card.click(force=True)  # Simulate a pointer click despite aria-disabled.
                self.page.keyboard.press('Enter')
                self.page.keyboard.press('s')
                expect(self.page.locator('.blockSelectChannel')).not_to_have_class(re.compile(r'\bhide\b'))
                self.assertEqual(self.page.evaluate('stageIndex'), 0)
        self.page.evaluate('change_stage(1);change_stage(3);openFavoritesChannel()')
        self.assertEqual(self.page.evaluate('stageIndex'), 0)
        self.assertIsNone(self.page.evaluate('currentChannel'))
        self.assertFalse(self.errors)

    def test_long_press_favorites_on_real_and_edge_cards_with_mouse_and_touch(self):
        for width,height,pointer in [(1280,800,'mouse'),(390,844,'touch')]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.load();self.aligned()
            cdp=self.context.new_cdp_session(self.page) if pointer=='touch' else None
            if cdp:
                cdp.send('Emulation.setTouchEmulationEnabled',{'enabled':True,'maxTouchPoints':1})
            def hold(card,favorited):
                key=card.get_attribute('data-song-key');box=card.bounding_box()
                x=(max(0,box['x'])+min(width,box['x']+box['width']))/2
                y=box['y']+box['height']/2
                if cdp:
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
                else:
                    self.page.mouse.move(x,y);self.page.mouse.down()
                try:
                    self.page.wait_for_function('({key,favorited})=>getFavorites().some(song=>song.key===key)===favorited',arg={'key':key,'favorited':favorited})
                finally:
                    if cdp:
                        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                    else:
                        self.page.mouse.up()
                expect(self.page.locator('#confirmPlayModal')).not_to_have_class(re.compile(r'\bshow\b'))
            card=self.page.locator('#online-song .listSong.active:not(.wheel-ghost)')
            hold(card,True);hold(card,False)
            index=self.page.locator('#online-song .wheel-ghost').evaluate_all("nodes=>nodes.findIndex(node=>{const r=node.getBoundingClientRect();return r.right>20 && r.left<innerWidth-20 && r.width>0;})")
            self.assertGreaterEqual(index,0)
            edge=self.page.locator('#online-song .wheel-ghost').nth(index)
            hold(edge,True);hold(edge,False)
            self.page.evaluate(r"""()=>{
              const stage=songsJson.children[stageIndex];
              stage.children.forEach(song=>song.children=song.children.filter(file=>!file.name.match(/\.(png|jpe?g|webp)$/i)));
              renderChannelSongs(stage,0);
            }""")
            self.aligned()
            card=self.page.locator('#online-song .listSong.active:not(.wheel-ghost)')
            self.assertEqual(card.locator('img').count(),0)
            hold(card,True);hold(card,False)
            self.assertEqual(self.page.evaluate('getFavorites().length'),0)
            if cdp:
                cdp.detach()
        self.assertFalse(self.errors)

    def test_favorites_unlock_and_lock_after_last_removal(self):
        self.load()
        self.page.evaluate("toggleFavorite({key:PiuLibrary.songKey(songsJson.children[0].children[0]),name:'Test 0',stageIndex:0,songIndex:0})")
        self.page.evaluate('selectChannel(true)')
        self.page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
        card = self.page.locator('#stage [data-idx="favorites"]')
        card.evaluate('element=>element.focus({preventScroll:true})')
        expect(card).to_have_attribute('aria-disabled', 'false')
        card.click()
        self.page.wait_for_function('currentChannel==="favorites" && selsong?.levels.length')
        self.page.evaluate("toggleFavorite({key:PiuLibrary.songKey(songsJson.children[0].children[0]),name:'Test 0',stageIndex:0,songIndex:0})")
        expect(card).to_have_attribute('aria-disabled', 'true')
        expect(self.page.locator('.blockSelectChannel')).not_to_have_class(re.compile(r'\bhide\b'))
        self.assertFalse(self.errors)

    def test_library_with_no_songs_stays_in_locked_channels(self):
        self.server.empty = True
        self.load()
        expect(self.page.locator('.blockSelectChannel')).not_to_have_class(re.compile(r'\bhide\b'))
        self.assertEqual(self.page.locator('#stage [aria-disabled="true"]').count(), 6)
        self.page.keyboard.press('Enter')
        self.page.keyboard.press('Escape')
        self.assertIsNone(self.page.evaluate('songIndex'))
        expect(self.page.locator('.blockSelectChannel')).not_to_have_class(re.compile(r'\bhide\b'))
        self.assertFalse(self.errors)

    def test_difficulty_result_returns_to_same_song_filter_and_chart(self):
        for style, meter in [('pump-single',8),('pump-double',28),('pump-halfdouble',8)]:
            with self.subTest(style=style, meter=meter):
                self.server.difficulty_style=style
                self.server.meter=meter
                self.server.delay=0
                self.page.set_viewport_size({'width':1280 if style=='pump-single' else 390,'height':800 if style=='pump-single' else 844})
                self.load()
                level='27+' if meter>=27 else meter
                self.page.evaluate('change_stage(3)')
                self.page.evaluate('level=>selectChannelLevel(level)',level)
                self.page.evaluate('changeOnlineSong(2,1)')
                saved=self.page.evaluate("""()=>{
                  const config=createSingleConfig();
                  sessionStorage.setItem('piu_single_result',JSON.stringify({
                    ...config.record,config,score:900000,previousBest:null,
                    performance:{p:10,gr:0,go:0,b:0,m:0,maxCombo:10}
                  }));
                  return config.selection;
                }""")
                self.assertEqual(saved['chart'],1)
                self.assertEqual(saved['difficultyLevel'],level)
                # Gameplay returns to index without the original library query string.
                self.server.delay=.25
                self.page.goto(self.origin+'/index.html')
                expect(self.page.locator('#performance')).to_be_visible()
                self.page.locator('#resultNext').click()
                expect(self.page.locator('#performance')).to_be_hidden()
                expect(self.page.locator('.blockSelectChannel')).to_have_class(re.compile(r'\bhide\b'))
                expect(self.page.locator('.blockSelectSong')).not_to_have_class(re.compile(r'\bhide\b'))
                restored=self.page.evaluate('({songKey:PiuLibrary.songKey(song),chart:chart_level,level:channelChartFilter.level,type:channelChartFilter.type,title:selsong.meta.TITLE})')
                self.assertEqual(restored,{'songKey':saved['songKey'],'chart':1,'level':level,'type':style,'title':'Test 2'})
                self.aligned()
        self.assertFalse(self.errors)

    def test_empty_difficulty_levels_are_locked_for_all_styles(self):
        for style,meter in [('pump-single',8),('pump-double',28),('pump-halfdouble',8)]:
            with self.subTest(style=style):
                self.server.difficulty_style=style
                self.server.meter=meter
                self.page.set_viewport_size({'width':1280 if style=='pump-single' else 390,'height':800 if style=='pump-single' else 844})
                self.load()
                self.page.evaluate('change_stage(3)')
                empty=self.page.locator('#stage [data-level="1"]')
                expect(empty).to_have_attribute('data-availability','empty')
                empty.evaluate('e=>e.focus({preventScroll:true})')
                empty.scroll_into_view_if_needed()
                expect(empty.locator('.channel-lock')).to_be_visible()
                expect(empty).to_have_attribute('aria-disabled','true')
                empty.click(force=True)
                self.page.keyboard.press('Enter')
                self.page.keyboard.press('s')
                self.page.evaluate('selectChannelLevel(1)')
                self.assertTrue(self.page.evaluate('PiuChannels.isLevelPicker()'))
                expect(self.page.locator('.blockSelectSong')).to_have_class(re.compile(r'\bhide\b'))
                level='27+' if meter>=27 else '8'
                ready=self.page.locator(f'#stage [data-level="{level}"]')
                expect(ready).to_have_attribute('data-availability','ready')
                self.page.evaluate('delta=>PiuChannels.move(delta)',26 if level=='27+' else 7)
                ready.scroll_into_view_if_needed()
                expect(ready).to_have_attribute('aria-disabled','false')
                ready.click()
                self.page.wait_for_function('selsong?.levels.length && songIndex!==null')
                expect(self.page.locator('.blockSelectChannel')).to_have_class(re.compile(r'\bhide\b'))
                self.assertEqual(self.page.locator('#online-song .listSong:not(.wheel-ghost)').count(),4)
                self.assertFalse(self.errors)

    def test_difficulty_query_failure_stays_locked_and_can_retry(self):
        self.server.difficulty_style='pump-single'
        self.server.index_error=503
        self.load()
        self.page.evaluate('change_stage(3)')
        card=self.page.locator('#stage [data-level="8"]')
        expect(card).to_have_attribute('data-availability','error')
        expect(card).to_have_attribute('aria-disabled','true')
        self.page.evaluate('PiuChannels.move(7)')
        card.scroll_into_view_if_needed()
        self.server.index_error=0
        card.click(force=True)
        expect(card).to_have_attribute('data-availability','ready')
        self.assertTrue(self.page.evaluate('PiuChannels.isLevelPicker()'))
        card.click()
        self.page.wait_for_function('selsong?.levels.length && songIndex!==null')
        self.assertFalse(self.errors)

    def test_late_difficulty_query_cannot_enter_after_back(self):
        self.server.difficulty_style='pump-single'
        self.server.index_delay=.3
        self.load()
        self.page.evaluate('change_stage(3)')
        with self.page.expect_event('requestfinished',predicate=lambda request: '/single/8.json' in request.url):
            self.page.evaluate('selectChannelLevel(8);selectChannel(true)')
        self.assertFalse(self.page.evaluate('PiuChannels.isLevelPicker()'))
        expect(self.page.locator('.blockSelectChannel')).not_to_have_class(re.compile(r'\bhide\b'))
        expect(self.page.locator('.blockSelectSong')).to_have_class(re.compile(r'\bhide\b'))
        self.assertFalse(self.errors)


if __name__ == '__main__':
    unittest.main(verbosity=2)
