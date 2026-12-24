import fs from 'node:fs';
import zlib from 'node:zlib';
import { performance } from 'node:perf_hooks';

const counts = [100, 1000, 10000];

function measure(name, input, compress) {
    const start = performance.now();

    const compressed = compress(input);

    return {
        bytes: compressed.length,
        ms: +(performance.now() - start).toFixed(3)
    };
}

for (const count of counts) {
    const full = fs.readFileSync(
        `dream-full-${count}.json`
    );

    const compact = fs.readFileSync(
        `dream-compact-${count}.json`
    );

    const results = [];

    for (const [name, input] of [
        ['full', full],
        ['compact', compact]
    ]) {
        const gzip = measure(
            name,
            input,
            data => zlib.gzipSync(data, { level: 9 })
        );

        const brotli = measure(
            name,
            input,
            data => zlib.brotliCompressSync(data, {
                params: {
                    [zlib.constants.BROTLI_PARAM_QUALITY]: 11
                }
            })
        );

        const gz = zlib.gzipSync(input, { level: 9 });
        const br = zlib.brotliCompressSync(input, {
            params: {
                [zlib.constants.BROTLI_PARAM_QUALITY]: 11
            }
        });

        // Verify decompression is byte-for-byte identical.
        const gzipValid = zlib.gunzipSync(gz).equals(input);
        const brotliValid = zlib.brotliDecompressSync(br).equals(input);

        results.push({
            format: name,
            rawBytes: input.length,
            gzipBytes: gzip.bytes,
            brotliBytes: brotli.bytes,
            gzipMs: gzip.ms,
            brotliMs: brotli.ms,
            gzipValid,
            brotliValid
        });
    }

    console.log(`\n${count} ITEMS`);
    console.table(results);
}
