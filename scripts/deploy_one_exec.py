#!/usr/bin/env python3
"""One-exec overlay deploy for the potbreaker Worker (archived reference).

Why one exec: chunk inserts + Worker PUT + cleanup all run inside this single
process, so a single approval card covers the whole deploy. Splitting the
upload into per-chunk exec calls let approval cards expire mid-deploy
(2026-12-21 lesson). Resumable: marker row id=-1 in the D1 chunk table holds
the delta SHA; chunks already present with correct length are skipped.
Gzip+base64 keeps the chunk count low.

Base SHA guard (do not remove): before PUT, the script re-fetches the live
bundle and aborts unless its SHA256 equals EXPECTED_BASE, the overlay marker
is absent, the export anchor is unique, and the locally reassembled bundle
SHA equals the expected new SHA. A live change between build and deploy
therefore fails closed instead of silently overwriting someone else's deploy.

This copy is the exact script that deployed the overtime-newart overlay
(base Worker #257 364b389c... -> v1.0.94 5ca74f7f...). To deploy a NEW delta,
adapt the constants/paths at the top (EXPECTED_BASE = current MANIFEST
sha256, build artifact, delta file, placeholder substitutions, workers/message)
and dry-run first (after adapting the paths, which point at the original
2026-12-17 workspace layout):  python3 scripts/deploy_one_exec.py --dry-run
The dry run only reassembles locally and asserts SHAs; it does not touch live.
Deploy itself is a Jang-approved action, never run it from automation alone.
"""
import base64, gzip, hashlib, json, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
EXPECTED_BASE = "364b389c7c4aa243c714edda7bd5f22a6692c0b151c2b3c3deb742afbb8865dd"  # #257
DB = "bfc89eda-b76b-44f0-9653-bbda3b7c6806"
CHUNK = 110000

build = (ROOT / "build/production-overtime-newart-v1.0.94.mjs").read_bytes()
expected_new = hashlib.sha256(build).hexdigest()
assert expected_new.startswith("5ca74f7f"), expected_new
delta = (ROOT / "cloudflare/overtime-newart-20261217.js").read_text()
delta = delta.replace("__OVERTIME_HTML_JSON__",
                      json.dumps((ROOT / "game/overtime.html").read_text(), ensure_ascii=False))
delta = delta.replace("__GUIDE_HTML_JSON__",
                      json.dumps((ROOT / "game/guide-overtime.html").read_text(), ensure_ascii=False))
delta_bytes = ("\n" + delta.rstrip("\n") + "\n").encode()
delta_sha = hashlib.sha256(delta_bytes).hexdigest()
gz_b64 = base64.b64encode(gzip.compress(delta_bytes, 9)).decode()
chunks = [gz_b64[i:i+CHUNK] for i in range(0, len(gz_b64), CHUNK)]
print(f"delta {len(delta_bytes)}B gz-b64 {len(gz_b64)} chunks {len(chunks)} build {expected_new[:12]}", flush=True)

# local reassembly check
assert gzip.decompress(base64.b64decode("".join(chunks))) == delta_bytes
base = (ROOT / "build/base-257.mjs").read_bytes().decode()
assert hashlib.sha256(base.encode()).hexdigest() == EXPECTED_BASE
anchor = "\nexport {\r\n  worker_default as default\r\n};"
assert base.count(anchor) == 1
assert hashlib.sha256(base.replace(anchor, delta_bytes.decode() + anchor).encode()).hexdigest() == expected_new
print("dry-run reassembly OK", flush=True)
if "--dry-run" in sys.argv:
    sys.exit(0)

def run(code, label):
    r = subprocess.run(["/opt/hatch/bin/cloudflare", "execute", "--arguments-json",
                        json.dumps({"code": code})], capture_output=True, text=True, timeout=600)
    print(label, r.stdout[-800:], flush=True)
    if r.returncode != 0:
        print(r.stderr[-1000:], file=sys.stderr, flush=True); sys.exit(r.returncode)
    return r.stdout

Q = f'''const db="{DB}";
const q=(sql,params)=>cloudflare.request({{method:"POST",path:`/accounts/${{accountId}}/d1/database/${{db}}/query`,body:{{sql,params:params||[]}}}});'''

