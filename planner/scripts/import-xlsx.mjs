// Converts data/Inscryption_Combined_Card_List.xlsx ("Combined" tab) into src/data/cards.json,
// scans public/cards for the art sets (see sync-assets.mjs) and picks each card's default
// front/back in every art style.
// Run with: npm run import
import ExcelJS from 'exceljs';
import { existsSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const xlsxPath = join(root, 'data', 'Inscryption_Combined_Card_List.xlsx');
const cardsDir = join(root, 'public', 'cards');
const outPath = join(root, 'src', 'data', 'cards.json');

// Pixel art: card name (English) -> image key, when the file name doesn't follow the card name.
const PIXEL_ALIASES = {
  'Squirrels': 'squirrel',
  'Ringworm': 'ring_worm',
  'Bell Tentacle': 'squid_bell',
  'Hand Tentacle': 'squid_cards',
  'Mirror Tentacle': 'squid_mirror',
  'Stinkbug': 'stinkbug_talking',
  'Stoat': 'stoat_talking',
  'Stunted Wolf': 'wolf_talking',
  'Smoke': 'the_smoke',
  'Sexy Black Goat': 'black_goat_sexy',
  'Field Mice (no sigil)': 'field_mice',
  'Blank Death Cards': 'blank',
};

// The same card under two names in the sources: other name -> game name. The two rows (same pile) become one card
// named as in the game, keeping the first row's type and position and adding up each source's quantities.
const SAME_CARD = {
  'Card Tentacle': 'Hand Tentacle', // CrypticCrafter's name; Reddit's "PULPO MANO (?)" is the same card (cards-in-hand power)
};

// Hand-drawn: card name (English) -> image key, when the Spanish name doesn't match the file name.
const HAND_ALIASES = {
  'Squirrels': 'animales/ardilla',
  'Aquasquirrels': 'animales/acuardilla',
  'Magpie': 'animales/hurraca',
  'Mirror Tentacle': 'animales/tentaculo_espejo',
  'Hand Tentacle': 'animales/tentaculo_mano',
  "Harpie's Fan": 'objetos/abanico',
  'Squirrel Bottle': 'objetos/ardilla_embotellada',
  "Magpie's Lens": 'beneficios/beneficio_del_ojo_de_hurraca',
  'Black Goat Bottle': 'beneficios/beneficio_de_la_sangre_de_cabra',
  'Ambidextrous': 'beneficios/beneficio_del_ambidiestro',
  'Bone Lord': 'beneficios/beneficio_del_senor_de_los_huesos',
  'Lesser Bone Lord': 'beneficios/beneficio_del_senor_de_los_huesos_menor',
  'Totem: Birds': 'totems/cabezas/cabeza_de_pajaro',
  'Totem: Bugs': 'totems/cabezas/cabeza_de_insecto',
  'Totem: Deer': 'totems/cabezas/cabeza_de_ciervo',
  'Totem: Reptiles': 'totems/cabezas/cabeza_de_reptil',
  'Totem: Squirrels': 'totems/cabezas/cabeza_de_ardilla',
  'Totem: Wolves': 'totems/cabezas/cabeza_de_lobo',
  'Sigil: Item Bearer': 'totems/totem_mochilero',
  'Trial: Life': 'pruebas/prueba_de_salud',
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`Death Card ${n}`, `cartas_de_la_muerte/deathcard_${n}`])),
};

const slug = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

// exceljs returns formula cells as { formula, result }; we only want the cached value.
const val = (cell) => {
  const v = cell.value;
  if (v && typeof v === 'object') {
    if ('formula' in v || 'sharedFormula' in v) return v.result ?? '';
    if ('richText' in v) return v.richText.map((t) => t.text).join('');
    if ('error' in v) return '';
  }
  return v;
};
const str = (cell) => {
  const v = val(cell);
  return v == null ? '' : String(v).trim();
};
const num = (cell) => Number(val(cell)) || 0;
const bool = (cell) => {
  const v = val(cell);
  return v === true || String(v).toUpperCase() === 'TRUE';
};

