import { Dream } from './dream.js';

// Same external compact implementation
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

const tests = [
    {
        name: 'Basic mixed content',
        object: {
            el: 'p',
            children: [
                { el: null, content: 'Hello ' },
                { el: 'strong', content: 'Dream' },
                { el: null, content: '!' }
            ]
        }
    },
    {
        name: 'Whitespace preservation',
        object: {
            el: 'div',
            children: [
                { el: null, content: '   Leading spaces' },
                { el: 'span', content: 'Middle' },
                { el: null, content: 'Trailing spaces   ' }
            ]
        }
    },
    {
        name: 'Unicode content',
        object: {
            el: 'p',
            children: [
                { el: null, content: 'Hello 🌈 ' },
                { el: 'strong', content: 'こんにちは世界' },
                { el: null, content: ' مرحبا' }
            ]
        }
    },
    {
        name: 'Nested mixed content',
        object: {
            el: 'article',
            children: [
                { el: null, content: 'Start ' },
                {
                    el: 'p',
                    children: [
                        { el: null, content: 'Before ' },
                        { el: 'em', content: 'emphasis' },
                        { el: null, content: ' after' }
                    ]
                },
                { el: null, content: ' End' }
            ]
        }
    },
    {
        name: 'Attributes and escaping',
        object: {
            el: 'div',
            a: [
                { 'data-value': '<>&"\'' },
                { title: 'Dream "Serialization"' },
                { class: 'alpha beta' }
            ],
            children: [
                { el: 'span', content: '<Hello> & "Dream"' }
            ]
        }
    },
    {
        name: 'Empty elements',
        object: {
            el: 'div',
            children: [
                { el: 'input', a: [{ type: 'text' }] },
                { el: 'br' },
                { el: 'hr' },
                { el: 'span', content: '' }
            ]
        }
    },
    {
        name: 'Deep nesting',
        object: (() => {
            let node = { el: 'span', content: 'Deep' };

            for (let i = 0; i < 100; i++) {
                node = {
                    el: 'div',
                    children: [node]
                };
            }

            return node;
        })()
    }
];

function runTest(name, definition) {
    const start = performance.now();

    try {
        const original = Dream.buildDom(definition);

        const serialized = Dream.domToObject(original);
        const optimized = compact(serialized);
        const restored = Dream.buildDom(optimized);

        const equal = original.isEqualNode(restored);

        let repeated = restored;

        for (let i = 0; i < 100; i++) {
            repeated = Dream.buildDom(
                compact(Dream.domToObject(repeated))
            );
        }

        const stable = original.isEqualNode(repeated);

        return {
            test: name,
            passed: equal && stable,
            roundTrip: equal,
            stable100Cycles: stable,
            originalHTML: original.outerHTML.slice(0, 150),
            restoredHTML: restored.outerHTML.slice(0, 150),
            elapsed: +(
                performance.now() - start
            ).toFixed(3)
        };

    } catch (error) {
        return {
            test: name,
            passed: false,
            error: error.message
        };
    }
}

const results = tests.map(test =>
    runTest(test.name, test.object)
);

console.table(results);

console.log({
    total: results.length,
    passed: results.filter(r => r.passed).length,
    failed: results.filter(r => !r.passed).length
});

console.log('Dream serialization fidelity tests complete.');