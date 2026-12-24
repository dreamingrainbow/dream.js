import { Dream } from './dream.js';
import { performance } from 'node:perf_hooks';
import assert from 'node:assert/strict';

const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

async function test(name, fn) {
    const start = performance.now();

    try {
        const result = await fn();

        console.log({
            test: name,
            passed: true,
            elapsed: +(performance.now() - start).toFixed(3),
            ...result
        });
    } catch (error) {
        console.error({
            test: name,
            passed: false,
            elapsed: +(performance.now() - start).toFixed(3),
            error: error.message
        });
    }
}

// ==================================================
// TEST 1: 100K concurrent workflows
// ==================================================

Dream.register('counter', 0);

Dream.onExecute('stress:increment', async () => {
    const current = Dream.state.counter;

    await sleep(Math.random() * 2);

    Dream.state.counter = current + 1;
});

await test('100K concurrent state mutations', async () => {
    const count = 100000;

    await Promise.all(
        Array.from(
            { length: count },
            () => Dream.run('stress:increment')
        )
    );

    return {
        expected: count,
        actual: Dream.state.counter,
        lostUpdates: count - Dream.state.counter
    };
});

// ==================================================
// TEST 2: Maximum pipeline nesting depth
// ==================================================

const maxDepth = 10000;

for (let i = 0; i < maxDepth; i++) {
    Dream.onExecute(`depth:${i}`, async () => {
        if (i === maxDepth - 1) return i;

        return (
            await Dream.run(`depth:${i + 1}`)
        ).execute;
    });
}

await test('Maximum nesting depth', async () => {
    const result = await Dream.run('depth:0');

    return {
        requestedDepth: maxDepth,
        reached: result.execute
    };
});

// ==================================================
// TEST 3: Pipeline mutation during execution
// ==================================================

let executions = [];

Dream.onBefore('mutation', async () => {
    executions.push('before');

    // Replace execute handler while pipeline runs
    Dream.onExecute('mutation', () => {
        executions.push('new-execute');
    });
});

Dream.onExecute('mutation', () => {
    executions.push('original-execute');
});

Dream.onAfter('mutation', () => {
    executions.push('after');
});

await test('Pipeline mutation', async () => {
    await Dream.run('mutation');

    return {
        executionOrder: executions
    };
});

// ==================================================
// TEST 4: 50K nested recoverable failures
// ==================================================

Dream.register('failures', 0);
Dream.register('recoveries', 0);

Dream.onExecute(
    'failure:child',
    async () => {
        Dream.state.failures++;

        throw new Error('SIMULATED_FAILURE');
    },
    error => {
        Dream.state.recoveries++;
    }
);

Dream.onExecute('failure:parent', async () => {
    await Dream.run('failure:child');

    return true;
});

await test('50K recoverable failures', async () => {
    const count = 50000;

    await Promise.all(
        Array.from(
            { length: count },
            () => Dream.run('failure:parent')
        )
    );

    assert.equal(Dream.state.failures, count);
    assert.equal(Dream.state.recoveries, count);

    return {
        failures: Dream.state.failures,
        recoveries: Dream.state.recoveries
    };
});

console.log('\nDream torture test complete.');
