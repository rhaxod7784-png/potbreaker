#!/usr/bin/env node
// Consolidation smoke test (offline, read-only).
// Run: node tests/smoke-consolidation.mjs
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let failed = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " " + detail : ""}`);
  if (!ok) failed++;
};

// 1. Canonical bundle SHA/bytes == MANIFEST
const manifest = JSON.parse(readFileSync(join(root, "cloudflare/live/MANIFEST.json"), "utf8"));
const _parts = readdirSync(join(root, "cloudflare/live/parts")).filter(f => f.startsWith("worker.part-")).sort();
const bundle = Buffer.concat(_parts.map(f => readFileSync(join(root, "cloudflare/live/parts", f))));
const sha = createHash("sha256").update(bundle).digest("hex");
check("bundle sha256 == MANIFEST", sha === manifest.sha256, sha.slice(0, 12));
check("bundle bytes == MANIFEST", bundle.length === manifest.bytes, String(bundle.length));
check("manifest version v1.0.95", manifest.version === "v1.0.95");
const text = bundle.toString("utf8");

// 2. Delta / feature markers present
for (const marker of ["pb-overtime-newart", "pb-titles-20261222", "pb-adsense-content-20261226",
                      "기모으기", "물어뜯기", "pb_titles_v1"]) {
  check(`marker ${marker}`, text.includes(marker));
}

// 3. Sitemap routes (28) all referenced in bundle
const routes = ["/", "/en", "/zh", "/ja",
  "/about", "/en/about", "/zh/about", "/ja/about",
  "/privacy", "/en/privacy", "/zh/privacy", "/ja/privacy",
  "/ginkgo", "/ginkgo/en", "/ginkgo/zh", "/ginkgo/ja",
  "/floor", "/overtime", "/guide", "/guide/pot-breaker-re", "/guide/ginkgo",
  "/guide/floor", "/guide/overtime", "/guide/strategy",
  "/contact", "/faq", "/updates", "/world"];
check("sitemap route list is 28", routes.length === 28);
for (const r of routes) {
  if (r === "/") continue;
  check(`route ${r} in bundle`, text.includes(`"${r}"`) || text.includes(`'${r}'`) || text.includes(`href="${r}"`));
}

// 4. Assets manifest: 60 entries, every b64.txt decodes to manifest hash
const assets = JSON.parse(readFileSync(join(root, "cloudflare/assets/manifest.json"), "utf8"));
check("assets manifest 60 entries", assets.files.length === 60, String(assets.files.length));
const b64files = readdirSync(join(root, "cloudflare/assets")).filter(f => f.endsWith(".b64.txt"));
check("assets b64.txt count 60", b64files.length === 60, String(b64files.length));
let assetBad = 0;
for (const f of assets.files) {
  const b64 = readFileSync(join(root, "cloudflare/assets", f.file + ".b64.txt"), "utf8").replace(/\s+/g, "");
  const raw = Buffer.from(b64, "base64");
  const h = createHash("sha256").update(raw).digest("hex");
  if (h !== f.sha256 || raw.length !== f.bytes) { assetBad++; console.log(`FAIL asset ${f.file}`); }
}
check("all 60 assets decode to manifest sha256/bytes", assetBad === 0);

// 5. Unified frame CSS vars present
for (const v of ["--pb-frame-w", "--pb-frame-h", "--pb-nav-h", "#263452"]) {
  check(`frame var ${v}`, text.includes(v));
}

// 6. Deltas archive present (24 numbered deltas + README)
const deltas = readdirSync(join(root, "cloudflare/deltas")).filter(f => /^\d\d-.*\.js$/.test(f));
check("deltas archive 24 files", deltas.length === 24, String(deltas.length));

console.log(failed ? `SMOKE FAIL (${failed})` : "SMOKE PASS");
process.exit(failed ? 1 : 0);
