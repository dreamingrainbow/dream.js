import { Dream } from './dream.js';

function createTree(count) {
    return {
        el: 'div',
        children: Array.from({ length: count }, (_, i) => ({
            el: 'section',
            a: [{ 'data-id': String(i) }],
            children: [
                { el: '!--', content: `Comment ${i}` },
                { el: 'span', content: `Item ${i}` }
            ]
        }))
    };
}

function measure(fn, iterations = 10) {
    const start = performance.now();

    for (let i = 0; i < iterations; i++) {
        fn();
    }

    return (performance.now() - start) / iterations;
}

for (const count of [100, 1000, 10000]) {
    const original = Dream.buildDom(createTree(count));

    const serialized = Dream.domToObject(original);
    const json = JSON.stringify(serialized);

    const serializeMs = measure(
        () => Dream.domToObject(original)
    );

    const stringifyMs = measure(
        () => JSON.stringify(serialized)
    );

    const rebuildMs = measure(
        () => Dream.buildDom(serialized)
    );

    const roundTripMs = measure(() => {
        const obj = Dream.domToObject(original);
        const restored = Dream.buildDom(obj);

        if (!original.isEqualNode(restored)) {
            throw new Error('Round-trip mismatch');
        }
    });

    console.log({
        items: count,
        nodes: original.querySelectorAll('*').length + 1,
        comments: count,
        jsonBytes: new TextEncoder().encode(json).length,
        serializeMs: +serializeMs.toFixed(3),
        stringifyMs: +stringifyMs.toFixed(3),
        rebuildMs: +rebuildMs.toFixed(3),
        roundTripMs: +roundTripMs.toFixed(3)
    });
}