#!/usr/bin/env python3
"""Insert leap-fix-20261217 delta (normal one-cell intent never triggers
leap/bite/summon; Jang bug 2026-12-17 18:08 KST) on live #254 build
(551293bd...). Refuses on base SHA mismatch, marker already present,
missing evade overlay, or non-unique export anchor."""
import argparse, hashlib, pathlib
EXPECTED = "551293bd18cd2b77af1c1e03f1ee6c8057a1cbc388de70828f5406e47aa3d845"
ANCHOR = b"\nexport {\r\n  worker_default as default\r\n};"
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    base = pathlib.Path(a.base).read_bytes()
    if hashlib.sha256(base).hexdigest() != EXPECTED:
        raise SystemExit("base sha mismatch; refusing")
    if b"pb-leap-fix-20261217" in base:
        raise SystemExit("leap-fix overlay already present; refusing")
    if b"pb-floor-evade-20261217" not in base or b"pb-unify-20261217" not in base:
        raise SystemExit("expected evade/unify overlay missing; refusing")
    if base.count(ANCHOR) != 1:
        raise SystemExit("export anchor not unique; refusing")
    root = pathlib.Path(__file__).resolve().parent.parent
    delta = None
    for cand in (root / "cloudflare" / "leap-fix-20261217.js", root / "leap-fix-delta.js"):
        if cand.exists():
            delta = cand.read_bytes(); break
    if delta is None or b"pb-leap-fix-20261217" not in delta:
        raise SystemExit("delta missing/marker absent; refusing")
    built = base.replace(ANCHOR, b"\n" + delta.rstrip(b"\n") + b"\n" + ANCHOR, 1)
    out = pathlib.Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(built)
    print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")
if __name__ == "__main__":
    main()
