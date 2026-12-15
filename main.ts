// The cushion exploded. The retriever has prepared a statement: nothing happened.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const portrait = readFileSync(join(here, "asset.jpg"));

// A JPEG starts with the SOI marker FF D8; refuse to ship anything else.
if (portrait[0] !== 0xff || portrait[1] !== 0xd8) {
  throw new Error("asset.jpg is not a JPEG — the denial requires photographic evidence");
}
if (portrait.length > 1_048_576) {
  throw new Error(`asset.jpg is ${portrait.length} bytes, over the 1 MiB gate`);
}

// Walk the JPEG markers to the start-of-frame and confirm the gate's 1024x1024.
function frameSize(buf: Buffer): { width: number; height: number } {
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) throw new Error("corrupt JPEG marker stream");
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  throw new Error("no start-of-frame marker found in asset.jpg");
}
const { width, height } = frameSize(portrait);
if (width !== 1024 || height !== 1024) {
  throw new Error(`asset.jpg is ${width}x${height}, the gate wants exactly 1024x1024`);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), portrait);
console.log(`statement issued: ${portrait.length} bytes, zero remorse`);