/** Image keys (relative path without extension, "/" separated) under a folder. */
function listImages(dir) {
  if (!existsSync(dir)) return [];
  const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
  return walk(dir)
    .filter((f) => /\.(png|jpe?g)$/i.test(f))
    .map((f) => relative(dir, f).replace(/\\/g, '/'))
    .sort();
}
const stripExt = (f) => f.replace(/\.[^.]+$/, '');
function splitSet(files) {
  return {
    fronts: files.filter((f) => !f.startsWith('backs/')).map(stripExt),
    backs: files.filter((f) => f.startsWith('backs/')).map((f) => stripExt(f.slice('backs/'.length))),
  };
}

const pixel = splitSet(listImages(join(cardsDir, 'pixel', 'regular')));
const blank = splitSet(listImages(join(cardsDir, 'blank', 'regular')));
const handFiles = listImages(join(cardsDir, 'hand', 'full'));
const hand = splitSet(handFiles);
// Full-size hand-drawn files keep their original extension (jpg or png).
const handExt = Object.fromEntries(handFiles.filter((f) => !f.endsWith('.jpg')).map((f) => [stripExt(f), f.slice(stripExt(f).length)]));

// Hand-drawn lookup by Spanish file name ("totem_" dropped so sigils match their totem card).
const handByName = new Map();
for (const key of hand.fronts) {
  const name = key.split('/').at(-1).replace(/^totem_/, '');
  if (handByName.has(name)) console.warn(`hand-drawn name clash: ${name} (${handByName.get(name)} / ${key})`);
  else handByName.set(name, key);
}

// Categories the spreadsheet doesn't have, by card name. Ids are made from the spreadsheet row first, so they don't change.
// Smoke: its own shared pile (rulebook p.5). Boon: the Reddit pack's "beneficios", which aren't CrypticCrafter specials.
const RECATEGORIZE = {
  'Greater Smoke': { type: 'Smoke', pile: 'Smoke pile' },
  'Smoke': { type: 'Smoke', pile: 'Smoke pile' },
  'Ambidextrous': { type: 'Boon' },
  'Bone Lord': { type: 'Boon' },
  'Lesser Bone Lord': { type: 'Boon' },
};

// Each category has one back (rulebook p.5: the back design differs per category). Upgrade, swap, item and smoke
// backs are made by scripts/make-backs.mjs.
function pixelBack(type, pile) {
  if (type === 'Squirrel') return 'squirrel';
  if (type === 'Death card') return 'deathcard';
  if (pile === 'Upgrade pile') return 'upgrade';
  if (pile === 'Swap pile') return 'swap';
  if (type === 'Item') return 'item';
  if (type === 'Smoke') return 'smoke';
  return 'common';
}

function handBack(type, pile, front) {
  if (type === 'Squirrel') return 'ardillas';
  if (pile === 'Upgrade pile') return 'upgrade';
  if (pile === 'Swap pile') return 'swap';
  if (type === 'Smoke') return 'smoke';
  // Items all share the items back, also the two the Reddit pack drew as boons (Black Goat Bottle, Magpie's Lens).
  if (type === 'Item') return 'objetos';
  const category = front?.split('/')[0];
  if (category === 'objetos') return 'objetos';
  if (category === 'totems' || (!front && (type === 'Totem' || type === 'Sigil'))) return 'totems';
  if (category === 'pruebas' || category === 'beneficios' || (!front && type === 'Trial')) return 'pruebas_beneficios';
  return 'cartas';
}

const wb = new ExcelJS.Workbook();
await wb.xlsx.readFile(xlsxPath);
const ws = wb.getWorksheet('Combined');

// Locate the header row ("Card (English)") instead of hard-coding row numbers.
let headerRow = 0;
ws.eachRow((row, i) => {
  if (!headerRow && str(row.getCell(1)) === 'Card (English)') headerRow = i;
});
if (!headerRow) throw new Error('Header row "Card (English)" not found in Combined sheet');

