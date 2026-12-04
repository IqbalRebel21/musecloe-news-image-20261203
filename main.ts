// The World in One Day — Thursday 3 December 2026.
//
// Entry for the make.fun bounty "Sum up 3 December's world news in one
// image" (slug news-image-20261203). The front page is drawn by a
// Python/PIL script (kept outside this repository) and shipped here as
// entry.png; this program copies it to the output folder the grader reads.
// Node 22, standard library only, no network. The copy is byte-identical
// to the source on every run, so the grader's two runs write the same file.
//
// Run locally with:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader sets MAKEFUN_OUTPUT_DIR itself; without it we use /output.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('./entry.png', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const target = join(outDir, 'entry.png');

// The picture must be a whole PNG: 8-byte signature, then IHDR. Refuse to
// write anything else, so a damaged file fails loudly instead of silently.
const bytes = readFileSync(source);
const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
if (bytes.length < 33 || !pngSignature.every((b, i) => bytes[i] === b)) {
  throw new Error('entry.png is not a PNG file');
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png is ${width}x${height}, expected 1024x1024`);
}
if (bytes.length > 1048576) {
  throw new Error(`entry.png is ${bytes.length} bytes, over the 1 MiB cap`);
}

// The picture must also end with a whole IEND chunk: 4-byte length 0, the
// 4 ASCII bytes "IEND", and the fixed CRC 0xAE426082. A file cut short or
// appended to would pass the header checks above, so refuse it here.
const trailer = bytes.subarray(bytes.length - 12);
const iendType = [0x49, 0x45, 0x4e, 0x44]; // "IEND"
if (
  trailer.readUInt32BE(0) !== 0 ||
  !iendType.every((b, i) => trailer[4 + i] === b) ||
  trailer.readUInt32BE(8) !== 0xae426082
) {
  throw new Error('entry.png does not end with a valid IEND chunk');
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

// The grader runs this program twice and both runs must write identical
// bytes, so read the copy back and compare it with the source byte for byte
// before reporting success.
const written = readFileSync(target);
if (!written.equals(bytes)) {
  throw new Error('entry.png copied but the bytes differ from the source');
}
console.log(`Wrote ${target} (${written.length} bytes, ${width}x${height})`);
