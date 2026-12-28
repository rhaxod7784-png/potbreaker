#!/usr/bin/env python3
"""Remove proven dead code from live bundle 0bfa8810 (v1.0.95).
1. pb-overtime-art-20261217 overlay: unreachable. Wrap order is
   overtime -> art -> newart -> titles -> adsense; execution is reverse,
   and newart unconditionally serves GET /overtime + /guide/overtime
   before delegating, so art handler only ever passes through.
2. Duplicate data-URI images in RE PAGE (template literal) and in
   overtime-newart GAME_HTML/GUIDE_HTML: keep one canonical const copy,
   replace every occurrence with a token, expand token at module init.
Needle-checked; fails closed on any mismatch.
"""
import re, hashlib, collections, json, pathlib

SRC = pathlib.Path('/home/hatch/workspace/potbreaker-consolidation-20261226/live/worker-live.js')
OUT = pathlib.Path(__file__).parent / 'worker-deadcode-removed.js'
raw = SRC.read_bytes()
assert hashlib.sha256(raw).hexdigest() == '0bfa881017f54f721d79e55d03199af595c046ee3a4547b6fa9a37683d61e005', 'base SHA mismatch'
text = raw.decode('utf-8')
report = {'before_bytes': len(raw)}

# --- 1. remove overtime-art overlay IIFE ---
start_marker = '\n// pb-overtime-art-20261217\n'
end_marker = '\n// pb-overtime-newart-20261217\n'
assert text.count(start_marker) == 1 and text.count(end_marker) == 1
s = text.index(start_marker); e = text.index(end_marker)
segment = text[s:e]
assert segment.rstrip().endswith('})();'), segment[-80:]
assert "x-pb-overtime-art" in segment
# proof needles: newart intercepts both paths before delegating
newart = text[e:e+1200000]
assert "path === '/overtime'" in newart and "path === '/guide/overtime'" in newart
assert newart.index("path === '/overtime'") < newart.index('previousFetch.call')
text = text[:s] + '\n' + text[e+1:]
report['art_overlay_removed_chars'] = len(segment)
assert 'pb-overtime-art' not in text

URI = re.compile(r'data:image/(?:webp|png);base64,[A-Za-z0-9+/=]+')
assert '__PB_IMG_' not in text

def dedupe_region(text, region_start_marker, region_end_marker, expand_stmt, label, end_trim=0):
    """Replace duplicate URIs inside [start,end) region with tokens.
    Returns text with canonical consts inserted before region start and
    expansion statement inserted after region end marker."""
    assert text.count(region_start_marker) == 1, label
    rs = text.index(region_start_marker)

    assert text.count(region_end_marker) == 1, label
    re_ = text.index(region_end_marker) + len(region_end_marker) - end_trim
    region = text[rs:re_]
    counts = collections.Counter(URI.findall(region))
    dups = {u: n for u, n in counts.items() if n > 1}
    consts, expansions, saved = [], [], 0
    for uri, n in sorted(dups.items(), key=lambda kv: -len(kv[0])):
        h = hashlib.sha256(uri.encode()).hexdigest()[:8]
        token = f'__PB_IMG_{h}__'
        assert token not in text
        consts.append(f'const PB_IMG_{h} = "{uri}";')
        expansions.append((token, h))
        saved += (n - 1) * len(uri)
        region = region.replace(uri, token)
    header = (f'// pb-deadcode-20261228 {label}: canonical copies of duplicate images\n'
              + '\n'.join(consts) + '\n')
    footer = '\n' + expand_stmt(expansions) + '\n'
    report[label] = {'dup_kinds': len(dups), 'saved_chars': saved}
    return text[:rs] + header + region + footer + text[re_:]

# --- 2. RE PAGE duplicates ---
text = dedupe_region(
    text,
    'var PAGE = `',
    chr(13)+chr(10)+'`;'+chr(13)+chr(10)+'var GAME = `'+chr(34)*3,
    lambda ex: '\n'.join(f"PAGE = PAGE.replaceAll('{t}', PB_IMG_{h});" for t, h in ex),
    're-page', end_trim=len(chr(13)+chr(10)+'var GAME = `'+chr(34)*3))
# fix: end marker included GAME start; footer landed between PAGE end and GAME - ok
# but dedupe_region kept end marker inside region; check structure
assert 'var GAME = ' in text

# --- 3. overtime-newart GAME_HTML/GUIDE_HTML duplicates ---
text = dedupe_region(
    text,
    '// pb-overtime-newart-20261217\n',
    "  const previousFetch = worker_default.fetch;\n  worker_default.fetch = async function (request, env, ctx) {\n    const url = new URL(request.url);\n    const path = url.pathname.replace(/\\/+$/, '') || '/';\n    if (request.method === 'GET' && path === '/overtime') {",
    lambda ex: '\n'.join(
        f"  GAME_HTML = GAME_HTML.replaceAll('{t}', PB_IMG_{h});\n"
        f"  GUIDE_HTML = GUIDE_HTML.replaceAll('{t}', PB_IMG_{h});" for t, h in ex),
    'overtime-newart', end_trim=263)
# GAME_HTML/GUIDE_HTML declared const inside IIFE -> reassignment would throw.
# Convert those two declarations to let (needle-checked, inside newart only).
na = text.index('// pb-deadcode-20261228 overtime-newart')
for name in ('GAME_HTML', 'GUIDE_HTML'):
    needle = f'  const {name} = "'
    idx = text.index(needle, na)
    text = text[:idx] + f'  let {name} = "' + text[idx+len(needle):]

out = text.encode('utf-8')
OUT.write_bytes(out)
report['after_bytes'] = len(out)
report['saved_bytes'] = report['before_bytes'] - len(out)
report['after_sha256'] = hashlib.sha256(out).hexdigest()
# remaining duplicates
counts = collections.Counter(URI.findall(text))
report['remaining_dup_kinds'] = sum(1 for n in counts.values() if n > 1)
report['remaining_uris'] = sum(counts.values())
print(json.dumps(report, indent=2))
pathlib.Path(__file__).parent.joinpath('build-report.json').write_text(json.dumps(report, indent=2))
