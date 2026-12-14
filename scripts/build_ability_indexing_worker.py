#!/usr/bin/env python3
"""Build ability+indexing overlays on live build #242 (six-fix, 1a3c8f8c...).
Order: indexing delta first, then floor-ability delta (outermost wrapper).
Refuses on base SHA mismatch, overlay already present, or anchor not unique.
Expected result: 5,957,111 bytes sha256 92381037069b3bbf199ee24a7d567545a11af1caa41b6ebaeb1756c16bdaa446
"""
import argparse, hashlib, pathlib, sys
EXPECTED="1a3c8f8ce0d69a6eecc8886e0ed47d27cdf4f4f36e92b6275c4f27d078e57099"
ANCHORS=[b"\nexport {\n  worker_default as default\n};",b"\nexport {\r\n  worker_default as default\r\n};"]
def insert(base,delta):
    a=[x for x in ANCHORS if base.count(x)==1]
    if len(a)!=1: raise SystemExit("export anchor not unique; refusing")
    return base.replace(a[0],b"\n"+delta+b"\n"+a[0],1)
def main():
    ap=argparse.ArgumentParser(); ap.add_argument("--base",required=True); ap.add_argument("--out",required=True); a=ap.parse_args()
    base=pathlib.Path(a.base).read_bytes()
    if hashlib.sha256(base).hexdigest()!=EXPECTED: raise SystemExit("base sha mismatch; refusing")
    if b"pb-indexing-20261214" in base or b"x-pb-floor-ability" in base: raise SystemExit("overlay already present; refusing")
    root=pathlib.Path(__file__).resolve().parent.parent
    built=insert(base,(root/"cloudflare/indexing-20261214.js").read_bytes())
    built=insert(built,(root/"cloudflare/floor-ability-20261214.js").read_bytes())
    out=pathlib.Path(a.out); out.parent.mkdir(parents=True,exist_ok=True); out.write_bytes(built)
    print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")
if __name__=="__main__": main()
