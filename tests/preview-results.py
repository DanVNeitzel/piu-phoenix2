"""Serve the isolated results review: python tests/preview-results.py [--port 8770]."""
import argparse
import importlib.util
import io
import sys
import wave
from functools import partial
from pathlib import Path
from urllib.parse import urlparse

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('selection_fixture', ROOT / 'tests/selection.browser.py')
fixture = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fixture)


class PreviewHandler(fixture.Handler):
    def do_GET(self):
        if urlparse(self.path).path == '/__results_preview':
            return self.send((ROOT / 'tests/fixtures/results-preview.html').read_text(encoding='utf-8'), 'text/html; charset=utf-8')
        super().do_GET()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8770)
    args = parser.parse_args()
    server = fixture.SelectionHTTPServer(('127.0.0.1', args.port), partial(PreviewHandler, directory=str(ROOT)))
    audio = io.BytesIO()
    with wave.open(audio, 'wb') as sound:
        sound.setnchannels(1)
        sound.setsampwidth(2)
        sound.setframerate(8000)
        sound.writeframes(b'\0\0' * 8000 * 20)
    server.audio = audio.getvalue()
    server.empty = False
    server.delay = 0
    server.charts = []
    server.phoenix_pack = None
    server.difficulty_style = None
    server.meter = 10
    server.mode_charts = False
    server.index_requests = []
    server.index_delay = 0
    server.index_error = 0
    print(f'Preview: http://127.0.0.1:{args.port}/__results_preview', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
