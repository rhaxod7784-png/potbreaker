#!/usr/bin/env python3
"""Combine RE+ginkgo+floor fix2 deltas on live #248 (bd506495...).

Refuses on base SHA mismatch, any fix2 marker already present, missing
unified-frame overlay, or non-unique export anchor. Insert order:
re, ginkgo, floor, immediately before the export anchor.
"""
import argparse, hashlib, pathlib

EXPECTED = "bd50649574eef7adcf4a5414f74d22d39138710119c0265eab39f086da9cea3d"
ANCHOR = b"\nexport {\r\n  worker_default as default\r\n};"
MARKERS = [b"pb-re-fix2-20261216", b"pb-ginkgo-fix2-20261216", b"pb-floor-fix2-20261216", b"pb-skills-fix2-20261217"]
# (repo layout name, workspace delta name) in insertion order
DELTAS = [("re-fix2-20261216.js", "re-delta.js"),
          ("ginkgo-fix2-20261216.js", "ginkgo-delta.js"),
          ("floor-fix2-20261216.js", "floor-delta.js"),
          ("skills-fix2-20261217.js", "skills-delta.js")]

def find_delta(root, repo_name, ws_name):
    for cand in (root / "cloudflare" / repo_name, root / ws_name,
                 root.parent / "cloudflare" / repo_name):
        if cand.exists():
            return cand.read_bytes()
    raise SystemExit(f"delta not found: {repo_name} / {ws_name}; refusing")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    base = pathlib.Path(a.base).read_bytes()
    if hashlib.sha256(base).hexdigest() != EXPECTED:
        raise SystemExit("base sha mismatch; refusing")
    for m in MARKERS:
        if m in base:
            raise SystemExit(f"overlay already present ({m.decode()}); refusing")
    if b"pb-unified-frame-20261216" not in base:
        raise SystemExit("expected #248 unified-frame overlay missing; refusing")
    if base.count(ANCHOR) != 1:
        raise SystemExit("export anchor not unique; refusing")
    root = pathlib.Path(__file__).resolve().parent.parent
    parts = []
    for repo_name, ws_name in DELTAS:
        d = find_delta(root, repo_name, ws_name)
        marker = (b"pb-skills-fix2-20261217" if repo_name.startswith("skills-")
                  else b"pb-" + repo_name.split("-fix2")[0].encode() + b"-fix2-20261216")
        if marker not in d:
            raise SystemExit(f"delta marker missing in {repo_name}; refusing")
        parts.append(d.rstrip(b"\n"))
    built = base.replace(ANCHOR, b"\n" + b"\n".join(parts) + b"\n" + ANCHOR, 1)
    out = pathlib.Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(built)
    print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")

if __name__ == "__main__":
    main()
