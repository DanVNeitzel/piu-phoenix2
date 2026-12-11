const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context=vm.createContext({URL});vm.runInContext(fs.readFileSync(require.resolve('../assets/js/library-media.js'),'utf8'),context);
const {url}=context.PiuLibraryMedia,published='https://danvneitzel.github.io/piu-songs/';
test('tilde song paths resolve to the repository for charts, audio and artwork',()=>{
  for(const file of ['Song ~Remix~.ssc','audio.mp3','Title.webp']){
    const path='./Songs/NEW TUNES/Song ~Remix~/'+file;
    const expected='https://raw.githubusercontent.com/danvneitzel/piu-songs/main/Songs/NEW%20TUNES/Song%20~Remix~/'+encodeURIComponent(file);
    assert.equal(url(path,published),expected);
    assert.equal(url(new URL(path,published).href,published),expected);
  }
});
test('other libraries and unrelated published paths retain their original origin',()=>{
  for(const base of ['https://other.test/piu-songs/','http://localhost/piu-songs/'])
    assert.equal(url('Songs/A ~B~/A.ssc',base),base+'Songs/A%20~B~/A.ssc');
  assert.equal(url('Songs/Normal/Normal.ssc',published),published+'Songs/Normal/Normal.ssc');
  assert.equal(url('difficulty-zone/single/8.json',published),published+'difficulty-zone/single/8.json');
});
test('absolute encoded paths are not encoded twice',()=>{
  const address='https://raw.githubusercontent.com/danvneitzel/piu-songs/main/Songs/Test%20A/Test%20A.ssc';
  assert.equal(url(address,published),address);
});
