require('../assets/js/image-assets.js');
const assert=require('node:assert/strict');
const {existsSync}=require('node:fs');
const {resolve}=require('node:path');
const {test}=require('node:test');
require('../assets/js/command-icons.js');
test('exact command mappings resolve to supplied assets',()=>{
  const cases=[...Array.from({length:6},(_,i)=>['speed',i+1]),['speed','+0.5X'],
    ...[-100,-10,-1,1,10,100].map(v=>['auto',v]),['display','dark'],['display','VANISH'],['display','FD'],['display','RANDOM NOTE'],['judge','HJ'],
    ...['vanish','fd','hj','randomNote'].map(v=>['modifier',v]),
    ...['EXCEED2-OLD','EXCEED2-FLOWERCARD','FIESTA-DRUM','FIESTA-LIGHTING','FIESTA-MISSILE','FIESTA-SOCCER','FIESTAEX-BASIC','NX2-DOG','NX2-E-FIRE','NX2-E-ICE','NX2-E-WIND','NX2-SHEEP','NX2-YASANGMA','PREMIERE','ZERO-CANOND','ZERO-EASY','ZERO-MUSICAL','ZERO-POKER','ZERO-SLIME','NX','NX2','NXA','FIESTA','FIESTA2','PRIME','PRIME2','XX','PHOENIX'].map(v=>['noteskin',v])];
  for(const [category,value]of cases){const path=PiuCommandIcons.source(category,value);assert.ok(path,category+' '+value);assert.ok(existsSync(resolve(__dirname,'..',decodeURIComponent(path))),path);}
});
test('unmatched values never borrow an icon for a different setting',()=>{
  for(const [category,value]of [['speed',2.5],['speed',7],['speed',null],['auto',300],['noteskin','PHOENIX2'],['modifier','autoplay'],['display','off'],['display','on'],['display','__proto__'],['modifier','constructor'],['noteTiming','ms'],['offset',1],['unknown','HJ']])assert.equal(PiuCommandIcons.source(category,value),null);
});
