// Cutest Kitten Picture Showdown — entry program (Node 22, standard library only).
// Copies entry.jpg (tiny cream kitten with huge blue eyes, tangled in a giant
// coral-pink yarn ball, one paw raised) to /output/entry.png, the single image
// the judge compares. Gate: whole PNG or JPEG, at most 1 MiB, at most 1024x1024.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const source = new URL("./entry.jpg", import.meta.url);
const target = join(process.env.MAKEFUN_OUTPUT_DIR ?? "/output", "entry.png");
const bytes = statSync(source).size;
if (bytes > 1048576) {
  console.error(`picture cap: entry.jpg is ${bytes} bytes (max 1048576)`);
}
const dims = jpegSize(source);
if (dims === null) {
  console.error("picture: entry.jpg is not a JPEG whose size can be read");
} else if (dims.width > 1024 || dims.height > 1024) {
  console.error(`picture cap: entry.jpg is ${dims.width}x${dims.height} pixels (max 1024x1024)`);
}
copyFileSync(source, target);

function jpegSize(file: URL): { width: number; height: number } | null {
  const head = readFileSync(file).subarray(0, 65536);
  if (head.length < 3 || head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) return null;
  const u16 = (at: number): number => (head[at]! << 8) | head[at + 1]!;
  let at = 2;
  while (at + 9 <= head.length && head[at] === 0xff) {
    const marker = head[at + 1]!;
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { at += 2; continue; }
    const len = u16(at + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: u16(at + 5), width: u16(at + 7) };
    }
    at += 2 + len;
  }
  return null;
}
