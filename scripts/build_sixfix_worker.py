#!/usr/bin/env python3
"""Build six-fix overlay on top of live navigation build #241.

Refuses if base SHA differs, overlay already present, export anchor is not
unique, or any required served-page needle is missing/duplicated unexpectedly.
"""
import argparse, hashlib, pathlib, sys
EXPECTED_BASE_SHA = "5d274b12bf40499266557c2809f618e206c085fa5ea9bd12886c8002e4c03114"
ANCHORS = [b"\nexport {\n  worker_default as default\n};", b"\nexport {\r\n  worker_default as default\r\n};"]
# Needles are checked in the base bundle. Counts are minimums unless exact set.
NEEDLES = {
    b"pb-site-nav": 1,
    b'id="openIntro"': 1,
    b'id="begin"': 1,
}
def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--base',required=True); ap.add_argument('--delta',required=True); ap.add_argument('--out',required=True); a=ap.parse_args()
    base=pathlib.Path(a.base).read_bytes(); delta=pathlib.Path(a.delta).read_bytes()
    sha=hashlib.sha256(base).hexdigest()
    if sha != EXPECTED_BASE_SHA:
        print(f"base sha mismatch {sha} != {EXPECTED_BASE_SHA}; refusing",file=sys.stderr); return 1
    if b"pb-sixfix-20261213" in base:
        print("overlay already present; refusing",file=sys.stderr); return 1
    for needle,min_count in NEEDLES.items():
        if base.count(needle) < min_count:
            print(f"needle missing {needle!r}; refusing",file=sys.stderr); return 1
    anchor=None
    for cand in ANCHORS:
        if base.count(cand)==1: anchor=cand; break
    if anchor is None:
        print("export anchor not unique; refusing",file=sys.stderr); return 1
    built=base.replace(anchor,b"\n"+delta+b"\n"+anchor,1)
    out=pathlib.Path(a.out); out.parent.mkdir(parents=True,exist_ok=True); out.write_bytes(built)
    print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")
    return 0
if __name__=='__main__': raise SystemExit(main())
