"""Shared helpers for the generator calibration scripts.

Card space: the game's card textures are 125x190 ("native"). vladde's cards are 691x1050 ("hi-res"):
the native card is enlarged with nearest-neighbour, then cost, sigils and the name are drawn at hi-res.
"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
TEXTURES = Path('D:/Documents/Manualitats/Inscryption print/ingoh-textures')
VLADDE = ROOT / 'public' / 'cards'
NATIVE = (125, 190)
HIRES = (691, 1050)


def load(path) -> np.ndarray:
    return np.array(Image.open(path).convert('RGBA'))


def tex(rel) -> np.ndarray:
    return load(TEXTURES / rel)


def resize(a: np.ndarray, w: int, h: int) -> np.ndarray:
    return np.array(Image.fromarray(a.astype('uint8')).resize((w, h), Image.NEAREST))


def to_native(hires: np.ndarray) -> np.ndarray:
    """Undo vladde's nearest-neighbour enlargement by sampling the centre of each block."""
    H, W = hires.shape[:2]
    xs = [int((x + 0.5) * W / NATIVE[0]) for x in range(NATIVE[0])]
    ys = [int((y + 0.5) * H / NATIVE[1]) for y in range(NATIVE[1])]
    return hires[np.ix_(ys, xs)]


def to_hires(native: np.ndarray) -> np.ndarray:
    return resize(native, *HIRES)


def over(dst: np.ndarray, src: np.ndarray, x: int, y: int, opacity: float = 1.0) -> np.ndarray:
    """Alpha-composite src onto dst at (x, y), clipped; returns float array."""
    out = dst.astype(float).copy()
    h, w = src.shape[:2]
    y0, x0 = max(y, 0), max(x, 0)
    y1, x1 = min(y + h, out.shape[0]), min(x + w, out.shape[1])
    if y1 <= y0 or x1 <= x0:
        return out
    s = src[y0 - y:y1 - y, x0 - x:x1 - x].astype(float)
    a = s[..., 3:4] / 255.0 * opacity
    out[y0:y1, x0:x1, :3] = s[..., :3] * a + out[y0:y1, x0:x1, :3] * (1 - a)
    out[y0:y1, x0:x1, 3:] = np.maximum(out[y0:y1, x0:x1, 3:], s[..., 3:4] * opacity)
    return out


def opaque_match(card: np.ndarray, t: np.ndarray, x: int, y: int, tol: int = 3) -> float:
    """Fraction of the template's fully opaque pixels that equal the card at (x, y)."""
    h, w = t.shape[:2]
    y0, x0 = max(y, 0), max(x, 0)
    y1, x1 = min(y + h, card.shape[0]), min(x + w, card.shape[1])
    tt = t[y0 - y:y1 - y, x0 - x:x1 - x]
    m = tt[..., 3] == 255
    if m.sum() == 0:
        return 0.0
    d = np.abs(card[y0:y1, x0:x1, :3].astype(int) - tt[..., :3].astype(int)).max(-1)
    return float(((d <= tol) & m).sum() / m.sum())
