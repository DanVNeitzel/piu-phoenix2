"""Run with: python tests/selection-grades.browser.py."""
import importlib.util
import sys
import unittest
from pathlib import Path
from playwright.sync_api import expect

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('selection', Path(__file__).with_name('selection.browser.py'))
selection = importlib.util.module_from_spec(spec)
spec.loader.exec_module(selection)


class SelectionGrades(selection.SelectionBrowserTests):
    def test_confirmation_shows_grades_and_refreshes_records(self):
        self.server.mode_charts = True
        self.load()
        self.page.evaluate("""()=>LocalRecords.merge([1,4].map((chart,i)=>({
          ssc:sscpath,chart,title:'Test',type:selsong.levels[chart].STEPSTYPE,
          level:String(selsong.levels[chart].METER),score:i?980000:995000,
          combo:10,grade:'S',date:new Date().toISOString()
        })))""")
        self.page.locator('#online-song .active:not(.wheel-ghost)').click()
        expect(self.page.locator('#confirmPlayModal')).to_be_visible()
        grades = self.page.locator('#ps-levels .selection-grade')
        expect(grades).to_have_count(2)
        expect(self.page.locator('#ps-levels [data-chart="1"] .selection-grade')).to_have_attribute('alt','Melhor grade: SSS+')
        for width,height in [(1280,800),(1593,927),(1054,450),(844,390),(390,844),(320,568)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.wait_for_timeout(100)
            self.assertTrue(grades.evaluate_all("""images=>images.every(image=>{
              const g=image.getBoundingClientRect(),b=image.parentElement.getBoundingClientRect();
              const n=image.parentElement.querySelector('.level-number-art').getBoundingClientRect();
              return g.width>0&&g.height>0&&g.left>=b.left&&g.right<=b.right&&
                g.top>=b.top&&g.bottom<=n.top+1&&n.bottom<=b.bottom;
            })"""),(width,height))
        self.page.locator('#ps-levels [data-chart="4"]').click()
        expect(grades).to_have_count(2)
        self.page.evaluate("selectRush(document.querySelector('.rush-option[value=\"1.2\"]'))")
        expect(grades).to_have_count(0)
        self.page.evaluate("selectRush(document.querySelector('.rush-option[value=\"1\"]'))")
        expect(grades).to_have_count(2)
        self.page.evaluate("PiuProfiles.create('Outro perfil',PiuProfiles.avatars[0])")
        expect(grades).to_have_count(0)
        self.page.evaluate("PiuProfiles.select('guest');PiuPrestart.populate()")
        expect(grades).to_have_count(2)
        self.assertFalse(self.errors)

    def test_basic_mode_keeps_difficulty_label_and_grade_separate(self):
        self.server.mode_charts = True
        self.load()
        self.page.evaluate('PiuModes.startBasic()')
        self.page.wait_for_function('chart_level!==null')
        self.page.evaluate("""() => LocalRecords.merge([...document.querySelectorAll('#level .listStep')].map(button=>({
          ssc:sscpath,chart:Number(button.dataset.idx),title:'Test',type:'pump-single',
          level:'8',score:995000,combo:10,grade:'SSS+',date:new Date().toISOString()
        })))""")
        expect(self.page.locator('#level .selection-grade')).to_have_count(3)
        for width,height in [(1280,800),(390,844),(320,568),(844,390)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.wait_for_timeout(100)
            self.assertTrue(self.page.locator('#level .listStep').evaluate_all("""buttons=>buttons.every(button=>{
              const g=button.querySelector('.selection-grade').getBoundingClientRect();
              const label=button.querySelector('.basic-orb-label').getBoundingClientRect();
              const n=button.querySelector('.level-number-art').getBoundingClientRect();
              return g.bottom<=label.top+1&&label.bottom<=n.top+1;
            })"""),(width,height))
        self.page.locator('#online-song .active:not(.wheel-ghost)').click()
        expect(self.page.locator('#ps-levels .selection-grade')).to_have_count(3)
        for width,height in [(1280,800),(390,844),(844,390)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.wait_for_timeout(100)
            self.assertTrue(self.page.locator('#ps-levels .ps-orb').evaluate_all("""buttons=>buttons.every(button=>{
              const g=button.querySelector('.selection-grade').getBoundingClientRect();
              const label=button.querySelector('.basic-orb-label').getBoundingClientRect();
              const n=button.querySelector('.level-number-art').getBoundingClientRect();
              return g.bottom<=label.top+1&&label.bottom<=n.top+1;
            })"""),(width,height))
        self.assertFalse(self.errors)

    def test_personal_grades_follow_chart_profile_and_rush(self):
        self.server.mode_charts = True
        self.load()
        expect(self.page.locator('#level .selection-grade')).to_have_count(0)
        self.page.evaluate("""() => {
          const record=(chart,score,extra={})=>({ssc:sscpath,chart,playback:1,
            title:'Test',type:selsong.levels[chart].STEPSTYPE,
            level:String(selsong.levels[chart].METER),score,combo:10,
            grade:LocalRecords.grade(score),date:new Date().toISOString(),...extra});
          LocalRecords.merge([record(1,995000),record(2,980000),record(0,600000),
            record(3,800000),record(1,950000,{playback:1.2}),
            record(4,990000,{broken:true}),record(4,990000,{autoplay:true})]);
        }""")
        grades = self.page.locator('#level .selection-grade')
        expect(grades).to_have_count(4)
        expect(self.page.locator('#level [data-idx="1"] .selection-grade')).to_have_attribute('alt', 'Melhor grade: SSS+')
        expect(self.page.locator('#level [data-idx="0"] .selection-grade')).to_have_attribute('src', 'assets/img/phx2/grades/C.webp')
        expect(self.page.locator('#level [data-idx="4"] .selection-grade')).to_have_count(0)
        for width, height in [(1280,800),(1054,450),(844,390),(390,844),(320,568)]:
            self.page.set_viewport_size({'width':width,'height':height})
            self.page.wait_for_timeout(100)
            for image in grades.all():
                image.evaluate('image=>image.decode()')
            self.assertTrue(grades.evaluate_all("""images=>images.every(image=>{
              const g=image.getBoundingClientRect(),b=image.parentElement.getBoundingClientRect();
              const n=image.parentElement.querySelector('.level-number-art').getBoundingClientRect();
              return g.width>0&&g.height>0&&g.left>=b.left&&g.right<=b.right&&
                g.top>=b.top-b.height*.06&&g.bottom<=n.top+1&&n.bottom<=b.bottom;
            })"""), (width,height))
        self.page.evaluate("selectRush(document.querySelector('.rush-option[value=\"1.2\"]'))")
        expect(grades).to_have_count(1)
        expect(grades).to_have_attribute('alt', 'Melhor grade: AAA')
        self.page.evaluate("PiuProfiles.create('Outro jogador',PiuProfiles.avatars[0])")
        expect(grades).to_have_count(0)
        self.page.evaluate("PiuProfiles.select('guest');selectRush(document.querySelector('.rush-option[value=\"1\"]'))")
        expect(grades).to_have_count(4)
        self.page.evaluate("changeOnlineSong(1)")
        self.page.wait_for_function('songIndex===1 && chart_level!==null')
        expect(grades).to_have_count(0)
        self.assertFalse(self.errors)


for name in dir(selection.SelectionBrowserTests):
    if name.startswith('test_'):
        setattr(SelectionGrades,name,None)

if __name__ == '__main__':
    unittest.main()
