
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

const engineShaderSources = new Map();

async function preloadEngineShaders(resourcePath) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
        const files = ['receptor.vert', 'receptor.frag', 'strc-background.vert', 'strc-background.frag'];
        const sources = await Promise.all(files.map(async file => {
            const address = new URL(resourcePath + 'shaders/' + file, document.baseURI).href;
            const response = await fetch(address, {signal: controller.signal});
            if (!response.ok) throw new Error('Não foi possível carregar os recursos gráficos (HTTP ' + response.status + ').');
            const source = await response.text();
            if (!/void\s+main\s*\(/.test(source)) throw new Error('Um arquivo de recursos gráficos está inválido. Tente novamente.');
            return [address, source];
        }));
        sources.forEach(([address, source]) => engineShaderSources.set(address, source));
    } finally {
        clearTimeout(timeout);
        controller.abort();
    }
}

function readFileContent (pathToFile, callbackFunction) {
    // Shaders are fetched before creating the stage. Synchronous XHR can bypass
    // the service worker when offline, even when the file is already cached.
    const shader = engineShaderSources.get(new URL(pathToFile, document.baseURI).href);
    if (shader !== undefined) {
        callbackFunction(shader);
        return;
    }
    // Reuse the chart fetched by the picker instead of repeating a blocking remote request.
    if (window.PIU_SSC?.path === pathToFile && typeof window.PIU_SSC.text === 'string') {
        callbackFunction(window.PIU_SSC.text);
        return;
    }

    $.ajax(
        {
            url: pathToFile,
            method: 'GET',
            success: callbackFunction,
            crossDomain: true,
            async: false
        }
    ) ;

}
