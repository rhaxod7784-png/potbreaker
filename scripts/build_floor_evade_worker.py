#!/usr/bin/env python3
"""Insert floor-evade-20261217 delta (leap 3 / summon 2 / gimyo evade,
Jang approved 2026-12-17 17:43 KST) on live #253 build (471de1dc...).
Refuses on base SHA mismatch, evade marker already present, missing
bite/bite1 overlays, or non-unique export anchor."""
import argparse, hashlib, pathlib
EXPECTED = "471de1dc95aa60b65e24600ffa8f9bae7ca0e16cbd5553ad59d7e7c703a09d8d"
ANCHOR = b"\nexport {\r\n  worker_default as default\r\n};"
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    base = pathlib.Path(a.base).read_bytes()
    if hashlib.sha256(base).hexdigest() != EXPECTED:
        raise SystemExit("base sha mismatch; refusing")
    if b"pb-floor-evade-20261217" in base:
        raise SystemExit("floor-evade overlay already present; refusing")
    if b"pb-keuda-bite-20261217" not in base or b"pb-keuda-bite1-20261217" not in base:
        raise SystemExit("expected bite/bite1 overlay missing; refusing")
    if base.count(ANCHOR) != 1:
        raise SystemExit("export anchor not unique; refusing")
    root = pathlib.Path(__file__).resolve().parent.parent
    delta = None
    for cand in (root / "cloudflare" / "floor-evade-20261217.js", root / "floor-evade-delta.js"):
        if cand.exists():
            delta = cand.read_bytes(); break
    if delta is None or b"pb-floor-evade-20261217" not in delta:
        raise SystemExit("delta missing/marker absent; refusing")
    built = base.replace(ANCHOR, b"\n" + delta.rstrip(b"\n") + b"\n" + ANCHOR, 1)
    out = pathlib.Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(built)
    print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")
if __name__ == "__main__":
    main()
