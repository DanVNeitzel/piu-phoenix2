/* Run after changing changelog.json. --check validates without writing files. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const {version}=JSON.parse(fs.readFileSync(path.join(root,'changelog.json'),'utf8'));
if(!/^\d+\.\d+\.\d+$/.test(version))throw new Error('Versão inválida no changelog.json.');
let stale=false;
require('./build-runtime-bundles.cjs');
for(const name of ['index.html','localStage.html','performance-test.html']){
  const file=path.join(root,name),source=fs.readFileSync(file,'utf8');
  let updated=source.replace(/<(?:script|link)\b[^>]*>/gi,tag=>tag.replace(/\b(src|href)="([^"?#]+\.(?:js|css))(?:\?([^"#]*))?(#[^"]*)?"/gi,
    (match,attr,asset,query,hash)=>{
      if(/^(?:[a-z]+:|\/\/)/i.test(asset))return match;
      if(!fs.existsSync(path.resolve(root,asset)))throw new Error('Arquivo não encontrado: '+asset);
      const params=new URLSearchParams(query);params.set('v',version);
      return `${attr}="${asset}?${params}${hash||''}"`;
    }));
  updated=updated.replace(/(data-app-version>v)\d+\.\d+\.\d+/g,'$1'+version);
  if(updated!==source){
    stale=true;
    if(!process.argv.includes('--check'))fs.writeFileSync(file,updated);
  }
}
if(process.argv.includes('--check')&&stale){console.error('Versões desatualizadas. Execute node scripts/sync-cache-versions.cjs.');process.exitCode=1;}
require('./build-offline-manifest.cjs');
