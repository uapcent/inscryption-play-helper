// Category backs in CrypticCrafter's style (rulebook p.17: the Fledgling symbol marks upgrades, arrows mark swaps).
// Run by `npm run assets`, after the packs and the game textures (public/gen) are copied.
//
// Pixel art: CrypticCrafter's backs are the game's bee back (card_back_bee) with a symbol instead of the bee. The plain
// back (no bee) is ingoh-textures/frames/card_back_blank.png when it exists, a hand-fixed version; otherwise it is made
// here by clearing the bee and flowers, and saved as public/gen/backs/card_back_blank.generated.png to start from.
// Hand-drawn: the pack has no plain back, so the common back gets the symbol in a medallion over its eye emblem.
//
//   upgrade  Fledgling sigil              swap  ⇄ arrows (drawn here; the game has no such icon)
//   item     Trinket Bearer sigil (bag)   smoke The Smoke's portrait
// Hand-drawn items keep the pack's own items back (objetos), which already shows a bag.
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cards = join(root, 'public', 'cards');
const gen = join(root, 'public', 'gen');

/** ⇄ on the 49×49 grid of the game's sigil textures. */
const SWAP_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="49" height="49" shape-rendering="crispEdges">
  <rect x="5" y="12" width="26" height="7"/><polygon points="29,5 43,15.5 29,26"/>
  <rect x="18" y="30" width="26" height="7"/><polygon points="20,23 6,33.5 20,44"/>
