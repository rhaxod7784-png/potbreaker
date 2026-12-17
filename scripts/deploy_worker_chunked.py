#!/usr/bin/env python3
"""Chunked deploy: delta too large for one CLI argument, so stage base64
chunks in a temp D1 table, then final execute reads them, verifies base
SHA (#256), inserts delta, uploads, drops temp table."""
import base64, hashlib, json, pathlib, subprocess, sys
ROOT=pathlib.Path(__file__).resolve().parent.parent
EXPECTED_BASE="586f9d6d9c7c312765317b6645fcd324cc18501169993a50016b1d0556386bd3"
DB="bfc89eda-b76b-44f0-9653-bbda3b7c6806"
build=(ROOT/"build/production-overtime-art-v1.0.94.mjs").read_bytes()
expected_new=hashlib.sha256(build).hexdigest()
delta=(ROOT/"cloudflare/overtime-art-20261217.js").read_text()
delta=delta.replace("__OVERTIME_HTML_JSON__",json.dumps((ROOT/"game/overtime.html").read_text(),ensure_ascii=False))
delta=delta.replace("__GUIDE_HTML_JSON__",json.dumps((ROOT/"game/guide-overtime.html").read_text(),ensure_ascii=False))
b64=base64.b64encode(("\n"+delta.rstrip("\n")+"\n").encode()).decode()
chunks=[b64[i:i+70000] for i in range(0,len(b64),70000)]
print(f"delta b64 {len(b64)} in {len(chunks)} chunks, new sha {expected_new[:12]}")
def run(code,label):
    args=json.dumps({"code":code})
    r=subprocess.run(["/opt/hatch/bin/cloudflare","execute","--arguments-json",args],capture_output=True,text=True,timeout=600)
    print(label, r.stdout[-1200:])
    if r.returncode!=0:
        print(r.stderr[-1500:],file=sys.stderr); sys.exit(r.returncode)
    return r.stdout
# create + clear temp table, insert chunks (one execute per chunk)
run(f'''async () => {{
 const db="{DB}";
 const q=(sql,params)=>cloudflare.request({{method:"POST",path:`/accounts/${{accountId}}/d1/database/${{db}}/query`,body:{{sql,params:params||[]}}}});
 await q("CREATE TABLE IF NOT EXISTS pb_deploy_chunks (id INTEGER PRIMARY KEY, data TEXT NOT NULL)");
 await q("DELETE FROM pb_deploy_chunks");
 return {{ok:true}};
}}''',"create table")
for i,ch in enumerate(chunks):
    run(f'''async () => {{
 const db="{DB}";
 await cloudflare.request({{method:"POST",path:`/accounts/${{accountId}}/d1/database/${{db}}/query`,
  body:{{sql:"INSERT INTO pb_deploy_chunks (id,data) VALUES (?,?)",params:[{i},"{ch}"]}}}});
 return {{chunk:{i}}};
}}''',f"insert chunk {i}")
final=f'''async () => {{
  const db="{DB}";
  const q=(sql)=>cloudflare.request({{method:"POST",path:`/accounts/${{accountId}}/d1/database/${{db}}/query`,body:{{sql}}}});
  const rowsRes=await q("SELECT id,data FROM pb_deploy_chunks ORDER BY id");
  const rows=rowsRes.result[0].results;
  if(rows.length!=={len(chunks)}) throw new Error("chunk count "+rows.length);
  const delta=new TextDecoder().decode(Uint8Array.from(atob(rows.map(r=>r.data).join("")),c=>c.charCodeAt(0)));
  const raw=await cloudflare.request({{method:"GET",path:`/accounts/${{accountId}}/workers/scripts/potbreaker`}});
  const m=raw.match(/name="worker\\.js"\\r\\n\\r\\n([\\s\\S]*?)\\r\\n--/);
  if(!m) throw new Error("worker.js part not found");
  const base=m[1]; const enc=new TextEncoder();
  const hash=async(s)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(s)))].map(b=>b.toString(16).padStart(2,"0")).join("");
  const baseSha=await hash(base);
  if(baseSha!=="{EXPECTED_BASE}") throw new Error("base sha mismatch: "+baseSha);
  if(base.includes("pb-overtime-art-20261217")) throw new Error("overlay already present");
  const anchor="\\nexport {{\\r\\n  worker_default as default\\r\\n}};";
  if(base.split(anchor).length!==2) throw new Error("anchor not unique");
  const built=base.replace(anchor,delta+anchor);
  const newSha=await hash(built);
  if(newSha!=="{expected_new}") throw new Error("built sha mismatch: "+newSha);
  const metadata={{main_module:"worker.js",
    bindings:[{{type:"d1",name:"POTBREAKER_DB",database_id:db}}],
    annotations:{{"workers/message":"Overtime Breaker illustration integration (Jang 2026-12-17 21:01)"}}}};
  const form=new FormData();
  form.append("metadata",new Blob([JSON.stringify(metadata)],{{type:"application/json"}}));
  form.append("worker.js",new Blob([built],{{type:"application/javascript+module"}}),"worker.js");
  const res=await cloudflare.request({{method:"PUT",path:`/accounts/${{accountId}}/workers/scripts/potbreaker`,body:form}});
  await q("DROP TABLE IF EXISTS pb_deploy_chunks");
  return {{baseSha,newSha,bytes:built.length,result:res&&res.result?{{id:res.result.id,modified_on:res.result.modified_on}}:res}};
}}'''
run(final,"final deploy")
print("DEPLOY DONE")
