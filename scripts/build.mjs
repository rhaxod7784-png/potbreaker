#!/usr/bin/env node
// Rebuild = byte-identical copy of the canonical live bundle + SHA assert.
// There is no module-source build that reproduces the live SHA; the bundle is
// an esbuild base plus 42 fetch-wrapping overlay deltas (see
// docs/consolidation-20261226.md). Fails on any mismatch vs MANIFEST.json.
// Usage: node scripts/build.mjs [out_dir]   (default: build/)
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "cloudflare/live/MANIFEST.json"), "utf8"));
const src = join(root, "cloudflare/live/worker-live.js");
const data = readFileSync(src);
const sha = createHash("sha256").update(data).digest("hex");
if (sha !== manifest.sha256 || data.length !== manifest.bytes) {
  console.error(`FAIL bundle sha ${sha} bytes ${data.length} != MANIFEST ${manifest.sha256} ${manifest.bytes}`);
  process.exit(1);
}
const outDir = process.argv[2] || join(root, "build");
mkdirSync(outDir, { recursive: true });
copyFileSync(src, join(outDir, "worker.js"));
console.log(`OK build/worker.js = canonical bundle ${manifest.version} sha256 ${sha} bytes ${data.length}`);
