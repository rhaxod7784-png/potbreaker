#!/usr/bin/env python3
"""Insert overtime-20261217 delta (new 4th game 야근 브레이커) on live #255
build (d93955cf...). Injects game/guide HTML as JSON into the delta.
Refuses on base SHA mismatch, marker already present, or non-unique anchor."""
import argparse, hashlib, json, pathlib
EXPECTED = "d93955cfb4295f03e8825e323b16869f80e0441bc64d3da6916bac23de54416d"
ANCHOR = b"\nexport {\r\n  worker_default as default\r\n};"
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    base = pathlib.Path(a.base).read_bytes()
    if hashlib.sha256(base).hexdigest() != EXPECTED:
        raise SystemExit("base sha mismatch; refusing")
    if b"pb-overtime-20261217" in base:
        raise SystemExit("overtime overlay already present; refusing")
    if b"pb-leap-fix-20261217" not in base:
        raise SystemExit("expected leap-fix overlay missing; refusing")
    if base.count(ANCHOR) != 1:
        raise SystemExit("export anchor not unique; refusing")
    root = pathlib.Path(__file__).resolve().parent.parent
    delta = (root / "cloudflare" / "overtime-20261217.js").read_text(encoding="utf-8")
    game = (root / "game" / "overtime.html").read_text(encoding="utf-8")
    guide = (root / "game" / "guide-overtime.html").read_text(encoding="utf-8")
    assert "pb-overtime-20261217" in delta and "야근 브레이커" in game
    delta = delta.replace("__OVERTIME_HTML_JSON__", json.dumps(game, ensure_ascii=False))
    delta = delta.replace("__GUIDE_HTML_JSON__", json.dumps(guide, ensure_ascii=False))
    built = base.replace(ANCHOR, b"\n" + delta.encode("utf-8").rstrip(b"\n") + b"\n" + ANCHOR, 1)
    out = pathlib.Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(built)
    print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")
if __name__ == "__main__":
    main()
