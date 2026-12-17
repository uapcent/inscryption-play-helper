import { ACCENTS, FONT_FAMILY, eyesGlow, genUrl, hasGlow, loadFont, loadImage } from './assets';
import { BORDER_FILL, GLOW, HIRES, LAYOUT, NATIVE, TEXT_COLORS, type Rect } from './layout';
import { tribesOf, type DeathFace, type GenSpec } from './spec';
import type { Variant } from '../types';

export interface RenderOptions {
  variant: Variant;
  /** Resolves "custom:<id>" portraits to an image URL. */
  customUrl?: (id: string) => string | undefined;
  /** Skip the name (used to compare against vladde's blank templates). */
  noName?: boolean;
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

const drawRect = (ctx: CanvasRenderingContext2D, img: CanvasImageSource, r: Rect) => ctx.drawImage(img, r.x, r.y, r.w, r.h);

async function portraitImage(ref: string, opts: RenderOptions) {
  if (ref.startsWith('custom:')) {
    const url = opts.customUrl?.(ref.slice('custom:'.length));
    return url ? loadImage(url) : null;
  }
  return loadImage(genUrl('portraits', ref));
}

/** Pixels of the death card silhouette (face, neck, shoulders), plus the head's face hole filled row by row. */
function faceSilhouette(head: HTMLImageElement) {
  const F = LAYOUT.deathFace;
  const { w: W, h: H } = LAYOUT.portrait;
  const { ctx: hc } = canvas(W, H);
  hc.drawImage(head, 0, 0);
  const headAlpha = hc.getImageData(0, 0, W, H).data;
  const opaque = (x: number, y: number) => headAlpha[(y * W + x) * 4 + 3] > 0;

  const out = new ImageData(W, H);
  const set = (x: number, y: number) => { out.data[(y * W + x) * 4 + 3] = 255; };
  const { face: f, neck: n, shoulders: s } = F;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      // Rounded rectangle: inside unless in a corner square and outside its quarter circle.
      const dx = Math.max(f.x + f.r - x - 0.5, x + 0.5 - (f.x + f.w - f.r), 0);
      const dy = Math.max(f.y + f.r - y - 0.5, y + 0.5 - (f.y + f.h - f.r), 0);
      const inFace = x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h && dx * dx + dy * dy <= f.r * f.r;
      const inNeck = x >= n.x && x < n.x + n.w && y >= n.y && y < n.y + n.h;
      const inShoulders = ((x + 0.5 - s.cx) / s.rx) ** 2 + ((y + 0.5 - s.cy) / s.ry) ** 2 <= 1;
      if (inFace || inNeck || inShoulders) set(x, y);
    }
  }
  // Fill the head's face hole: the transparent run through the centre column, when hair closes it on both sides.
  const cx = Math.floor(F.cx);
  for (let y = F.fillRows[0]; y <= F.fillRows[1]; y++) {
    if (opaque(cx, y)) continue;
    let l = cx;
    while (l > 0 && !opaque(l - 1, y)) l--;
    let r = cx;
    while (r < W - 1 && !opaque(r + 1, y)) r++;
    if (l > 0 && r < W - 1 && r - l <= F.fillMax) for (let x = l; x <= r; x++) set(x, y);
  }
  return out;
}

/** Death card portrait (114x94): silhouette, eyes and mouth cut into it, then the head on top. */
async function deathPortrait(face: DeathFace) {
  const F = LAYOUT.deathFace;
  const [head, eyes, mouth] = await Promise.all([face.head, face.eyes, face.mouth].map((k) => loadImage(genUrl('deathcards', k))));
  const { c, ctx } = canvas(LAYOUT.portrait.w, LAYOUT.portrait.h);
  ctx.putImageData(faceSilhouette(head), 0, 0);
  for (const [img, y] of [[eyes, F.eyesY], [mouth, F.mouthY]] as const) {
    const x = deathPartX(img.naturalWidth);
    ctx.clearRect(x, y, img.naturalWidth, img.naturalHeight);
    ctx.drawImage(img, x, y);
  }
  ctx.drawImage(head, 0, 0);
  return c;
}
const deathPartX = (w: number) => Math.round(LAYOUT.deathFace.cx - w / 2);

interface TextItem { ch: string; advance: number; img?: HTMLImageElement; top?: number; height?: number; width?: number }
interface TextLine { items: TextItem[]; width: number; cap: number }

/** Accent glyph images for every accented capital in the text. */
async function accentImages(text: string) {
  const out = new Map<string, HTMLImageElement>();
  await Promise.all(
    [...new Set(text)].filter((ch) => ACCENTS[ch]).map(async (ch) => {
      out.set(ch, await loadImage(`${import.meta.env.BASE_URL}gen/${ACCENTS[ch].file}`));
    }),
  );
  return out;
}

