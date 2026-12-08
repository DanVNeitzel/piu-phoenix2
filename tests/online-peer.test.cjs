const assert=require('node:assert/strict');
const {test}=require('node:test');
require('../assets/js/online-connection.js');
require('../assets/js/local-data.js');
require('../assets/js/game-shop.js');
const {Match,Peer,encode,decode,performance}=require('../assets/js/online-peer.js');
const host={name:'Ana',avatar:'assets/img/phx2/avatars/01.webp'},guest={name:'Beto',avatar:'assets/img/phx2/avatars/02.webp'};
const chart={key:'library|song|0|pump-single|10',songKey:'song',chart:0,type:'pump-single',meter:10};
const perfect={p:100,gr:0,go:0,b:0,m:0,maxCombo:100};
function fixture(){let time=100000;const match=new Match('test','single:10',host,guest,[chart],[chart],()=>time);return {match,advance:ms=>time+=ms};}

test('online cosmetics keep known avatar and card identifiers and reject external paths',()=>{
  const player={...host,avatar:'assets/img/phx2/avatars/shop/nyan-turne.webp',title:'BEGINNER',cosmetics:{frame:'frame-electric',card:'card-sakura'}};
  const match=new Match('cosmetics','single:10',player,{...guest,avatar:'https://example.com/tracker.png',cosmetics:{card:'url(evil)',frame:'frame-not-in-catalog'}},[chart],[chart]);
  assert.equal(match.snapshot('guest').opponent.avatar,player.avatar);
  assert.deepEqual(match.snapshot('guest').opponent.cosmetics,player.cosmetics);
  assert.equal(match.snapshot('host').opponent.avatar,'assets/img/avatar/default.webp');
  assert.deepEqual(match.snapshot('host').opponent.cosmetics,{frame:null,card:null});
});

