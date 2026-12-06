/*
 * # Copyright (C) Pedro G. Bascoy
 # This file is part of piured-engine <https://github.com/piulin/piured-engine>.
 #
 # piured-engine is free software: you can redistribute it and/or modify
 # it under the terms of the GNU General Public License as published by
 # the Free Software Foundation, either version 3 of the License, or
 # (at your option) any later version.
 #
 # piured-engine is distributed in the hope that it will be useful,
 # but WITHOUT ANY WARRANTY; without even the implied warranty of
 # MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 # GNU General Public License for more details.
 #
 # You should have received a copy of the GNU General Public License
 # along with piured-engine.If not, see <http://www.gnu.org/licenses/>.
 *
 */
"use strict"; // good practice - see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode



/* Smooth the visual timeline, never the clock used to judge notes. */
class VisualClock {
    reset() {
        this.time = NaN;
        this.lastFrameTime = NaN;
        this.lastAudioTime = NaN;
    }

    sample(audioTime, frameTime, rate, running = true) {
        const elapsed = (frameTime - this.lastFrameTime) / 1000;
        const predicted = this.time + Math.max(0, elapsed) * rate;
        const error = audioTime - predicted;
        if (!running || !Number.isFinite(predicted) || elapsed > .25 || elapsed < 0 ||
            rate !== this.rate || audioTime < this.lastAudioTime - .001 ||
            Math.abs(error) > .1 * Math.max(1, rate)) {
            this.time = audioTime;
        } else {
            // Follow the display clock; correct audio drift gently over 500 ms.
            const correction = error * (1 - Math.exp(-elapsed / .5));
            this.time = Math.max(this.time, predicted + correction);
        }
        this.lastFrameTime = frameTime;
        this.lastAudioTime = audioTime;
        this.rate = rate;
        return this.time;
    }
}

class BeatManager extends GameObject {


    constructor(resourceManager, song, level, speed, keyBoardLag, playBackSpeed) {

        super(resourceManager) ;

        this.playBackSpeed = playBackSpeed ;

        this.bpmList = song.getBMPs(level) ;
        this.scrollList = song.getScrolls(level) ;
        this.stopsList = song.getStops(level) ;
        this.delaysList = song.getDelays(level) ;
        this.warpsList = song.getWARPS(level) ;
        this.speedsList = song.getSpeeds(level) ;
        this.song = song ;
        this.level = level ;
        this.keyBoardLag = keyBoardLag ;
        this.customOffset = 0 ;
        this.requiresResync = false ;


        // new beatmanager

        this.second2beat = new Second2Beat(this.bpmList) ;
        this.second2displacement = new Second2Displacement(this.scrollList,this.bpmList,this.second2beat) ;
        this.songTime2Second = new SongTime2Second(this.stopsList, this.delaysList, this.warpsList, this.second2beat) ;
        this.beat2speed = new Beat2Speed(this.speedsList, this.second2beat) ;
        this._speed = speed;

    }

    ready() {

        this._currentAudioTime = 0 ;
        this._currentAudioTimeReal = 0 ;
        this._currentChartAudioTime = 0 ;
        this._currentChartAudioTimeReal = 0
        this.currentBPM = 0 ;
        this.currentYDisplacement = -100 ;
        this.currentBeat = 0 ;
        this.currentTickCount = 1 ;
        this.lastSongAudioTime = NaN;
        this.visualClock = new VisualClock();
        this.visualClock.reset();
        this.visualBeat = 0;
        this.visualYDisplacement = -100;


    }

    setNewPlayBackSpeed ( newPlayBackSpeed ) {
        this.playBackSpeed = newPlayBackSpeed ;
    }

    updateOffset(offset) {
        this.customOffset += offset ;
        this.requiresResync = true ;
    }


    resetVisualClock() {
        this.visualClock?.reset();
    }

    update(delta, frameTime = globalThis.performance?.now() ?? 0) {

        const songAudioTime = this.song.getCurrentAudioTime(this.level) - this.customOffset ;
        if (this.requiresResync) this.resetVisualClock();

        if ( songAudioTime <= 0.0 || this.requiresResync || !Number.isFinite(this.lastSongAudioTime)) {
        // if ( true ) {
            this.requiresResync = false ;
            this._currentAudioTime = songAudioTime - this.keyBoardLag;
            this._currentAudioTimeReal = songAudioTime;
        } else {
            const elapsed=Math.max(0,songAudioTime-this.lastSongAudioTime);
            this._currentAudioTime += elapsed * this.playBackSpeed ;
            this._currentAudioTimeReal += elapsed * this.playBackSpeed;

        }

        this.lastSongAudioTime=songAudioTime;
        this._currentChartAudioTime = this.songTime2Second.scry(this._currentAudioTime).y ;
        this._currentChartAudioTimeReal = this.songTime2Second.scry(this._currentAudioTimeReal).y ;


        this.currentYDisplacement = this.second2displacement.scry(this._currentChartAudioTime).y ;

        this.currentBeat = this.second2beat.scry(this._currentChartAudioTime).y ;

        const running = !this.song.context || this.song.context.state === 'running';
        const visualRate = songAudioTime <= 0 ? 1 : this.playBackSpeed;
        const visualTime = this.visualClock.sample(this._currentAudioTime, frameTime, visualRate, running);
        const visualChartTime = this.songTime2Second.scry(visualTime).y;
        this.visualYDisplacement = this.second2displacement.scry(visualChartTime).y;
        this.visualBeat = this.second2beat.scry(visualChartTime).y;



        // console.log('time: '+ this.currentAudioTime +'\n dis: ' + this.currentYDisplacement + ' beat: '  + this.currentBeat +
        // '\n rds: ' + realDisp + ' rbet: ' + realBeat) ;

        this.updateCurrentBPM() ;

        this.currentTickCount = this.song.getTickCountAtBeat(this.level, this.currentBeat) ;

    }

    get currentAudioTime () {
        return this._currentChartAudioTime ;
    }

    get currentAudioTimeReal() {
        return this._currentChartAudioTimeReal ;
    }

    updateCurrentBPM () {

        const tickCounts = this.bpmList ;
        let last = tickCounts[0][1];
        for ( const tickCount of tickCounts ) {
            const beatInTick = tickCount[0] ;
            const tick = tickCount[1] ;
            if ( this.currentBeat >= beatInTick ) {
                last = tick ;
            } else {
                break ;
            }
        }
        this.currentBPM = last ;

    }

    getScrollAtBeat(beat) {
        const tickCounts = this.scrollList ;
        let last = tickCounts[0];
        for ( const tickCount of tickCounts ) {
            const beatInTick = tickCount[0] ;
            const tick = tickCount[1] ;
            if ( beat >= beatInTick ) {
                last = tickCount ;
            } else {
                return last ;
            }
        }
        return last ;
    }

    isNoteInWarp(beat) {
        for ( const warp of this.warpsList ) {
            const b1 = warp[0] ;
            const b2 = b1 + warp[1] ;
            if ( beat >= b1 && beat < b2 ) {
                return true ;
            }

            if ( beat < b1 ) {
                return false ;
            }
        }
        return false ;
    }

    getCurrentSpeed(beat = this.currentBeat) {
        return this.beat2speed.scry(beat).y ;
    }


    getYShiftAndCurrentTimeInSongAtBeat( beat ) {

        let second = this.second2beat.reverseScry(beat).x ;
        let yShift = -this.second2displacement.scry(second).y * this._speed;


        return [yShift, second] ;

    }



}
