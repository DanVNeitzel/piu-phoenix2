"""Run with: python tests/next-stage.browser.py."""
import importlib.util
import sys
import re
import unittest
from datetime import datetime, timezone, timedelta
from pathlib import Path
from playwright.sync_api import expect

sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec)
spec.loader.exec_module(selection)


class NextStage(selection.SelectionBrowserTests):
    def show_result(self):
        self.load()
        self.page.evaluate("""()=>{
          const config=createSingleConfig();
          window.nextStageFixture={...config.record,config,previousBest:null,score:970000,
            performance:{p:100,gr:4,go:1,b:0,m:0,maxCombo:100}};
          PiuResults.show(nextStageFixture);PiuResults.finishCount();
        }""")
        self.page.locator('#next-stage img').evaluate_all('images=>Promise.all(images.map(image=>image.decode()))')
        self.page.evaluate("""()=>{
          window.nextStageSounds=[];
          const play=HTMLMediaElement.prototype.play,pause=HTMLMediaElement.prototype.pause;
          HTMLMediaElement.prototype.play=function(){
            if(this.src.includes('PHOENIX_2_NEXT_STAGE.mp3'))nextStageSounds.push({type:'play',time:performance.now(),duration:this.duration});
            return play.call(this);
          };
          HTMLMediaElement.prototype.pause=function(){
            if(this.src.includes('PHOENIX_2_NEXT_STAGE.mp3'))nextStageSounds.push({type:'pause',time:performance.now()});
            return pause.call(this);
          };
        }""")
        moment=datetime(2026,12,6,12,tzinfo=timezone.utc)
        self.page.clock.install(time=moment)
        self.page.clock.pause_at(moment+timedelta(seconds=1))

    def test_next_stage_syncs_to_audio_and_restores_same_selection(self):
        self.show_result()
        before=self.page.evaluate('JSON.stringify([songIndex,stageIndex,chart_level,sscpath,channelChartFilter])')
        self.page.locator('#resultNext').click()
        expect(self.page.locator('#next-stage')).to_be_hidden()
        expect(self.page.locator('#performance')).to_have_class(re.compile('results-leaving'))
        self.page.clock.run_for(650)
        expect(self.page.locator('#next-stage')).to_be_visible()
        expect(self.page.locator('#next-stage img')).to_have_count(3)
        expect(self.page.locator('.next-stage-lightning')).to_have_count(0)
        self.page.clock.run_for(1000)
        self.page.evaluate("document.getElementById('next-stage').getAnimations({subtree:true}).filter(animation=>['next-enter','phoenix-enter'].includes(animation.animationName)).forEach(animation=>animation.finish())")
        for width,height in [(1920,1080),(1280,800),(844,390),(390,844),(320,568)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.assertTrue(self.page.locator('#next-stage :is(.next-stage-brand,.next-stage-title)').evaluate_all("""frames=>frames.every(frame=>{
              const r=frame.getBoundingClientRect(),image=frame.querySelector('img');
              return r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&image.complete&&image.naturalWidth>0;
            })"""),(width,height))
            self.assertTrue(self.page.evaluate("""()=>{
              const title=document.querySelector('.next-stage-title').getBoundingClientRect();
              const brand=document.querySelector('.next-stage-brand').getBoundingClientRect();
              return Math.abs(title.x+title.width/2-innerWidth/2)<1&&Math.abs(title.y+title.height/2-innerHeight/2)<1&&brand.top>title.bottom&&brand.width<title.width;
            }"""),(width,height))
        self.page.evaluate('nextStage();nextStage()')
        self.page.clock.run_for(2750)
        self.assertFalse(self.page.locator('#next-stage').evaluate('screen=>screen.classList.contains("next-stage-out")'))
        self.assertFalse(self.page.locator('#next-stage').evaluate('screen=>screen.classList.contains("next-stage-exit")'))
        self.page.clock.run_for(100)
        self.assertTrue(self.page.locator('#next-stage').evaluate('screen=>screen.classList.contains("next-stage-exit")'))
        self.assertFalse(self.page.locator('#next-stage').evaluate('screen=>screen.classList.contains("next-stage-out")'))
        self.page.clock.run_for(650)
        self.assertTrue(self.page.locator('#next-stage').evaluate('screen=>screen.classList.contains("next-stage-out")'))
        expect(self.page.locator('#next-stage')).to_be_visible()
        self.page.clock.run_for(600)
        expect(self.page.locator('#next-stage')).to_be_hidden()
        expect(self.page.locator('#performance')).not_to_be_visible()
        expect(self.page.locator('#online-song .active:not(.wheel-ghost)')).to_be_visible()
        self.assertEqual(before,self.page.evaluate('JSON.stringify([songIndex,stageIndex,chart_level,sscpath,channelChartFilter])'))
        sounds=self.page.evaluate('nextStageSounds')
        plays=[sound for sound in sounds if sound['type']=='play']
        self.assertEqual(len(plays),1)
        pauses=[sound for sound in sounds if sound['type']=='pause' and sound['time']>=plays[0]['time']]
        self.assertTrue(pauses)
        elapsed=pauses[-1]['time']-plays[0]['time']
        self.assertGreaterEqual(elapsed,5000)
        self.assertLess(elapsed,5200)
        self.assertFalse(self.errors)

    def test_reduced_motion_keeps_audio_duration_without_animations(self):
        self.page.emulate_media(reduced_motion='reduce')
        self.show_result()
        self.page.locator('#resultNext').click()
        self.page.clock.run_for(50)
        expect(self.page.locator('#next-stage')).to_be_visible()
        self.assertTrue(self.page.locator('#next-stage :is(.next-stage-background,.next-stage-title,.next-stage-brand)').evaluate_all("nodes=>nodes.every(node=>getComputedStyle(node).animationName==='none')"))
        self.page.clock.run_for(4900)
        expect(self.page.locator('#next-stage')).to_be_visible()
        self.page.clock.run_for(200)
        expect(self.page.locator('#next-stage')).to_be_hidden()
        expect(self.page.locator('#online-song .active:not(.wheel-ghost)')).to_be_visible()
        self.assertFalse(self.errors)

    def test_new_result_cancels_pending_transition(self):
        self.show_result()
        self.page.locator('#resultNext').click()
        self.page.clock.run_for(650)
        expect(self.page.locator('#next-stage')).to_be_visible()
        self.page.evaluate('PiuResults.show(nextStageFixture);PiuResults.finishCount()')
        expect(self.page.locator('#next-stage')).to_be_hidden()
        sounds=self.page.evaluate('nextStageSounds')
        self.assertEqual(sounds[-1]['type'],'pause')
        self.page.clock.run_for(5000)
        expect(self.page.locator('#performance')).to_be_visible()
        expect(self.page.locator('#resultNext')).to_be_enabled()
        self.assertFalse(self.errors)


for name in dir(selection.SelectionBrowserTests):
    if name.startswith('test_'):setattr(NextStage,name,None)

if __name__=='__main__':unittest.main()
