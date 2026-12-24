import { Dream } from './dream.js';
import { performance } from 'node:perf_hooks';

Dream.register('completed', 0);

Dream.onExecute('async-benchmark', async id => {
    await new Promise(resolve => setImmediate(resolve));

    Dream.state.completed++;

    return id;
});

const counts = [100, 1000, 10000, 100000];

for (const count of counts) {
    Dream.state.completed = 0;

    const start = performance.now();

    const results = await Promise.all(
        Array.from(
            { length: count },
            (_, i) => Dream.run('async-benchmark', i)
        )
    );

    const elapsed = performance.now() - start;

    const valid = results.every(
        (result, i) => result.execute === i
    );

    console.log({
        concurrent: count,
        completed: Dream.state.completed,
        valid,
        elapsed,
        operationsPerSecond: count / (elapsed / 1000)
    });
}