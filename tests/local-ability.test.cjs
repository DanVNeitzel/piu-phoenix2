require('../assets/js/image-assets.js');
﻿const assert = require('node:assert/strict');
const {existsSync} = require('node:fs');
const {resolve} = require('node:path');
const {test} = require('node:test');
require('../assets/js/local-data.js');
require('../assets/js/local-records.js');
require('../assets/js/player-titles.js');
const record = (overrides = {}) => ({ssc:'song.ssc',chart:0,type:'pump-single',level:'10',score:900000,...overrides});
test('Top 50 deduplicates charts and ranks Single, Double and general independently',()=>{
 const records=Array.from({length:60},(_,chart)=>record({chart}));
 records.push(record({chart:15,score:1000000}),record({chart:60,type:'pump-double',level:'22'}));
 const ratings=LocalRecords.ratings(records);
 assert.equal(ratings.total.limit,50);
 assert.equal(ratings.total.entries.length,50);
 assert.equal(ratings.total.total,178+100+48*81);
 assert.equal(ratings.single.total,100+49*81);
 assert.equal(ratings.double.total,178);
 assert.notEqual(ratings.total.total,ratings.single.total+ratings.double.total);
 assert.equal(ratings.total.entries.filter(e=>e.record.chart===15).length,1);
});
test('excludes practice, autoplay, co-op, Half Double and failed results',()=>{
 for(const overrides of [{playback:1.2},{playback:.9},{autoplay:true},{config:{autoplay:true}},{type:'pump-double',coop:{count:2}},{type:'pump-routine'},{type:'pump-halfdouble'},{passed:false},{broken:true},{grade:'xSS'},{level:'invalid'}])assert.equal(LocalRecords.abilityPoints(record(overrides)),0);
 assert.equal(LocalRecords.abilityPoints(record({playback:1,type:'pump-double'})),81);
});
test('badge boundaries, all 36 icons and final tier',()=>{
 assert.equal(LocalRecords.abilityRank(9999),null);
 assert.equal(LocalRecords.abilityRank(10000).label,'BRONZE 1');
 assert.equal(LocalRecords.abilityRank(12499).label,'BRONZE 5');
 assert.equal(LocalRecords.abilityRank(12500).label,'SILVER 1');
 assert.equal(LocalRecords.abilityRank(15400).label,'GOLD 3');
 for(const [,start,step] of PiuTitles.tiers)for(let i=0;i<(step?5:1);i++)assert.ok(existsSync(resolve(__dirname,'..',LocalRecords.abilityRank(start+i*step).icon)));
 assert.equal(LocalRecords.abilityRank(20000).label,'ABYSS ABSOLUTE');
 assert.equal(LocalRecords.abilityRank(100000).nextAt,null);
});
