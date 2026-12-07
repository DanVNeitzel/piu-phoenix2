/* Backup controls live in Settings and use the same data layer as the game. */
(function(){
  'use strict';
  const panel=document.getElementById('settingsMenu'),section=panel.querySelector('.settings-data');
  const controls=document.createElement('div');controls.className='settings-backup';
  controls.innerHTML=`<h3>Backup dos jogadores</h3>
    <p>Salve perfis, recordes, histórico, títulos, moedas, itens, metas, favoritos e configurações em um arquivo JSON.</p>
    <p id="settings-data-warning" role="status" hidden>Alguns dados locais estão danificados. Os dados originais são preservados; exporte um backup para guardá-los.</p>
    <button type="button" id="settings-backup-export" class="settings-secondary">Exportar backup completo</button>
    <button type="button" id="settings-backup-import" class="settings-secondary">Restaurar backup</button>
    <input type="file" id="settings-backup-file" accept=".json,application/json" hidden>
    <div class="settings-confirm" id="settings-backup-confirm" hidden>
      <strong>Substituir os dados do jogo neste navegador?</strong>
      <p id="settings-backup-summary"></p>
      <p>A restauração substitui todos os jogadores e configurações atuais. Exporte seu backup antes de continuar. O jogo será reiniciado.</p>
      <button type="button" id="settings-backup-cancel" class="settings-secondary">Cancelar</button>
      <button type="button" id="settings-backup-restore" class="settings-danger">Restaurar e reiniciar</button>
    </div>`;
  section.querySelector('p').after(controls);
  const byId=id=>document.getElementById(id),status=text=>{
    byId('settings-status').textContent=text;PiuI18n.apply(byId('settings-status'));
  };
  const file=byId('settings-backup-file'),confirm=byId('settings-backup-confirm');
  let pending=null,reading=0;
  function cancel(){reading++;pending=null;file.value='';confirm.hidden=true;}
  byId('settings-backup-export').onclick=()=>{
    try{
      const backup=PiuLocalData.createBackup(),blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download='piuweb-backup-'+new Date().toLocaleDateString('sv-SE')+'.json';
      document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
      status('Backup completo exportado. Guarde o arquivo em um local seguro.');
    }catch(_){status('Não foi possível exportar o backup. Verifique o armazenamento do navegador.');}
  };
  byId('settings-backup-import').onclick=()=>{cancel();file.click();};
  file.onchange=async()=>{
    const selected=file.files[0],request=++reading;pending=null;confirm.hidden=true;
    if(!selected)return;
    try{
      if(selected.size>20000000)throw new Error('Arquivo de backup muito grande ou inválido.');
      const text=await selected.text();if(request!==reading)return;
      const info=PiuLocalData.inspect(text);pending=text;
      byId('settings-backup-summary').textContent=`Backup: ${info.profiles} perfis, ${info.entries} entradas e ${info.recovery} cópias de recuperação.`;
      PiuI18n.apply(byId('settings-backup-summary'));confirm.hidden=false;byId('settings-backup-cancel').focus();
      status('Backup validado. Confira os dados antes de restaurar.');
    }catch(error){status(error.message);file.value='';}
  };
  byId('settings-backup-cancel').onclick=()=>{cancel();byId('settings-backup-import').focus();};
  byId('settings-backup-restore').onclick=()=>{
    if(pending===null)return;
    try{
      PiuLocalData.restore(pending);
      // Do not let tab-local selection or a pending result overwrite the restored data.
      for(const key of ['piu_profile_selected','piu_single_config','piu_single_result','piu_touch_preview_config','piu_full_mode']){
        try{sessionStorage.removeItem(key);}catch(_){}
      }
      location.reload();
    }catch(error){status(error.message);}
  };
  panel.addEventListener('show.bs.modal',()=>{
    cancel();byId('settings-data-warning').hidden=PiuLocalData.issues().length===0;
  });
  panel.addEventListener('hidden.bs.modal',cancel);
})();
