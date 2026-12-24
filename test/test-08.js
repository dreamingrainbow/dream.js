import { Dream } from './dream.js';
import { performance } from 'node:perf_hooks';
import assert from 'node:assert/strict';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function test(name, fn) {
    const start = performance.now();

    try {
        await fn();

        console.log({
            test: name,
            passed: true,
            elapsed: +(performance.now() - start).toFixed(3)
        });
    } catch (error) {
        console.error({
            test: name,
            passed: false,
            error: error.message
        });
    }
}

// --------------------------------------------------
// 1. Nested pipeline execution
// --------------------------------------------------

Dream.register('nestedCount', 0);

Dream.onExecute('nested:child', async value => {
    Dream.state.nestedCount++;
    return value * 2;
});

Dream.onExecute('nested:parent', async value => {
    const result = await Dream.run('nested:child', value);

    return result.execute + 1;
});

await test('Nested execution', async () => {
    const result = await Dream.run('nested:parent', 10);

    assert.equal(result.execute, 21);
    assert.equal(Dream.state.nestedCount, 1);
});

// --------------------------------------------------
// 2. Nested error propagation
// --------------------------------------------------

Dream.register('parentExecuted', false);

Dream.onExecute(
    'nested:fatal',
    () => {
        throw new Error('CHILD_FAILURE');
    },
    error => {
        throw error;
    }
);

Dream.onBefore(
    'nested:abort',
    async () => {
        await Dream.run('nested:fatal');
    },
    error => {
        throw error;
    }
);

Dream.onExecute('nested:abort', () => {
    Dream.state.parentExecuted = true;
});

await test('Nested fatal error', async () => {
    await assert.rejects(
        Dream.run('nested:abort'),
        /CHILD_FAILURE/
    );

    assert.equal(Dream.state.parentExecuted, false);
});

// --------------------------------------------------
// 3. Nested error recovery
// --------------------------------------------------

Dream.register('recoveryCount', 0);

Dream.onExecute(
    'nested:recoverable',
    () => {
        throw new Error('RECOVERABLE');
    },
    error => {
        Dream.state.recoveryCount++;
    }
);

Dream.onExecute('nested:recovery-parent', async () => {
    await Dream.run('nested:recoverable');

    return 'CONTINUED';
});

await test('Nested recovery', async () => {
    const result = await Dream.run('nested:recovery-parent');

    assert.equal(result.execute, 'CONTINUED');
    assert.equal(Dream.state.recoveryCount, 1);
});

// --------------------------------------------------
// 4. Concurrent nested pipelines
// --------------------------------------------------

Dream.onExecute('nested:async-child', async value => {
    await sleep(Math.random() * 5);

    return value * 2;
});

Dream.onExecute('nested:async-parent', async value => {
    const result = await Dream.run('nested:async-child', value);

    return result.execute + 1;
});

await test('Concurrent nested execution', async () => {
    const count = 10000;

    const results = await Promise.all(
        Array.from(
            { length: count },
            (_, i) => Dream.run('nested:async-parent', i)
        )
    );

    for (let i = 0; i < count; i++) {
        assert.equal(results[i].execute, i * 2 + 1);
    }
});

// --------------------------------------------------
// 5. Deep pipeline nesting
// --------------------------------------------------

const depth = 100;

for (let i = 0; i < depth; i++) {
    Dream.onExecute(`nested:depth:${i}`, async value => {
        if (i === depth - 1) {
            return value + 1;
        }

        const result = await Dream.run(
            `nested:depth:${i + 1}`,
            value + 1
        );

        return result.execute;
    });
}

await test('Deep nesting', async () => {
    const result = await Dream.run('nested:depth:0', 0);

    assert.equal(result.execute, depth);
});

// --------------------------------------------------
// 6. State interaction across nested pipelines
// --------------------------------------------------

Dream.register('workflow', {
    status: 'idle',
    steps: []
});

Dream.onExecute('workflow:validate', () => {
    Dream.state.workflow = {
        ...Dream.state.workflow,
        steps: [...Dream.state.workflow.steps, 'validated']
    };
});

Dream.onExecute('workflow:process', () => {
    Dream.state.workflow = {
        ...Dream.state.workflow,
        steps: [...Dream.state.workflow.steps, 'processed']
    };
});

Dream.onExecute('workflow:complete', async () => {
    await Dream.run('workflow:validate');
    await Dream.run('workflow:process');

    Dream.state.workflow = {
        ...Dream.state.workflow,
        status: 'complete'
    };
});

await test('Nested state workflow', async () => {
    await Dream.run('workflow:complete');

    assert.deepEqual(Dream.state.workflow, {
        status: 'complete',
        steps: ['validated', 'processed']
    });
});

// --------------------------------------------------
// Summary
// --------------------------------------------------

console.log('\nNested pipeline tests complete.');