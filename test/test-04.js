import { Dream } from './dream.js';
import { performance } from 'node:perf_hooks';

const counts = [1, 100, 1000, 10000];
const iterations = 10000;

for (const count of counts) {
    const name = `benchmark_${count}`;

    Dream.register(name, 0);

    let notifications = 0;

    const unsubscribers = [];

    for (let i = 0; i < count; i++) {
        unsubscribers.push(
            Dream.subscribe(name, () => {
                notifications++;
            })
        );
    }

    const start = performance.now();

    for (let i = 1; i <= iterations; i++) {
        Dream.state[name] = i;
    }

    const elapsed = performance.now() - start;

    console.log({
        subscribers: count,
        updates: iterations,
        notifications,
        elapsed,
        notificationsPerSecond:
            notifications / (elapsed / 1000)
    });

    unsubscribers.forEach(fn => fn());
    Dream.unregister(name);
}