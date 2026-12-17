#!/usr/bin/env python3
"""Insert unify-20261217 delta on live #249 build (994a4e75...).
Refuses on base SHA mismatch, marker already present, missing fix2
overlays, or non-unique export anchor."""
import argparse, hashlib, pathlib
EXPECTED = "994a4e755894b82739889e261977393edb60de37d1350582a06c176a3d1ddd16"
ANCHOR = b"\nexport {\r\n  worker_default as default\r\n};"
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    base = pathlib.Path(a.base).read_bytes()
    if hashlib.sha256(base).hexdigest() != EXPECTED:
        raise SystemExit("base sha mismatch; refusing")
    if b"pb-unify-20261217" in base:
        raise SystemExit("unify overlay already present; refusing")
    for m in (b"pb-unified-frame-20261216", b"pb-skills-fix2-20261217", b"pb-floor-fix2-20261216"):
        if m not in base:
            raise SystemExit(f"expected overlay missing: {m.decode()}; refusing")
    if base.count(ANCHOR) != 1:
        raise SystemExit("export anchor not unique; refusing")
    root = pathlib.Path(__file__).resolve().parent.parent
    delta = None
    for cand in (root / "cloudflare" / "unify-20261217.js", root / "unify-delta.js"):
        if cand.exists():
            delta = cand.read_bytes(); break
    if delta is None or b"pb-unify-20261217" not in delta:
        raise SystemExit("delta missing/marker absent; refusing")
    built = base.replace(ANCHOR, b"\n" + delta.rstrip(b"\n") + b"\n" + ANCHOR, 1)
    out = pathlib.Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(built)
    print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")
if __name__ == "__main__":
    main()
