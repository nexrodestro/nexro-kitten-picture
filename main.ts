// Cutest Kitten Picture Showdown — entry program (Node 22, standard library only).
// Copies entry.jpg (tiny cream kitten with huge blue eyes, tangled in a giant
// coral-pink yarn ball, one paw raised) to /output/entry.png, the single image
// the judge compares. Gate: whole PNG or JPEG, at most 1 MiB, at most 1024x1024.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const source = new URL("./entry.jpg", import.meta.url);
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const target = join(outputDir, "entry.png");
mkdirSync(outputDir, { recursive: true });
const bytes = statSync(source).size;
if (bytes > 1048576) {
  console.error(`picture cap: entry.jpg is ${bytes} bytes (max 1048576)`);
}
const dims = imageSize(source);
if (dims === null) {
  console.error("picture: entry.jpg is not a JPEG or PNG whose size can be read");
} else if (dims.width > 1024 || dims.height > 1024) {
  console.error(`picture cap: entry.jpg is ${dims.width}x${dims.height} pixels (max 1024x1024)`);
}
copyFileSync(source, target);
const written = statSync(target).size;
if (written !== bytes) {
  console.error(`picture: wrote ${written} bytes to ${target}, expected ${bytes}`);
}

function imageSize(file: URL): { width: number; height: number } | null {
  const head = readFileSync(file).subarray(0, 65536);
  if (head.length >= 24 && head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e &&
      head[3] === 0x47 && head[4] === 0x0d && head[5] === 0x0a && head[6] === 0x1a &&
      head[7] === 0x0a) {
    return pngSize(head);
  }
  return jpegSize(head);
}

function pngSize(head: Buffer): { width: number; height: number } | null {
  // PNG signature (8 bytes) + IHDR chunk: length (4) + "IHDR" (4) + width (4) + height (4).
  if (head.length < 24 || head.toString("ascii", 12, 16) !== "IHDR") return null;
  return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
}

function jpegSize(head: Buffer): { width: number; height: number } | null {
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
