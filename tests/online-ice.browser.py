"""Optional real TURN test. Install node-turn under output/turn-test, then run this file."""
import importlib.util
import socket
import subprocess
import sys
import unittest
from pathlib import Path

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec)
spec.loader.exec_module(selection)


class TurnBrowser(selection.SelectionBrowserTests):
    @unittest.skipUnless((selection.ROOT/'output/turn-test/node_modules/node-turn').exists(), 'Optional local TURN dependency is not installed')
    def test_temporary_credentials_connect_two_browsers_using_only_relay(self):
        self.load()
        with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as udp:
            udp.bind(('127.0.0.1',0));port=udp.getsockname()[1]
        service=subprocess.Popen(['node','tests/fixtures/local-turn.cjs',self.origin,str(port)],cwd=selection.ROOT,
            stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        try:
            endpoint=service.stdout.readline().strip()
            self.assertRegex(endpoint,r'^http://127\.0\.0\.1:\d+/ice$')
            with self.browser.new_context() as remote_context:
                remote_context.route('https://**/*',lambda route:route.abort())
                page=remote_context.new_page();page.on('pageerror',lambda error:self.errors.append(str(error)))
                page.goto(self.origin+'/index.html?library=local')
                setup="""({endpoint,name})=>{
                  window.PIU_WEBRTC_ICE_SERVERS=undefined;
                  window.PIU_WEBRTC_ICE_CONFIG_URL=endpoint;
                  window.PIU_WEBRTC_ICE_TRANSPORT_POLICY='relay';
                  PiuPeer.create('single:10',{name,avatar:'assets/img/avatar/default.webp'},
                    [{key:'song|0',songKey:'song',chart:0,type:'pump-single',meter:10}]);
                }"""
                self.page.evaluate(setup,{'endpoint':endpoint,'name':'Relay host'})
                page.evaluate(setup,{'endpoint':endpoint,'name':'Relay guest'})
                offer=self.page.evaluate('PiuPeer.current().createOffer()')
                answer=page.evaluate('code=>PiuPeer.current().createAnswer(code)',offer)
                self.page.evaluate('code=>PiuPeer.current().acceptAnswer(code)',answer)
                self.page.wait_for_function("PiuPeer.current().match?.status==='matched'",timeout=20000)
                page.wait_for_function("PiuPeer.current().state?.status==='matched'",timeout=20000)
                for active in [self.page,page]:
                    active.wait_for_function("PiuPeer.current().diagnostics().route==='relay'")
                    diagnostics=active.evaluate('PiuPeer.current().diagnostics()')
                    self.assertTrue(diagnostics['relayCandidate'])
                    self.assertEqual(diagnostics['transportPolicy'],'relay')
                    self.assertEqual(diagnostics['configurationSource'],'service')
                self.page.evaluate("PiuPeer.current().request('confirm')")
                page.evaluate("PiuPeer.current().request('confirm')")
                self.page.wait_for_function("PiuPeer.current().match.status==='preparing'")
                self.page.evaluate("PiuPeer.current().disconnect('Local relay test completed')")
                page.wait_for_function('PiuPeer.current().closed')
            self.assertFalse(self.errors)
        finally:
            service.terminate()
            try:service.wait(timeout=5)
            except subprocess.TimeoutExpired:service.kill();service.wait(timeout=5)
            service.stdout.close();service.stderr.close()


for name in dir(selection.SelectionBrowserTests):
    if name.startswith('test_'):setattr(TurnBrowser,name,None)

if __name__=='__main__':unittest.main()
