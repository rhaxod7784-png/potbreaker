#!/usr/bin/env python3
"""Build RE single-button overlay on live build #246 (cd8d2eab...)."""
import argparse, hashlib, pathlib
EXPECTED = "cd8d2eab917df4c14d375761e55c66e805b334d52866a236d0ec5b81ae9d08f2"
ANCHORS = [b"\nexport {\n  worker_default as default\n};",
           b"\nexport {\r\n  worker_default as default\r\n};"]
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--base", required=True); ap.add_argument("--out", required=True); a = ap.parse_args()
    base = pathlib.Path(a.base).read_bytes()
    if hashlib.sha256(base).hexdigest() != EXPECTED: raise SystemExit("base sha mismatch; refusing")
    if b"pb-re-single-button-20261216" in base: raise SystemExit("overlay already present; refusing")
    if b"pb-re-title-charge-20261216" not in base: raise SystemExit("expected #246 overlay missing; refusing")
    anchors = [x for x in ANCHORS if base.count(x) == 1]
    if len(anchors) != 1: raise SystemExit("export anchor not unique; refusing")
    root = pathlib.Path(__file__).resolve().parent.parent
    delta = (root / "cloudflare/re-single-button-20261216.js").read_bytes()
    built = base.replace(anchors[0], b"\n" + delta + b"\n" + anchors[0], 1)
    out = pathlib.Path(a.out); out.parent.mkdir(parents=True, exist_ok=True); out.write_bytes(built)
    print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")
if __name__ == "__main__": main()
