#!/usr/bin/env python3
"""Insert keuda-bite1-20261217 delta (bite 2->1 use, Jang 2026-12-17
16:50 KST) on live #252 build (05f70804..., bite x2).
Refuses on base SHA mismatch, bite1 marker already present, missing
bite x2 overlay, or non-unique export anchor."""
import argparse, hashlib, pathlib
EXPECTED = "05f7080429e2e685a2528fc947079dc4b15ac1fc68c6ff00b8bcf7493c16dcbf"
ANCHOR = b"\nexport {\r\n  worker_default as default\r\n};"
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    base = pathlib.Path(a.base).read_bytes()
    if hashlib.sha256(base).hexdigest() != EXPECTED:
        raise SystemExit("base sha mismatch; refusing")
    if b"pb-keuda-bite1-20261217" in base:
        raise SystemExit("keuda-bite1 overlay already present; refusing")
    if b"pb-keuda-bite-20261217" not in base:
        raise SystemExit("keuda-bite x2 overlay missing; refusing")
    if b"pb-unify-20261217" not in base or b"pb-no-plabel-20261217" not in base:
        raise SystemExit("expected unify/no-plabel overlay missing; refusing")
    if base.count(ANCHOR) != 1:
        raise SystemExit("export anchor not unique; refusing")
    root = pathlib.Path(__file__).resolve().parent.parent
    delta = None
    for cand in (root / "cloudflare" / "keuda-bite1-20261217.js", root / "keuda-bite1-delta.js"):
        if cand.exists():
            delta = cand.read_bytes(); break
    if delta is None or b"pb-keuda-bite1-20261217" not in delta:
        raise SystemExit("delta missing/marker absent; refusing")
    built = base.replace(ANCHOR, b"\n" + delta.rstrip(b"\n") + b"\n" + ANCHOR, 1)
    out = pathlib.Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(built)
    print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")
if __name__ == "__main__":
    main()
