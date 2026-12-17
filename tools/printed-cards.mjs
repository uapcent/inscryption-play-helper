// The printed cards, as the planner (planner/) would print them today: for each card of the helper, the art on its
// front and its back, with the art style and edges chosen in the planner's saved state. Writes small WebP copies to
// public/printed/ and the list to src/data/printed.json; both are generated (git-ignored) and remade before
// `npm run dev`, `npm run build` and `npm test`, so a change saved in the planner shows in the helper.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const planner = join(root, 'planner');
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const WIDTH = 300;

const plannerCards = json(join(planner, 'src/data/cards.json')).cards;
const { state } = json(join(planner, 'data/memory/state.json'));
const helperGroups = json(join(root, 'src/data/cards.json'));

/** Helper cards whose id in the planner is another one. */
const ALIASES = {
  grand_fir__swap_pile: 'grand_fir',
  snowy_fir__swap_pile: 'snowy_fir',
  zombie_parrot__swap_pile: 'zombie_parrot',
  skeleton_crew__swap_pile: 'skeleton_crew',
};

// The planner's own rule (planner/src/data.ts, resolveCard): the preferred style if the card has a front in it,
// else the other style.
const other = { hand: 'pixel', pixel: 'hand' };
function resolve(card) {
  const o = state.overrides[card.id] ?? {};
  const art = Object.fromEntries(['hand', 'pixel'].map((s) => [s, { ...card.art[s], ...o.art?.[s] }]));
  const pref = state.preferredStyle;
  const style = art[pref].front || !art[other[pref]].front ? pref : other[pref];
  return { style, front: art[style].front, back: art[style].back };
}

/** The file of an image reference ("pixel:adder", "hand:animales/vibora", "custom:<id>"). */
function file(ref, side) {
  const i = ref.indexOf(':');
  const set = ref.slice(0, i);
  const key = ref.slice(i + 1);
  if (set === 'custom') return join(planner, 'data/memory/images', `${key}.png`);
  const path = (side === 'back' ? 'backs/' : '') + key;
  if (set === 'hand') return join(planner, 'public/cards/hand/thumb', `${path}.jpg`);
  return join(planner, 'public/cards', set, state.variant, `${path}.png`);
}

const slug = (ref) => ref.replace(/[^a-z0-9]+/gi, '-');
const out = join(root, 'public/printed');
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'fronts'), { recursive: true });
mkdirSync(join(out, 'backs'), { recursive: true });

const byId = new Map(plannerCards.map((c) => [c.id, c]));
const cards = {};
const backs = new Set();
const jobs = [];
const missing = [];
for (const g of helperGroups) {
  for (const c of g.cards) {
    const p = byId.get(ALIASES[c.id] ?? c.id);
    if (!p) { missing.push(c.id); continue; }
    const r = resolve(p);
    const entry = { style: r.style };
    if (r.front && existsSync(file(r.front, 'front'))) {
      entry.front = `${c.id}.webp`;
      jobs.push(sharp(file(r.front, 'front')).resize({ width: WIDTH }).webp({ quality: 80 }).toFile(join(out, 'fronts', entry.front)));
    }
    if (r.back && existsSync(file(r.back, 'back'))) {
      entry.back = r.back;
      backs.add(r.back);
    }
    cards[c.id] = entry;
  }
}
for (const ref of backs) jobs.push(sharp(file(ref, 'back')).resize({ width: WIDTH }).webp({ quality: 80 }).toFile(join(out, 'backs', `${slug(ref)}.webp`)));
await Promise.all(jobs);

const backFiles = Object.fromEntries([...backs].sort().map((ref) => [ref, `${slug(ref)}.webp`]));
writeFileSync(join(root, 'src/data/printed.json'), `${JSON.stringify({ style: state.preferredStyle, cards, backs: backFiles }, null, 1)}\n`);
console.log(`printed cards: ${Object.keys(cards).length} cards, ${Object.values(cards).filter((c) => c.front).length} fronts, ${backs.size} backs; not in the planner: ${missing.join(', ') || 'none'}`);
