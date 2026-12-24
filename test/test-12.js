import { Dream } from './dream.js';

const encoder = new TextEncoder();
const bytes = value => encoder.encode(value).length;

// Candidate for a future Dream.compact()
function compact(obj) {
    if (Array.isArray(obj)) {
        return obj.map(compact);
    }

    if (!obj || typeof obj !== 'object') {
        return obj;
    }

    const result = {};

    if (obj.el !== undefined) {
        result.el = obj.el;
    }

    if (Array.isArray(obj.a) && obj.a.length) {
        result.a = obj.a;
    }

    if (obj.content !== null && obj.content !== undefined) {
        result.content = obj.content;
    }

    if (Array.isArray(obj.children) && obj.children.length) {
        result.children = obj.children.map(compact);
    }

    return result;
}

function createTree(count) {
    return {
        el: 'div',
        a: [{ class: 'benchmark-root' }],
        children: Array.from({ length: count }, (_, i) => ({
            el: 'div',
            a: [
                { 'data-id': String(i) },
                { class: 'benchmark-item' }
            ],
            children: [{
                el: 'span',
                content: `Item ${i}`
            }]
        }))
    };
}

function download(name, data) {
    const blob = new Blob([data], {
        type: 'application/json'
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = name;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function benchmark(count) {
    const original = Dream.buildDom(createTree(count));

    const full = Dream.domToObject(original);

    const start = performance.now();
    const optimized = compact(full);
    const compactTime = performance.now() - start;

    const fullJSON = JSON.stringify(full);
    const compactJSON = JSON.stringify(optimized);

    const rebuildStart = performance.now();
    const restored = Dream.buildDom(optimized);
    const rebuildTime = performance.now() - rebuildStart;

    const equal = original.isEqualNode(restored);

    const result = {
        items: count,
        nodes: original.querySelectorAll('*').length + 1,
        equal,
        fullBytes: bytes(fullJSON),
        compactBytes: bytes(compactJSON),
        reductionPercent: +(
            (1 - bytes(compactJSON) / bytes(fullJSON)) * 100
        ).toFixed(2),
        compactMs: +compactTime.toFixed(3),
        rebuildMs: +rebuildTime.toFixed(3)
    };

    if (!equal) {
        throw new Error(`Round trip failed for ${count} items`);
    }

    download(`dream-full-${count}.json`, fullJSON);
    download(`dream-compact-${count}.json`, compactJSON);

    return result;
}

for (const count of [100, 1000, 10000]) {
    try {
        console.log('COMPACTION:', benchmark(count));
    } catch (error) {
        console.error(`FAILED (${count}):`, error);
    }
}