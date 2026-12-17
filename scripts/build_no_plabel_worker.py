#!/usr/bin/env python3
"""Insert no-plabel-20261217 delta on live #250 build (112f0cac...).
Refuses on base SHA mismatch, marker already present, missing unify
overlay, or non-unique export anchor."""
import argparse, hashlib, pathlib
EXPECTED = "112f0cac7f61efaf4216acf0131b2e64f86205030286325428fb59c649fd9b49"
ANCHOR = b"\nexport {\r\n  worker_default as default\r\n};"
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    base = pathlib.Path(a.base).read_bytes()
    if hashlib.sha256(base).hexdigest() != EXPECTED:
        raise SystemExit("base sha mismatch; refusing")
    if b"pb-no-plabel-20261217" in base:
        raise SystemExit("no-plabel overlay already present; refusing")
    if b"pb-unify-20261217" not in base:
        raise SystemExit("expected unify overlay missing; refusing")
    if base.count(ANCHOR) != 1:
        raise SystemExit("export anchor not unique; refusing")
    root = pathlib.Path(__file__).resolve().parent.parent
    delta = None
    for cand in (root / "cloudflare" / "no-plabel-20261217.js", root / "no-plabel-delta.js"):
        if cand.exists():
            delta = cand.read_bytes(); break
    if delta is None or b"pb-no-plabel-20261217" not in delta:
        raise SystemExit("delta missing/marker absent; refusing")
    built = base.replace(ANCHOR, b"\n" + delta.rstrip(b"\n") + b"\n" + ANCHOR, 1)
    out = pathlib.Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(built)
    print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")
if __name__ == "__main__":
    main()
