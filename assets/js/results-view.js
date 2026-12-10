/* Phoenix-style results, comparing a local best or an online opponent. */
(function (root) {
  'use strict';
  const view = document.getElementById('performance');
  const byId = id => document.getElementById(id);
  const promotion = byId('resultAbilityPromotion');
  let promotionPending = false, promotionTimer;
  const ranks = ['SSS+','SSS','SS+','SS','S+','S','AAA+','AAA','AA+','AA','A+','A','B','C','D','F'];
  const plates = {UG:'1_ug',PG:'2_pg',EG:'3_eg',SG:'4_sg',MG:'5_mg',TG:'6_tg',FG:'7_fg',RG:'8_rg'};
  const plateNames = {UG:'ULTIMATE GAME',PG:'PERFECT GAME',EG:'EXTREME GAME',SG:'SUPERB GAME',MG:'MARVELOUS GAME',TG:'TALENTED GAME',FG:'FAIR GAME',RG:'ROUGH GAME'};
  let scoreFrame = null,countTimer=null,renderCount = null,resultVersion = 0,awardRevealVersion = -1,leaving=false;
  let countFinished=Promise.resolve(),resolveCountFinished=()=>{};
  let promotionFinished=Promise.resolve(),resolvePromotionFinished=()=>{};
  let countEntries=[],comparisonSignature=null;
  let retryConfig = null;
  const resultTheme=root.PiuResultAssets.audio('theme');
  const countSound=root.PiuResultAssets.audio('count');
  function stopCountSound(){countSound.pause();countSound.currentTime=0;}
  const promotionSound=root.PiuResultAssets.audio('promotion');
  function stopPromotionSound(){promotionSound.pause();promotionSound.currentTime=0;}
  const grayExports = new Map();
  const portrait = matchMedia('(orientation:portrait)');
  const mobileLandscape = matchMedia('(max-width:1023px) and (orientation:landscape)');
  const desktopResults = matchMedia('(min-width:1024px) and (orientation:landscape)');
  const wideResults = matchMedia('(min-width:1024px) and (max-height:599px) and (orientation:landscape)');
  function placeLevelBadge() {
    const badge=byId('resultLevelBadge');
    if(portrait.matches||mobileLandscape.matches||desktopResults.matches) view.querySelector('.result-titlebar').append(badge);
    else view.querySelector('.result-comparison').prepend(badge);
    placeResultDetails();
  }
  function placeResultDetails() {
    const current=view.querySelector('.result-current');
    const precision=view.querySelector('.result-accuracy');
    const field=byId('resultAutoplayModifier');
    const inField=mobileLandscape.matches && view.dataset.autoplay==='true';
    precision.classList.remove('result-modifier');
    current.insertBefore(precision,byId('gradeResult'));
    field.hidden=!inField;
    if(inField) field.append(byId('resultOutcome'));
    else current.querySelector('.result-plate-slot').after(byId('resultOutcome'));
    const extraParent=view.dataset.onlineMatch==='true'
      ?wideResults.matches?current:desktopResults.matches?view.querySelector('.result-comparison'):portrait.matches?view.querySelector('.result-evaluation'):view.querySelector('.result-best')
      :desktopResults.matches&&!wideResults.matches?view.querySelector('.result-evaluation'):view.querySelector('.result-best');
    for(const id of ['resultNoteTiming','resultAbility'])extraParent.append(byId(id));
  }
  portrait.addEventListener('change',placeLevelBadge);
  mobileLandscape.addEventListener('change',placeLevelBadge);
  desktopResults.addEventListener('change',placeLevelBadge);
  wideResults.addEventListener('change',placeLevelBadge);
  placeLevelBadge();
  async function exportGrade(image,size={}) {
    const source = image.currentSrc || image.src;
    const gray=image.classList.contains('grade-broken');
    const style=getComputedStyle(image),background=image.classList.contains('result-background');
    const width=size.width||image.clientWidth||image.naturalWidth,height=size.height||image.clientHeight||image.naturalHeight;
    const fit=style.objectFit==='cover'?'slice':'meet';
    const brightness=background?Number(style.filter.match(/brightness\(([^)]+)\)/)?.[1]||1):1;
    const saturation=background?Number(style.filter.match(/saturate\(([^)]+)\)/)?.[1]||1):1;
    const key=source+'|'+width+'x'+height+'|'+gray+'|'+fit+'|'+brightness+'|'+saturation;
    if (!grayExports.has(key)) {
      grayExports.set(key, (async () => {
        await image.decode();
        const response = await fetch(source);
        if (!response.ok) throw new Error('Não foi possível exportar a grade.');
        const blob = await response.blob();
        const data = await new Promise((resolve,reject) => {
          const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob);
        });
        // html2canvas lacks CSS filters/object-fit. Bake both into the image.
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '"><defs><filter id="gray" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope=".936" intercept="-.1"/><feFuncG type="linear" slope=".936" intercept="-.1"/><feFuncB type="linear" slope=".936" intercept="-.1"/></feComponentTransfer></filter><filter id="tone" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="'+saturation+'"/><feComponentTransfer><feFuncR type="linear" slope="'+brightness+'"/><feFuncG type="linear" slope="'+brightness+'"/><feFuncB type="linear" slope="'+brightness+'"/></feComponentTransfer></filter></defs><image width="100%" height="100%" preserveAspectRatio="xMidYMid '+fit+'"' + (gray ? ' filter="url(#gray)"' : background ? ' filter="url(#tone)"' : '') + ' href="' + data + '"/></svg>';
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      })());
    }
    try{return await grayExports.get(key);}catch(error){grayExports.delete(key);throw error;}
  }
  function normalizedGrade(value) {
    const grade = String(value || '').replace(/^x/i,'').replace(/_plus/gi,'+').replace(/\s/g,'').toUpperCase();
    return ranks.includes(grade) ? grade : 'F';
  }
  function gradeImage(value) {
    const grade = normalizedGrade(value);
    const filename=grade==='C'?'C':grade.toLowerCase().replace('+','_plus');
    return 'assets/img/phx2/grades/' + filename + '.webp';
  }
  function gradeClass(value, broken = false) {
    return broken && normalizedGrade(value) !== 'F' ? 'grade-broken' : '';
  }
  function rank(image, value, broken = false) {
    const grade = normalizedGrade(value);
    image.hidden = false; image.src = gradeImage(grade,broken);
    image.alt = grade + (broken ? ' — Vida esgotada' : ' — Stage Pass');
    image.classList.remove('grade-out','grade-broken','grade-cyan');
    const className = gradeClass(grade,broken); if (className) image.classList.add(className);
  }
  function plate(image, code, broken = false) {
    image.hidden = !plates[code] || broken;
    if (image.hidden) { image.removeAttribute('src'); image.alt = ''; return; }
    const path='assets/img/phx2/plates/' + plates[code] + '.png';
    image.src = root.PiuImageAssets?.resolve(path)||path;
    image.alt = plateNames[code]; image.classList.remove('plate-out');
  }
  const number = value => Number.isFinite(Number(value)) ? Math.max(0,Math.floor(Number(value))) : 0;
  const scoreText = value => String(Math.min(1000000,number(value))).padStart(7,'0');
  const countText = value => value === undefined || value === null || !Number.isFinite(Number(value)) ? '—' : String(number(value)).padStart(3,'0');
  function accuracy(perf) {
    const total=LocalRecords.judgments(perf);
    if(total<=0)return '—';
    const weighted=number(perf.p)+.6*number(perf.gr)+.2*number(perf.go)+.1*number(perf.b);
    return (Math.min(100,100*weighted/total)).toLocaleString((window.PiuI18n?.language || 'pt-BR'),{minimumFractionDigits:2,maximumFractionDigits:2})+'%';
  }
  function progress(node, current, previous, label, lowerIsBetter=false) {
    const available=Number.isFinite(current) && Number.isFinite(previous);
    node.hidden=!available;
    if(!available)return;
    const delta=current-previous;
    node.textContent=(delta>0?'+':delta<0?'−':'±')+Math.abs(delta).toLocaleString((window.PiuI18n?.language || 'pt-BR'))+' '+label;
    node.classList.toggle('is-improved',lowerIsBetter?delta<0:delta>0);
    node.classList.toggle('is-worse',lowerIsBetter?delta>0:delta<0);
  }
  function enableActions() {
    leaving=false;
    byId('resultNext').disabled=false;byId('resultExport').disabled=false;
    byId('resultRetry').disabled=!retryConfig;
  }
  async function retry() {
    if(root.PiuOnlineResults?.isActive()){await root.PiuOnlineResults.returnToSelection();return;}
    if(!retryConfig || !await fadeOut())return;
    try {
      sessionStorage.setItem('piu_single_config',JSON.stringify(retryConfig));
      sessionStorage.removeItem('piu_single_result');
      stopTheme();
      location.href='localStage.html';
    } catch(error) {
      enableActions();view.classList.remove('results-leaving');
      byId('resultSaveError').hidden=false;
      byId('resultSaveError').textContent='Não foi possível iniciar novamente. Tente outra vez.';
    }
  }
  function clearPromotion() {
    clearTimeout(promotionTimer);
    stopPromotionSound();
    promotionPending = false;
    promotion.hidden = true;
    resolvePromotionFinished();
  }
  function prepareAwardImages() {
    const images=[...view.querySelectorAll('.result-rank,.result-plate')].filter(image=>!image.hidden);
    if(promotionPending)images.push(byId('resultPromotionRank'));
    // Warm images in parallel; displaying the final result never waits on decoding.
    for(const image of images){
      image.decoding='async';
      Promise.resolve().then(()=>image.decode?.()).catch(()=>{});
    }
  }
  function revealAwards() {
    if(renderCount!==null || leaving || !document.body.classList.contains('results-active') ||
       !view.classList.contains('awards-pending') || awardRevealVersion===resultVersion)return;
    awardRevealVersion=resultVersion;
    view.classList.remove('awards-pending');view.classList.add('awards-ready');
    if(promotionPending && !leaving){
      promotionPending = false;
      promotionFinished=new Promise(resolve=>{resolvePromotionFinished=resolve;});
      promotion.hidden = false;
      promotionSound.play().catch(()=>{});
      promotionTimer = setTimeout(()=>{promotion.hidden=true;resolvePromotionFinished();},2400);
    }
  }
  function finishCount() {
    clearTimeout(countTimer);countTimer=null;
    stopCountSound();
    if(scoreFrame!==null)cancelAnimationFrame(scoreFrame);
    scoreFrame=null;renderCount?.(1);renderCount=null;countEntries=[];
    view.classList.remove('rival-awards-pending');
    resolveCountFinished();
    revealAwards();
  }
  async function whenCountFinished() {
    while(renderCount!==null)await countFinished;
  }
  async function whenPresentationFinished() {
    const version=resultVersion;
    const active=()=>version===resultVersion&&!leaving&&document.body.classList.contains('results-active');
    await whenCountFinished();
    if(!active())return false;
    // Failed or stalled images must not hold the result screen indefinitely.
    let timeout;
    try{
      await Promise.race([
        Promise.all([...view.querySelectorAll('img')].filter(image=>image.getClientRects().length&&getComputedStyle(image).visibility!=='hidden')
          .map(image=>image.decode().catch(()=>{}))),
        new Promise(resolve=>{timeout=setTimeout(resolve,4000);})
      ]);
    }finally{clearTimeout(timeout);}
    do{
      await whenCountFinished();
      if(!active())return false;
      // Include the grade/plate entrance and promotion, but never decorative loops.
      const animations=view.getAnimations({subtree:true}).filter(animation=>
        !['finished','idle'].includes(animation.playState)&&Number.isFinite(animation.effect?.getComputedTiming().endTime));
      await Promise.all([promotionFinished,...animations.map(animation=>animation.finished.catch(()=>{}))]);
      if(!active())return false;
    }while(renderCount!==null);
    return true;
  }
  function makeCounters(entries) {
    return entries.map(({node,value,format})=>{
      const textNode=document.createTextNode('');
      node.replaceChildren(textNode);
      return {textNode,value,format,lastText:'',finalText:format(value)};
    });
  }
  function animateNumbers(entries) {
    countFinished=new Promise(resolve=>{resolveCountFinished=resolve;});
    countEntries=makeCounters(entries);
    renderCount=progress=>{
      for(const counter of countEntries){
        const text=progress===1?counter.finalText:counter.format(counter.value*progress);
        if(text!==counter.lastText){counter.textNode.data=text;counter.lastText=text;}
      }
    };
    if(matchMedia('(prefers-reduced-motion:reduce)').matches){finishCount();return;}
    renderCount(0);
    countSound.play().catch(()=>{});
    const started=performance.now(),version=resultVersion;
    function animate(time){
      if(version!==resultVersion || renderCount===null)return;
      const progress=Math.min(1,(time-started)/2400);
      renderCount(1-(1-progress)**2);
      if(progress<1)scoreFrame=requestAnimationFrame(animate);
      else finishCount();
    }
    scoreFrame=requestAnimationFrame(animate);
    // Finalize even if animation frames are throttled or interrupted by the browser.
    countTimer=setTimeout(()=>{if(version===resultVersion)finishCount();},2600);
  }
  const comparisonKey=perf=>perf?JSON.stringify(['p','gr','go','b','m','maxCombo'].map(key=>perf[key]??null)):null;
  function animateRival(perf) {
    if(!perf||leaving||!view.classList.contains('online-match-results'))return;
    const signature=comparisonKey(perf);if(signature===comparisonSignature)return;
    comparisonSignature=signature;
    const entries=[{node:byId('resultBestScore'),value:LocalRecords.score(perf),format:scoreText}];
    for(const [key,id]of [['p','resultBestPerfect'],['gr','resultBestGreat'],['go','resultBestGood'],['b','resultBestBad'],['m','resultBestMiss'],['maxCombo','resultBestCombo']]){
      entries.push({node:byId(id),value:number(perf[key]),format:countText});
    }
    view.classList.add('rival-awards-pending');
    prepareAwardImages();
    if(renderCount!==null){
      const nodes=new Set(entries.map(entry=>entry.node));
      countEntries=countEntries.filter(counter=>!nodes.has(counter.textNode.parentNode)).concat(makeCounters(entries));
      // Join the current count; do not restart the player's score or its sound.
      // New entries are advanced by the next shared frame.
    }else animateNumbers(entries);
  }
  let themeBlocked=false,themePlayVersion=0;
  function stopTheme(){themePlayVersion++;themeBlocked=false;resultTheme.pause();resultTheme.currentTime=0;}
  function startTheme(){
    const version=++themePlayVersion;themeBlocked=false;
    resultTheme.play().catch(error=>{
      if(version===themePlayVersion&&error.name==='NotAllowedError'&&!leaving&&document.body.classList.contains('results-active'))themeBlocked=true;
    });
  }
  function playTheme(){stopMusicPreview();resetAudio();startTheme();}
  function resumeTheme(event){
    if(event.isTrusted&&themeBlocked&&!leaving&&!document.hidden&&document.body.classList.contains('results-active'))startTheme();
  }
  document.addEventListener('pointerdown',resumeTheme,true);
  document.addEventListener('keydown',resumeTheme,true);
  async function fadeOut(){
    if(leaving || !document.body.classList.contains('results-active') || root.PiuScoreShare?.isBusy())return false;
    leaving=true;
    root.PiuTitleUnlock?.cancel();
    finishCount();
    clearPromotion();
    stopCountSound();
    const version=resultVersion;
    byId('resultNext').disabled=true;byId('resultExport').disabled=true;
    byId('resultRetry').disabled=true;
    view.classList.remove('results-revealing');view.classList.add('results-leaving');
    await new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion:reduce)').matches?0:600));
    return leaving && version===resultVersion && document.body.classList.contains('results-active');
  }
  function close() {
    grayExports.clear();
    root.PiuTitleUnlock?.cancel();
    root.PiuNextStage?.cancel();
    root.PiuOnlineResults?.close();
    clearPromotion();
    retryConfig=null;enableActions();
    view.classList.remove('results-revealing','results-leaving','awards-pending','awards-ready');
    finishCount();stopTheme();document.body.classList.remove('results-active');
    requestAnimationFrame(() => document.querySelector('#online-song .listSong.active:not(.wheel-ghost)')?.focus({preventScroll:true}));
  }
  function show(incoming) {
    grayExports.clear();
    void root.PiuResultAssets.prepare();
    root.PiuTitleUnlock?.cancel();
    root.PiuJudgmentArt?.prepare();root.PiuNextStage?.prepare();
    root.PiuNextStage?.cancel();
    root.PiuOnlineResults?.close();
    clearPromotion();
    const config=incoming.config || {};
    view.dataset.onlineMatch=String(!!config.online);
    view.dataset.playMode = config.playMode === 'basic' ? 'basic' : 'full';
    retryConfig=config.record && config.sscpath && config.mp3path ? JSON.parse(JSON.stringify(config)) : null;
    enableActions();
    view.classList.remove('results-leaving','awards-pending','awards-ready');
    finishCount();view.dataset.resultVersion=String(++resultVersion);
    view.classList.add('awards-pending');
    const perf = incoming.performance;
    const score = Math.max(0,Math.min(1000000,number(incoming.score ?? LocalRecords.score(perf))));
    const broken = LocalRecords.isBroken(incoming);
    const passed = !broken && LocalRecords.judgments(perf) > 0 && incoming.passed !== false;
    const result = {...incoming,score,broken,passed,grade:LocalRecords.grade(score),plate:passed ? LocalRecords.plate({...perf,broken}) : ''};
    const rivalPerformance=config.online?incoming.onlineResult?.opponent?.result:null;
    comparisonSignature=comparisonKey(rivalPerformance);
    let personalBest=incoming.previousBest;
    if (!Object.hasOwn(incoming,'previousBest')) { try { personalBest = LocalRecords.best(incoming); } catch (_) { personalBest = null; } }
    const best = config.online?(rivalPerformance?{...LocalRecords.evaluate(rivalPerformance),performance:rivalPerformance}:null):personalBest;
    const autoplay = incoming.autoplay === true || config.autoplay === true;
    const ability = incoming.ability;
    const abilitySummary = byId('resultAbility');
    abilitySummary.hidden = !root.PiuProfiles.hasProgression(config.profileId) || autoplay || !passed || !Number.isSafeInteger(ability?.total);
    if (!abilitySummary.hidden) {
      const rank = LocalRecords.abilityRank(ability.total);
      const badge = byId('resultAbilityRank');
      badge.hidden = !rank;
      if (rank) {
        badge.src = rank.icon;
        badge.alt = rank.label;
      }
      const gain = ability.gain;
      if (view.dataset.playMode === 'full' && rank && Number.isSafeInteger(gain) && gain > 0 && gain <= ability.total &&
          LocalRecords.abilityRank(ability.total - gain)?.icon !== rank.icon) {
        const promotionRank = byId('resultPromotionRank');
        promotionRank.src = rank.icon;
        promotionRank.alt = rank.label;
        byId('resultPromotionPoints').textContent = ability.total.toLocaleString((window.PiuI18n?.language || 'pt-BR')) + ' pts';
        byId('resultPromotionGain').textContent = '+' + gain.toLocaleString((window.PiuI18n?.language || 'pt-BR'));
        promotionPending = true;
      }
      byId('resultAbilityTotal').textContent = ability.total.toLocaleString((window.PiuI18n?.language || 'pt-BR')) + ' pts';
      byId('resultAbilityGain').textContent = ability.gain > 0 ? '+' + ability.gain.toLocaleString((window.PiuI18n?.language || 'pt-BR')) : '';
    }
    const timing = incoming.noteTiming;
    const timingSummary = byId('resultNoteTiming');
    timingSummary.hidden = autoplay || !timing || !(timing.fast + timing.onTime + timing.late);
    if (!timingSummary.hidden) {
      byId('resultTimingFast').textContent = timing.fast;
      byId('resultTimingOnTime').textContent = timing.onTime;
      byId('resultTimingLate').textContent = timing.late;
      byId('resultTimingAverage').textContent = (timing.averageMs > 0 ? '+' : '') + timing.averageMs + ' ms';
    }
    view.dataset.autoplay=String(autoplay);
    placeLevelBadge();
    const newRecord = !autoplay && passed && (incoming.newRecord ?? (!personalBest || score > personalBest.score));
    view.classList.toggle('has-no-best',!best);
    root.PiuCommand?.close();
    root.PiuMobileCommand?.close();
    root.PiuPrestart?.close();
    stopMusicPreview();
    document.querySelector('.bg-video')?.pause();
    document.body.classList.add('results-active');
    byId('performanceSong').textContent = result.title;
    byId('resultArtist').textContent = result.artist || '';
    byId('resultPlayerName').textContent = byId('nameUserGame')?.textContent || 'PIUWEB';
    byId('resultAvatar').src = byId('profileUserGame')?.src || 'assets/img/avatar/default.webp';
    const art = byId('resultBackground');
    art.onerror = () => {
      art.onerror = () => art.hidden = true;
      if (result.banner_path) art.src = result.banner_path; else art.hidden = true;
    };
    art.hidden = !(result.background_path || result.banner_path);
    if (!art.hidden) art.src = result.background_path || result.banner_path;
    else art.removeAttribute('src');
    const type = result.type || result.step_type || 'pump-single';
    const basicDifficulty = config.playMode === 'basic' ? config.basicDifficulty || '' : '';
    byId('stepType').textContent = basicDifficulty || (type === 'pump-single' ? 'SINGLE' : type === 'pump-halfdouble' ? 'HALF DOUBLE' : 'DOUBLE');
    byId('songLevel').textContent = String(result.level).padStart(2,'0');
    byId('resultLevelBadge').classList.toggle('double',type === 'pump-double');
    byId('resultLevelBadge').classList.toggle('half',type === 'pump-halfdouble');
    byId('resultLevelBadge').classList.toggle('single',type === 'pump-single');
    byId('resultLevelBadge').dataset.basicDifficulty = basicDifficulty;
    const coop=result.coop || result.config?.coop;
    byId('resultLevelBadge').classList.toggle('coop',!!coop);
    PiuCoop.applyBadge(byId('resultLevelBadge'),coop);
    byId('resultLevelBadge').setAttribute('aria-label',coop?'CO-OP · '+coop.count+' jogadores · pontuação da equipe':byId('stepType').textContent+' '+result.level);
    const equippedTitle=root.PiuTitles.equipped();
    byId('resultPlayerTitle').hidden=!coop&&!equippedTitle;
    byId('resultPlayerTitle').textContent=coop?coop.count+' JOGADORES · EQUIPE':equippedTitle?.name||'';
    document.querySelector('.result-actions>span').textContent=coop?'CO-OP · PONTUAÇÃO DA EQUIPE':'SINGLE PLAYER · RECORDES LOCAIS';
    PiuLevelArt.badge(byId('resultLevelBadge'),byId('stepType'),byId('songLevel'),
      coop?'CO-OP':byId('stepType').textContent,coop?'×'+coop.count:String(result.level).padStart(2,'0'));
    byId('resultScoreLabel').textContent=coop?'PONTUAÇÃO DA EQUIPE':'SCORE';
    byId('resultAccuracy').textContent=accuracy(perf);
    byId('score').textContent = scoreText(score); byId('score').setAttribute('aria-live','off');
    rank(byId('gradeResult'),result.grade,broken); plate(byId('plateResult'),result.plate,broken);
    if (!passed && !broken) byId('gradeResult').alt = result.grade + ' — Sem resultado';
    byId('resultOutcome').textContent = broken ? '' : passed ? 'STAGE PASS' : 'SEM RESULTADO';
    byId('resultOutcome').hidden=broken&&!autoplay;
    byId('resultBreakExplanation').hidden=true;
    byId('resultBreakExplanation').textContent='';
    byId('resultOutcome').classList.toggle('is-broken',broken);
    if(autoplay){
      byId('resultOutcome').textContent='AUTOPLAY';
      document.querySelector('.result-actions>span').textContent='AUTOPLAY · PONTUAÇÃO NÃO SALVA';
    }
    byId('resultNewRecord').hidden = !newRecord;
    const delta = best ? score - best.score : null;
    const deltaFormatter=new Intl.NumberFormat(window.PiuI18n?.language || 'pt-BR',{maximumFractionDigits:0});
    const deltaText=value=>(delta>0?'+':delta<0?'−':'±')+deltaFormatter.format(Math.floor(value))+' pts';
    byId('resultDelta').textContent = delta === null ? 'SEM RECORDE ANTERIOR' : deltaText(Math.abs(delta));
    byId('resultDelta').title='Diferença em relação ao recorde anterior';
    byId('resultDelta').classList.toggle('is-negative',delta !== null && delta < 0);
    byId('resultBestScore').textContent = best ? scoreText(best.score) : '—';
    byId('resultBestGrade').hidden = !best; byId('resultBestEmpty').hidden = !!best;
    if (best) rank(byId('resultBestGrade'),LocalRecords.grade(best.score),LocalRecords.isBroken(best));
    plate(byId('resultBestPlate'),best?.plate,LocalRecords.isBroken(best));
    byId('resultBestOutcome').textContent = best ? 'RECORDE PESSOAL' : 'AINDA SEM RECORDE';
    byId('resultBestDate').textContent = best?.date && Number.isFinite(Date.parse(best.date)) ? new Date(best.date).toLocaleDateString((window.PiuI18n?.language || 'pt-BR')) : best ? 'Antes desta partida' : 'Sem recorde anterior';
    const previous = best?.performance || {};
    progress(byId('resultMissDelta'),perf.m,previous.m,'misses',true);
    progress(byId('resultComboDelta'),perf.maxCombo,best?.combo ?? previous.maxCombo,'max combo');
    byId('resultProgress').hidden=!best || (byId('resultMissDelta').hidden && byId('resultComboDelta').hidden);
    [['p','perfect','resultBestPerfect'],['gr','great','resultBestGreat'],['go','good','resultBestGood'],['b','bad','resultBestBad'],['m','miss','resultBestMiss'],['maxCombo','maxCombo','resultBestCombo']].forEach(([key,currentId,bestId]) => {
      byId(currentId).textContent = countText(perf[key]);
      byId(bestId).textContent = countText(key === 'maxCombo' ? best?.combo ?? previous.maxCombo : previous[key]);
    });
    const counters=[];
    const counter=(id,value,format)=>{
      if(value!==null&&value!==undefined&&Number.isFinite(Number(value)))counters.push({node:byId(id),value:Number(value),format});
    };
    counter('score',score,scoreText);
    if(best)counter('resultBestScore',best.score,scoreText);
    [['p','perfect','resultBestPerfect'],['gr','great','resultBestGreat'],['go','good','resultBestGood'],['b','bad','resultBestBad'],['m','miss','resultBestMiss'],['maxCombo','maxCombo','resultBestCombo']].forEach(([key,currentId,bestId])=>{
      counter(currentId,perf[key],countText);
      counter(bestId,key==='maxCombo'?best?.combo??previous.maxCombo:previous[key],countText);
    });
    if(delta!==null)counter('resultDelta',Math.abs(delta),deltaText);
    const autoSpeed = config.scrollMode === 'auto';
    byId('resultSpeedKind').textContent = autoSpeed ? 'AV' : 'SPEED';
    PiuControlMode.render(byId('resultControlMode'),!!config.useTouchInput);
    byId('songSpeed').textContent = autoSpeed ? String(config.autoVelocity || 300) : 'X' + (config.speed || 1);
    byId('bgaStatus').textContent = (config.bga || 'on').toUpperCase();
    byId('songRush').textContent = Math.round((config.playback || 1) * 100) + '%';
    byId('bgaStatus').parentElement.hidden = (config.bga || 'on').toLowerCase() === 'on';
    byId('songRush').parentElement.hidden = Number(config.playback || 1) === 1;
    byId('resultNoteskin').src = PiuGameSettings.skinImage(config.noteskin || PiuGameSettings.defaults().skin);
    byId('resultNoteskin').alt = 'Noteskin usada: ' + (config.noteskin || PiuGameSettings.defaults().skin);
    PiuCommandIcons.apply(byId('songSpeed').parentElement,'speed',autoSpeed?null:config.speed||1);
    PiuCommandIcons.apply(byId('resultNoteskin').parentElement,'noteskin',config.noteskin||PiuGameSettings.defaults().skin);
    PiuCommandIcons.apply(byId('bgaStatus').parentElement,'display',config.bga||'on');
    PiuCommandIcons.apply(byId('songRush').parentElement,'rush',config.playback||1);
    PiuCommandIcons.apply(document.querySelector('#performance .result-stage-break'),'stageBreak','OFF');
    PiuActiveModifiers.render(view.querySelector('.result-modifiers'),config,{tag:'div',exclude:['autoplay'],className:'active-command result-modifier'});
    byId('resultSaveError').hidden = !result.error; byId('resultSaveError').textContent = result.error || '';
    view.dataset.broken = String(broken);
    view.setAttribute('aria-label','Resultado de ' + result.title + ': ' + result.grade + ', ' + score + ' pontos, ' + byId('resultOutcome').textContent);
    view.classList.add('results-revealing');
    $('#performance').collapse('show'); window.scrollTo(0,0);
    const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
    view.classList.toggle('results-reduced-motion',reduced);
    prepareAwardImages();
    animateNumbers(counters);
    view.tabIndex = -1; requestAnimationFrame(() => view.focus({preventScroll:true}));
    playTheme();
    root.PiuFeaturePanels?.showReward(result);
    return result;
  }
  view.addEventListener('animationend',event=>{
    if(event.animationName==='result-fade-in')view.classList.remove('results-revealing');
  });
  document.addEventListener('keydown',event => {
    if(root.PiuScoreShare?.isBusy())return;
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
    if (!document.body.classList.contains('results-active') || document.querySelector('.modal.show,dialog[open]') || event.target.closest('input,select,textarea,[contenteditable]')) return;
    if (event.key === 'Enter' && event.target.closest('button,a')) return;
    if (['enter','escape','s'].includes(event.key.toLowerCase())) {
      event.preventDefault(); event.stopImmediatePropagation(); if (!event.repeat) byId('resultNext').click();
    }
  },true);
  root.PiuResults = {show,close,fadeOut,retry,isLeaving:()=>leaving,rank,plate,accuracy,gradeImage,gradeClass,exportGrade,finishCount,whenCountFinished,whenPresentationFinished,animateRival,playTheme,stopTheme};
  root.addEventListener('pagehide',stopCountSound);
  root.addEventListener('pagehide',stopPromotionSound);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){stopCountSound();stopPromotionSound();}
  });
})(globalThis);
