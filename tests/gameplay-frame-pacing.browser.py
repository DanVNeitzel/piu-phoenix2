"""Run with: python tests/gameplay-frame-pacing.browser.py."""
import importlib.util
import sys
import unittest
from pathlib import Path
from playwright.sync_api import expect

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('selection', Path(__file__).with_name('selection.browser.py'))
selection = importlib.util.module_from_spec(spec)
spec.loader.exec_module(selection)


class GameplayPacing(selection.SelectionBrowserTests):
    def test_visual_timeline_freezes_and_resyncs_after_pause(self):
        self.load()
        self.page.evaluate("""()=>{
          const config=createSingleConfig();config.autoplay=true;
          sessionStorage.setItem('piu_single_config',JSON.stringify(config));
        }""")
        self.page.goto(self.origin+'/localStage.html')
        self.page.wait_for_function("typeof engine!=='undefined'&&engine?.song?.source",timeout=20000)
        if self.page.locator('#start-game').count():
            self.page.locator('#start-game').click()
        self.page.wait_for_function('engine.song.readyToStart&&engine.song.getCurrentAudioTime(config.chartLevel)>0',timeout=15000)
        self.page.evaluate("""()=>{
          window.visualSamples=[];
          const original=engine.onFrame;
          engine.onFrame=time=>{
            const manager=engine.stage._playerStages[0].beatManager;
            visualSamples.push({time:manager.visualClock.lastFrameTime,
              visual:manager.visualClock.time,audio:manager._currentAudioTime});
            original?.(time);
          };
        }""")
        self.page.wait_for_function('visualSamples.length>75')
        self.assertTrue(self.page.evaluate("visualSamples.every(sample=>Number.isFinite(sample.visual)&&Math.abs(sample.visual-sample.audio)<.05)"))
        self.page.locator('#game-pause-button').click()
        self.page.wait_for_function("engine.paused&&engine.song.context.state==='suspended'")
        before=self.page.evaluate('({audio:engine.song.context.currentTime,visual:engine.stage._playerStages[0].beatManager.visualClock.time,frames:visualSamples.length})')
        self.page.wait_for_timeout(300)
        self.assertEqual(self.page.evaluate('({audio:engine.song.context.currentTime,visual:engine.stage._playerStages[0].beatManager.visualClock.time,frames:visualSamples.length})'),before)
        self.page.locator('#game-resume').click()
        expect(self.page.locator('#game-pause')).not_to_be_visible()
        self.page.wait_for_function('(frames)=>visualSamples.length>frames+10',arg=before['frames'])
        self.assertTrue(self.page.evaluate('(index)=>Math.abs(visualSamples[index].visual-visualSamples[index].audio)<.001',before['frames']))
        self.assertFalse(self.errors)


for name in dir(selection.SelectionBrowserTests):
    if name.startswith('test_'):
        setattr(GameplayPacing,name,None)

if __name__ == '__main__':
    unittest.main()