const rows = [];
for (let i = headerRow + 1; i <= ws.rowCount; i++) {
  const row = ws.getRow(i);
  const name = str(row.getCell(1));
  if (!name || name === 'TOTAL') break;
  rows.push({
    name,
    nameEs: str(row.getCell(2)),
    type: str(row.getCell(3)),
    pile: str(row.getCell(4)),
    qty: { ccBase: num(row.getCell(5)), ccMod: num(row.getCell(6)), reddit: num(row.getCell(7)) },
    foundIn: str(row.getCell(10)),
    special: str(row.getCell(11)),
    verified: bool(row.getCell(12)),
    notes: str(row.getCell(13)),
  });
}

for (const [other, game] of Object.entries(SAME_CARD)) {
  for (const pile of new Set(rows.map((r) => r.pile))) {
    const a = rows.findIndex((r) => r.pile === pile && (r.name === other || r.name === game));
    const b = rows.findIndex((r, i) => i > a && r.pile === pile && (r.name === other || r.name === game));
    if (a < 0) continue;
    rows[a].name = game;
    if (b < 0) continue;
    const [first, second] = [rows[a], rows[b]];
    for (const k of Object.keys(first.qty)) first.qty[k] += second.qty[k];
    first.nameEs ||= second.nameEs;
    first.foundIn = first.qty.reddit && (first.qty.ccBase || first.qty.ccMod) ? 'Both' : first.foundIn;
    first.verified ||= second.verified;
    first.special = [first.special, second.special].filter(Boolean).join('; ');
    first.notes = [`Same card as ${other} (merged on import).`, first.notes, second.notes].filter(Boolean).join(' ');
    rows.splice(b, 1);
    console.log(`  merged ${other} + ${game} (${pile})`);
  }
}

// Swap/Upgrade pile copies have no Spanish name; borrow it from the Main-pile card of the same name.
const mainEs = new Map(rows.filter((r) => r.pile === 'Main' && r.nameEs).map((r) => [r.name, r.nameEs]));
const pixelFronts = new Set(pixel.fronts);
const handFronts = new Set(hand.fronts);

const ids = new Set();
const cards = rows.map((r, order) => {
  let id = slug(r.name) + (r.pile === 'Main' ? '' : '__' + slug(r.pile));
  while (ids.has(id)) id += '_';
  ids.add(id);
  Object.assign(r, RECATEGORIZE[r.name]);

  const pixelKey = PIXEL_ALIASES[r.name] ?? slug(r.name);
  const nameEs = r.nameEs || mainEs.get(r.name) || '';
  const esKey = slug(nameEs.replace(/\(\?\)/g, ''));
  const handKey = HAND_ALIASES[r.name] ?? handByName.get(esKey) ?? null;
  const handFront = handKey && handFronts.has(handKey) ? handKey : null;

  return {
    id,
    order,
    ...r,
    art: {
      pixel: { front: pixelFronts.has(pixelKey) ? `pixel:${pixelKey}` : null, back: `pixel:${pixelBack(r.type, r.pile)}` },
      hand: { front: handFront && `hand:${handFront}`, back: `hand:${handBack(r.type, r.pile, handFront)}` },
    },
  };
});

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify({ cards, assets: { pixel, blank, hand, handExt } }, null, 2) + '\n');

const count = (f) => cards.filter(f).length;
console.log(`Imported ${cards.length} cards -> ${outPath}`);
console.log(`  pixel art: ${count((c) => c.art.pixel.front)}  hand-drawn: ${count((c) => c.art.hand.front)}  both: ${count((c) => c.art.pixel.front && c.art.hand.front)}  none: ${count((c) => !c.art.pixel.front && !c.art.hand.front)}`);
const usedHand = new Set(cards.map((c) => c.art.hand.front?.slice(5)));
const unusedHand = hand.fronts.filter((k) => !usedHand.has(k));
if (unusedHand.length) console.log(`  hand-drawn images not matched to any card: ${unusedHand.join(', ')}`);
