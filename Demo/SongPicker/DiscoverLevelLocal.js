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
// The picker needs timing/ownership metadata, not every note in every chart.
// Keep parsing off the UI thread and reuse bounded, structured-cloneable results.
window.PiuChartMetadata = (() => {
    const source = new URL(document.currentScript.src);
    const workerURL = new URL('../../assets/js/chart-worker.js', source);
    workerURL.search = source.search;
    const cache = new Map(), pending = new Map();
    let worker = null, unavailable = false, serial = 0;
    function metadata(content) {
        const parsed = PiuCoop.parse(content, sscParser);
        for (const level of parsed.levels) delete level.NOTES;
        return parsed;
    }
    function disable() {
        unavailable = true; worker?.terminate(); worker = null;
        for (const task of pending.values()) {clearTimeout(task.timeout);task.reject(new Error('Chart worker unavailable'));}
        pending.clear();
    }
    function parse(content) {
        if (unavailable || typeof Worker === 'undefined') return Promise.resolve().then(() => metadata(content));
        return new Promise((resolve, reject) => {
            try {
                if (!worker) {
                    worker = new Worker(workerURL);
                    worker.onmessage = ({data}) => {
                        const task = pending.get(data.id); if (!task) return;
                        pending.delete(data.id); clearTimeout(task.timeout);
                        if (data.error) task.reject(new Error(data.error)); else task.resolve(data.parsed);
                    };
                    worker.onerror = event => {event.preventDefault();disable();};
                }
                const id = ++serial, timeout = setTimeout(disable, 15000);
                pending.set(id, {resolve, reject, timeout}); worker.postMessage({id, content});
            } catch (error) {disable();reject(error);}
        }).catch(error => {
            // Script loading/CSP/Worker support may fail; malformed charts still
            // report the parser's real error and never poison the cache.
            if (unavailable) return metadata(content);
            throw error;
        });
    }
    return {
        has: path => cache.has(path),
        load(path, content) {
            const old = cache.get(path);
            if (old?.content === content) {cache.delete(path);cache.set(path, old);return old.result;}
            const item = {content};
            item.result = parse(content).catch(error => {if(cache.get(path) === item)cache.delete(path);throw error;});
            cache.set(path, item);
            while (cache.size > 24) cache.delete(cache.keys().next().value);
            return item.result;
        }
    };
})();

function discoverLevels(sscPath, content, metadata) {
    let song;
    if (metadata) {
        song = Object.create(Song.prototype); song.pathToSSCFile = sscPath;
        song.meta = metadata.header; song.levels = metadata.levels;
    } else if (content !== undefined) {
        song = Object.create(Song.prototype); song.pathToSSCFile = sscPath; song.loadSSC(content);
    } else { song = new Song(sscPath); }

    selsong =  song ;

    let gl = document.getElementById('level') ;

    const order = {'pump-single':0,'pump-double':1,'pump-halfdouble':2};
    const charts = song.levels.map((level,index) => ({level,index})).filter(item => item.level.STEPSTYPE in order && PiuLibrary.matchesChart(item.level,channelChartFilter))
      .sort((a,b) => order[a.level.STEPSTYPE] - order[b.level.STEPSTYPE] || Number(a.level.METER) - Number(b.level.METER));
    const basic = window.PiuModes?.isBasic();
    (window.PiuModes?.charts(charts) ?? charts).forEach(({level,index}, position) => {
        const item=createListGroupLinkSubtitle(index, level.METER + ' - ' + level.DESCRIPTION,
          level.STEPSTYPE, level.CREDIT, function() { change_level(index); });
        if(basic){
          const label=document.createElement('span');
          label.className='basic-orb-label';
          label.textContent=item.dataset.basicDifficulty=['EASY','NORMAL','HARD'][position];
          item.setAttribute('aria-label',label.textContent+' '+level.METER);
          item.append(label);
        }
        if(level.COOP){item.classList.add('circle-coop');item.querySelector('.fw-bold').textContent='×'+level.COOP.count;
          PiuCoop.applyBadge(item,level.COOP);
          item.title='CO-OP · '+level.COOP.count+' jogadores · nível '+level.METER;item.setAttribute('aria-label',item.title);}
        gl.append(item);
      });
}
