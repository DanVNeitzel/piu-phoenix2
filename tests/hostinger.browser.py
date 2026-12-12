"""Real PHP/AES-GCM distribution, HTTP ranges and Brave offline integration.

The local song fixture has its own HTTP origin; music is not part of the package.
"""
import base64
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
import time
import unittest
import urllib.request
import uuid
import wave
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('song_fixture', ROOT / 'tests/selection.browser.py')
fixture = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fixture)


class Songs(fixture.Handler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        super().end_headers()


def port():
    with socket.socket() as server:
        server.bind(('127.0.0.1', 0))
        return server.getsockname()[1]


class Hostinger(unittest.TestCase):
    @classmethod
    def start_php(cls, public, router, extra_env=None):
        address = 'http://127.0.0.1:' + str(port())
        log = open(cls.out / ('php-' + str(len(cls.processes)) + '.log'), 'wb')
        process = subprocess.Popen([shutil.which('php'), '-d', 'display_errors=0', '-d', 'memory_limit=256M',
            '-S', address.removeprefix('http://'), '-t', str(public), str(router)],
            stdout=log, stderr=log, env={**os.environ, **(extra_env or {})})
        cls.processes.append((process, log))
        for _ in range(100):
            try:
                urllib.request.urlopen(address, timeout=.2).close()
                break
            except urllib.error.HTTPError as response:
                response.close()
                break  # Fail-closed fixtures intentionally return 503.
            except (OSError, urllib.error.URLError):
                time.sleep(.05)
        else:
            raise RuntimeError('PHP server did not start')
        return address

    @classmethod
    def setUpClass(cls):
        if not shutil.which('php'):
            raise unittest.SkipTest('PHP 8.2+ with OpenSSL is required')
        cls.processes = []
        cls.songs = ThreadingHTTPServer(('127.0.0.1', 0), partial(Songs, directory=str(ROOT)))
        for key, value in dict(empty=False, delay=0, charts=[], difficulty_style=None, meter=29,
                mode_charts=False, phoenix_pack=None, index_requests=[], index_delay=0, index_error=0).items():
            setattr(cls.songs, key, value)
        data = io.BytesIO()
        with wave.open(data, 'wb') as audio:
            audio.setnchannels(1);audio.setsampwidth(2);audio.setframerate(8000)
            audio.writeframes(b'\0\0' * 8000 * 20)
        cls.songs.audio = data.getvalue()
        Thread(target=cls.songs.serve_forever, daemon=True).start()
        cls.out = ROOT / 'output' / ('hostinger-test-' + uuid.uuid4().hex[:10])
        subprocess.run(['node', 'scripts/build-hostinger.cjs', '--out', str(cls.out)], cwd=ROOT,
            env={**os.environ, 'PIU_LIBRARY_URL': f'http://127.0.0.1:{cls.songs.server_port}/piu-songs/'}, check=True)
        cls.origin = cls.start_php(cls.out / 'public_html', cls.out / 'router.php')
        cls.playwright = sync_playwright().start()
        brave = os.environ.get('PIU_BROWSER_EXECUTABLE', 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe')
        cls.browser = cls.playwright.chromium.launch(executable_path=brave, headless=False,
            args=['--autoplay-policy=no-user-gesture-required'])

    @classmethod
    def tearDownClass(cls):
        cls.browser.close();cls.playwright.stop()
        for process, log in cls.processes:
            process.terminate();process.wait(timeout=10);log.close()
        cls.songs.shutdown();cls.songs.server_close()

    def setUp(self):
        self.context = self.browser.new_context(viewport={'width': 1280, 'height': 800})
        self.page = self.context.new_page();self.page.set_default_timeout(30000)
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))

    def tearDown(self):
        self.context.close()

    def load(self):
        self.page.goto(self.origin + '/index.html')
        self.page.wait_for_function("typeof songsJson!=='undefined'&&songsJson?.children.length&&chart_level!==null")
        self.page.evaluate("PiuOpening.close();if(!PiuProfiles.hasProgression())PiuProfiles.create('Teste PHP',PiuProfiles.avatars[0]);loginContinue(false);PiuModes.startForProfile();selectionReady")

    def get(self, path, **options):
        return self.context.request.get(self.origin + path, **options)

    def test_public_root_and_source_allowlist(self):
        self.assertEqual({p.name for p in (self.out / 'public_html').iterdir()}, {'index.php', '.htaccess'})
        for path in ['/key.bin', '/index.piu', '/piu-private/key.bin', '/.git/config', '/.env',
                '/AGENTS.md', '/scripts/build-hostinger.cjs', '/package-lock.json',
                '/piured-engine/js/Resources/Textures/PNGTexture.js', '/assets/build/gameplay-engine.js.map',
                '/%2e%2e/piu-private/key.bin', '/assets/%2e%2e/%2e%2e/key.bin']:
            self.assertIn(self.get(path).status, [400, 404], path)
        body = self.get('/assets/build/gameplay-engine.js').body()
        self.assertIn(b'GNU', body)
        self.assertNotIn(b'/* Source:', body)
        self.assertNotIn(b'sourceMappingURL=', body)
        key = (self.out / 'piu-private/key.bin').read_bytes()
        self.assertNotIn(key, body);self.assertNotIn(base64.b64encode(key), body)
        self.assertEqual(self.get('/licenses/piured-engine.txt').status, 200)
        self.assertEqual(self.context.request.post(self.origin + '/index.html', data='{}').status, 405)

    def test_http_ranges_etags_and_transformed_hashes(self):
        manifest = self.get('/offline-manifest.json').json()
        for path in ['index.html', 'localStage.html', 'assets/build/selection-ui.js', 'assets/js/chart-worker.js',
                'piured-engine/shaders/receptor.frag', 'favicon.png']:
            row = next(row for row in manifest['shell'] if row['url'].split('?')[0] == path)
            body = self.get('/' + row['url']).body()
            self.assertEqual(hashlib.sha256(body).hexdigest(), row['hash'], path)
            self.assertEqual(len(body), row['bytes'], path)
        path = '/assets/videos/bga-phoenix2.mp4'
        original = (ROOT / path.lstrip('/')).read_bytes()
        for value, start, end in [('bytes=0-15', 0, 15), ('bytes=262130-262170', 262130, 262170),
                ('bytes=-16', len(original)-16, len(original)-1), ('bytes=0001-0003', 1, 3)]:
            response = self.get(path, headers={'Range': value})
            self.assertEqual(response.status, 206)
            self.assertEqual(response.body(), original[start:end+1])
            self.assertEqual(response.headers['content-range'], f'bytes {start}-{end}/{len(original)}')
        for value in ['bytes=999999999999999999999-', 'bytes=-0', 'bytes=20-10', 'bytes=0-1,3-4']:
            self.assertEqual(self.get(path, headers={'Range': value}).status, 416)
        response = self.get('/favicon.png')
        self.assertEqual(self.get('/favicon.png', headers={'If-None-Match': response.headers['etag']}).status, 304)
        self.assertEqual(self.context.request.head(self.origin + path).headers['content-length'], str(len(original)))
        self.assertEqual(self.get('/sw.js').headers['service-worker-allowed'], '/')

    def test_integrity_failure_does_not_expose_private_paths(self):
        # Find the favicon's object through its keyed filename, without exposing the key in logs.
        import hmac
        key = (self.out / 'piu-private/key.bin').read_bytes()
        name = hmac.new(key, b'favicon.png', hashlib.sha256).hexdigest() + '.piu'
        target = self.out / 'piu-private/objects' / name
        packet = target.read_bytes()
        try:
            corrupt = bytearray(packet);corrupt[12] ^= 1;target.write_bytes(corrupt)
            response = self.get('/favicon.png?integrity-test=1')
            self.assertEqual(response.status, 503)
            self.assertNotIn(str(self.out), response.text())
            self.assertNotIn('Authentication failed', response.text())
        finally:
            target.write_bytes(packet)
        self.assertEqual(self.get('/favicon.png').body(), (ROOT / 'favicon.png').read_bytes())

    def test_wrong_key_or_index_tag_fails_without_plaintext(self):
        for name in ['key.bin', 'index.piu']:
            target = self.out / 'piu-private' / name
            packet = target.read_bytes()
            try:
                corrupt = bytearray(packet);corrupt[12] ^= 1;target.write_bytes(corrupt)
                response = self.get('/index.html?integrity-test=' + name)
                self.assertEqual(response.status, 503, name)
                self.assertNotIn('PIUWEB', response.text())
                self.assertNotIn(str(self.out), response.text())
            finally:
                target.write_bytes(packet)

    def test_subdirectory_urls_worker_and_offline_scope(self):
        web = self.out / 'mount-test'
        mounted = web / 'game'
        mounted.mkdir(parents=True)
        for file in ['index.php', '.htaccess']:
            shutil.copyfile(ROOT / 'deploy/hostinger/public' / file, mounted / file)
        router = self.out / 'mount-router.php'
        router.write_text("<?php require __DIR__ . '/mount-test/game/index.php';\n", encoding='utf-8')
        address = self.start_php(web, router, {'PIU_PRIVATE_DIR': str(self.out / 'piu-private')})
        self.page.goto(address + '/game/index.html')
        self.page.wait_for_function("typeof selsong!=='undefined'&&chart_level!==null")
        self.assertEqual(self.context.request.get(address + '/index.html').status, 404)
        self.assertEqual(self.context.request.get(address + '/game/sw.js').headers['service-worker-allowed'], '/game/')
        self.page.evaluate('PiuOffline.prepare()')
        self.page.wait_for_function('!!navigator.serviceWorker.controller', timeout=180000)
        scope = self.page.evaluate('navigator.serviceWorker.getRegistration().then(r=>new URL(r.scope).pathname)')
        self.assertEqual(scope, '/game/')
        self.context.set_offline(True);self.page.reload()
        self.page.wait_for_function('PiuOffline.isReady()')
        self.assertFalse(self.errors)

    def test_misplaced_private_folder_fails_closed(self):
        folder = self.out / 'public_html' / 'incorrect-private'
        folder.mkdir(exist_ok=True)
        shutil.copyfile(ROOT / 'deploy/hostinger/server.php', folder / 'server.php')
        try:
            address = self.start_php(self.out / 'public_html', self.out / 'router.php', {'PIU_PRIVATE_DIR': str(folder)})
            response = self.context.request.get(address)
            self.assertEqual(response.status, 503)
            self.assertNotIn(str(folder), response.text())
        finally:
            # Only test-created files are removed; never touch an existing deployment.
            (folder / 'server.php').unlink();folder.rmdir()

    def test_selection_worker_offline_download_and_gameplay_in_brave(self):
        self.load()
        self.page.evaluate('change_stage(0,1)')
        self.page.wait_for_function('songIndex===1&&chart_level!==null')
        metadata = self.page.evaluate("PiuChartMetadata.load(libraryUrl(sscpath),chartCache.get(libraryUrl(sscpath))).then(data=>({levels:data.levels.length,set:data.levels[0].SPECIALNOTES instanceof Set}))")
        self.assertTrue(metadata['set']);self.assertGreater(metadata['levels'], 0)
        self.page.evaluate('PiuOffline.prepare()')
        self.page.wait_for_function('PiuOffline.isReady()&&!!navigator.serviceWorker.controller', timeout=180000)
        self.page.evaluate('PiuOffline.download(songsJson.children[0].children.slice(0,2),resources)')
        self.assertEqual(self.page.evaluate('PiuOffline.list().length'), 2)
        requests = []
        self.context.on('request', lambda request: requests.append((request.url, bool(request.service_worker))))
        self.context.set_offline(True);self.page.reload()
        self.page.wait_for_function('chart_level!==null')
        self.page.evaluate("PiuOpening.close();loginContinue(false);PiuModes.startForProfile();selectionReady")
        self.page.evaluate("()=>{const cfg=createSingleConfig();cfg.autoplay=true;cfg.bga='dark';sessionStorage.setItem('piu_single_config',JSON.stringify(cfg));}")
        self.page.goto(self.origin + '/localStage.html')
        self.page.wait_for_function("typeof engine!=='undefined'&&engine?.song?.readyToStart&&engine?.stage?._playerStages[0]", timeout=60000)
        self.page.wait_for_function('engine.song.getCurrentAudioTime(config.chartLevel)>2', timeout=15000)
        self.assertTrue(self.page.evaluate("engine.stage._playerStages[0].padReceptors['0']._receptor.material.uniforms.textureReceptor.value.image?.complete"))
        self.page.screenshot(path=str(self.out / 'brave-offline-gameplay.png'))
        self.assertFalse([url for url, worker in requests if worker])
        self.assertFalse(self.errors)


if __name__ == '__main__':
    unittest.main(verbosity=2)
