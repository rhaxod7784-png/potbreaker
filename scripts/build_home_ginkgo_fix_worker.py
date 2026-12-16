#!/usr/bin/env python3
"""Build home+ginkgo fix overlay on live build #243 (ability+indexing, 92381037...).
Refuses on base SHA mismatch, overlay already present, or anchor not unique.
"""
import argparse, hashlib, pathlib
EXPECTED = "92381037069b3bbf199ee24a7d567545a11af1caa41b6ebaeb1756c16bdaa446"
ANCHORS = [b"\nexport {\n  worker_default as default\n};",
           b"\nexport {\r\n  worker_default as default\r\n};"]
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--base", required=True); ap.add_argument("--out", required=True); a = ap.parse_args()
    base = pathlib.Path(a.base).read_bytes()
    if hashlib.sha256(base).hexdigest() != EXPECTED: raise SystemExit("base sha mismatch; refusing")
    if b"pb-home-ginkgo-fix-20261216" in base: raise SystemExit("overlay already present; refusing")
    anchors = [x for x in ANCHORS if base.count(x) == 1]
    if len(anchors) != 1: raise SystemExit("export anchor not unique; refusing")
    root = pathlib.Path(__file__).resolve().parent.parent
    delta = (root / "cloudflare/home-ginkgo-fix-20261216.js").read_bytes()
    built = base.replace(anchors[0], b"\n" + delta + b"\n" + anchors[0], 1)
    out = pathlib.Path(a.out); out.parent.mkdir(parents=True, exist_ok=True); out.write_bytes(built)
    print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")
if __name__ == "__main__": main()
