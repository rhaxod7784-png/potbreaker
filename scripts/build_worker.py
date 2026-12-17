#!/usr/bin/env python3
import argparse, hashlib, json, pathlib
# base = live Worker #257 (previous reused-art overlay)
EXPECTED="364b389c7c4aa243c714edda7bd5f22a6692c0b151c2b3c3deb742afbb8865dd"
ANCHOR=b"\nexport {\r\n  worker_default as default\r\n};"
ap=argparse.ArgumentParser();ap.add_argument('--base',required=True);ap.add_argument('--out',required=True);a=ap.parse_args()
base=pathlib.Path(a.base).read_bytes()
assert hashlib.sha256(base).hexdigest()==EXPECTED, "base sha mismatch"
assert b"pb-overtime-art-20261217" in base and b"pb-overtime-newart-20261217" not in base
assert base.count(ANCHOR)==1
root=pathlib.Path(__file__).resolve().parent.parent
delta=(root/'cloudflare/overtime-newart-20261217.js').read_text()
game=(root/'game/overtime.html').read_text(); guide=(root/'game/guide-overtime.html').read_text()
assert 'pb-overtime-newart-20261217-css' in game and 'char-gimyo-awake' in game and 'data:image/webp' in game
delta=delta.replace('__OVERTIME_HTML_JSON__',json.dumps(game,ensure_ascii=False))
delta=delta.replace('__GUIDE_HTML_JSON__',json.dumps(guide,ensure_ascii=False))
built=base.replace(ANCHOR,b"\n"+delta.encode().rstrip(b"\n")+b"\n"+ANCHOR,1)
out=pathlib.Path(a.out);out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(built)
print(f"wrote {out} {len(built)} bytes sha256={hashlib.sha256(built).hexdigest()}")
