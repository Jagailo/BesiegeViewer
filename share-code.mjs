#!/usr/bin/env node
// BsgView share code: turns a Besiege .bsg save into the ?m= parameter of a https://bsgview.app/ link. Node 18 or newer, no dependencies.
//
//   node share-code.mjs machine.bsg
//   node share-code.mjs machine.bsg --code-only

import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';

const SITE = 'https://bsgview.app/';

// drops the insignificant whitespace of an XML document; attribute values,
// comments and CDATA are copied as they are
function compactXml(xmlText) {
    let out = '';
    let i = 0;
    const n = xmlText.length;
    while (i < n) {
        const lt = xmlText.indexOf('<', i);
        if (lt < 0) {
            const tail = xmlText.slice(i);
            if (/\S/.test(tail)) {
                out += tail;
            }
            break;
        }
        if (lt > i) {
            const textNode = xmlText.slice(i, lt);
            if (/\S/.test(textNode)) {
                out += textNode;
            }
        }
        i = lt;
        if (xmlText.startsWith('<!--', i)) {
            const endComment = xmlText.indexOf('-->', i + 4);
            if (endComment < 0) {
                out += xmlText.slice(i);
                break;
            }
            out += xmlText.slice(i, endComment + 3);
            i = endComment + 3;
            continue;
        }
        if (xmlText.startsWith('<![CDATA[', i)) {
            const endCdata = xmlText.indexOf(']]>', i + 9);
            if (endCdata < 0) {
                out += xmlText.slice(i);
                break;
            }
            out += xmlText.slice(i, endCdata + 3);
            i = endCdata + 3;
            continue;
        }
        if (xmlText.startsWith('<?', i)) {
            const endPi = xmlText.indexOf('?>', i + 2);
            if (endPi < 0) {
                out += xmlText.slice(i);
                break;
            }
            out += xmlText.slice(i, endPi + 2);
            i = endPi + 2;
            continue;
        }
        let tag = '';
        let quote = '';
        let j = i;
        while (j < n) {
            const ch = xmlText.charAt(j);
            if (quote) {
                tag += ch;
                if (ch === quote) {
                    quote = '';
                }
            } else if (ch === '"' || ch === "'") {
                quote = ch;
                tag += ch;
            } else if (ch === '>') {
                break;
            } else if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
                while (j + 1 < n && /\s/.test(xmlText.charAt(j + 1))) {
                    j++;
                }
                tag += ' ';
            } else {
                tag += ch;
            }
            j++;
        }
        out += tag.replace(/^<\s+/, '<').replace(/\s+$/, '') + '>';
        i = j + 1;
    }
    return out;
}

function base64Url(bytes) {
    return Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function shareCode(xmlText) {
    return 'z' + base64Url(deflateRawSync(Buffer.from(compactXml(xmlText), 'utf8'), { level: 9 }));
}

const args = process.argv.slice(2);
const file = args.find((arg) => !arg.startsWith('--'));
if (!file) {
    console.error('usage: node share-code.mjs <machine.bsg> [--code-only]');
    process.exit(2);
}
const xml = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
if (xml.trim().charAt(0) !== '<' || !/<Machine[\s>]/.test(xml.slice(0, 4000))) {
    console.error(file + ' is not a Besiege machine save: no <Machine> root element');
    process.exit(1);
}
const code = shareCode(xml);
if (args.includes('--code-only')) {
    console.log(code);
} else {
    console.log('code: ' + code);
    console.log('link: ' + SITE + '?m=' + code);
}
