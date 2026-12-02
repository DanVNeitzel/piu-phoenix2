const assert=require('node:assert/strict');
const {test}=require('node:test');
require('../assets/js/online-connection.js');
const {Match,encode,decode,performance}=require('../assets/js/online-peer.js');
const host={name:'Ana',avatar:'assets/img/phx2/avatars/01.png'},guest={name:'Beto',avatar:'assets/img/phx2/avatars/02.png'};
const chart={key:'library|song|0|pump-single|10',songKey:'song',chart:0,type:'pump-single',meter:10};
const perfect={p:100,gr:0,go:0,b:0,m:0,maxCombo:100};
function fixture(){let time=100000;const match=new Match('test','single:10',host,guest,[chart],[chart],()=>time);return {match,advance:ms=>time+=ms};}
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
