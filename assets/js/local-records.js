/* Personal bests, independent of accounts and the server. */
(function (root) {
  'use strict';
  const storageKey = profileId => root.PiuProfiles?.storageKey('piu_single_records_v1',profileId) || 'piu_single_records_v1';
  const key = r => JSON.stringify([r.ssc, r.chart, r.playback || 1]);
  const abilityLimit = 50;
  const abilityStyles = {'pump-single':'Single','pump-double':'Double'};
  function valid(r) {
    return r && typeof r.ssc === 'string' && r.ssc.length > 0 &&
      Number.isInteger(r.chart) && r.chart >= 0 && typeof r.title === 'string' &&
      (r.playback === undefined || (Number.isFinite(r.playback) && r.playback > 0)) &&
      (r.broken === undefined || typeof r.broken === 'boolean') &&
      (r.passed === undefined || typeof r.passed === 'boolean') &&
      typeof r.type === 'string' && typeof r.level === 'string' &&
      Number.isInteger(r.score) && r.score >= 0 && r.score <= 1000000 &&
      Number.isInteger(r.combo) && r.combo >= 0 && typeof r.grade === 'string' &&
      typeof r.date === 'string' && Number.isFinite(Date.parse(r.date));
  }
  function read(profileId) {
    const key=storageKey(profileId),data=root.PiuLocalData;
    const records=data.readJSON(key,[],Array.isArray);
    if(!records.every(valid))data.report(key);
    return records.filter(valid).map(withCurrentPlate);
  }
  root.PiuLocalData.register(key=>/^piu_single_records_v1(?::player:[a-zA-Z0-9-]+)?$/.test(key),
    rows=>Array.isArray(rows)&&rows.length<=10000&&rows.every(valid),
    rows=>Array.isArray(rows)?rows.filter(valid):[]);

  function merge(incoming) {
    if (!Array.isArray(incoming) || incoming.length > 10000 || !incoming.every(valid)) {
      throw new Error('Arquivo de recordes inválido.');
    }
    const records = new Map(read().map(r => [key(r), r]));
    for (const source of incoming) {
      const r = withCurrentPlate(source);
      if (r.autoplay === true || r.config?.autoplay === true || isBroken(r) || r.passed === false) continue;
      const previous = records.get(key(r));
      if (!previous || r.score > previous.score) records.set(key(r), r);
    }
    const saved = [...records.values()];
    root.PiuLocalData.writeJSON(storageKey(), saved);
    root.document?.dispatchEvent(new Event('piu:recordschanged'));
    return saved;
  }
  function score(perf) {
    const total = perf.p + perf.gr + perf.go + perf.b + perf.m;
    if (!Number.isFinite(total) || total <= 0) return 0;
    return Math.max(0, Math.min(1000000, Math.floor(
      995000 * (perf.p + 0.6 * perf.gr + 0.2 * perf.go + 0.1 * perf.b) / total +
      5000 * perf.maxCombo / total)));
  }
  function grade(points) {
    const grades = [[995000,'SSS+'],[990000,'SSS'],[985000,'SS+'],[980000,'SS'],
      [975000,'S+'],[970000,'S'],[960000,'AAA+'],[950000,'AAA'],[940000,'AA+'],
      [920000,'AA'],[900000,'A+'],[800000,'A'],[700000,'B'],[600000,'C'],[500000,'D']];
    return (grades.find(g => points >= g[0]) || [0,'F'])[1];
  }
  function isBroken(record) {
    return record?.broken === true || record?.performance?.broken === true || /^x/i.test(record?.grade || '');
  }
  function judgments(perf) { return ['p','gr','go','b','m'].reduce((sum,name) => sum + (Number(perf[name]) || 0), 0); }
  function plate(perf) {
    if (isBroken(perf) || judgments(perf) === 0) return '';
    if (perf.gr === 0 && perf.go === 0 && perf.b === 0 && perf.m === 0) return 'PG';
    if (perf.go === 0 && perf.b === 0 && perf.m === 0) return 'UG';
    if (perf.b === 0 && perf.m === 0) return 'EG';
    if (perf.m === 0) return 'SG';
    return perf.m <= 5 ? 'MG' : perf.m <= 10 ? 'TG' : perf.m <= 20 ? 'FG' : 'RG';
  }
  function evaluate(perf) {
    const points = score(perf), broken = isBroken(perf);
    return {score:points, grade:grade(points), combo:perf.maxCombo, plate:plate(perf), broken,
      passed:judgments(perf) > 0 && !broken};
  }
  // Only reclassify legacy plates when every judgment count is available.
  function withCurrentPlate(record) {
    const names = ['p','gr','go','b','m'];
    const aliases = ['perfects','greats','goods','bads','misses'];
    const count = value => (typeof value === 'number' || typeof value === 'string' && /^\d+$/.test(value)) &&
      Number.isSafeInteger(Number(value)) && Number(value) >= 0;
    const counts = [names.map(name => record.performance?.[name]), aliases.map(name => record[name])]
      .find(values => values.every(count));
    if (!counts) return record;
    const perf = Object.fromEntries(names.map((name,i) => [name,Number(counts[i])]));
    const current = plate({...perf,broken:isBroken(record) || record.passed === false});
    return current === record.plate ? record : {...record,plate:current};
  }
  function best(chart) {
    const record = read().find(record => key(record) === key(chart) && !isBroken(record) && record.passed !== false);
    return record ? {...record, grade:grade(record.score)} : null;
  }
  function abilityPoints(record) {
    if (!Object.hasOwn(abilityStyles,record.type) || record.coop || record.config?.coop ||
        record.autoplay === true || record.config?.autoplay === true ||
        record.passed === false || isBroken(record) || (record.playback ?? 1) !== 1) return 0;
    const level = Number(record.level);
    if (!Number.isSafeInteger(level) || level <= 0 || !Number.isInteger(record.score) || record.score <= 0 || record.score > 1000000) return 0;
    return Math.round(level * 10 * (record.score / 1000000) ** 2);
  }
  function ability(records, mode = 'total') {
    if(records===undefined)records=root.PiuProfiles&&!root.PiuProfiles.hasProgression()?[]:read();
    const charts = new Map();
    for (const record of records) {
      if (mode !== 'total' && record.type !== 'pump-'+mode) continue;
      const points = abilityPoints(record);
      if (!points) continue;
      const id = key(record);
      if (points > (charts.get(id)?.points ?? 0)) {
        charts.set(id,{record,points,style:abilityStyles[record.type]});
      }
    }
    const entries = [...charts.values()].sort((a,b)=>b.points-a.points || b.record.score-a.record.score).slice(0,abilityLimit);
    return {entries,total:entries.reduce((sum,entry)=>sum+entry.points,0),limit:abilityLimit};
  }
  function abilityRank(total) {
    return root.PiuTitles?.badge(total) || null;
  }
  function ratings(records){return Object.fromEntries(['single','double','total'].map(mode=>[mode,ability(records,mode)]));}
  root.LocalRecords = { read, merge, score, grade, key, isBroken, judgments, plate, evaluate, withCurrentPlate, best, ability, abilityPoints, abilityRank, ratings };
})(globalThis);
