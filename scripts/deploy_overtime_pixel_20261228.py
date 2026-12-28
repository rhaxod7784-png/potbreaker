#!/usr/bin/env python3
"""One-exec, one-cloudflare-call pixel deploy.
Fetches live bundle server-side, asserts base SHA d6f97121, inserts
pb-overtime-pixel delta before export anchor, asserts built SHA, PUTs D1.
Rollback = base bundle d6f97121."""
import base64, gzip, hashlib, json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).parent
delta = (ROOT / 'delta.js').read_bytes()
built_sha = hashlib.sha256((ROOT / 'worker-pixel.js').read_bytes()).hexdigest()
b64 = base64.b64encode(gzip.compress(delta, 9)).decode()
DB = "bfc89eda-b76b-44f0-9653-bbda3b7c6806"
code = f'''async () => {{
async function sha256hex(s) {{
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
}}
const raw = await cloudflare.request({{method:"GET", path:`/accounts/${{accountId}}/workers/scripts/potbreaker`}});
const m = raw.match(/name="worker\\.js"\\r\\n\\r\\n([\\s\\S]*?)\\r\\n--/);
if (!m) throw new Error("worker.js part not found");
const base = m[1];
const baseSha = await sha256hex(base);
if (baseSha !== "d6f97121b95721782a29a8486fd84e124a2d26215cc012552866b1cd68eb8c59")
  throw new Error("base sha mismatch: " + baseSha);
const gz = Uint8Array.from(atob("{b64}"), c => c.charCodeAt(0));
const delta = await new Response(new Blob([gz]).stream()
  .pipeThrough(new DecompressionStream("gzip"))).text();
const marker = "\\nexport {{\\r\\n  worker_default as default\\r\\n}};";
if (!base.includes(marker)) throw new Error("export anchor not found");
const built = base.replace(marker, "\\n" + delta + marker);
const newSha = await sha256hex(built);
if (newSha !== "{built_sha}") throw new Error("built sha mismatch: " + newSha);
const metadata = {{main_module:"worker.js",
  bindings:[{{type:"d1",name:"POTBREAKER_DB",database_id:"{DB}"}}],
  annotations:{{"workers/message":"Overtime pixel pathetic conversion + pixelfx MIT (Jang 2026-12-28)"}}}};
const form = new FormData();
form.append("metadata", new Blob([JSON.stringify(metadata)], {{type:"application/json"}}));
form.append("worker.js", new Blob([built], {{type:"application/javascript+module"}}), "worker.js");
const res = await cloudflare.request({{method:"PUT", path:`/accounts/${{accountId}}/workers/scripts/potbreaker`, body:form}});
return {{baseSha, newSha, bytes: new TextEncoder().encode(built).length,
  id: res && res.result ? res.result.id : null,
  modified_on: res && res.result ? res.result.modified_on : null}};
}}'''
if '--dry-run' in sys.argv:
    print('code chars', len(code), 'built sha', built_sha); sys.exit(0)
r = subprocess.run(['/opt/hatch/bin/cloudflare', 'execute', '--arguments-json',
                    json.dumps({'code': code})], capture_output=True, text=True, timeout=600)
print(r.stdout[-1500:])
if r.returncode != 0:
    print(r.stderr[-1500:], file=sys.stderr); sys.exit(r.returncode)
print('DEPLOY DONE')
