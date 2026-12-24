import { Dream } from './dream.js';

const cases = [
    {
        name: 'Basic comment',
        object: {
            el: 'div',
            children: [
                { el: '!--', content: 'hello world' }
            ]
        }
    },
    {
        name: 'Empty comment',
        object: {
            el: 'div',
            children: [
                { el: '!--', content: '' }
            ]
        }
    },
    {
        name: 'Mixed content',
        object: {
            el: 'p',
            children: [
                { el: null, content: 'Hello ' },
                { el: '!--', content: 'internal note' },
                { el: 'strong', content: 'Dream' },
                { el: null, content: '!' }
            ]
        }
    },
    {
        name: 'Nested comments',
        object: {
            el: 'section',
            children: [
                { el: '!--', content: 'section start' },
                {
                    el: 'article',
                    children: [
                        { el: '!--', content: 'article note' },
                        { el: 'p', content: 'Content' }
                    ]
                },
                { el: '!--', content: 'section end' }
            ]
        }
    },
    {
        name: 'Unicode comment',
        object: {
            el: 'div',
            children: [
                { el: '!--', content: '🌈 こんにちは مرحبا' }
            ]
        }
    }
];

function test(name, definition) {
    const start = performance.now();

    try {
        const original = Dream.buildDom(definition);

        const serialized = Dream.domToObject(original);
        const restored = Dream.buildDom(serialized);

        const roundTrip = original.isEqualNode(restored);

        let current = restored;

        for (let i = 0; i < 100; i++) {
            current = Dream.buildDom(
                Dream.domToObject(current)
            );
        }

        const stable100Cycles = original.isEqualNode(current);

        const comments = [];
        const walker = document.createTreeWalker(
            current,
            NodeFilter.SHOW_COMMENT
        );

        while (walker.nextNode()) {
            comments.push(walker.currentNode.textContent);
        }

        return {
            test: name,
            passed: roundTrip && stable100Cycles,
            roundTrip,
            stable100Cycles,
            comments: comments.length,
            elapsed: +(performance.now() - start).toFixed(3)
        };

    } catch (error) {
        return {
            test: name,
            passed: false,
            error: error.message
        };
    }
}

const results = cases.map(c => test(c.name, c.object));

console.table(results);

console.log({
    total: results.length,
    passed: results.filter(r => r.passed).length,
    failed: results.filter(r => !r.passed).length
});
