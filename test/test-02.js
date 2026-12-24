import { Dream } from './dream.js';
Dream.onBefore('benchmark', value => value);

Dream.onExecute('benchmark', value => value * 2);

Dream.onAfter('benchmark', value => value);

const iterations = 100_000;

const start = performance.now();

for (let i = 0; i < iterations; i++) {
    await Dream.run('benchmark', i);
}

const elapsed = performance.now() - start;

console.log({
    iterations,
    elapsed,
    operationsPerSecond: iterations / (elapsed / 1000)
});
