/* Parse SSC away from input/rendering; return only the picker's metadata. */
'use strict';
const version = new URL(self.location.href).search;
importScripts('../../piured-engine/js/pegjs-ssc-parser/parser/SSCParserClient.js' + version,
    'coop.js' + version);
self.onmessage = ({data: {id, content}}) => {
    try {
        const parsed = PiuCoop.parse(content, sscParser);
        for (const level of parsed.levels) delete level.NOTES;
        self.postMessage({id, parsed});
    } catch (error) {self.postMessage({id, error: error.message});}
};