# 1) create table, check resume state
out = run(f'''async () => {{
 {Q}
 await q("CREATE TABLE IF NOT EXISTS pb_deploy_chunks (id INTEGER PRIMARY KEY, data TEXT NOT NULL)");
 const rows=(await q("SELECT id, length(data) AS n, substr(data,1,80) AS head FROM pb_deploy_chunks ORDER BY id")).result[0].results;
 return {{rows}};
}}''', "check table")
# parse rows from stdout json if possible
present = {}
try:
    j = json.loads(out[out.index("{"):])
    def find_rows(o):
        if isinstance(o, dict):
            if "rows" in o: return o["rows"]
            for v in o.values():
                r = find_rows(v)
                if r is not None: return r
        if isinstance(o, list):
            for v in o:
                r = find_rows(v)
                if r is not None: return r
    for row in (find_rows(j) or []):
        present[row["id"]] = row
except Exception as e:
    print("resume parse failed, will overwrite all:", e, flush=True)
    present = {}

marker_ok = present.get(-1, {}).get("head", "").startswith(delta_sha[:64])
if not marker_ok:
    run(f'''async () => {{
 {Q}
 await q("DELETE FROM pb_deploy_chunks");
 await q("INSERT INTO pb_deploy_chunks (id,data) VALUES (-1,?)", ["{delta_sha}"]);
 return {{reset:true}};
}}''', "reset table")
    present = {}

# 2) insert missing chunks (same process loop)
for i, ch in enumerate(chunks):
    if present.get(i, {}).get("n") == len(ch):
        print(f"chunk {i} already present, skip", flush=True)
        continue
    run(f'''async () => {{
 {Q}
 await q("INSERT OR REPLACE INTO pb_deploy_chunks (id,data) VALUES (?,?)", [{i}, "{ch}"]);
 return {{chunk:{i}}};
}}''', f"insert chunk {i}/{len(chunks)-1}")

# 3) final: reassemble, verify, PUT, cleanup
run(f'''async () => {{
 {Q}
 const rows=(await q("SELECT id,data FROM pb_deploy_chunks WHERE id>=0 ORDER BY id")).result[0].results;
 if(rows.length!=={len(chunks)}) throw new Error("chunk count "+rows.length);
 const gz=Uint8Array.from(atob(rows.map(r=>r.data).join("")),c=>c.charCodeAt(0));
 const delta=await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
 const enc=new TextEncoder();
 const hash=async(s)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(s)))].map(b=>b.toString(16).padStart(2,"0")).join("");
 if(await hash(delta)!=="{delta_sha}") throw new Error("delta sha mismatch");
 const raw=await cloudflare.request({{method:"GET",path:`/accounts/${{accountId}}/workers/scripts/potbreaker`}});
 const m=raw.match(/name="worker\\.js"\\r\\n\\r\\n([\\s\\S]*?)\\r\\n--/);
 if(!m) throw new Error("worker.js part not found");
 const base=m[1];
 if(await hash(base)!=="{EXPECTED_BASE}") throw new Error("base sha mismatch (live changed?)");
 if(base.includes("pb-overtime-newart-20261217")) throw new Error("overlay already present");
 const anchor="\\nexport {{\\r\\n  worker_default as default\\r\\n}};";
 if(base.split(anchor).length!==2) throw new Error("anchor not unique");
 const built=base.replace(anchor,delta+anchor);
 const newSha=await hash(built);
 if(newSha!=="{expected_new}") throw new Error("built sha mismatch: "+newSha);
 const metadata={{main_module:"worker.js",
   bindings:[{{type:"d1",name:"POTBREAKER_DB",database_id:db}}],
   annotations:{{"workers/message":"Overtime Breaker back-of-head art (Jang 2026-12-17)"}}}};
 const form=new FormData();
 form.append("metadata",new Blob([JSON.stringify(metadata)],{{type:"application/json"}}));
 form.append("worker.js",new Blob([built],{{type:"application/javascript+module"}}),"worker.js");
 const res=await cloudflare.request({{method:"PUT",path:`/accounts/${{accountId}}/workers/scripts/potbreaker`,body:form}});
 await q("DROP TABLE IF EXISTS pb_deploy_chunks");
 return {{newSha,bytes:built.length,id:res&&res.result?res.result.id:null,modified_on:res&&res.result?res.result.modified_on:null}};
}}''', "final deploy")
print("DEPLOY DONE", flush=True)
