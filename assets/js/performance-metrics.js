/* Frame intervals from completed engine renders, excluding loading and warmup. */
(function(root){
  'use strict';
  function summarize(intervals){
    const values=intervals.filter(n=>Number.isFinite(n)&&n>0);
    if(!values.length)return null;
    const elapsed=values.reduce((a,b)=>a+b,0),sorted=[...values].sort((a,b)=>b-a);
    const lows=sorted.slice(0,Math.max(1,Math.ceil(sorted.length*.01)));
    const fps=values.length*1000/elapsed,low=1000/(lows.reduce((a,b)=>a+b,0)/lows.length);
    const drops=values.filter(n=>n>34).length/values.length*100;
    return {fps,low,drops,frames:values.length,duration:elapsed,
      quality:fps>=55&&drops<=5?'good':fps>=40&&drops<=15?'fair':'limited'};
  }
  root.PiuPerformanceMetrics={summarize};
})(globalThis);
