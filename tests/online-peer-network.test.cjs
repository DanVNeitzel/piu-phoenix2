'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(){
  const timers=new Map(),intervals=new Set();let next=0;
  class PC{
    constructor(config){this.config=config;this.connectionState='new';this.iceConnectionState='new';this.iceGatheringState='gathering';this.localDescription={sdp:'v=0\r\na=candidate:1 1 udp 1 127.0.0.1 1234 typ host\r\n'};}
    getConfiguration(){return this.config;}setConfiguration(config){this.config=config;}
    addEventListener(){}removeEventListener(){}close(){this.connectionState='closed';}
    async getStats(){return new Map([['t',{type:'transport',selectedCandidatePairId:'pair'}],['pair',{localCandidateId:'local',remoteCandidateId:'remote'}],['local',{candidateType:'relay'}],['remote',{candidateType:'host'}]]);}
  }
  const root={RTCPeerConnection:PC,crypto:require('node:crypto').webcrypto,URL,AbortController,
    location:{href:'http://localhost/',protocol:'http:'},PIU_WEBRTC_ICE_SERVERS:[{urls:'turn:relay.example',username:'temporary-name',credential:'temporary-password'}],
    setTimeout:(cb,ms)=>{const id=++next;timers.set(id,{cb,ms});return id;},clearTimeout:id=>timers.delete(id),
    setInterval:()=>{const id=++next;intervals.add(id);return id;},clearInterval:id=>intervals.delete(id),
    PiuOnlineTransport:{bands:[{id:'single:10',type:'pump-single',min:10,max:11}]}};
  for(const file of ['online-ice','online-peer'])vm.runInNewContext(fs.readFileSync(require.resolve('../assets/js/'+file+'.js'),'utf8'),root);
  const peer=new root.PiuPeer.Peer('single:10',{name:'Test',avatar:'assets/img/avatar/default.webp'},[{key:'song|0',songKey:'song',chart:0,type:'pump-single',meter:10}]);
  return {peer,timers,intervals,fire:ms=>{for(const [id,timer]of [...timers])if(timer.ms===ms){timers.delete(id);timer.cb();}}};
}
test('one ICE server error never disconnects a healthy route; diagnostics exclude addresses and credentials',async()=>{
  const {peer,intervals}=fixture();await peer.configure();
  peer.pc.onicecandidateerror({url:'turn:private.example',errorCode:401,errorText:'sensitive'});
  assert.equal(peer.closed,false);peer.pc.connectionState='connected';peer.pc.onconnectionstatechange();
  assert.equal(peer.closed,false);await peer.inspectRoute();assert.equal(peer.diagnostics().route,'relay');
  const text=JSON.stringify(peer.diagnostics());for(const value of ['temporary-name','temporary-password','private.example','sensitive','127.0.0.1'])assert.ok(!text.includes(value));
  peer.disconnect('done');assert.equal(intervals.size,0);
});
test('failed ICE reports relay authorization only when no relay candidate was available',async()=>{
  const {peer,timers}=fixture();await peer.configure();
  peer.pc.onicecandidateerror({url:'turn:relay.example',errorCode:401});
  peer.pc.iceConnectionState='failed';peer.pc.oniceconnectionstatechange();
  assert.equal(peer.closed,true);assert.match(peer.state.reason,/autorizar/);assert.equal(timers.size,0);
});
test('temporary disconnection has a grace period and reconnection cancels its timeout',async()=>{
  const {peer,timers,fire}=fixture();await peer.configure();
  peer.pc.iceConnectionState='disconnected';peer.pc.oniceconnectionstatechange();assert.equal(peer.closed,false);
  peer.pc.iceConnectionState='connected';peer.pc.oniceconnectionstatechange();fire(12000);
  assert.equal(peer.closed,false);assert.equal(timers.size,0);
  peer.pc.iceConnectionState='disconnected';peer.pc.oniceconnectionstatechange();fire(12000);assert.equal(peer.closed,true);
});
test('silent initial failure ends the peer instead of waiting forever',async()=>{
  const {peer,fire}=fixture();await peer.configure();peer.startConnectionTimeout();fire(45000);
  assert.equal(peer.closed,true);assert.match(peer.state.reason,/rota alternativa/);
});
test('cancelling ICE gathering rejects promptly and clears all timers',async()=>{
  const {peer,timers,intervals}=fixture();await peer.configure();
  const rejected=assert.rejects(()=>peer.gather(),/cancelado/);peer.disconnect('cancelled');await rejected;
  assert.equal(timers.size,0);assert.equal(intervals.size,0);
});
test('empty completed gathering cannot produce a misleading invitation',async()=>{
  const {peer}=fixture();await peer.configure();peer.pc.iceGatheringState='complete';peer.pc.localDescription.sdp='v=0\r\n';
  await assert.rejects(()=>peer.gather(),/rota alternativa/);assert.equal(peer.closed,true);
});
