/* Hostinger distribution: AES-GCM at rest, private key, PHP-only public root. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {minify}=require('terser');
const root=path.resolve(__dirname,'..'),CHUNK=262144;
const digest=data=>crypto.createHash('sha256').update(data).digest('hex');
function seal(data,key,aad){
  const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,iv,{authTagLength:16});
  cipher.setAAD(Buffer.from(aad));
  const body=Buffer.concat([cipher.update(data),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),body]);
}
const options={compress:false,mangle:{toplevel:false},keep_fnames:true,keep_classnames:true,sourceMap:false,
  format:{comments:/@license|@copyright|@preserve|Copyright|GNU|licen[cs]e|^!/i}};
async function transform(file,data){
  if(!file.endsWith('.js')&&!file.endsWith('.html'))return data;
  const source=data.toString('utf8');
  if(file.endsWith('.js'))return Buffer.from((await minify(source,options)).code+'\n');
  let output='',offset=0;
  for(const match of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
    output+=source.slice(offset,match.index);
    if(!/\bsrc\s*=/.test(match[1])&&match[2].trim()){
      const code=(await minify(match[2],{...options,mangle:false})).code;
      output+='<script'+match[1]+'>'+code+'</script>';
    }else output+=match[0];
    offset=match.index+match[0].length;
  }
  return Buffer.from((output+source.slice(offset)).replace(/<!--[\s\S]*?-->/g,''));
}
function mime(file){
  return ({'.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
    '.html':'text/html; charset=utf-8','.json':file==='manifest.json'?'application/manifest+json':'application/json',
    '.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp',
    '.gif':'image/gif','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf',
    '.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.mp4':'video/mp4','.txt':'text/plain; charset=utf-8',
    '.vert':'text/plain; charset=utf-8','.frag':'text/plain; charset=utf-8','.glsl':'text/plain; charset=utf-8'
  })[path.extname(file).toLowerCase()]||'application/octet-stream';
}
async function build(out){
  execFileSync(process.execPath,[path.join(__dirname,'sync-cache-versions.cjs'),'--check'],{stdio:'inherit'});
  const release=JSON.parse(fs.readFileSync(path.join(root,'changelog.json'),'utf8'));
  let library=null;
  if(process.env.PIU_LIBRARY_URL){
    const address=new URL(process.env.PIU_LIBRARY_URL);
    if(!['http:','https:'].includes(address.protocol)||address.username||address.password||address.search||address.hash||!address.pathname.endsWith('/'))throw Error('PIU_LIBRARY_URL deve ser uma URL publica HTTP(S), sem credenciais, terminada em /.');
    library=address.href;
  }
  out=path.resolve(out||path.join(root,'output','hostinger-'+release.version));
  // Refuse overwrites and refuse putting secrets alongside the source tree.
  if(out===root||!out.startsWith(path.join(root,'output')+path.sep))throw Error('Use um destino novo dentro de output/.');
  if(fs.existsSync(out))throw Error('Destino ja existe. Use --out output/hostinger-outro-nome; nenhuma chave foi substituida.');
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'offline-manifest.json'),'utf8'));
  const files=new Set([...manifest.shell,...Object.values(manifest.skins).flat()].map(row=>row.url.split('?')[0]));
  const bundleSources=new Set(Object.values(require('./runtime-bundles.json')).flat());
  const pages=['index.html','localStage.html','performance-test.html'];
  const direct=new Set(['assets/js/coop.js','piured-engine/js/pegjs-ssc-parser/parser/SSCParserClient.js']);
  for(const page of pages){
    const html=fs.readFileSync(path.join(root,page),'utf8');
    for(const match of html.matchAll(/\b(?:src|href)="([^"?#]+)(?:\?[^"#]*)?"/g))direct.add(match[1]);
  }
  for(const source of bundleSources)if(!direct.has(source))files.delete(source);
  files.add('sw.js');
  const licenses=new Map([
    ['licenses/piured-engine.txt','piured-engine/LICENSE'],
    ['licenses/ssc-parser.txt','piured-engine/js/pegjs-ssc-parser/LICENSE'],
    ['licenses/fontawesome.txt','assets/vendor/fontawesome/LICENSE.txt']
  ]);
  for(const file of licenses.keys())files.add(file);
  fs.mkdirSync(path.join(out,'public_html'),{recursive:true});
  const privateDir=path.join(out,'piu-private');fs.mkdirSync(path.join(privateDir,'objects'),{recursive:true,mode:0o700});
  const key=crypto.randomBytes(32),entries={};let originalBytes=0;
  function store(file,data){
    const id=crypto.createHmac('sha256',key).update(file).digest('hex'),kind=mime(file);
    const fd=fs.openSync(path.join(privateDir,'objects',id+'.piu'),'wx',0o600);
    try{
      for(let offset=0,block=0;offset<data.length||block===0;offset+=CHUNK,block++){
        const part=data.subarray(offset,offset+CHUNK);
        fs.writeSync(fd,seal(part,key,`PIU1:${file}:${block}:${data.length}:${kind}`));
      }
    }finally{fs.closeSync(fd);}
    entries[file]={id,bytes:data.length,hash:digest(data),mime:kind};
  }
  for(const file of [...files].sort()){
    let source=fs.readFileSync(path.join(root,licenses.get(file)||file));originalBytes+=source.length;
    if(library&&file==='Demo/SongPicker/Utils.js'){
      const text=source.toString('utf8'),changed=text.replace(/let resources = 'https:\/\/danvneitzel\.github\.io\/piu-songs\/'\s*;/,'let resources = '+JSON.stringify(library)+';');
      if(changed===text)throw Error('Origem da biblioteca nao localizada.');
      source=Buffer.from(changed);
    }
    store(file,await transform(file,source));
  }
  function row(item){const entry=entries[item.url.split('?')[0]];return entry?{url:item.url,bytes:entry.bytes,hash:entry.hash}:null;}
  const shell=manifest.shell.map(row).filter(Boolean);
  for(const file of licenses.keys())shell.push(row({url:file}));
  shell.sort((a,b)=>a.url.localeCompare(b.url));
  const deployed={schema:1,version:release.version,distribution:'php-private-aes-gcm-v1',
    bytes:shell.reduce((sum,item)=>sum+item.bytes,0),shell,
    skins:Object.fromEntries(Object.entries(manifest.skins).map(([skin,list])=>[skin,list.map(row).filter(Boolean)]))};
  store('offline-manifest.json',Buffer.from(JSON.stringify(deployed,null,2)+'\n'));
  const index={schema:1,version:release.version,chunkSize:CHUNK,files:entries};
  fs.writeFileSync(path.join(privateDir,'key.bin'),key,{mode:0o600});
  fs.writeFileSync(path.join(privateDir,'index.piu'),seal(Buffer.from(JSON.stringify(index)),key,'PIU1:index'),{mode:0o600});
  fs.copyFileSync(path.join(root,'deploy/hostinger/server.php'),path.join(privateDir,'server.php'));
  fs.writeFileSync(path.join(privateDir,'.htaccess'),'Require all denied\n');
  for(const file of ['index.php','.htaccess'])fs.copyFileSync(path.join(root,'deploy/hostinger/public',file),path.join(out,'public_html',file));
  fs.writeFileSync(path.join(out,'router.php'),"<?php\nrequire __DIR__ . '/public_html/index.php';\n");
  fs.copyFileSync(path.join(root,'docs/hostinger-php.md'),path.join(out,'LEIA-ME.md'));
  const report={schema:1,version:release.version,library,files:Object.keys(entries).length,chunkSize:CHUNK,
    originalBytes,deliveredBytes:Object.values(entries).reduce((sum,item)=>sum+item.bytes,0),offlineBytes:deployed.bytes,
    publicFiles:['index.php','.htaccess'],cipher:'aes-256-gcm',keyLocation:'piu-private/key.bin',
    warning:'Criptografia em repouso no servidor. O conteudo enviado ao navegador e recuperavel; a chave nunca e enviada.'};
  fs.writeFileSync(path.join(out,'build-report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(`Pacote PHP: ${out}\n${report.files} arquivos criptografados; chave privada nao exibida.`);
  return {out,report};
}
if(require.main===module){
  const args=process.argv.slice(2);
  if(args.length&&!(args.length===2&&args[0]==='--out'))throw Error('Uso: node scripts/build-hostinger.cjs [--out output/nome-novo]');
  build(args[1]).catch(error=>{console.error(error.message);process.exitCode=1;});
}
module.exports={build,seal,transform,CHUNK};
