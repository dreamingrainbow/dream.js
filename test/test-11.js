import { Dream } from './dream.js';

const now = () => performance.now();

function benchmark(name, fn) {
    const start = now();

    try {
        const result = fn();

        console.log({
            test: name,
            passed: true,
            elapsed: +(now() - start).toFixed(3),
            ...result
        });
    } catch (error) {
        console.error({
            test: name,
            passed: false,
            error: error.message
        });
    }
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
            children: [
                {
                    el: 'span',
                    content: `Item ${i}`
                }
            ]
        }))
    };
}

// ==================================================
// TEST 1: DOM construction
// ==================================================

for (const count of [1000, 10000, 100000]) {
    benchmark(`Build ${count} elements`, () => {
        const definition = createTree(count);

        const dom = Dream.buildDom(definition);

        return {
            requested: count,
            actual: dom.querySelectorAll('.benchmark-item').length
        };
    });
}

// ==================================================
// TEST 2: Serialization fidelity
// ==================================================

benchmark('DOM round trip', () => {
    const original = Dream.buildDom(createTree(1000));

    const serialized = Dream.domToObject(original);

    const restored = Dream.buildDom(serialized);

    const equal = original.isEqualNode(restored);

    if (!equal) {
        throw new Error('DOM structures differ');
    }

    return {
        equal,
        nodes: original.querySelectorAll('*').length
    };
});

// ==================================================
// TEST 3: Payload size
// ==================================================

benchmark('Serialized payload size', () => {
    const original = Dream.buildDom(createTree(1000));

    const json = JSON.stringify(Dream.domToObject(original));

    const html = original.outerHTML;

    return {
        jsonBytes: new TextEncoder().encode(json).length,
        htmlBytes: new TextEncoder().encode(html).length,
        ratio: +(json.length / html.length).toFixed(3)
    };
});

// ==================================================
