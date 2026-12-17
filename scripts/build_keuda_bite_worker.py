#!/usr/bin/env python3
"""Insert keuda-bite-20261217 delta on live #251 build (dd4f7966...).
Refuses on base SHA mismatch, marker already present, missing unify /
no-plabel overlays, or non-unique export anchor."""
import argparse, hashlib, pathlib
EXPECTED = "dd4f79666e4edab20c2868d068202f0e5800cc13ee507aa5ca91df4090226015"
ANCHOR = b"\nexport {\r\n  worker_default as default\r\n};"
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    base = pathlib.Path(a.base).read_bytes()
    if hashlib.sha256(base).hexdigest() != EXPECTED:
        raise SystemExit("base sha mismatch; refusing")
    if b"pb-keuda-bite-20261217" in base:
        raise SystemExit("keuda-bite overlay already present; refusing")
    if b"pb-unify-20261217" not in base or b"pb-no-plabel-20261217" not in base:
        raise SystemExit("expected unify/no-plabel overlay missing; refusing")
    if base.count(ANCHOR) != 1:
        raise SystemExit("export anchor not unique; refusing")
    root = pathlib.Path(__file__).resolve().parent.parent
    delta = None
    for cand in (root / "cloudflare" / "keuda-bite-20261217.js", root / "keuda-bite-delta.js"):
        if cand.exists():
            delta = cand.read_bytes(); break
    if delta is None or b"pb-keuda-bite-20261217" not in delta:
        raise SystemExit("delta missing/marker absent; refusing")
    built = base.replace(ANCHOR, b"\n" + delta.rstrip(b"\n") + b"\n" + ANCHOR, 1)
    out = pathlib.Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(built)
    print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")
if __name__ == "__main__":
    main()
