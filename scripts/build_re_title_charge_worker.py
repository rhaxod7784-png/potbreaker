#!/usr/bin/env python3
"""Build RE title + charge overlay on live build #245 (ccf9ce85...)."""
import argparse, hashlib, pathlib
EXPECTED = "ccf9ce85e48571588df7c1043dcf4fcb327db1229af73487867252458b84247b"
ANCHORS = [b"\nexport {\n  worker_default as default\n};",
           b"\nexport {\r\n  worker_default as default\r\n};"]
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--base", required=True); ap.add_argument("--out", required=True); a = ap.parse_args()
    base = pathlib.Path(a.base).read_bytes()
    if hashlib.sha256(base).hexdigest() != EXPECTED: raise SystemExit("base sha mismatch; refusing")
    if b"pb-re-title-charge-20261216" in base: raise SystemExit("overlay already present; refusing")
    anchors = [x for x in ANCHORS if base.count(x) == 1]
    if len(anchors) != 1: raise SystemExit("export anchor not unique; refusing")
    root = pathlib.Path(__file__).resolve().parent.parent
    delta = (root / "cloudflare/re-title-charge-20261216.js").read_bytes()
    built = base.replace(anchors[0], b"\n" + delta + b"\n" + anchors[0], 1)
    out = pathlib.Path(a.out); out.parent.mkdir(parents=True, exist_ok=True); out.write_bytes(built)
    print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")
if __name__ == "__main__": main()
