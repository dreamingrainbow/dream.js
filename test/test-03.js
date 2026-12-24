import { Dream } from './dream.js';
Dream.register('recovered', 0);

Dream.onExecute(
    'recovery',
    () => {
        throw new Error('Recoverable failure');
    },
    error => {
        Dream.state.recovered++;
    }
);

for (let i = 0; i < 100_000; i++) {
    await Dream.run('recovery');
}

console.log(Dream.state.recovered);
