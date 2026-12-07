/* Coturn REST credentials: the shared secret never leaves this process. */
'use strict';
const {createHmac,randomBytes}=require('node:crypto');
const validUrl=url=>typeof url==='string'&&/^turns?:(?:[a-zA-Z0-9.-]+|\[[a-fA-F0-9:]+\])(?::\d{1,5})?(?:\?transport=(?:udp|tcp))?$/.test(url);
function createIceProvider({urls=[],secret='',ttl=3600,now=Date.now}={}){
  if(!Array.isArray(urls)||urls.length>8||!urls.every(validUrl)||typeof secret!=='string'||
    !Number.isInteger(ttl)||ttl<600||ttl>86400||
    (urls.length>0)!==!!secret||secret&&secret.length<24)throw new Error('Configuração TURN inválida. Confira URLs, segredo e duração das credenciais.');
  return ()=>{
    const iceServers=[{urls:'stun:stun.l.google.com:19302'}];
    if(!urls.length)return {iceServers,turnConfigured:false};
    const expires=Math.floor(now()/1000)+ttl,username=expires+':'+randomBytes(12).toString('hex');
    const credential=createHmac('sha1',secret).update(username).digest('base64');
    iceServers.push({urls:[...urls],username,credential});
    return {iceServers,turnConfigured:true,expiresAt:expires*1000};
  };
}
module.exports={createIceProvider};
