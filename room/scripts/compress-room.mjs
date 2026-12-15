import { readFile, writeFile, stat } from 'node:fs/promises';
import { gzipSync, gunzipSync } from 'node:zlib';

// GitHub Pages does not reliably apply HTTP compression to GLB files.
// Ship a lossless gzip copy; keep the original for older browsers.
const optimized = new URL('../src/assets/study.glb', import.meta.url);
const original = new URL('../src/assets/room.glb', import.meta.url);
const built = await stat(optimized).catch(() => null);
if (!built || built.mtimeMs < Math.max((await stat(original)).mtimeMs,
    (await stat(new URL('./optimize-study.mjs', import.meta.url))).mtimeMs)) {
  await import('./optimize-study.mjs');
}
const source = await readFile(optimized);
const compressed = gzipSync(source, { level: 9 });
if (!gunzipSync(compressed).equals(source)) throw new Error('Room compression round-trip failed');
await writeFile(new URL('../src/assets/study.glb.gz', import.meta.url), compressed);
console.log(`Room download: ${source.length} → ${compressed.length} bytes (lossless).`);
