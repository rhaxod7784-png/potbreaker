#!/usr/bin/env python3
"""One-exec, one-cloudflare-call dead-code deploy.
Fetches live bundle server-side, applies transform.mjs logic, asserts
base SHA 0bfa8810 and built SHA d6f97121, then PUTs with D1 binding.
Fails closed before PUT on any mismatch. Rollback = base bundle 0bfa8810.
"""
import json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).parent
transform = (ROOT / 'transform.mjs').read_text()
transform = transform.replace('export async function', 'async function')
DB = "bfc89eda-b76b-44f0-9653-bbda3b7c6806"
code = f'''async () => {{
{transform}
const raw = await cloudflare.request({{method:"GET", path:`/accounts/${{accountId}}/workers/scripts/potbreaker`}});
const m = raw.match(/name="worker\\.js"\\r\\n\\r\\n([\\s\\S]*?)\\r\\n--/);
if (!m) throw new Error("worker.js part not found");
const base = m[1];
const baseSha = await sha256hex(base);
if (baseSha !== "0bfa881017f54f721d79e55d03199af595c046ee3a4547b6fa9a37683d61e005") throw new Error("base sha mismatch: " + baseSha);
const built = await transformDeadcode(base);
const newSha = await sha256hex(built);
if (newSha !== "d6f97121b95721782a29a8486fd84e124a2d26215cc012552866b1cd68eb8c59") throw new Error("built sha mismatch: " + newSha);
const metadata = {{main_module:"worker.js",
  bindings:[{{type:"d1",name:"POTBREAKER_DB",database_id:"{DB}"}}],
  annotations:{{"workers/message":"Dead code removal: overtime-art overlay + duplicate images (Jang 2026-12-28)"}}}};
const form = new FormData();
form.append("metadata", new Blob([JSON.stringify(metadata)], {{type:"application/json"}}));
form.append("worker.js", new Blob([built], {{type:"application/javascript+module"}}), "worker.js");
const res = await cloudflare.request({{method:"PUT", path:`/accounts/${{accountId}}/workers/scripts/potbreaker`, body:form}});
return {{baseSha, newSha, bytes: new TextEncoder().encode(built).length,
  id: res && res.result ? res.result.id : null,
  modified_on: res && res.result ? res.result.modified_on : null}};
}}'''
if '--dry-run' in sys.argv:
    print('code chars', len(code)); sys.exit(0)
r = subprocess.run(['/opt/hatch/bin/cloudflare', 'execute', '--arguments-json',
                    json.dumps({'code': code})], capture_output=True, text=True, timeout=600)
print(r.stdout[-1500:])
if r.returncode != 0:
    print(r.stderr[-1500:], file=sys.stderr); sys.exit(r.returncode)
print('DEPLOY DONE')
