#!/usr/bin/env python3
"""Build the navigation-fix worker on top of the combined v1.0.94 build.

Usage:
  python3 scripts/build_navigation_worker.py \
      --base cloudflare/production-combined-v1.0.94.js \
      --delta cloudflare/navigation-20261213.js \
      --out cloudflare/production-navigation-v1.0.94.js

Refuses to build if the export anchor is missing/duplicated or the
navigation overlay is already present in the base.
"""
import argparse
import hashlib
import pathlib
import sys

ANCHORS = [
    b"\nexport {\n  worker_default as default\n};",
    b"\nexport {\r\n  worker_default as default\r\n};",
]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", required=True)
    ap.add_argument("--delta", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    base = pathlib.Path(args.base).read_bytes()
    delta = pathlib.Path(args.delta).read_bytes()
    # The saved combined build is a multipart download body; unwrap the
    # single worker.js module part so the output is pure JS.
    if base.startswith(b"--") and b"Content-Disposition: form-data" in base[:512]:
        head_end = base.find(b"\r\n\r\n")
        boundary = base.split(b"\r\n", 1)[0]
        tail = b"\r\n" + boundary + b"--"
        if head_end < 0 or tail not in base:
            print("multipart base could not be unwrapped; refusing", file=sys.stderr)
            return 1
        base = base[head_end + 4 : base.rfind(tail)]
    if b"pb-site-nav" in base:
        print("base already contains the navigation overlay; refusing", file=sys.stderr)
        return 1
    anchor = None
    for cand in ANCHORS:
        if base.count(cand) == 1:
            anchor = cand
            break
    if anchor is None:
        print("export anchor not found exactly once; refusing", file=sys.stderr)
        return 1
    built = base.replace(anchor, b"\n" + delta + b"\n" + anchor, 1)
    out = pathlib.Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(built)
    print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
