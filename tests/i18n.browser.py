"""Language switching, persistence, dynamic UI and gameplay. Run with Python + Playwright."""
import importlib.util
import unittest
from pathlib import Path
from playwright.sync_api import expect

spec=importlib.util.spec_from_file_location('selection',Path(__file__).with_name('selection.browser.py'))
selection=importlib.util.module_from_spec(spec);spec.loader.exec_module(selection)

class Languages(selection.SelectionBrowserTests):
    # Use the existing HTTP fixtures, without inheriting unrelated selection tests.
    def test_language_flow(self):
        self.load()
        expect(self.page.locator('html')).to_have_attribute('lang','pt-BR')
        self.page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('settingsMenu')).show()")
        expect(self.page.locator('#app-settings-title')).to_have_text('Configurações')
        requests=[]
        self.page.on('request',lambda request:requests.append(request.url))
        self.page.locator('[data-language=en]').click()
        expect(self.page.locator('#app-settings-title')).to_have_text('Settings')
        expect(self.page.locator('#settings-status')).to_have_text('Language saved.')
        expect(self.page.locator('.settings-close')).to_have_attribute('aria-label','Close settings')
        expect(self.page.locator('#settings-erase')).to_have_text('Clear data and cache')
        self.assertEqual(self.page.evaluate("PiuI18n.t('10 MOEDAS · Configurações')"),'10 COINS · Configurações')
        self.assertEqual(self.page.evaluate("PiuI18n.t('Artista músicas')"),'Artista músicas')
        self.page.evaluate("""() => {
          const card=document.createElement('div');card.id='source-title-test';
          card.title='Configurações';document.body.append(card);
        }""")
        expect(self.page.locator('#source-title-test')).to_have_attribute('title','Settings')
        self.assertEqual(self.page.evaluate("PiuI18n.source(document.getElementById('source-title-test'),'title')"),'Configurações')
        self.page.locator('#settings-erase').click()
        expect(self.page.locator('#settings-clear-confirm strong')).to_have_text('Clear all local data?')
        self.page.locator('[data-language=es]').click()
        expect(self.page.locator('#app-settings-title')).to_have_text('Configuración')
        expect(self.page.locator('#settings-clear-confirm strong')).to_have_text('¿Borrar todos los datos locales?')
        self.page.locator('[data-language="pt-BR"]').click()
        expect(self.page.locator('#settings-status')).to_have_text('Idioma salvo.')
        expect(self.page.locator('#settings-clear-confirm strong')).to_have_text('Apagar todos os dados locais?')
        self.assertFalse(any('i18n' in url for url in requests),'Switching must not fetch dictionaries')
        self.page.locator('[data-language=en]').click()
        self.page.reload()
        expect(self.page.locator('html')).to_have_attribute('lang','en')
        expect(self.page.locator('#app-settings-title')).to_have_text('Settings')
        self.page.evaluate("""() => {
          const node=document.createElement('p');node.id='dynamic-language-test';
          node.textContent='Não foi possível salvar a orientação.';document.body.append(node);
          const name=document.createElement('strong');name.setAttribute('translate','no');
          name.id='player-name-test';name.textContent='Configurações';document.body.append(name);
        }""")
        expect(self.page.locator('#dynamic-language-test')).to_have_text('Unable to save orientation.')
        expect(self.page.locator('#player-name-test')).to_have_text('Configurações')
        self.page.evaluate("document.getElementById('dynamic-language-test').firstChild.nodeValue='Contador de FPS ativado.'")
        expect(self.page.locator('#dynamic-language-test')).to_have_text('FPS counter enabled.')
        self.page.evaluate("PiuI18n.setLanguage('es')")
        expect(self.page.locator('#dynamic-language-test')).to_have_text('Contador de FPS activado.')
        self.page.wait_for_function("typeof selsong!=='undefined' && selsong?.levels.length && chart_level!==null")
        self.page.evaluate("sessionStorage.setItem('piu_touch_preview_config',JSON.stringify(createSingleConfig()))")
        self.page.goto(self.origin+'/localStage.html?preview=touchpad')
        expect(self.page.locator('html')).to_have_attribute('lang','es')
        expect(self.page.locator('#game-pause-title')).to_have_text('PAUSA')
        expect(self.page.locator('#game-pause-description')).to_have_text('¿Continuar la partida o abandonar la canción?')
        self.page.evaluate("PiuI18n.setLanguage('en')")
        expect(self.page.locator('#game-pause-description')).to_have_text('Resume the game or abandon the song?')
        self.assertFalse(self.errors)

    def test_dictionary_covers_release_notes_and_placeholders(self):
        self.load()
        missing=self.page.evaluate("""async() => {
          const data=await (await fetch('changelog.json')).json();
          const texts=data.updates.flatMap(release=>[release.category,...release.items]).concat(data.notes);
          return texts.filter(text=>!['pt-BR','en','es'].every(locale=>PiuDictionaries[text]?.[locale]));
        }""")
        self.assertEqual(missing,[])
        invalid=self.page.evaluate("""() => Object.entries(PiuDictionaries).filter(([key,row])=>{
          const slots=text=>(text.match(/\\{\\d+\\}/g)||[]).sort().join(',');
          return slots(row['pt-BR'])!==slots(row.en)||slots(row['pt-BR'])!==slots(row.es);
        }).map(([key])=>key)""")
        self.assertEqual(invalid,[])
        for locale in ['en','es','pt-BR']:
            self.page.evaluate('(language)=>PiuI18n.setLanguage(language)',locale)
            self.page.evaluate("renderChangelog({version:'0.8.169',date:'2026-12-03',updates:[{category:'Contagem consistente dos julgamentos',items:['Grade e plate entram juntos assim que a contagem termina, sem pausa adicional ou espera pela decodificação das imagens.']}]})")
            expected={'en':'Consistent judgment counts','es':'Recuento coherente de juicios','pt-BR':'Contagem consistente dos julgamentos'}[locale]
            expect(self.page.locator('#changelogContent h3')).to_have_text(expected)

    def test_settings_on_phone_and_storage_failure(self):
        self.load()
        self.page.set_viewport_size({'width':390,'height':844})
        self.page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('settingsMenu')).show()")
        self.page.locator('[data-language=es]').click()
        expect(self.page.locator('#app-settings-title')).to_have_text('Configuración')
        buttons=self.page.locator('.settings-language .settings-option')
        expect(buttons).to_have_count(3)
        self.assertTrue(buttons.evaluate_all('nodes=>nodes.every(node=>node.getBoundingClientRect().right<=innerWidth)'))
        self.page.evaluate("""() => {
          const original=Storage.prototype.setItem;
          Storage.prototype.setItem=function(key,value){if(key==='piu_language')throw new Error('unavailable');return original.call(this,key,value);};
        }""")
        self.page.locator('[data-language=en]').click()
        expect(self.page.locator('html')).to_have_attribute('lang','es')
        expect(self.page.locator('#settings-status')).to_have_text('No se pudo guardar el idioma en este navegador.')

    def test_translated_results_fit_small_landscape(self):
        self.load()
        self.page.emulate_media(reduced_motion='reduce')
        self.page.add_script_tag(path=str(selection.ROOT/'tests/fixtures/online-result-preview.js'))
        self.page.set_viewport_size({'width':568,'height':320})
        for locale in ['pt-BR','en','es']:
            self.page.evaluate('(language)=>PiuI18n.setLanguage(language)',locale)
            self.page.evaluate("showResultPreview('win',true)")
            self.page.wait_for_function("document.getElementById('performance').classList.contains('awards-ready')")
            self.assertTrue(self.page.locator('#resultNoteTiming').evaluate("node=>node.getBoundingClientRect().bottom<=document.querySelector('.result-actions').getBoundingClientRect().top"),locale)
        self.assertFalse(self.errors)

# Keep only the language tests when subclassing the shared fixture class.
for name in dir(selection.SelectionBrowserTests):
    if name.startswith('test_'):
        setattr(Languages,name,None)

if __name__=='__main__':unittest.main()

