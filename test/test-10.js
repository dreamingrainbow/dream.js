import { Dream } from './dream.js';
import { performance } from 'node:perf_hooks';
import assert from 'node:assert/strict';

function barrier(count) {
    let arrived = 0;
    let release;

    const promise = new Promise(resolve => {
        release = resolve;
    });

    return {
        async wait() {
            arrived++;

            if (arrived === count) {
                release();
            }

            await promise;
        },

        get arrived() {
            return arrived;
        }
    };
}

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
// TEST 1: Parallel handler mutation
// ==================================================

const workers = 10000;
const mutationBarrier = barrier(workers);

let originalExecutions = 0;
let replacementExecutions = 0;

Dream.onBefore('mutation:parallel', async () => {
    await mutationBarrier.wait();
});

Dream.onExecute('mutation:parallel', () => {
    originalExecutions++;
    return 'original';
});

await test('Parallel handler mutation', async () => {
    const pending = Array.from(
        { length: workers },
        () => Dream.run('mutation:parallel')
    );

    // All workflows are waiting inside onBefore.
    assert.equal(mutationBarrier.arrived, workers);

    // Replace execute handler before workflows resume.
    Dream.onExecute('mutation:parallel', () => {
        replacementExecutions++;
        return 'replacement';
    });

    const results = await Promise.all(pending);

    assert.equal(originalExecutions, 0);
    assert.equal(replacementExecutions, workers);

    assert.ok(results.every(
        result => result.execute === 'replacement'
    ));

    return {
        workers,
        originalExecutions,
        replacementExecutions
    };
});

// ==================================================
// TEST 2: Lost updates with deterministic barrier
// ==================================================

Dream.register('sharedCounter', 0);

const updateBarrier = barrier(workers);

Dream.onExecute('state:race', async () => {
    // Every execution reads before any writes.
    const snapshot = Dream.state.sharedCounter;

    await updateBarrier.wait();

    Dream.state.sharedCounter = snapshot + 1;
});

await test('Deterministic lost updates', async () => {
    await Promise.all(
        Array.from(
            { length: workers },
            () => Dream.run('state:race')
        )
    );

    assert.equal(updateBarrier.arrived, workers);
    assert.equal(Dream.state.sharedCounter, 1);

    return {
        workers,
        expectedWithoutRace: workers,
        actual: Dream.state.sharedCounter,
        lostUpdates: workers - Dream.state.sharedCounter
    };
});

// ==================================================
// TEST 3: Atomic synchronous updates
// ==================================================

Dream.register('atomicCounter', 0);

Dream.onExecute('state:atomic', () => {
    Dream.state.atomicCounter++;
});

await test('Synchronous state updates', async () => {
    await Promise.all(
        Array.from(
            { length: workers },
            () => Dream.run('state:atomic')
        )
    );

    assert.equal(Dream.state.atomicCounter, workers);

    return {
        workers,
        actual: Dream.state.atomicCounter,
        lostUpdates: workers - Dream.state.atomicCounter
    };
});

console.log('\nDream concurrency tests complete.');