</svg>`;

const SYMBOLS = {
  upgrade: { file: join(gen, 'sigils', 'ability_evolve_1.png') },
  swap: { svg: SWAP_SVG },
  item: { file: join(gen, 'sigils', 'ability_randomconsumable.png'), handSkip: true },
  // The portrait is pale grey; darkened so it reads on the paper like the black sigils.
  smoke: { file: join(gen, 'portraits', 'portrait_smoke.png'), darken: true },
};

/**
 * Pixel backs: 125×190 game texture enlarged to vladde's 691×1050. The symbol is centred at `cy` (fraction of the
 * height) and enlarged by a whole factor to fit `icon` px. `clear`: native areas whose ink is removed from the bee back
 * (the bee, then the two flowers). `border`: the colour vladde's border variant fills transparent corners with.
 */
const PIXEL = {
  w: 691, h: 1050, cy: 0.47, icon: 250, border: [174, 144, 161],
  clear: [[31, 51, 95, 58], [28, 58, 95, 129], [10, 116, 44, 150], [81, 116, 116, 150]],
};
/** Medallion over the hand-drawn back's eye emblem, as fractions of the card. */
const HAND = { cx: 0.5, cy: 0.278, r: 0.165, ring: 0.012, icon: 0.27, paper: '#eaa969', ink: '#050202' };

const symbolImage = (s) => {
  const img = s.svg ? sharp(Buffer.from(s.svg)) : sharp(s.file);
  return s.darken ? img.linear(0.45, 0) : img;
};

/** Icon scaled without smoothing to fit a square box, keeping its proportions; `whole` keeps the factor an integer. */
async function icon(s, box, whole = false) {
  const img = symbolImage(s);
  const { width, height } = await img.metadata();
  let k = box / Math.max(width, height);
  if (whole) k = Math.max(1, Math.floor(k));
  return img.resize(Math.round(width * k), Math.round(height * k), { kernel: 'nearest' }).png().toBuffer();
}

const lum = (d, i) => 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];

/**
 * The bee back without the bee and flowers: their ink is replaced by the nearest paper pixel an even number of pixels
 * away, so the paper's checkered dither stays in step.
 */
async function clearBeeBack(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const at = (x, y) => (y * W + x) * 4;
  const isInk = (x, y) => data[at(x, y) + 3] > 0 && lum(data, at(x, y)) < 140;
  const cleared = new Set();
  for (const [x0, y0, x1, y1] of PIXEL.clear) {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (isInk(x, y)) cleared.add(y * W + x);
  }
  const out = Buffer.from(data);
  for (const k of cleared) {
    const x = k % W;
    const y = Math.floor(k / W);
    search: for (let d = 2; d < 60; d += 2) {
      for (const [sx, sy] of [[x + d, y], [x - d, y], [x, y + d], [x, y - d]]) {
        if (sx < 0 || sy < 0 || sx >= W || sy >= H || cleared.has(sy * W + sx) || isInk(sx, sy) || !data[at(sx, sy) + 3]) continue;
        data.copy(out, at(x, y), at(sx, sy), at(sx, sy) + 4);
        break search;
      }
    }
  }
  return { data: out, info };
}

/** The plain pixel back, raw RGBA on the game's 125×190 grid. */
async function blankBack() {
  const fixed = join(gen, 'backs', 'card_back_blank.png');
  if (existsSync(fixed)) return sharp(fixed).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const bee = join(gen, 'backs', 'card_back_bee.png');
  if (!existsSync(bee)) return null;
  const blank = await clearBeeBack(bee);
  await sharp(blank.data, { raw: blank.info }).png().toFile(join(gen, 'backs', 'card_back_blank.generated.png'));
  return blank;
}

async function pixelBack(name, s, variant, blank) {
  const data = Buffer.from(blank.data);
  if (variant === 'border') {
    for (let i = 0; i < data.length; i += 4) if (!data[i + 3]) data.set([...PIXEL.border, 255], i);
  }
  const base = await sharp(data, { raw: blank.info }).resize(PIXEL.w, PIXEL.h, { kernel: 'nearest' }).png().toBuffer();
  const sym = await icon(s, PIXEL.icon, true);
  const { width, height } = await sharp(sym).metadata();
  const dir = join(cards, 'pixel', variant, 'backs');
  mkdirSync(dir, { recursive: true });
  await sharp(base)
    .composite([{ input: sym, left: Math.round(PIXEL.w / 2 - width / 2), top: Math.round(PIXEL.cy * PIXEL.h - height / 2) }])
    .png()
    .toFile(join(dir, `${name}.png`));
}

async function handBack(name, s) {
  const base = join(cards, 'hand', 'full', 'backs', 'cartas.jpg');
  if (!existsSync(base)) return false;
  const { width: W, height: H } = await sharp(base).metadata();
  const r = HAND.r * W;
  const disc = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <circle cx="${HAND.cx * W}" cy="${HAND.cy * H}" r="${r}" fill="${HAND.paper}" stroke="${HAND.ink}" stroke-width="${HAND.ring * W}"/></svg>`);
  const sym = await icon(s, Math.round(HAND.icon * W));
  const { width, height } = await sharp(sym).metadata();
  const full = join(cards, 'hand', 'full', 'backs', `${name}.jpg`);
  await sharp(base)
    .composite([{ input: disc }, { input: sym, left: Math.round(HAND.cx * W - width / 2), top: Math.round(HAND.cy * H - height / 2) }])
    .jpeg({ quality: 92 })
    .toFile(full);
  const thumb = join(cards, 'hand', 'thumb', 'backs', `${name}.jpg`);
  mkdirSync(dirname(thumb), { recursive: true });
  await sharp(full).resize({ width: 460 }).jpeg({ quality: 82 }).toFile(thumb);
  return true;
}

export async function makeBacks() {
  const made = [];
  const blank = await blankBack();
  if (!blank) console.warn('skip pixel category backs: public/gen/backs/card_back_bee.png not found');
  for (const [name, s] of Object.entries(SYMBOLS)) {
    if (blank) {
      for (const variant of ['regular', 'border']) {
        await pixelBack(name, s, variant, blank);
        made.push(`pixel/${variant}/${name}`);
      }
    }
    if (!s.handSkip && (await handBack(name, s))) made.push(`hand/${name}`);
  }
  console.log(`category backs -> cards/*/backs (${made.length}): ${made.join(', ')}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await makeBacks();
