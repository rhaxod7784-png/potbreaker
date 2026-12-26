#!/usr/bin/env python3
"""Decode cloudflare/assets/*.b64.txt back to image files and verify hashes.

The 60 unique images embedded as data URIs in the live bundle are stored as
base64 text (repo snapshot push is UTF-8 only). manifest.json records each
image's filename, mime, bytes, sha256, dimensions, bundle offset and segment.

Usage: python3 scripts/extract_assets.py [out_dir]
Default out_dir: cloudflare/assets/images/ (generated; do not commit binaries).
Exits non-zero if any decoded image fails its manifest sha256/bytes check.
"""
import base64, hashlib, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = ROOT / "cloudflare/assets"
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ASSETS / "images"

manifest = json.loads((ASSETS / "manifest.json").read_text())
files = manifest["files"]
assert len(files) == 60, f"manifest entries {len(files)} != 60"
OUT.mkdir(parents=True, exist_ok=True)
for f in files:
    b64 = (ASSETS / (f["file"] + ".b64.txt")).read_text()
    raw = base64.b64decode("".join(b64.split()))
    sha = hashlib.sha256(raw).hexdigest()
    if sha != f["sha256"] or len(raw) != f["bytes"]:
        print(f"FAIL {f['file']}: sha {sha} bytes {len(raw)} != manifest {f['sha256']} {f['bytes']}")
        sys.exit(1)
    (OUT / f["file"]).write_bytes(raw)
print(f"OK {len(files)} images decoded to {OUT}, all sha256 match manifest")
