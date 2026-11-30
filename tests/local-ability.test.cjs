const assert = require('node:assert/strict');
const {existsSync} = require('node:fs');
const {resolve} = require('node:path');
const {test} = require('node:test');
require('../assets/js/local-records.js');

const record = (overrides = {}) => ({
  ssc:'song.ssc', chart:0, type:'pump-single', level:'10', score:900000, ...overrides
});

test('scores the strongest 20 individual charts, replacing a weaker duplicate', () => {
  const legacy = record({chart:21, type:'pump-halfdouble', level:'22'});
  const records = Array.from({length:21}, (_,chart) => record({chart}));
  records.push(legacy, record({chart:15, score:1000000}));
  const ability = LocalRecords.ability(records);
  assert.equal(ability.limit,20);
  assert.equal(ability.entries.length,20);
  assert.equal(ability.total,178+100+18*81);
  assert.deepEqual(ability.entries[0],{record:legacy,points:178,style:'Half Double'});
  assert.equal(ability.entries.filter(entry=>entry.record.chart===15).length,1);
});

test('excludes practice rates, autoplay, co-op and failed results', () => {
  for (const overrides of [
    {playback:1.2},{playback:.9},{autoplay:true},{config:{autoplay:true}},
    {type:'pump-double',coop:{count:2}},{type:'pump-routine'},{passed:false},{broken:true},
    {grade:'xSS'},{level:'invalid'}
  ]) {
    assert.equal(LocalRecords.abilityPoints(record(overrides)),0);
  }
  assert.equal(LocalRecords.abilityPoints(record({playback:1,type:'pump-double'})),81);
});

test('local rank milestones use only existing icons and cap at the last badge', () => {
  assert.equal(LocalRecords.abilityRank(0),null);
  assert.equal(LocalRecords.abilityRank(124).nextAt,125);
  assert.equal(LocalRecords.abilityRank(125).label,'Faixa local 2');
  const ranks = Array.from({length:31}, (_,i) => LocalRecords.abilityRank(i*125 || 1));
  assert.equal(new Set(ranks.map(rank=>rank.icon)).size,31);
  for (const {icon} of ranks) assert.ok(existsSync(resolve(__dirname,'..',icon)),icon);
  assert.deepEqual(LocalRecords.abilityRank(100000),ranks.at(-1));
  assert.equal(ranks.at(-1).nextAt,null);
});
