"""Isolated browser checks: python tests/local-backup.browser.py."""
import importlib.util
import json
import sys
import unittest
from pathlib import Path
from playwright.sync_api import expect

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('selection', Path(__file__).with_name('selection.browser.py'))
selection = importlib.util.module_from_spec(spec)
spec.loader.exec_module(selection)


class Backup(selection.SelectionBrowserTests):
    def settings(self):
        self.page.evaluate("bootstrap.Modal.getOrCreateInstance(document.getElementById('settingsMenu')).show()")
        expect(self.page.locator('#settings-backup-export')).to_be_visible()

    def upload(self, data):
        self.page.locator('#settings-backup-file').set_input_files({
            'name': 'backup.json', 'mimeType': 'application/json', 'buffer': data.encode('utf-8')})

    def test_download_cancel_and_restore_full_backup(self):
        self.load()
        self.page.evaluate("""()=>{
          const a=PiuProfiles.create('Ana backup',PiuProfiles.avatars[0]);
          PiuProfiles.appendHistory({title:'Partida da Ana'});
          localStorage.setItem('other-app-token','keep-private');
          PiuProfiles.create('Bia backup',PiuProfiles.avatars[1]);
        }""")
        self.settings()
        with self.page.expect_download() as download:
            self.page.locator('#settings-backup-export').click()
        backup = Path(download.value.path()).read_text(encoding='utf-8')
        self.assertNotIn('keep-private', backup)
        self.assertEqual(json.loads(backup)['format'], 'piuweb-backup')
        self.assertEqual(json.loads(backup)['version'], 2)
        self.assertNotIn('Ana backup', backup)
        self.assertNotIn('entries', json.loads(backup))
        self.page.evaluate("PiuProfiles.create('Novo jogador',PiuProfiles.avatars[2])")
        self.upload(backup)
        expect(self.page.locator('#settings-backup-summary')).to_contain_text('2 perfis')
        self.page.locator('#settings-backup-cancel').click()
        self.assertEqual(self.page.evaluate('PiuProfiles.list().length'), 3)
        self.upload(backup)
        with self.page.expect_navigation():
            self.page.locator('#settings-backup-restore').click()
        self.page.wait_for_function('!!window.PiuProfiles && !!window.PiuShop')
        self.assertEqual(self.page.evaluate('PiuProfiles.list().length'), 2)
        self.assertEqual(self.page.evaluate('PiuProfiles.current().name'), 'Bia backup')
        self.assertEqual(self.page.evaluate("localStorage.getItem('other-app-token')"), 'keep-private')
        self.assertFalse(self.errors)

    def test_invalid_file_and_corrupt_data_keep_interface_usable(self):
        self.load()
        self.page.evaluate("""()=>{
          PiuProfiles.create('Jogador saudável',PiuProfiles.avatars[0]);
          localStorage.setItem('piu_profile_v1:broken','invalid');
          localStorage.setItem(PiuProfiles.storageKey('piu_history'),'invalid');
          localStorage.setItem(PiuProfiles.storageKey('piu_single_records_v1'),'invalid');
        }""")
        self.page.reload()
        self.page.wait_for_function('!!window.PiuProfiles && !!window.PiuLocalData')
        self.assertEqual(self.page.evaluate('PiuProfiles.list().length'), 1)
        self.settings()
        expect(self.page.locator('#settings-data-warning')).to_be_visible()
        self.upload('{invalid')
        expect(self.page.locator('#settings-status')).to_have_text('Arquivo JSON inválido.')
        expect(self.page.locator('#settings-backup-confirm')).not_to_be_visible()
        self.assertEqual(self.page.evaluate("localStorage.getItem('piu_profile_v1:broken')"), 'invalid')
        self.assertFalse(self.errors)

    def test_tampered_and_legacy_files_are_rejected(self):
        self.load()
        self.page.evaluate("PiuProfiles.create('Preservado',PiuProfiles.avatars[0])")
        backup = self.page.evaluate('async()=>await PiuLocalData.createBackup()')
        self.settings()
        ciphertext = backup['ciphertext']
        backup['ciphertext'] = ('A' if ciphertext[0] != 'A' else 'B') + ciphertext[1:]
        self.upload(json.dumps(backup))
        expect(self.page.locator('#settings-status')).to_have_text('Backup alterado ou corrompido. A restauração foi bloqueada.')
        expect(self.page.locator('#settings-backup-confirm')).not_to_be_visible()
        self.upload(json.dumps({'format':'piuweb-backup','version':1,'entries':{}}))
        expect(self.page.locator('#settings-status')).to_have_text('Backup antigo sem criptografia não é aceito. Exporte um novo backup pelo jogo atualizado.')
        self.assertEqual(self.page.evaluate('PiuProfiles.list()[0].name'), 'Preservado')
        self.assertFalse(self.errors)

    def test_mobile_backup_controls_and_translations(self):
        self.load()
        for language, label in [('en', 'Export full backup'), ('es', 'Exportar backup completo'), ('pt-BR', 'Exportar backup completo')]:
            self.page.set_viewport_size({'width':390,'height':844})
            self.page.evaluate('(language)=>PiuI18n.setLanguage(language)', language)
            self.settings()
            button=self.page.locator('#settings-backup-export')
            expect(button).to_have_text(label)
            button.scroll_into_view_if_needed()
            box=button.bounding_box()
            self.assertGreaterEqual(box['x'], 0)
            self.assertLessEqual(box['x']+box['width'], 390)
        self.page.screenshot(path=str(selection.ROOT/'output/backup-mobile.png'))
        self.assertFalse(self.errors)


if __name__ == '__main__':
    suite=unittest.TestSuite(Backup(name) for name in Backup.__dict__ if name.startswith('test_'))
    result=unittest.TextTestRunner(verbosity=2).run(suite)
    sys.exit(not result.wasSuccessful())
