// Copies the card art packs into public/cards and builds web thumbnails for the hand-drawn set.
// Run with: npm run assets [-- "<pack folder>"]
//
// Expected pack folder layout (default: D:/Documents/Manualitats/Inscryption print):
//   es/{regular,border}/...      pixel art, Spanish titles (vladde)   -> public/cards/pixel
//   blank/{regular,border}/...   pixel art without titles             -> public/cards/blank
//   original/**/INSCRYPTION/...  hand-drawn Reddit cards (jpg/png)    -> public/cards/hand/{full,thumb}
//   ingoh-textures/...           game textures for the card generator -> public/gen
//   extras/*.pdf                 printable extras (sigil patches…)    -> public/extras
// Then generates the category backs (scripts/make-backs.mjs).
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, copyFileSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2] ?? 'D:/Documents/Manualitats/Inscryption print';
const out = join(root, 'public', 'cards');
const THUMB_WIDTH = 460;

export const slug = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

if (!existsSync(src)) throw new Error(`Pack folder not found: ${src}`);

// Pixel sets: copied as they are.
for (const [from, to] of [['es', 'pixel'], ['blank', 'blank']]) {
  const dir = join(src, from);
  if (!existsSync(dir)) { console.warn(`skip ${from}: not found`); continue; }
  rmSync(join(out, to), { recursive: true, force: true });
  // Per-file copy: fs.cpSync silently copies nothing into paths with non-ASCII characters on Windows.
  let n = 0;
  for (const variant of ['regular', 'border']) {
    for (const file of walk(join(dir, variant))) {
      if (extname(file).toLowerCase() !== '.png') continue;
      const dest = join(out, to, variant, relative(join(dir, variant), file));
      mkdirSync(dirname(dest), { recursive: true });
      copyFileSync(file, dest);
      n++;
    }
  }
  console.log(`${from} -> cards/${to} (${n} images)`);
}

// Hand-drawn set: find the INSCRYPTION folder, keep the category folders, slugify names.
const handRoot = walk(join(src, 'original')).map((p) => p.split(/[\\/]INSCRYPTION[\\/]/)).find((parts) => parts.length > 1)?.[0];
if (!handRoot) {
  console.warn('skip original: no INSCRYPTION folder found');
} else {
  const base = join(handRoot, 'INSCRYPTION');
  rmSync(join(out, 'hand'), { recursive: true, force: true });
  let n = 0;
  for (const file of walk(base)) {
    const ext = extname(file).toLowerCase();
    if (ext !== '.jpg' && ext !== '.jpeg' && ext !== '.png') continue;
    const rel = relative(base, file).replace(/\.[^.]+$/, '').split(/[\\/]/);
    // "Partes Traseras" are the backs; everything else is a front grouped by category.
    const key = rel[0] === 'Partes Traseras' ? `backs/${slug(rel.at(-1))}` : rel.map(slug).join('/');
    const full = join(out, 'hand', 'full', key + (ext === '.jpeg' ? '.jpg' : ext));
    const thumb = join(out, 'hand', 'thumb', key + '.jpg');
    mkdirSync(dirname(full), { recursive: true });
    mkdirSync(dirname(thumb), { recursive: true });
    copyFileSync(file, full);
    await sharp(file).resize({ width: THUMB_WIDTH }).flatten({ background: '#ffffff' }).jpeg({ quality: 82 }).toFile(thumb);
    n++;
  }
  console.log(`original -> cards/hand (${n} images + thumbnails)`);
}

// Card generator textures (game textures from ingoh.net, sorted into folders by type).
// Only the folders/files the generator uses are copied; delete files in the source folders to hide them.
// Each set: output folder -> source folder, which files to keep, and the key a file is listed under.
const GEN_SETS = {
  frames: { from: 'frames', keep: (f) => /^card_(empty|terrain_empty)/.test(f) && !/giant|sprite/.test(f) },
  portraits: { from: 'portraits', keep: (f) => !f.includes('_emission') },
  // Glow masks (eyes) of the portraits, saved under the portrait's own key.
  emission: { from: 'portraits', keep: (f) => f.endsWith('_emission.png'), key: (k) => k.replace(/_emission$/, '') },
  sigils: { from: 'sigils', keep: () => true },
  costs: { from: 'costs', keep: () => true },
  tribes: { from: 'tribes', keep: (f) => f.startsWith('tribeicon_') },
  stats: { from: 'stats_and_text', keep: (f) => f.endsWith('_stat_icon.png') },
  // Death card portrait parts (heads, eyes, mouths) and the eyes' glow masks (*_emission).
  deathcards: { from: 'deathcards', keep: () => true },
  // Plain backs for the category backs (scripts/make-backs.mjs): the bee back, and a hand-fixed blank one if present.
  backs: { from: 'frames', keep: (f) => /^card_back_(bee|blank)\.png$/.test(f) },
  // The game's rulebook item icons, for the Rules page.
  items: { from: 'other', keep: (f) => f.startsWith('rulebookitemicon_') },
};
const texSrc = join(src, 'ingoh-textures');
if (!existsSync(texSrc)) {
  console.warn('skip ingoh-textures: not found');
} else {
  const genOut = join(root, 'public', 'gen');
  const manifest = {};
  for (const [name, { from, keep, key = (k) => k }] of Object.entries(GEN_SETS)) {
    rmSync(join(genOut, name), { recursive: true, force: true });
    mkdirSync(join(genOut, name), { recursive: true });
    const items = [];
    const dir = join(texSrc, from);
    for (const f of existsSync(dir) ? readdirSync(dir).sort() : []) {
      if (extname(f).toLowerCase() !== '.png' || !keep(f)) continue;
      const { width, height } = await sharp(join(dir, f)).metadata();
      const k = key(f.slice(0, -4));
      copyFileSync(join(dir, f), join(genOut, name, `${k}.png`));
      items.push({ key: k, w: width, h: height });
    }
    manifest[name] = items;
    console.log(`ingoh-textures/${from} -> gen/${name} (${items.length})`);
  }
  const { writeFileSync } = await import('node:fs');
  writeFileSync(join(root, 'src', 'data', 'generator-assets.json'), JSON.stringify(manifest, null, 1) + '\n');
}
// Category backs (upgrade, swap, item, smoke) built from the common backs and the textures above.
if (existsSync(join(root, 'public', 'gen', 'sigils'))) {
  const { makeBacks } = await import('./make-backs.mjs');
  await makeBacks();
}
// Printable extras, offered as downloads in the Extras tab.
const extrasSrc = join(src, 'extras');
const extrasOut = join(root, 'public', 'extras');
rmSync(extrasOut, { recursive: true, force: true });
if (existsSync(extrasSrc)) {
  mkdirSync(extrasOut, { recursive: true });
  const pdfs = readdirSync(extrasSrc).filter((f) => extname(f).toLowerCase() === '.pdf');
  for (const f of pdfs) copyFileSync(join(extrasSrc, f), join(extrasOut, f));
  console.log(`extras -> extras (${pdfs.length})`);
}
console.log('Done. Now run: npm run import');
