"""Adds attack/health to out/detected.json and writes src/data/generator-reference.json:
the generator spec of every vladde card, used by the app's Accuracy view.

Stats are Heavyweight text (see LAYOUT in src/generator/layout.ts): each digit 0-9 is rendered
at the measured anchor and the best match against the card wins. Special attack icons (ants, bell,
...) are set by hand in ICON_ATTACK.
Run after detect.py: python scripts/calibrate/detect_stats.py
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from common import ROOT, TEXTURES, VLADDE, load, resize

OUT = Path(__file__).parent / 'out'
FONT = str(ROOT / 'public' / 'gen' / 'heavyweight.ttf')
SIZE, STRETCH = 208, 1.03
ANCHORS = {'attack': (68, 898), 'health': (544, 985)}
BOXES = {'attack': (slice(690, 930), slice(30, 250)), 'health': (slice(780, 1010), slice(500, 680))}
MAX_ERROR = 0.9   # above this the digit fit is unreliable (terrain frames, odd cards): leave the stat out
# Special attack icons, set by hand: the icon fit is too weak to tell them apart reliably.
ICON_ATTACK = {'ant_queen': 'icon:ants', 'worker_ant': 'icon:ants', 'squid_bell': 'icon:bell',
               'squid_cards': 'icon:cardsinhand', 'squid_mirror': None}

font = ImageFont.truetype(FONT, SIZE)
ascent, _ = font.getmetrics()


def render(text, x, base):
    g = Image.new('L', (420, 420), 0)
    ImageDraw.Draw(g).text((50, 50), text, font=font, fill=255)
    g = g.resize((round(420 * STRETCH), 420), Image.BICUBIC)
    a = np.zeros((1050, 691))
    ox, oy = round(x - 50 * STRETCH), round(base - 50 - ascent)
    s = np.array(g) / 255.0
    y0, x0 = max(oy, 0), max(ox, 0)
    y1, x1 = min(oy + s.shape[0], 1050), min(ox + s.shape[1], 691)
    a[y0:y1, x0:x1] = s[y0 - oy:y1 - oy, x0 - ox:x1 - ox]
    return a


digit_masks = {side: {str(d): render(str(d), *ANCHORS[side])[BOXES[side]] for d in range(10)} for side in ANCHORS}
lum = lambda a: a[..., :3].astype(float).mean(-1)

det = json.loads((OUT / 'detected.json').read_text())
reference = {}
for name, r in det.items():
    if name == 'blank':
        continue
    hi = load(VLADDE / 'blank' / 'regular' / f'{name}.png')
    frame = resize(load(TEXTURES / 'frames' / f"{r['frame']}.png"), 691, 1050)
    cov = np.clip((lum(frame) - lum(hi)) / np.maximum(lum(frame), 1), 0, 1)
    cov[(hi[..., 3] < 255) | (frame[..., 3] < 255)] = 0
    for side in ANCHORS:
        c = cov[BOXES[side]]
        if c.sum() < 300:          # nothing drawn here (e.g. "no stats" frame)
            r[side] = None
            continue
        errs = {d: np.abs(m - c).sum() / max(c.sum(), 1) for d, m in digit_masks[side].items()}
        best = min(errs, key=errs.get)
        r[side] = best if errs[best] <= MAX_ERROR else None
        r[side + 'Error'] = round(float(errs[best]), 3)
    if name in ICON_ATTACK:
        r['attack'] = ICON_ATTACK[name]
    # Detection only finds the first tribe slot; Amalgam has all five.
    if name == 'amalgam':
        r['tribe'] = ['tribeicon_bird', 'tribeicon_canine', 'tribeicon_hooved', 'tribeicon_reptile', 'tribeicon_insect']
    reference[name] = {
        'frame': r['frame'],
        'portrait': r['portrait'],
        'tribe': r['tribe'],
        'cost': r['cost'],
        'sigils': [s['name'].replace('_scratched', '') for s in r['sigils']],
        'attack': r.get('attack'),
        'health': r.get('health'),
    }
    print(f"{name:20s} {str(r.get('attack')):12s} {str(r.get('attackError', '')):6s} {str(r.get('health')):4s} {r.get('healthError', '')}")

(OUT / 'detected.json').write_text(json.dumps(det, indent=2))
dest = ROOT / 'src' / 'data' / 'generator-reference.json'
dest.write_text(json.dumps(reference, indent=1) + '\n')
print(f'{len(reference)} cards -> {dest}')
