#!/usr/bin/env python3
"""READ-ONLY live verification (GET only; no PUT, no D1 writes).

1. Fetches the live Worker bundle via the Cloudflare connector CLI
   (GET /accounts/{id}/workers/scripts/potbreaker, worker.js part),
   chunked at 700k chars because the connector response cap is 4MB,
   and compares its SHA256/bytes against cloudflare/live/MANIFEST.json.
2. GETs public routes on https://potbreaker.com and checks status 200.
3. Counts sitemap.xml <url> entries (expected 28).

Usage: python3 scripts/verify_live.py [--skip-bundle]
Exit code 0 only if every check passes.
"""
import hashlib, json, pathlib, re, subprocess, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
MANIFEST = json.loads((ROOT / "cloudflare/live/MANIFEST.json").read_text())
CHUNK = 700000
ROUTES = ["/", "/ginkgo", "/floor", "/overtime", "/guide", "/health"]
EXPECTED_SITEMAP_URLS = 28
failures = []

def call(code):
    r = subprocess.run(["/opt/hatch/bin/cloudflare", "execute", "--arguments-json",
                        json.dumps({"code": code, "truncate": False})],
                       capture_output=True, text=True, timeout=600)
    if r.returncode:
        print(r.stdout[-500:], r.stderr[-500:], file=sys.stderr); sys.exit(r.returncode)
    return json.loads(json.loads(r.stdout)["content"][0]["text"])

def fetch_live_bundle():
    meta = call(r'''async () => {
      const raw = await cloudflare.request({method:"GET",path:`/accounts/${accountId}/workers/scripts/potbreaker`});
      const m = raw.match(/name="worker\.js"\r\n\r\n([\s\S]*?)\r\n--/);
      if (!m) throw new Error("worker.js part not found");
      const enc = new TextEncoder();
      const sha = [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(m[1])))]
        .map(b => b.toString(16).padStart(2, "0")).join("");
      return {sha, bytes: enc.encode(m[1]).length, chars: m[1].length};
    }''')
    parts = []
    for off in range(0, meta["chars"], CHUNK):
        res = call(r'''async () => {
      const raw = await cloudflare.request({method:"GET",path:`/accounts/${accountId}/workers/scripts/potbreaker`});
      const m = raw.match(/name="worker\.js"\r\n\r\n([\s\S]*?)\r\n--/);
      const enc = new TextEncoder();
      const sha = [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(m[1])))]
        .map(b => b.toString(16).padStart(2, "0")).join("");
      return {sha, slice: m[1].slice(%d,%d)};
    }''' % (off, off + CHUNK))
        assert res["sha"] == meta["sha"], "live changed during fetch"
        parts.append(res["slice"])
    data = "".join(parts).encode()
    assert hashlib.sha256(data).hexdigest() == meta["sha"] and len(data) == meta["bytes"]
    return meta

if "--skip-bundle" not in sys.argv:
    meta = fetch_live_bundle()
    ok = meta["sha"] == MANIFEST["sha256"] and meta["bytes"] == MANIFEST["bytes"]
    print(f"bundle live sha {meta['sha']} bytes {meta['bytes']} "
          f"vs MANIFEST {MANIFEST['sha256']} {MANIFEST['bytes']} -> {'OK' if ok else 'MISMATCH'}")
    if not ok:
        failures.append("bundle SHA mismatch (live changed since MANIFEST; re-fetch and update canonical bundle)")

for route in ROUTES:
    try:
        req = urllib.request.Request("https://potbreaker.com" + route,
                                     headers={"User-Agent": "potbreaker-verify-live"})
        with urllib.request.urlopen(req, timeout=30) as res:
            body = res.read(200000).decode("utf-8", "replace")
            status = res.status
    except Exception as e:
        print(f"route {route} FAIL {e}"); failures.append(f"route {route}"); continue
    extra = ""
    if route == "/health":
        extra = " body=" + body.strip()[:80]
        if "1.0.95" not in body:
            failures.append("/health version != 1.0.95")
    print(f"route {route} {status}{extra}")
    if status != 200:
        failures.append(f"route {route} status {status}")

try:
    req = urllib.request.Request("https://potbreaker.com/sitemap.xml",
                                 headers={"User-Agent": "potbreaker-verify-live"})
    with urllib.request.urlopen(req, timeout=30) as res:
        sitemap = res.read().decode("utf-8", "replace")
    count = len(re.findall(r"<url>", sitemap))
    print(f"sitemap.xml urls {count} expected {EXPECTED_SITEMAP_URLS}")
    if count != EXPECTED_SITEMAP_URLS:
        failures.append(f"sitemap count {count}")
except Exception as e:
    print(f"sitemap FAIL {e}"); failures.append("sitemap")

if failures:
    print("VERIFY FAIL:", "; ".join(failures)); sys.exit(1)
print("VERIFY OK")
