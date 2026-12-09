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


class Song {

    constructor( pathToSSCFile, audioBuf, offset, playBackSpeed, onReadyToStart ) {


        this.pathToSSCFile = pathToSSCFile ;

        // Metadata of the song
        this.meta = {} ;

        // NoteData of each level.
        this.levels = [] ;

        this.playBackSpeed = playBackSpeed ;

        this.syncTime = offset ;

        this.audioBuf = audioBuf ;

        this.requiresResync = false ;

        this.readyToStart = false ;

        this.onReadyToStart = onReadyToStart ;

        this.delay = 0.0 ;

        // $.get(pathToSSCFile, this.parse.bind(this), 'text');

        // Not that convenient way of reading files from disk.
        readFileContent(pathToSSCFile,this.loadSSC.bind(this)) ;



    }

    getWARPS(level) {
        let arr ;
        if ( 'WARPS' in this.levels[level] ) {
            arr = this.levels[level].WARPS ;
        } else if ('WARPS' in this.meta) {
            arr = this.meta['WARPS'] ;
        } else {
            return [] ;
        }
        return arr ;
    }

    getLevelDifficulty(level) {
        return parseInt(this.levels[level].METER) === undefined ? 1 : parseInt(this.levels[level].METER) ;
    }


    getBMPs(level) {
        if ( 'BPMS' in this.levels[level] ) {
            return this.levels[level].BPMS ;
        } else {
            return this.meta['BPMS'] ;
        }
    }

    getTickCounts(level) {
        if ( 'TICKCOUNTS' in this.levels[level] ) {
            return this.levels[level].TICKCOUNTS;
        } else if ('TICKCOUNTS' in this.meta) {
            return this.meta['TICKCOUNTS'] ;
        } else {
            return [[0.0,4]] ;
        }
    }

    getScrolls(level) {
        if ( 'SCROLLS' in this.levels[level] ) {
            return this.levels[level].SCROLLS ;
        } else if ( 'SCROLLS' in this.meta) {
            return this.meta['SCROLLS'] ;
        } else {
            return [[0.0,1.0]] ;
        }
    }

    getStops(level) {
        let arr ;
        if ( 'STOPS' in this.levels[level] ) {
            arr = this.levels[level].STOPS ;
        } else if ('STOPS' in this.meta) {
            arr = this.meta['STOPS'] ;
        } else {
            return [] ;
        }
        return arr ;
    }

    getDelays(level) {
        let arr ;
        if ( 'DELAYS' in this.levels[level] ) {
            arr = this.levels[level].DELAYS;
        } else if ( 'DELAYS' in this.meta) {
            arr = this.meta['DELAYS'] ;
        } else {
            return [] ;
        }
        return arr ;
    }

    getSpeeds(level) {
        if ( 'SPEEDS' in this.levels[level] ) {
            return this.levels[level].SPEEDS;
        } else if ( 'SPEEDS' in this.meta ) {
            return this.meta['SPEEDS'] ;
        } else {
            return [[0.0,1.0,0.0,0.0]] ;
        }
    }

    getOffset(level) {
        if ( 'OFFSET' in this.levels[level] ) {
            return this.levels[level].OFFSET ;
        } else {
            return this.meta['OFFSET'];
        }
    }

    getBannerPath() {
        return this.pathToSSCFile.substr(0, this.pathToSSCFile.lastIndexOf("/")) + '/' + this.meta['BACKGROUND'] ;
    }

    getTickCountAtBeat(level, beat) {

        const tickCounts = this.getTickCounts(level) ;
        let last = tickCounts[0][1];
        for ( const tickCount of tickCounts ) {
            const beatInTick = tickCount[0] ;
            const tick = tickCount[1] ;
            if ( beat >= beatInTick ) {
                last = tick ;
            } else {
                return last ;
            }

        }
        return last ;
    }

    getBPMAtBeat(level, beat) {

        const tickCounts = this.getBMPs(level) ;
        let last = tickCounts[0][1];
        for ( const tickCount of tickCounts ) {
            const beatInTick = tickCount[0] ;
            const tick = tickCount[1] ;
            if ( beat >= beatInTick ) {
                last = tick ;
            } else {
                return last ;
            }

        }
        return last ;
    }

    getSpeedAndTimeAtBeat(level, beat) {

        const speeds = this.getSpeeds(level) ;
        let last = speeds[0];
        for ( const speed of speeds ) {
            const beatInSpeed = speed[0] ;
            if ( beat >= beatInSpeed ) {
                last = speed ;
            } else {

                // we also return the type: time in seconds or beats.
                return [last[1],last[2], last[3]] ;
            }

        }
        return [last[1],last[2], last[3]] ;
    }

    getLevelStyle(level) {
        return this.levels[level].STEPSTYPE ;
    }



    getMusicPath() {
        return this.pathToSSCFile.substr(0, this.pathToSSCFile.lastIndexOf("/")) + '/' + this.meta['MUSIC'] ;
        // return this.musicPath ;
    }



    loadSSC(content) {

        const parse = typeof PiuCoop === 'undefined' ? sscParser.parse(content) : PiuCoop.parse(content,sscParser);
        this.meta = parse.header ;
        this.levels = parse.levels ;

    }

