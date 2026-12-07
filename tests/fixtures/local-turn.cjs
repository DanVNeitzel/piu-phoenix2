/* Optional loopback-only relay for browser tests. Never used by the game or deployment. */
'use strict';
const path=require('node:path'),http=require('node:http'),{randomBytes}=require('node:crypto');
const Turn=require(path.resolve(__dirname,'../../output/turn-test/node_modules/node-turn'));
const {createIceProvider}=require('../../server/turn-config.cjs');
const origin=process.argv[2],port=Number(process.argv[3]);
const turn=new Turn({listeningIps:['127.0.0.1'],relayIps:['127.0.0.1'],listeningPort:port,
  minPort:51000,maxPort:51100,authMech:'long-term',realm:'piu-local-test',debugLevel:'OFF'});
const provider=createIceProvider({urls:['turn:127.0.0.1:'+port+'?transport=udp'],secret:randomBytes(32).toString('hex'),ttl:600});
const server=http.createServer((req,res)=>{
  if(req.headers.origin!==origin){res.writeHead(403);return res.end();}
  const value=provider();value.iceServers=value.iceServers.slice(1);
  const account=value.iceServers[0];turn.addUser(account.username,account.credential);
  res.writeHead(200,{'Content-Type':'application/json','Access-Control-Allow-Origin':origin,'Cache-Control':'no-store'});
  res.end(JSON.stringify(value));
});
turn.start();turn.network.sockets[0].once('listening',()=>{
  server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/ice'));
});
process.on('SIGTERM',()=>{turn.stop();server.close(()=>process.exit());});
