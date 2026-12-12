/*
 * # Copyright (C) Pedro G. Bascoy
# This file is part of piured <https://github.com/piulin/piured>.
#
# piured is free software: you can redistribute it and/or modify
# it under the terms of the GNU General Public License as published by
# the Free Software Foundation, either version 3 of the License, or
# (at your option) any later version.
#
# piured is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU General Public License for more details.
#
# You should have received a copy of the GNU General Public License
# along with piured. If not, see <http://www.gnu.org/licenses/>.
 *
 */

'use strict';
let engine = null;
let fpsCounter = null;
let gameplayBga = null;
let config = null;
let finished = false;
let onlineGame = null;
let gameplayProtected = false;
const touchPreview = new URLSearchParams(location.search).get('preview') === 'touchpad';
const noteTimingLabel = document.getElementById('game-note-timing');
const noteTiming = {fast:0,onTime:0,late:0,totalMs:0};
let noteTimingTimeout;
function protectGameplay() {return gameplayProtected && !touchPreview && !finished;}
window.addEventListener('keydown', event => {
    const refresh = event.key === 'F5' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'r');
    if (protectGameplay() && refresh) {
        event.preventDefault();
        event.stopImmediatePropagation();
    }
}, true);
window.addEventListener('beforeunload', event => {
    if (!protectGameplay()) return;
    event.preventDefault();
    event.returnValue = '';
});
function revealGameScreen(){
    requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.remove('stage-loading')));
}
function showStageLoadError(message){
    if (finished && config?.online) return;
    onlineGame?.cancel();
    fpsCounter?.stop();
    gameplayBga?.destroy();
    gameplayProtected = false;
    document.documentElement.classList.remove('stage-loading');
    gameStatus.textContent=message;
}
function updateAutoplayLabel(){
    const label=document.getElementById('game-autoplay');
    const judgment=engine?.stage?._playerStages[0]?.judgment?.object;
    if(!label || label.hidden || !judgment)return;
    judgment.userData.autoplayBaseY ??= judgment.position.y;
    judgment.position.y=judgment.userData.autoplayBaseY;
    engine.scene.updateMatrixWorld(true);engine.camera.updateMatrixWorld(true);
    // A fixed anchor below the digits stays visible through combo fades and bounces.
    const world=judgment.localToWorld(new THREE.Vector3(0,-1.65,0));
    const anchor=world.clone().project(engine.camera);
    const screenY=(1-anchor.y)*innerHeight/2;
    const targetY=Math.min(screenY,innerHeight-label.offsetHeight-24);
    if(targetY<screenY){
        // Reserve room below the combo on short landscape screens.
        const direction=new THREE.Vector3(anchor.x,1-targetY/innerHeight*2,.5).unproject(engine.camera).sub(engine.camera.position);
        const target=engine.camera.position.clone().addScaledVector(direction,(world.z-engine.camera.position.z)/direction.z);
        const delta=judgment.parent.worldToLocal(target).sub(judgment.parent.worldToLocal(world.clone()));
        judgment.position.add(delta);engine.scene.updateMatrixWorld(true);
    }
    label.style.left=Math.max(label.offsetWidth/2+8,Math.min(innerWidth-label.offsetWidth/2-8,(anchor.x+1)*innerWidth/2))+'px';
    label.style.top=Math.max(8,targetY)+'px';
}
function positionNoteTiming() {
    if (noteTimingLabel.hidden) return;
    const judgment = engine.stage._playerStages[0].judgment.object;
    engine.camera.updateMatrixWorld(true);
    const anchor = judgment.localToWorld(new THREE.Vector3(0,.34,0)).project(engine.camera);
    const halfWidth = noteTimingLabel.offsetWidth / 2 + 8;
    noteTimingLabel.style.left = Math.max(halfWidth,Math.min(innerWidth-halfWidth,(anchor.x+1)*innerWidth/2)) + 'px';
    noteTimingLabel.style.top = Math.max(noteTimingLabel.offsetHeight+8,(1-anchor.y)*innerHeight/2) + 'px';
}
function hideNoteTiming() {
    clearTimeout(noteTimingTimeout);
    noteTimingLabel.hidden = true;
}
function showNoteTiming(seconds) {
    const milliseconds = Math.round(seconds * 1000);
    const direction = milliseconds < -10 ? 'fast' : milliseconds > 10 ? 'late' : 'onTime';
    noteTiming[direction]++;
    noteTiming.totalMs += milliseconds;
    noteTimingLabel.dataset.direction = direction;
    noteTimingLabel.textContent = config.noteTiming === 'ms'
        ? (milliseconds > 0 ? '+' : '') + milliseconds + ' ms'
        : {fast:'FAST',onTime:'NO TEMPO',late:'LATE'}[direction];
    noteTimingLabel.hidden = false;
    positionNoteTiming();
    clearTimeout(noteTimingTimeout);
    noteTimingTimeout = setTimeout(hideNoteTiming,650);
}
function updateHudLayout(){
    const modifiers=document.getElementById('game-modifiers');
    const beside=matchMedia('(orientation:landscape) and (max-width:1023px), (orientation:landscape) and (pointer:coarse)').matches;
    modifiers.classList.toggle('game-modifiers-beside-stage',beside);
    const blocks=[...modifiers.children].filter(block=>!block.hidden);
    const stage=document.querySelector('.options-block-l').getBoundingClientRect();
    const size=blocks[0]?.getBoundingClientRect().height || 44;
    const gap=parseFloat(getComputedStyle(modifiers).rowGap) || 4;
    if(beside){
        const maxRows=Math.max(1,Math.floor((innerHeight*.4+gap)/(size+gap)));
        const columns=Math.max(1,Math.ceil(blocks.length/maxRows),Math.min(blocks.length,Math.floor((innerWidth*.25-stage.right)/(size+gap))));
        modifiers.style.setProperty('--game-modifier-columns',String(columns));
        modifiers.style.top=stage.top+'px';modifiers.style.left=(stage.right+gap)+'px';
        return;
    }
    const available=Math.min(innerHeight-stage.bottom-16,innerWidth>innerHeight?innerHeight:innerHeight*.35);
    const rows=Math.max(1,Math.min(blocks.length,Math.floor((available+gap)/(size+gap))));
    modifiers.style.setProperty('--game-modifier-rows',String(rows));
    modifiers.style.top=(stage.bottom+gap)+'px';modifiers.style.left=stage.left+'px';
}
if(touchPreview)document.documentElement.classList.remove('stage-loading');
let previewDisposed = false;
function disposePreview() {if (touchPreview && engine && !previewDisposed) {previewDisposed = true;gameplayBga?.destroy();engine.freeEngineResources();}}
function previewMessage(value) {if (touchPreview && window.parent !== window) window.parent.postMessage({type:'piu-touch-preview',...value},location.origin);}
const gameStatus = document.getElementById('game-status');
const pauseDialog = document.getElementById('game-pause');
const abandonDialog = document.getElementById('game-abandon-confirm');
const resumeButton = document.getElementById('game-resume');
let pausePending = Promise.resolve(), resuming = false, startWhenReady = null, pendingClear = null, completeStage = null;
function clearGameInput() {
    const inputs = new Set([...(engine?._onKeyDownList || []), ...(engine?._onTouchDownList || [])]);
    for (const input of inputs) {
        for (const pad of input.pads || []) for (const kind of ['dl','ul','c','ur','dr']) {
            pad[kind + 'KeyPressed'] = false; pad[kind + 'KeyHold'] = false;
        }
        input.touchEvents?.fill(null);
        input.clearTouches?.();
        input.clearCoop?.();
    }
}
function pauseGame() {
    if(config?.online){if(!finished&&!abandonDialog.open)abandonDialog.showModal();return;}
    if (finished || pauseDialog.open) return;
    if (engine) engine.paused = true;
    gameplayBga?.pause();
    hideNoteTiming();
    fpsCounter?.reset();
    clearGameInput();
    document.getElementById('game-pause-error').hidden = true;
    resumeButton.disabled = true; pauseDialog.showModal();
    const context = engine?.song?.context;
    pausePending = context?.state === 'running' ? context.suspend() : Promise.resolve();
    pausePending = pausePending.catch(error => {
        const message = document.getElementById('game-pause-error');
        message.textContent = 'Não foi possível pausar o áudio: ' + error.message; message.hidden = false;
    }).finally(() => { if (pauseDialog.open) {resumeButton.disabled = false; resumeButton.focus();} });
}
async function resumeGame() {
    if (finished || !pauseDialog.open || resuming) return;
    resuming = true; resumeButton.disabled = true;
    try {
        await pausePending;
        const context = engine?.song?.context;
        if (context && context.state !== 'closed') await context.resume();
        if (finished) return;
        clearGameInput(); fpsCounter?.reset(); if (engine) engine.paused = false;
        gameplayBga?.resume();
        pauseDialog.close(); document.getElementById('game-pause-button').focus();
        if (pendingClear) {const result = pendingClear; pendingClear = null; completeStage(result);}
        else if (startWhenReady) await startWhenReady();
    } catch(error) {
        if (engine) engine.paused = true;
        const message = document.getElementById('game-pause-error');
        message.textContent = 'Não foi possível continuar: ' + error.message; message.hidden = false;
    } finally {resuming = false; resumeButton.disabled = false;}
}
function returnFromOnlineBattle() {
    try {sessionStorage.removeItem('piu_single_config');sessionStorage.removeItem('piu_single_result');} catch(_) {}
    if(config?.online?.transport==='webrtc'&&parent!==window){parent.postMessage({type:'piu-invite-leave',band:config.online.band},location.origin);return;}
    location.replace('index.html#selection');
}
function endOnlineBattle() {
    gameplayBga?.destroy();
    finished=true;gameplayProtected=false;pendingClear=null;startWhenReady=null;
    clearGameInput();fpsCounter?.stop();hideNoteTiming();
    if(engine)engine.paused=true;
    const context=engine?.song?.context;
    if(context&&context.state!=='closed')context.close().catch(()=>{});
    if(abandonDialog.open)abandonDialog.close();
    if(pauseDialog.open)pauseDialog.close();
    document.getElementById('game-pause-button').hidden=true;
}
function leaveGame() {
    if (finished) return;
    finished = true; onlineGame?.leave(); clearGameInput();
    fpsCounter?.stop();
    gameplayBga?.destroy();
    if (touchPreview) {disposePreview();previewMessage({closed:true,saved:false});return;}
    if (engine) engine.paused = true;
    const context = engine?.song?.context;
    if (context && context.state !== 'closed') context.close().catch(()=>{});
    returnFromOnlineBattle();
}
document.getElementById('exit')?.addEventListener('click', pauseGame);
document.getElementById('game-pause-button').addEventListener('click', pauseGame);
resumeButton.addEventListener('click', resumeGame);
function cancelAbandon() {abandonDialog.close();document.getElementById('game-abandon').focus();}
document.getElementById('game-abandon').addEventListener('click', () => {
    if (!finished && !abandonDialog.open) {abandonDialog.showModal();document.getElementById('game-abandon-cancel').focus();}
});
document.getElementById('game-abandon-cancel').addEventListener('click', cancelAbandon);
document.getElementById('game-abandon-confirm-button').addEventListener('click', () => {
    document.getElementById('game-abandon-confirm-button').disabled = true;
    leaveGame();
});
abandonDialog.addEventListener('cancel', event => {event.preventDefault();cancelAbandon();});
pauseDialog.addEventListener('cancel', event => {event.preventDefault(); resumeGame();});
window.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation();
        if (!event.repeat) {
            if (abandonDialog.open) cancelAbandon();
            else if (window.PiuTouchEditor?.isOpen()) PiuTouchEditor.cancel();
            else pauseDialog.open ? resumeGame() : pauseGame();
        }
    } else if (pauseDialog.open) event.stopImmediatePropagation();
}, true);
window.addEventListener('pagehide', () => {
    gameplayBga?.destroy();
    fpsCounter?.stop();
    disposePreview();
    onlineGame?.leave();
    if (engine?.song?.context && engine.song.context.state !== 'closed') engine.song.context.close();
});
(async function () {
try {
    config = window.config || JSON.parse(sessionStorage.getItem(touchPreview ? 'piu_touch_preview_config' : 'piu_single_config') || 'null');
    if(config?.profileId)PiuProfiles.select(config.profileId);
    if(config?.online){
        config.autoplay=false;config.playback=1;config.hj=false;
        onlineGame=PiuOnlineGame.mount(config,()=>{
            const stage=engine?.stage?._playerStages[0];
            return stage?{...stage.judgment.performance,currentCombo:stage.judgment.comboCount}:null;
        },()=>{
            const judgment=engine?.stage?._playerStages[0]?.judgment?.object;
            if(!judgment)return null;
            const point=judgment.localToWorld(new THREE.Vector3(0,-1.65,0)).project(engine.camera);
            return {x:(point.x+1)*innerWidth/2,y:(1-point.y)*innerHeight/2};
        },endOnlineBattle);
        document.getElementById('game-pause-button').setAttribute('aria-label','Sair da partida online');
        document.getElementById('game-pause-button').title='Sair da partida online';
        document.getElementById('game-pause-button').innerHTML=PiuOnlineGame.exitIcon;
    }
    if (touchPreview) {
        document.body.classList.add('touch-preview');
        THREE.DefaultLoadingManager.onLoad = () => {PiuTouchEditor.refresh();previewMessage({ready:true});};
    }
    if (!config?.record || !config.sscpath || !config.mp3path) {
        location.replace('index.html');
    } else {
        await preloadEngineShaders(config.resourcePath);
        if (finished) return;
        gameplayProtected = true;
        document.getElementById('game-autoplay').hidden = config.autoplay !== true;
        if(config.autoplay===true)PiuCommandIcons.apply(document.getElementById('game-autoplay'),'modifier','autoplay');
        PiuActiveModifiers.render(document.querySelector('.options-block-r'),config,{tag:'p'});
        window.PIU_SSC = {path:config.resources + config.sscpath, text:config.sscContent};
        engine = new Engine({transparentBackground:true});
        fpsCounter = PiuGameplayFPS.mount(engine,touchPreview);
        let visualsReady = null;
        const stageConfig = new StageConfig(config.resources + config.sscpath, config.resources + config.mp3path, config.playback,
            config.offset, config.resourcePath, [config.noteskin], () => {
                const start = async () => {
                    if (finished) return;
                    if (engine.paused) {startWhenReady = start; return;}
                    await (visualsReady ??= Promise.all([engine.prepareVisuals(),gameplayBga?.ready]));
                    if (finished) return;
                    if (engine.paused) {startWhenReady = start; return;}
                    await engine.song.context.resume();
                    if (finished) return;
                    if (engine.paused) {startWhenReady = start; await engine.song.context.suspend(); return;}
                    startWhenReady = null;
                    if(onlineGame)revealGameScreen();
                    const startDate=onlineGame?await onlineGame.waitReady():new Date(Date.now()+1500);
                    if(finished)return;
                    engine.startPlayBack(startDate);
                    gameplayBga?.resume();
                    onlineGame?.scheduleReveal(startDate);
                    revealGameScreen();
                    gameStatus.textContent = '';
                    document.getElementById('start-game')?.remove();
                };
                if (engine.paused) {startWhenReady = start; return;}
                if (engine.song.context.state === 'running') {
                    start().catch(error => showStageLoadError(error.message)); return;
                }
                const button = document.createElement('button');
                button.id = 'start-game'; button.textContent = 'Iniciar partida';
                button.style.cssText = 'position:fixed;z-index:20;top:45%;left:50%;transform:translateX(-50%);padding:20px;font:20px system-ui';
                button.addEventListener('click', () => {
                    button.disabled = true;
                    start().catch(error => { showStageLoadError(error.message); button.disabled = false; });
                });
                if(onlineGame)onlineGame.showStart(button);else document.body.append(button);
                gameStatus.textContent = 'Tudo pronto. Toque em Iniciar partida.';
                revealGameScreen();
            });
        engine.configureStage(stageConfig);
        if(engine.song.levels[config.chartLevel].COOP){
            config.noteskin=PiuCoop.noteskin;config.randomNote=false;
            PiuActiveModifiers.render(document.querySelector('.options-block-r'),config,{tag:'p'});
        }
        engine.song.onLoadError = error => {
            showStageLoadError('Áudio indisponível. ' + (error?.message || 'Não foi possível carregar o arquivo da biblioteca.'));
            const retry = document.createElement('button');
            retry.type = 'button'; retry.textContent = 'Tentar novamente';
            retry.addEventListener('click', () => location.reload());
            const back = document.createElement('button');
            back.type = 'button'; back.textContent = 'Escolher outra música';
            back.addEventListener('click', leaveGame);
            gameStatus.append(document.createElement('br'), retry, ' ', back);
        };
        const style = engine.queryStageType(config.chartLevel);
        let input;
        PiuControlMode.render(document.getElementById('playControlMode'),!!config.useTouchInput);
        if (config.useTouchInput) {
            const single = style === 'pump-single';
            const half = style === 'pump-halfdouble';
            input = new TouchInputConfig((single ? 0.8 : half ? 0.65 : 0.55) * config.touchpadSize, 0, single ? -9 : half ? -10.5 : -12);
            engine.setCameraPosition(0, single ? -6 : half ? -7 : -8, single ? 17 : half ? 19 : 22);
            document.addEventListener('touchstart', event => {
                if (!engine.paused && !event.target.closest('button,dialog')) onTouchDown(event);
            }, {passive:false});
            document.addEventListener('touchend', event => {
                if (!engine.paused && !event.target.closest('button,dialog')) onTouchUp(event);
            }, {passive:false});
            document.addEventListener('touchcancel', event => {if (!engine.paused) onTouchUp(event);}, {passive:false});
        } else {
            input = new KeyInputConfig(config.leftKeyMap, config.rightKeyMap);
            window.addEventListener('keydown', event => {if (!engine.paused) onKeyDown(event);});
            window.addEventListener('keyup', event => {if (!engine.paused) onKeyUp(event);});
        }
        if(!PiuNoteskinCosmetics.apply(engine.stage._resourceManager,config))delete config.noteskinVariant;
        const playerConfig = new PlayerConfig(input, config.noteskin, config.chartLevel, config.speed, config.useTouchInput ? 0.15 : 0.25);
        playerConfig.vanish = config.vanish === true;
        playerConfig.fd = config.fd === true;
        playerConfig.hardJudgment = config.hj === true;
        playerConfig.autoplay = config.autoplay === true;
        if (!playerConfig.autoplay && ['fast-late','ms'].includes(config.noteTiming)) {
            playerConfig.onNoteTiming = showNoteTiming;
        }
        engine.addPlayer(playerConfig);
        const coop=engine.song.levels[config.chartLevel].COOP;
        config.coop=coop;config.record.coop=coop;
        if(coop){
            const legend=document.createElement('div');legend.id='game-coop';legend.className='coop-legend';
            PiuCoop.legend(legend,coop);document.body.append(legend);
            const hint=document.createElement('small');hint.textContent='CO-OP · PLATAFORMA E PONTUAÇÃO COMPARTILHADAS';legend.append(hint);
            const button=document.createElement('button');button.type='button';button.textContent='CONTROLES CO-OP';
            button.onclick=()=>PiuCoop.controls(coop,maps=>{
                config.coopBindings=maps;clearGameInput();
                if(!config.useTouchInput)engine.stage._playerStages[0].keyListener.configureCoop(coop,maps);
            });pauseDialog.append(button);
            if(!config.useTouchInput)engine.stage._playerStages[0].keyListener.configureCoop(coop,
                PiuCoop.validBindings(config.coopBindings)?config.coopBindings:PiuCoop.bindings());
        }
        if (config.bga === 'off') {
            // Static song art behind the WebGL notes, without a dark filter.
            if (engine.stage._bg) engine.stage._bg.object.visible = false;
            const banner = config.record.banner_path || config.record.background_path;
            if (banner) {
                const canvas = engine.renderer.domElement;
                canvas.style.backgroundImage = 'url(' + JSON.stringify(banner) + ')';
                canvas.style.backgroundSize = 'cover';
                canvas.style.backgroundPosition = 'center';
                canvas.style.backgroundRepeat = 'no-repeat';
            }
        }
        engine.addToDOM('container');
        if(config.bga!=='on'&&engine.stage._bg)engine.stage._bg.object.visible=false;
        gameplayBga=PiuGameplayBga.mount(engine,config);
        const touchControls = config.useTouchInput ? engine.stage._playerStages[0].keyListener : null;
        touchControls?.configureResponsive(config.touchpadSize, config.touchLayout ? PiuTouchLayout.normalize(config.touchLayout) : PiuTouchLayout.read(style));
        if (touchControls) config.touchLayout = touchControls.layoutPreferences;
        function updateTouchLayout() {
            if (finished) return;
            if(touchControls){
                touchControls.updateResponsiveLayout();
                PiuGameplayLayout.apply(engine);
                touchControls.updateResponsiveLayout();
            }
            updateAutoplayLabel();
            positionNoteTiming();
        }
        updateHudLayout();
        let hudFrame=null;
        new MutationObserver(()=>{
            if(hudFrame!==null)return;
            hudFrame=requestAnimationFrame(()=>{hudFrame=null;updateHudLayout();updateTouchLayout();});
        }).observe(document.getElementById('game-modifiers'),{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
        window.addEventListener('resize', () => {
            engine.onWindowResize();
            updateHudLayout();
            updateTouchLayout();
        });
        engine.onStageCleared = completeStage = async performances => {
            if (finished) return;
            if (engine.paused) {pendingClear = performances; return;}
            finished = true;
            gameplayBga?.destroy();
            hideNoteTiming();
            fpsCounter?.stop();
            const perf = performances[0], outcome = LocalRecords.evaluate(perf), points = outcome.score;
            const result = {...config.record, ...outcome, autoplay:config.autoplay === true, date:new Date().toISOString(), performance:{...perf}, config,
                previousBest:null, newRecord:false,playId:crypto.randomUUID?.()||'play-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)};
            const {fast,onTime,late,totalMs} = noteTiming;
            const hits = fast + onTime + late;
            if (hits) result.noteTiming = {fast,onTime,late,averageMs:Math.round(totalMs/hits)};
            try {
                result.previousBest = LocalRecords.best(config.record);
                if (!result.autoplay) {
                    result.newRecord = result.passed && (!result.previousBest || points > result.previousBest.score);
                    const record = {...config.record, score:points, combo:perf.maxCombo,
                        plate:result.plate, grade:result.grade, date:result.date, broken:result.broken, passed:result.passed,
                        performance:{p:perf.p,gr:perf.gr,go:perf.go,b:perf.b,m:perf.m,maxCombo:perf.maxCombo,broken:result.broken}};
                    const tracksAbility = PiuProfiles.hasProgression(config.profileId) && LocalRecords.abilityPoints(record) > 0;
                    const priorAbility = tracksAbility && result.newRecord ? LocalRecords.ability().total : null;
                    const savedRecords = LocalRecords.merge([record]);
                    if (tracksAbility) {
                        const {total} = LocalRecords.ability(savedRecords);
                        result.ability = {total, gain:priorAbility === null ? 0 : Math.max(0,total-priorAbility)};
                    }
                    PiuProfiles.appendHistory({...config.record, score:points, grade:result.grade.replace(/\+/g, '_plus'),
                        plate:result.plate, broken:result.broken, passed:result.passed, date:result.date, step_type:result.type, song_level:result.level,
                        song_speed:config.scrollMode === 'auto' ? 'AV ' + config.autoVelocity : config.speed + 'X', ssc_path:result.ssc, max_combo:perf.maxCombo,
                        perfects:perf.p, greats:perf.gr, goods:perf.go, bads:perf.b, misses:perf.m},config.profileId??PiuProfiles.current().id);
                    localStorage.setItem(PiuProfiles.storageKey('last_playCount'), String((Number(localStorage.getItem(PiuProfiles.storageKey('last_playCount'))) || 0) + 1));
                    result.unlockedTitles=PiuTitles.recalculate();
                }
            } catch (error) { result.error = 'Não foi possível salvar os dados locais: ' + error.message; }
            try{if(!touchPreview)result.coins=await PiuShop.award(result);}catch(error){result.error=[result.error,'Não foi possível atualizar as moedas: '+error.message].filter(Boolean).join(' ');}
            if(onlineGame)result.onlineResult=await onlineGame.finish(perf);
            sessionStorage.removeItem('piu_single_config');
            if(config.online?.transport==='webrtc'&&parent!==window){parent.postMessage({type:'piu-invite-result',result},location.origin);return;}
            try {
                sessionStorage.setItem('piu_single_result', JSON.stringify(result));
                location.replace('index.html');
            } catch(error) {
                gameStatus.textContent = result.score + ' pontos · ' + result.grade + (result.autoplay ? ' · AUTOPLAY · Pontuação não salva.' : result.error || ' · Recorde salvo.');
            }
        };
        gameStatus.textContent = 'Carregando áudio…';
        if (touchPreview) {engine.performReady();engine.paused=true;}
        else engine.start();
        updateTouchLayout();
        if (touchControls && !config.online) PiuTouchEditor.init({
            engine, input:touchControls, config, layout:updateTouchLayout,preview:touchPreview,
            pause:async()=>{if(!touchPreview){pauseGame();await pausePending;}},
            hidePause:()=>{if(pauseDialog.open)pauseDialog.close();},
            back:(layout,saved)=>{
                if(touchPreview){finished=true;disposePreview();previewMessage({closed:true,saved,layout});}
                else pauseGame();
            },
            canEdit:()=>!finished&&!pendingClear
        });
        if (touchPreview) {gameStatus.textContent='';PiuTouchEditor.open();}
    }
} catch (error) { showStageLoadError('Não foi possível iniciar a partida: ' + error.message);previewMessage({error:gameStatus.textContent}); }
})();
