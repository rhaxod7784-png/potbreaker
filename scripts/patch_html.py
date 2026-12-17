#!/usr/bin/env python3
"""Inject NEW art data URIs into overtime.html + guide, awakened sprites, gem."""
import base64, json, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
def uri(name):
    p = ROOT/'sprites'/f'{name}.webp'
    return 'data:image/webp;base64,' + base64.b64encode(p.read_bytes()).decode()
KEYS = ['title-bg','char-gimyo','char-keuda','char-yi','char-ho',
        'char-gimyo-awake','char-keuda-awake','char-yi-awake','char-ho-awake',
        'zombie-normal','zombie-fast','zombie-ranged','zombie-giant',
        'panel1','panel2','panel3','panel4','crow','gem']
ART = {k: uri(k) for k in KEYS}

g = (ROOT/'game/overtime.html').read_text()
g = g.replace('pb-overtime-art-20261217-css', 'pb-overtime-newart-20261217-css')
g, n = re.subn(r'var ART=\{.*?\};', 'var ART=' + json.dumps(ART) + ';', g, count=1, flags=re.S)
assert n == 1
# awakened sprite when transformed; drop old hand-drawn transform overlays
g = g.replace("var ok=drawSprite(ctx,IMG['char-'+key],x,y,h,opts.flip);",
              "var ok=drawSprite(ctx,IMG['char-'+key+(opts.transform?'-awake':'')],x,y,h,opts.flip);")
for pat in [r" if\(opts\.transform&&key==='keuda'\)\{.*?\}\n",
            r" if\(opts\.transform&&key==='yi'\)\{.*?\}\n",
            r" if\(opts\.transform&&key==='gimyo'\)\{.*?\}\n"]:
    g, n = re.subn(pat, '\n', g, count=1, flags=re.S); assert n == 1, pat
# play bg = new title art dimmed
g = g.replace("var bgImg=IMG['bg-play'];", "var bgImg=IMG['title-bg'];")
# XP gems use new gem sprite
old_gem = """ G.gems.forEach(function(g){ctx.fillStyle='#7ee787';ctx.save();ctx.translate(g.x-camX,g.y-camY);
  ctx.rotate(Math.PI/4);ctx.fillRect(-6,-6,12,12);ctx.restore()});"""
new_gem = """ G.gems.forEach(function(g){var bob=Math.sin(G.t*4+g.x*0.05)*3;
  if(!drawSprite(ctx,IMG['gem'],g.x-camX,g.y-camY+bob,g.v>1?44:30,false)){
   ctx.fillStyle='#7ee787';ctx.save();ctx.translate(g.x-camX,g.y-camY);ctx.rotate(Math.PI/4);ctx.fillRect(-6,-6,12,12);ctx.restore()}});"""
assert old_gem in g; g = g.replace(old_gem, new_gem)
# title: illustration already shows 4 heroes -> no crew sprite row; button low-center
g = g.replace("#scr-title .crew img{width:clamp(64px,14cqw,118px);height:clamp(64px,14cqw,118px);object-fit:contain;filter:drop-shadow(0 6px 8px rgba(0,0,0,.45))}",
              "#scr-title .crew{display:none}")
g = g.replace("#scr-title .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(16,24,44,.72),rgba(16,24,44,.18) 42%,rgba(16,24,44,.55))}",
              "#scr-title .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(16,24,44,.78),rgba(16,24,44,.05) 38%,rgba(16,24,44,.08) 62%,rgba(16,24,44,.72))}")
g = g.replace("#startBtn{position:relative;width:280px;max-width:calc(100% - 32px)}",
              "#startBtn{position:absolute;left:50%;transform:translateX(-50%);bottom:76px;width:300px;max-width:calc(100% - 32px);height:62px;min-height:62px;font-size:21px}\n#startBtn:active{transform:translateX(-50%) scale(.97)}")
g = g.replace("#scr-title .titlebg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 62%}",
              "#scr-title .titlebg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 58%}")
# select portraits larger
g = g.replace(".card img{width:clamp(72px,13cqw,118px);height:clamp(72px,13cqw,118px);object-fit:contain}",
              ".card img{width:clamp(84px,15cqw,152px);height:clamp(84px,15cqw,152px);object-fit:contain;filter:drop-shadow(0 5px 6px rgba(38,52,82,.35))}")
assert 'bg-play' not in g and 'char-gimyo-awake' in g
(ROOT/'game/overtime.html').write_text(g)
print('overtime.html', len(g))

guide = (ROOT/'game/guide-overtime.html').read_text()
order = ['title-bg','char-gimyo','char-keuda','char-yi','char-ho']
it = iter(order)
guide, n = re.subn(r'data:image/[^"\']+', lambda m: ART[next(it)], guide)
assert n == 5, n
(ROOT/'game/guide-overtime.html').write_text(guide)
print('guide-overtime.html', len(guide))