test('rematch prefers a different song even when another chart of the old song is available',()=>{
  const sameSong={...chart,key:'same-song-other-chart',chart:1},otherSong={...chart,key:'another-song',songKey:'another-song'};
  const common=[chart,sameSong,otherSong],match=new Match('song-choice','single:10',host,guest,common,common);
  for(let i=0;i<20;i++){match.choice=chart;match.choose();assert.equal(match.choice.songKey,'another-song');}
});
test('older peers can complete the first battle without advertising rematch support',()=>{
  const peer=Object.assign(Object.create(Peer.prototype),{id:'legacy',band:'single:10',role:'host',player:host,offers:[chart],publish(){}});
  peer.receive({type:'hello',band:'single:10',player:guest,offers:[chart]});
  assert.equal(peer.match.snapshot('host').rematch.supported,false);
  assert.equal(peer.match.status,'matched');assert.throws(()=>peer.match.action('host','rematch'));
});
test('rematch needs both players, reuses the connection and rejects messages from the old round',()=>{
  let time=100000;const extra={...chart,key:'second',songKey:'second'};
  const match=new Match('same-session','single:10',host,guest,[chart,extra],[chart,extra],()=>time);
  assert.throws(()=>match.action('host','rematch'));
  match.action('host','confirm');match.action('guest','confirm');
  match.action('host','ready',{fingerprint:'a-b-10'});match.action('guest','ready',{fingerprint:'a-b-10'});time+=6001;
  match.action('host','finish',{performance:perfect});match.action('guest','finish',{performance:perfect});
  const first=match.choice.key;assert.equal(match.action('host','rematch').round,1);assert.equal(match.snapshot('guest').rematch.opponentRequested,true);
  const next=match.action('guest','rematch');assert.equal(next.round,2);assert.equal(next.matchId,'same-session');assert.equal(next.status,'preparing');assert.notEqual(next.choice.key,first);
  assert.equal(next.result,null);assert.equal(next.opponent.progress,null);assert.equal(next.startsAt,null);
  for(const action of ['finish','progress','ready','leave'])assert.throws(()=>match.action('host',action,{round:1,performance:perfect,fingerprint:'a-b-10'}),/outra rodada/);
  match.action('host','ready',{round:2,fingerprint:'a-b-10'});match.action('guest','ready',{round:2,fingerprint:'a-b-10'});time+=6001;
  assert.equal(match.action('host','finish',{round:2,performance:perfect}).status,'playing');
  assert.equal(match.action('guest','finish',{round:2,performance:perfect}).status,'finished');
  match.action('host','decline-rematch',{round:2});assert.throws(()=>match.action('guest','rematch',{round:2}));
});
test('leaving the result before the rival finishes declines a future rematch without cancelling the battle',()=>{
  const {match,advance}=fixture();match.action('host','confirm');match.action('guest','confirm');match.action('host','ready',{fingerprint:'a-b-10'});match.action('guest','ready',{fingerprint:'a-b-10'});advance(6001);
  match.action('host','finish',{performance:perfect});match.action('host','decline-rematch');
  const state=match.action('guest','finish',{performance:perfect});assert.equal(state.status,'finished');assert.equal(state.rematch.declined,true);assert.throws(()=>match.action('guest','rematch'));
});
test('manual codes round-trip safely and reject wrong role, band, identity and incomplete data',()=>{
  const value={v:1,kind:'offer',id:'12345678-1234-1234-1234-123456789abc',band:'single:10',sdp:'v=0\r\na=é\r\n'};
  const code=encode(value);assert.deepEqual(decode(code,'offer','single:10'),value);
  assert.deepEqual(decode(code.slice(0,30)+'\n'+code.slice(30),'offer','single:10'),value);
  assert.throws(()=>decode(code,'answer','single:10'),/inválido/);
  assert.throws(()=>decode(code,'offer','double:13'),/outra faixa/);
  assert.throws(()=>decode('PIU1.broken','offer','single:10'),/inválido/);
  assert.throws(()=>decode(encode({...value,id:'bad'}),'offer','single:10'),/inválido/);
});
test('the host chooses only an exactly shared chart and conceals it until both confirm',()=>{
  const extra={...chart,key:'extra',songKey:'extra'};
  const match=new Match('test','single:10',host,guest,[chart,extra],[chart]);
  assert.equal(match.snapshot('host').choice,undefined);
  assert.throws(()=>match.action('host','ready',{fingerprint:'a-b-20'}),/confirmações/);
  match.action('host','confirm');assert.equal(match.snapshot('guest').choice,undefined);
  match.action('guest','confirm');assert.deepEqual(match.snapshot('guest').choice,chart);
  assert.equal(match.snapshot('host').opponent.name,'Beto');
  assert.throws(()=>new Match('none','single:10',host,guest,[chart],[extra]),/em comum/);
  assert.throws(()=>new Match('bad','double:13',host,guest,[chart],[chart]),/incompatível/);
});
test('loaded charts must match and the common start waits for both audio clients',()=>{
  const {match}=fixture();match.action('host','confirm');match.action('guest','confirm');
  match.action('host','ready',{fingerprint:'a-b-20'});assert.equal(match.snapshot('guest').startsAt,null);
  match.action('guest','ready',{fingerprint:'a-b-20'});assert.equal(match.snapshot('guest').startsAt,106000);
  assert.throws(()=>match.action('host','finish',{performance:perfect}),/não começou/);
  const mismatch=fixture().match;mismatch.action('host','confirm');mismatch.action('guest','confirm');
  mismatch.action('host','ready',{fingerprint:'a-b-20'});mismatch.action('guest','ready',{fingerprint:'a-c-20'});
  assert.equal(mismatch.status,'cancelled');assert.match(mismatch.reason,/diferentes/);
});
test('live combo resets, final judgments are immutable, and both sides see opposite outcomes',()=>{
  const {match,advance}=fixture();for(const role of ['host','guest'])match.action(role,'confirm');for(const role of ['host','guest'])match.action(role,'ready',{fingerprint:'a-b-20'});advance(6001);
  match.action('host','progress',{performance:{...perfect,currentCombo:12}});assert.equal(match.snapshot('guest').opponent.progress.currentCombo,12);
  match.action('host','progress',{performance:{...perfect,currentCombo:0}});assert.equal(match.snapshot('guest').opponent.progress.currentCombo,0);
  match.action('host','finish',{performance:perfect});match.action('host','leave');assert.equal(match.status,'playing');
  match.action('guest','finish',{performance:{...perfect,p:90,m:10,maxCombo:90}});
  assert.equal(match.snapshot('host').outcome,'win');assert.equal(match.snapshot('guest').outcome,'loss');
  match.action('guest','finish',{performance:perfect});assert.equal(match.snapshot('guest').result.score,900000);
});
test('abandonment and invalid gameplay data cannot become normal wins or final scores',()=>{
  const {match}=fixture();match.action('guest','leave');assert.equal(match.snapshot('host').outcome,'opponent-left');assert.equal(match.snapshot('guest').outcome,'forfeit');
  assert.throws(()=>performance({...perfect,currentCombo:101}),/Combo atual/);
  assert.throws(()=>performance({...perfect,p:-1}),/inválidos/);
  assert.throws(()=>performance({...perfect,maxCombo:101}),/Combo inválido/);
});
