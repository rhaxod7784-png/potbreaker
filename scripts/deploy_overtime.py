#!/usr/bin/env python3
"""Deploy overtime delta via Cloudflare connector execute: server-side fetch
live script, verify base SHA (#255 d93955cf...), insert delta, PUT upload
with D1 binding preserved, verify resulting SHA equals local build."""
import base64, hashlib, json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
EXPECTED_BASE = "d93955cfb4295f03e8825e323b16869f80e0441bc64d3da6916bac23de54416d"
build = (ROOT / "build/production-overtime-v1.0.94.mjs").read_bytes()
expected_new = hashlib.sha256(build).hexdigest()
# reconstruct delta exactly as build script does
delta = (ROOT / "cloudflare/overtime-20261217.js").read_text(encoding="utf-8")
game = (ROOT / "game/overtime.html").read_text(encoding="utf-8")
guide = (ROOT / "game/guide-overtime.html").read_text(encoding="utf-8")
delta = delta.replace("__OVERTIME_HTML_JSON__", json.dumps(game, ensure_ascii=False))
delta = delta.replace("__GUIDE_HTML_JSON__", json.dumps(guide, ensure_ascii=False))
delta_b64 = base64.b64encode(("\n" + delta.rstrip("\n") + "\n").encode()).decode()
code = """async () => {
  const raw = await cloudflare.request({method:"GET", path:`/accounts/${accountId}/workers/scripts/potbreaker`});
  const m = raw.match(/name="worker\\.js"\\r\\n\\r\\n([\\s\\S]*?)\\r\\n--/);
  if (!m) throw new Error("worker.js part not found");
  const base = m[1];
  const enc = new TextEncoder();
  const hash = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map(b=>b.toString(16).padStart(2,"0")).join("");
  const baseSha = await hash(base);
  if (baseSha !== "__EXPECTED_BASE__") throw new Error("base sha mismatch: " + baseSha);
  if (base.includes("pb-overtime-20261217")) throw new Error("overlay already present");
  const anchor = "\\nexport {\\r\\n  worker_default as default\\r\\n};";
  if (base.split(anchor).length !== 2) throw new Error("anchor not unique");
  const delta = new TextDecoder().decode(Uint8Array.from(atob("__DELTA_B64__"), c => c.charCodeAt(0)));
  const built = base.replace(anchor, delta + anchor);
  const newSha = await hash(built);
  if (newSha !== "__EXPECTED_NEW__") throw new Error("built sha mismatch: " + newSha);
  const metadata = { main_module: "worker.js",
    bindings: [{ type: "d1", name: "POTBREAKER_DB", database_id: "bfc89eda-b76b-44f0-9653-bbda3b7c6806" }],
    annotations: { "workers/message": "New 4th game 야근 브레이커 /overtime (Jang 2026-12-17 20:31)" } };
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  form.append("worker.js", new Blob([built], { type: "application/javascript+module" }), "worker.js");
  const res = await cloudflare.request({ method: "PUT", path: `/accounts/${accountId}/workers/scripts/potbreaker`, body: form });
  return { baseSha, newSha, bytes: built.length, result: res && res.result ? { id: res.result.id, modified_on: res.result.modified_on } : res };
}"""
code = code.replace("__EXPECTED_BASE__", EXPECTED_BASE).replace("__EXPECTED_NEW__", expected_new).replace("__DELTA_B64__", delta_b64)
args = json.dumps({"code": code})
print(f"deploying: base {EXPECTED_BASE[:12]} -> new {expected_new[:12]} ({len(build)} bytes), code arg {len(args)} chars")
r = subprocess.run(["/opt/hatch/bin/cloudflare", "execute", "--arguments-json", args],
                   capture_output=True, text=True, timeout=600)
print(r.stdout[-3000:])
print(r.stderr[-2000:], file=sys.stderr)
sys.exit(r.returncode)
