import { Dream } from './dream.js';
import { performance } from 'node:perf_hooks';

Dream.register('counter', 0);

let notifications = 0;

Dream.subscribe('counter', () => {
    notifications++;
});

const iterations = 1_000_000;

const start = performance.now();

for (let i = 1; i <= iterations; i++) {
    Dream.state.counter = i;
}

const elapsed = performance.now() - start;

console.log({
    iterations,
    notifications,
    elapsed,
    operationsPerSecond: iterations / (elapsed / 1000)
});
