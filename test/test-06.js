import { Dream } from './dream.js';

function memory() {
    global.gc?.();

    return {
        heapMB: (
            process.memoryUsage().heapUsed / 1024 / 1024
        ).toFixed(2)
    };
}

const iterations = 100000;

console.log('Before:', memory());

for (let i = 0; i < iterations; i++) {
    const name = `state_${i}`;

    Dream.register(name, i);

    const unsubscribe = Dream.subscribe(name, () => {});

    Dream.state[name] = i + 1;

    unsubscribe();
    Dream.unregister(name);

    Dream.onExecute(name, value => value);

    Dream.deletePipeline(name);
}

console.log('After:', memory());

console.log({
    iterations,
    remainingStates: Dream.registered().length
});