/** Lays out one line of Heavyweight text (stretched); accented capitals use image glyphs. */
function measureLine(ctx: CanvasRenderingContext2D, text: string, size: number, stretch: number, accents: Map<string, HTMLImageElement>): TextLine {
  ctx.font = `${size}px ${FONT_FAMILY}`;
  const cap = ctx.measureText('H').actualBoundingBoxAscent;
  const items = [...text].map((ch): TextItem => {
    const meta = ACCENTS[ch];
    const img = accents.get(ch);
    if (meta && img) {
      const k = cap / meta.capHeight;
      return { ch, img, advance: meta.width * k, top: meta.top * k, height: (meta.bottom - meta.top + 1) * k, width: meta.width * k };
    }
    // Characters the font lacks fall back to their unaccented letter (e.g. Ú -> U).
    const plain = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
    return { ch: plain, advance: ctx.measureText(plain).width * stretch };
  });
  return { items, cap, width: items.reduce((s, it) => s + it.advance, 0) };
}

/** Accent glyphs and emission masks are single-colour masks; recolour them. */
function tinted(img: HTMLImageElement, color: string) {
  if (color === '#000') return img;
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(img, 0, 0);
  return c;
}

function drawLine(ctx: CanvasRenderingContext2D, line: TextLine, x: number, baseline: number, size: number, stretch: number, color: string) {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = color;
  ctx.font = `${size}px ${FONT_FAMILY}`;
  for (const it of line.items) {
    if (it.img) {
      ctx.drawImage(tinted(it.img, color), x, baseline + it.top!, it.width!, it.height!);
    } else {
      ctx.save();
      ctx.translate(x, baseline);
      ctx.scale(stretch, 1);
      ctx.fillText(it.ch, 0, 0);
      ctx.restore();
    }
    x += it.advance;
  }
  ctx.restore();
}

/** Centred name; shrinks to fit the title box. */
async function drawName(ctx: CanvasRenderingContext2D, text: string, color: string, frame: string) {
  const L = LAYOUT.name;
  const maxWidth = L.maxWidthByFrame[frame] ?? L.maxWidth;
  const upper = text.toUpperCase();
  const accents = await accentImages(upper);
  let size = L.size;
  let line = measureLine(ctx, upper, size, L.stretch, accents);
  if (line.width > maxWidth) {
    size = (L.size * maxWidth) / line.width;
    line = measureLine(ctx, upper, size, L.stretch, accents);
  }
  drawLine(ctx, line, L.cx - line.width / 2, L.cy + line.cap / 2, size, L.stretch, color);
}

/**
 * Description in the bottom box (cards like Magickal Bleach). Wraps at word boundaries;
 * Enter starts a new line and leading spaces indent it, to steer text around the claw and heart.
 */
