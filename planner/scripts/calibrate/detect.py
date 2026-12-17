"""Detects which textures each of vladde's pixel cards is built from.

Output: scripts/calibrate/out/detected.json — per card: frame, portrait, tribe, cost, sigils
(with the best-matching placement for each sigil, used to derive the layout constants).
Run: python scripts/calibrate/detect.py
"""
import json
import os
from pathlib import Path
import numpy as np
from common import TEXTURES, VLADDE, load, tex, resize, to_native, over, opaque_match

OUT = Path(__file__).parent / 'out'
OUT.mkdir(exist_ok=True)

FRAMES = ['card_empty', 'card_empty_rare', 'card_empty_rare_colored', 'card_empty_nostats',
          'card_terrain_empty', 'card_empty_variation_1', 'card_empty_variation_2', 'card_empty_variation_3']
PORTRAIT_AT = (6, 33)                      # native
TRIBE_RECT, TRIBE_OPACITY = (-2, 1, 46, 63), 0.4  # native x, y, w, h
COST_RECT = (375, 111, 284, 282)           # hi-res
SIGIL_ONE = (221, 733, 253, 253)           # hi-res
SIGIL_TWO = [(180, 840, 176, 176), (332, 722, 176, 176)]

frames = {f: tex(f'frames/{f}.png') for f in FRAMES}
portraits = {p.stem: load(p) for p in sorted((TEXTURES / 'portraits').glob('*.png'))
             if '_emission' not in p.stem and load(p).shape[:2] == (94, 114)}
tribes = {p.stem: load(p) for p in sorted((TEXTURES / 'tribes').glob('tribeicon_*.png'))}
costs = {p.stem: load(p) for p in sorted((TEXTURES / 'costs').glob('*.png'))}
sigils = {p.stem: load(p) for p in sorted((TEXTURES / 'sigils').glob('*.png')) if load(p).shape[:2] == (49, 49)}


def best_sigil_at(card, rect, search=0, sizes=(0,), shortlist=4):
    """Best sigil at rect. With search>0 only the `shortlist` best candidates at the exact rect
    are refined over nearby positions/sizes (a full search over every sigil is far too slow)."""
    x, y, w, h = rect
    names = list(sigils)
    if search:
        quick = sorted(names, key=lambda n: -opaque_match(card, resize(sigils[n], w, h), x, y))
        names = quick[:shortlist]
    best = (0.0, None, rect)
    for name in names:
        t = sigils[name]
        for dw in sizes:
            ts = resize(t, w + dw, h + dw)
            for dy in range(-search, search + 1):
                for dx in range(-search, search + 1):
                    s = opaque_match(card, ts, x + dx, y + dy)
                    if s > best[0]:
                        best = (s, name, (x + dx, y + dy, w + dw, h + dw))
    return best


results = {}
files = sorted(f for f in os.listdir(VLADDE / 'blank' / 'regular') if f.endswith('.png'))
for f in files:
    name = f[:-4]
    hi = load(VLADDE / 'blank' / 'regular' / f)
    nat = to_native(hi)
    r = {}

    # frame: best whole-card match
    scores = {k: float((np.abs(nat[..., :3].astype(int) - v[..., :3].astype(int)).max(-1) <= 2).mean()) for k, v in frames.items()}
    r['frame'] = max(scores, key=scores.get)
    r['frameScore'] = round(scores[r['frame']], 4)
    base = frames[r['frame']]

    # portrait at the fixed native position
    ps = {k: opaque_match(nat, v, *PORTRAIT_AT) for k, v in portraits.items()}
    pk = max(ps, key=ps.get)
    r['portrait'], r['portraitScore'] = (pk, round(ps[pk], 4)) if ps[pk] > 0.9 else (None, round(ps[pk], 4))

    # tribe watermark: compare predicted blend vs card in the watermark box, against "no tribe"
    x, y, w, h = TRIBE_RECT
    box = (slice(max(y, 0), y + h), slice(max(x, 0), x + w))
    def tribe_err(t):
        pred = base.astype(float) if t is None else over(base, resize(t, w, h), x, y, TRIBE_OPACITY)
        return float((np.abs(np.round(pred[box][..., :3]) - nat[box][..., :3]).max(-1) <= 3).mean())
    ts = {'none': tribe_err(None), **{k: tribe_err(v) for k, v in tribes.items()}}
    tk = max(ts, key=ts.get)
    r['tribe'] = None if tk == 'none' else tk
    r['tribeScore'] = round(ts[tk], 4)

    # cost at the fixed hi-res rect
    cx, cy, cw, ch = COST_RECT
    cs = {k: opaque_match(hi, resize(v, cw, ch), cx, cy) for k, v in costs.items()}
    ck = max(cs, key=cs.get)
    r['cost'], r['costScore'] = (ck, round(cs[ck], 4)) if cs[ck] > 0.8 else (None, round(cs[ck], 4))

    # sigils: one centred sigil, else the two-sigil diagonal layout
    s1 = best_sigil_at(hi, SIGIL_ONE)
    if s1[0] > 0.9:
        r['sigils'] = [{'name': s1[1], 'score': round(s1[0], 4), 'rect': s1[2]}]
    else:
        two = [best_sigil_at(hi, rect, search=6, sizes=(-6, -3, 0, 3)) for rect in SIGIL_TWO]
        r['sigils'] = [{'name': s[1], 'score': round(s[0], 4), 'rect': s[2]} for s in two if s[0] > 0.8]
        if not r['sigils']:
            r['sigilScore'] = round(s1[0], 4)
    results[name] = r
    print(f"{name:22s} {r['frame']:24s} {str(r['portrait']):28s} {str(r['tribe']):22s} {str(r['cost']):14s} "
          + ' + '.join(f"{s['name']}({s['score']})" for s in r['sigils']))

(OUT / 'detected.json').write_text(json.dumps(results, indent=2))
print(f'\n{len(results)} cards -> {OUT / "detected.json"}')
