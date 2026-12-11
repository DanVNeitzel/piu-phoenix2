/* Run after sync-cache-versions.cjs. --check verifies the offline release. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),version=JSON.parse(fs.readFileSync(path.join(root,'changelog.json'),'utf8')).version;
function files(dir){return fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(item=>item.isDirectory()?files(dir+'/'+item.name):[dir+'/'+item.name]);}
const skins={},shell=[];
for(const file of ['index.html','localStage.html','performance-test.html','changelog.json','manifest.json','favicon.png',...['assets','Demo','icon','piured-engine'].flatMap(files)]){
  if(!/\.(html|json|js|css|svg|png|jpe?g|webp|gif|woff2?|ttf|otf|mp3|wav|ogg|mp4|glsl|vert|frag)$/i.test(file))continue;
  if(/\.(png|jpe?g|gif)$/i.test(file)&&fs.existsSync(path.join(root,file.replace(/\.[^.]+$/,'.webp'))))continue;
  // Old pump art and matchmaking portraits are not required for local play.
  if(file.startsWith('assets/img/pump/')||file.startsWith('assets/img/phx2/online_matching/'))continue;
  const entry={url:file+(/\.(js|css)$/.test(file)?'?v='+version:''),bytes:fs.statSync(path.join(root,file)).size,
    hash:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')};
  const match=file.match(/^piured-engine\/noteskins\/([^/]+)\//);
  if(match){(skins[match[1]]??=[]).push(entry);if(!['PHOENIX2','FIESTA'].includes(match[1]))continue;}
  shell.push(entry);
}
shell.sort((a,b)=>a.url.localeCompare(b.url));
const output=JSON.stringify({schema:1,version,bytes:shell.reduce((sum,item)=>sum+item.bytes,0),shell,skins},null,2)+'\n';
const manifest=path.join(root,'offline-manifest.json'),worker=path.join(root,'sw.js');
const source=fs.readFileSync(worker,'utf8'),updated=source.replace(/const VERSION='[^']+';/,"const VERSION='"+version+"';");
const stale=!fs.existsSync(manifest)||fs.readFileSync(manifest,'utf8')!==output||source!==updated;
if(process.argv.includes('--check')){if(stale){console.error('Manifesto offline desatualizado. Execute node scripts/build-offline-manifest.cjs.');process.exitCode=1;}}
else{fs.writeFileSync(manifest,output);fs.writeFileSync(worker,updated);console.log(shell.length+' arquivos; '+(JSON.parse(output).bytes/1048576).toFixed(1)+' MB para a interface offline.');}
