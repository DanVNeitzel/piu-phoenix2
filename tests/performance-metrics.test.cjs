const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const ctx=vm.createContext({});vm.runInContext(fs.readFileSync(require.resolve('../assets/js/performance-metrics.js'),'utf8'),ctx);
const {summarize}=ctx.PiuPerformanceMetrics;
test('60 and high refresh render cadence count actual frames without a 60 FPS cap',()=>{
  for(const hz of [60,75,120,144]){
    const result=summarize(Array(600).fill(1000/hz));
    assert.ok(Math.abs(result.fps-hz)<.001);assert.ok(Math.abs(result.low-hz)<.001);assert.equal(result.quality,'good');
  }
});
test('slow frames influence weighted average, one percent low and fluency rating',()=>{
  assert.equal(summarize(Array(300).fill(1000/45)).quality,'fair');
  assert.equal(summarize(Array(300).fill(1000/25)).quality,'limited');
  const values=Array(594).fill(1000/60).concat(Array(6).fill(100));
  const result=summarize(values);assert.equal(result.low,10);assert.equal(result.drops,1);
  assert.ok(result.fps<60);assert.equal(result.frames,600);
});
test('invalid intervals cannot create a passing result without completed frames',()=>{
  assert.equal(summarize([NaN,Infinity,0,-1]),null);
});
