#!/usr/bin/env python3
"""Crop new generated sheets, chroma-key pure green, trim, optimize webp."""
import pathlib, json
import numpy as np
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
ART = ROOT / 'art'
OUT = ROOT / 'sprites'; OUT.mkdir(exist_ok=True)

def key_green(im):
    a = np.array(im.convert('RGB')).astype(np.float32)
    r, g, b = a[:,:,0], a[:,:,1], a[:,:,2]
    green = g - np.maximum(r, b)
    # bg greenness >150; keuda/zombie skin <30, gem <50
    alpha = np.clip((115.0 - green) / 60.0, 0, 1) * 255.0  # 0 above 115, full below 55
    # despill semi/edge pixels only
    spill = green > 55
    g2 = g.copy()
    g2[spill] = np.minimum(g[spill], np.maximum(r, b)[spill] + 42)
    out = np.dstack([r, g2, b, alpha]).astype(np.uint8)
    img = Image.fromarray(out, 'RGBA')
    # soften alpha edge 1px to kill fringe, then re-threshold faint halo
    al = img.getchannel('A').filter(ImageFilter.GaussianBlur(0.7))
    al = al.point(lambda v: 0 if v < 28 else v)
    img.putalpha(al)
    return img

def save_sprite(img, name, max_h=256):
    bbox = img.getchannel('A').getbbox()
    assert bbox, name
    img = img.crop(bbox)
    # pad 4px
    pad = Image.new('RGBA', (img.width+8, img.height+8), (0,0,0,0))
    pad.alpha_composite(img, (4,4)); img = pad
    if img.height > max_h:
        img = img.resize((round(img.width*max_h/img.height), max_h), Image.LANCZOS)
    p = OUT / f'{name}.webp'
    img.save(p, 'WEBP', quality=85, method=6)
    print(name, img.size, p.stat().st_size)
    return p

def sheet(path, cols, rows, names):
    im = Image.open(path)
    W, H = im.size
    for i, name in enumerate(names):
        c, r = i % cols, i // cols
        cell = im.crop((round(c*W/cols), round(r*H/rows), round((c+1)*W/cols), round((r+1)*H/rows)))
        keyed = key_green(cell)
        if name=='char-yi-awake':
            import numpy as _np
            _a=_np.array(keyed); _a[:,-14:,3]=0; keyed=Image.fromarray(_a,'RGBA')
        # check clipping at cell edges (alpha touching border, ignore bottom shadow row?)
        al = np.array(keyed.getchannel('A'))
        touch = [side for side, sl in [('L',al[:,:2]),('R',al[:,-2:]),('T',al[:2,:]),('B',al[-2:,:])] if (sl>40).any()]
        if touch: print('  EDGE-TOUCH', name, touch)
        save_sprite(keyed, name)

char = next(ART.glob('*character-0-*.webp'))
enemy = next(ART.glob('*enemy-spr-0-*.webp'))
title = next(ART.glob('*polished-mobile-game-0-*.webp'))
comic = next(ART.glob('*2x2-four-panel-comic-0-*.webp'))

sheet(char, 4, 2, ['char-gimyo','char-keuda','char-yi','char-ho',
                  'char-gimyo-awake','char-keuda-awake','char-yi-awake','char-ho-awake'])
sheet(enemy, 3, 2, ['zombie-normal','zombie-fast','zombie-ranged',
                    'zombie-giant','crow','gem'])

# title: 1600x900 q82 ; also bg-play dimmer/smaller reuse of same new title art
t = Image.open(title).convert('RGB')
t.resize((1600,900), Image.LANCZOS).save(OUT/'title-bg.webp','WEBP',quality=82,method=6)
print('title-bg', (OUT/'title-bg.webp').stat().st_size)
# bg-play reuses title-bg in HTML (dimmed parallax), no separate asset

# comic panels: 2x2, trim white gutter/border by cropping inner 3.5%
c = Image.open(comic).convert('RGB'); W,H = c.size
for i in range(4):
    cx, cy = i%2, i//2
    x0,y0,x1,y1 = cx*W//2, cy*H//2, (cx+1)*W//2, (cy+1)*H//2
    m = 14
    panel = c.crop((x0+m,y0+m,x1-m,y1-m)).resize((576,576), Image.LANCZOS)
    panel.save(OUT/f'panel{i+1}.webp','WEBP',quality=80,method=6)
    print(f'panel{i+1}', (OUT/f'panel{i+1}.webp').stat().st_size)