async function drawDescription(ctx: CanvasRenderingContext2D, text: string, color: string) {
  const D = LAYOUT.description;
  const upper = text.toUpperCase();
  const accents = await accentImages(upper);
  const lines: string[] = [];
  for (const paragraph of upper.split('\n')) {
    const indent = /^ */.exec(paragraph)![0];
    let current = indent;
    for (const word of paragraph.slice(indent.length).split(/ +/)) {
      const next = current.trim() ? `${current} ${word}` : `${current}${word}`;
      if (current.trim() && measureLine(ctx, next, D.size, D.stretch, accents).width > D.maxX - D.x) {
        lines.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    lines.push(current);
  }
  lines.forEach((l, i) => {
    const line = measureLine(ctx, l, D.size, D.stretch, accents);
    drawLine(ctx, line, D.x, D.top + line.cap + i * D.lineHeight, D.size, D.stretch, color);
  });
}

function drawStat(ctx: CanvasRenderingContext2D, text: string, at: { x: number; baseline: number; maxWidth: number }, color: string) {
  const S = LAYOUT.stats;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = color;
  ctx.font = `${S.size}px ${FONT_FAMILY}`;
  const w = ctx.measureText(text).width * S.stretch;
  // Two-digit values would run off the card: squeeze them into the available width (approximate).
  const squeeze = w > at.maxWidth ? at.maxWidth / w : 1;
  ctx.translate(at.x, at.baseline);
  ctx.scale(S.stretch * squeeze, 1);
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/**
 * Glowing eyes: an emission mask in the glow colour, a soft halo first, then the eye pixels themselves, sharp.
 * The mask sits at `at` (native pixels inside the portrait): 0,0 for game portraits, the eyes' place on death cards.
 */
function drawGlow(ctx: CanvasRenderingContext2D, mask: HTMLImageElement, color: string, at = { x: 0, y: 0 }) {
  const box = LAYOUT.portrait;
  const kx = HIRES.w / NATIVE.w;
  const ky = HIRES.h / NATIVE.h;
  const r = { x: (box.x + at.x) * kx, y: (box.y + at.y) * ky, w: mask.naturalWidth * kx, h: mask.naturalHeight * ky };
  const lit = tinted(mask, color);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = GLOW.strength;
  ctx.filter = `blur(${GLOW.blur}px)`;
  drawRect(ctx, lit, r);
  drawRect(ctx, lit, r);
  ctx.restore();
  drawRect(ctx, lit, r);
}

/** Draws a card at 691x1050 (vladde's size). */
export async function renderCard(spec: GenSpec, opts: RenderOptions): Promise<HTMLCanvasElement> {
  await loadFont();
  const [frame, tribes, portrait, cost, sigils, statIcon, emission] = await Promise.all([
    loadImage(genUrl('frames', spec.frame)),
    Promise.all(tribesOf(spec).slice(0, LAYOUT.tribe.slots.length).map((t) => loadImage(genUrl('tribes', t)))),
    spec.face ? deathPortrait(spec.face) : spec.portrait ? portraitImage(spec.portrait, opts) : null,
    spec.cost ? loadImage(genUrl('costs', spec.cost)) : null,
    Promise.all(spec.sigils.slice(0, 2).map((s) => loadImage(genUrl('sigils', s)))),
    spec.attack?.startsWith('icon:') ? loadImage(genUrl('stats', `${spec.attack.slice(5)}_stat_icon`)) : null,
    !spec.glow ? null
      : spec.face ? (eyesGlow(spec.face.eyes) ? loadImage(genUrl('deathcards', `${spec.face.eyes}_emission`)) : null)
      : hasGlow(spec.portrait) ? loadImage(genUrl('emission', spec.portrait!)) : null,
  ]);

  // 1. Native card: frame and tribe watermarks.
  const n = canvas(NATIVE.w, NATIVE.h);
  n.ctx.drawImage(frame, 0, 0, NATIVE.w, NATIVE.h);
  n.ctx.globalAlpha = LAYOUT.tribe.opacity;
  tribes.forEach((t, i) => drawRect(n.ctx, t, LAYOUT.tribe.slots[i]));
  n.ctx.globalAlpha = 1;

  // 2. Native overlay: portrait and stat icon. Kept separate so it lands above the sigils
  // (portraits like Long Elk's reach into the sigil box) but below the cost.
  const o = canvas(NATIVE.w, NATIVE.h);
  if (portrait) {
    const w = portrait.width;
    const h = portrait.height;
    if (w === NATIVE.w && h === NATIVE.h) {
      o.ctx.drawImage(portrait, 0, 0);
    } else {
      // Fit into the portrait area: images that fit keep their size, larger ones shrink; centred.
      // Game portraits are exactly the area's size, so they land at its top-left corner.
      const box = LAYOUT.portrait;
      const k = Math.min(1, box.w / w, box.h / h);
      const dw = Math.round(w * k);
      const dh = Math.round(h * k);
      o.ctx.drawImage(portrait, box.x + Math.floor((box.w - dw) / 2), box.y + Math.floor((box.h - dh) / 2), dw, dh);
    }
  }
  if (statIcon) {
    const icons = LAYOUT.statIcon;
    drawRect(o.ctx, statIcon, icons[spec.attack!.slice('icon:'.length)] ?? icons.default);
  }

  // 3. Enlarge, then draw the hi-res layers.
  const h = canvas(HIRES.w, HIRES.h);
  if (opts.variant === 'border') {
    h.ctx.fillStyle = BORDER_FILL;
    h.ctx.fillRect(0, 0, HIRES.w, HIRES.h);
  }
  h.ctx.drawImage(n.c, 0, 0, HIRES.w, HIRES.h);
  if (sigils.length === 1) drawRect(h.ctx, sigils[0], LAYOUT.sigilOne);
  else sigils.forEach((s, i) => drawRect(h.ctx, s, LAYOUT.sigilTwo[i]));
  h.ctx.drawImage(o.c, 0, 0, HIRES.w, HIRES.h);
  if (emission) drawGlow(h.ctx, emission, spec.glow!, spec.face ? { x: deathPartX(emission.naturalWidth), y: LAYOUT.deathFace.eyesY } : undefined);
  if (cost) drawRect(h.ctx, cost, LAYOUT.cost);

  const color = TEXT_COLORS[spec.frame] ?? '#000';
  if (!statIcon && spec.attack) drawStat(h.ctx, spec.attack, LAYOUT.stats.attack, color);
  if (spec.health) drawStat(h.ctx, spec.health, LAYOUT.stats.health, color);
  if (spec.description?.trim()) await drawDescription(h.ctx, spec.description.replace(/\s+$/, ''), color);
  if (!opts.noName && spec.name.trim()) await drawName(h.ctx, spec.name.trim(), color, spec.frame);
  return h.c;
}

/**
 * A finished card image with a new title drawn on it: used for vladde's pixel cards in English,
 * starting from his blank (untitled) template of the same card.
 */
export async function renderTitled(baseUrl: string, title: string, frame: string): Promise<HTMLCanvasElement> {
  await loadFont();
  const base = await loadImage(baseUrl);
  const h = canvas(HIRES.w, HIRES.h);
  h.ctx.drawImage(base, 0, 0, HIRES.w, HIRES.h);
  if (title.trim()) await drawName(h.ctx, title.trim(), TEXT_COLORS[frame] ?? '#000', frame);
  return h.c;
}

export const canvasToBlob = (c: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode PNG'))), 'image/png'));