    setNewPlayBackSpeed ( newPlayBackSpeed ) {
        this.source.playbackRate.value = newPlayBackSpeed ;
        this.playBackSpeed = newPlayBackSpeed ;
        // this.requiresResync = true ;
    }


    async play () {
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            this.context = new AudioContextClass();
            const data = await this.loadAudioFile();
            if (this.context.state === 'closed') return;
            // Decode and play with the same context. Callback form also supports older Safari.
            let buffer;
            try {
                buffer = await new Promise((resolve, reject) => {
                    const decoding = this.context.decodeAudioData(data, resolve, reject);
                    if (decoding?.then) decoding.then(resolve, reject);
                });
            } catch (cause) {
                throw Object.assign(new Error('O navegador não conseguiu decodificar o áudio. O arquivo pode estar corrompido ou usar um formato incompatível.'), {cause});
            }
            if (this.context.state !== 'closed') this.setUpPlayBack(buffer);
        } catch (error) {
            if (this.context?.state === 'closed') return;
            if (this.context) await this.context.close().catch(() => {});
            console.error('Falha ao carregar áudio:', this.audioBuf, error);
            if (this.onLoadError) this.onLoadError(error);
        }
    }

    async loadAudioFile() {
        // Retry transient failures once, bypassing cached error responses.
        for (let attempt = 0; attempt < 2; attempt++) {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 30000);
            try {
                const response = await fetch(this.audioBuf, {
                    signal: controller.signal, cache: attempt ? 'reload' : 'default'
                });
                if (!response.ok) {
                    const message = response.status === 404
                        ? 'Arquivo de áudio não encontrado na biblioteca (HTTP 404).'
                        : 'O servidor da biblioteca recusou o áudio (HTTP ' + response.status + ').';
                    throw Object.assign(new Error(message), {status: response.status});
                }
                if (/text\/html/i.test(response.headers.get('content-type') || '')) {
                    throw Object.assign(new Error('A biblioteca retornou uma página HTML no lugar do áudio. Verifique o endereço do arquivo.'), {invalidAudio: true});
                }
                const data = await response.arrayBuffer();
                if (!data.byteLength) {
                    throw Object.assign(new Error('O arquivo de áudio da biblioteca está vazio.'), {invalidAudio: true});
                }
                return data;
            } catch (error) {
                if (this.context.state === 'closed') throw error;
                window.PiuNetwork?.reportFailure(error);
                if (window.PiuNetwork?.isOffline()) throw new Error('Sem internet. Reconecte e tente carregar esta música novamente.');
                if (error.invalidAudio || (error.status && error.status < 500)) throw error;
                if (attempt === 1) {
                    if (error.status) throw error;
                    throw new Error(error.name === 'AbortError'
                        ? 'O download do áudio demorou demais. Verifique a conexão e tente novamente.'
                        : 'Não foi possível baixar o áudio. Verifique a conexão e a permissão de acesso (CORS) da biblioteca.');
                }
            } finally {
                clearTimeout(timeout);
            }
        }
    }

    setUpPlayBack( buf ) {
        let source = this.context.createBufferSource();
        this.source = source ;
        source.playbackRate.value = this.playBackSpeed ;
        source.onended = this.playBackEnded.bind(this) ;

        // source.detune.value = 1200 ;
        source.connect(this.context.destination);
        source.buffer = buf;
        this.onReadyToStart() ;

        // this.delay = this.songStartDelay() ;

    }

    startPlayBack(startDate, getCurrentDatefn) {

        let currentDate = getCurrentDatefn() ;

        //           convert to secs
        this.delay = (startDate - currentDate) / 1000.0 ;


        this.startTime = this.context.currentTime;

        // this.startTime = 0;
        // console.log('start time: ' + this.startTime ) ;
        console.log('computed delay: ' + this.delay) ;
        this.source.start(this.startTime + this.delay) ;
        this.readyToStart = true ;
    }


    playBackEnded() {
        engine.stop(true) ;
        this.context.close() ;
    }

    // This method is called when the buffer with the song is ready.
    // playBack( buffer ) {
    //
    //     let audioBufferSourceNode = this.context.createBufferSource();
    //     audioBufferSourceNode.buffer = buffer ;
    //     audioBufferSourceNode.connect(this.context.destination);
    //     this.startTime = this.context.currentTime;
    //     audioBufferSourceNode.start(this.startTime + this.delay) ;
    //     console.log('Start time: ' + this.startTime);
    //
    // }



    getCurrentAudioTime( level ) {
        // return this.context.currentTime ;
        // console.log('Outside start time: ' + this.startTime) ;
        // this.levels[level].meta['OFFSET'] ;
        if ( this.readyToStart === false ) return -1.0 ;
        return this.context.currentTime - this.delay + this.getOffset(level)  - this.startTime - this.syncTime;
        // return this.startTime - this.audio.context.currentTime + parseFloat(this.meta['OFFSET']);
        //return this.audio.context.currentTime + this.startTime + parseFloat(this.meta['OFFSET']);
    }

    getTotalOffset(level) {
        return - this.delay + this.getOffset(level) - this.startTime;
    }

    closeBuff (){
        this.context.close() ;
    }




}
