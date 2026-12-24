import { Dream } from './dream.js';

function memory(label) {
    global.gc();

    console.log(label, {
        heapMB: (
            process.memoryUsage().heapUsed / 1024 / 1024
        ).toFixed(2),
        heapTotalMB: (
            process.memoryUsage().heapTotal / 1024 / 1024
        ).toFixed(2),
        states: Dream.registered().length
    });
}

function cycle(count) {
    for (let i = 0; i < count; i++) {
        const name = `test_${i}`;

        Dream.register(name, i);

        const unsubscribe = Dream.subscribe(name, () => {});

        Dream.state[name] = i + 1;

        unsubscribe();
        Dream.unregister(name);

        Dream.onExecute(name, value => value);
        Dream.deletePipeline(name);
    }
}

memory('Before');

for (let round = 1; round <= 10; round++) {
    cycle(100000);
    memory(`Round ${round}`);
}