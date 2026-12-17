import raw from './data/cards.json';
import type { Card, ImageRef, ImageSize, Persisted, Pile, PresetId, ResolvedCard, Side, StyleArt, StyleId, Variant } from './types';

export const CARDS = raw.cards as Card[];

interface AssetSet { fronts: string[]; backs: string[] }
export const ASSETS = raw.assets as { pixel: AssetSet; blank: AssetSet; hand: AssetSet; handExt: Record<string, string> };

export const STYLES: { id: StyleId; label: string; short: string }[] = [
  { id: 'hand', label: 'Hand-drawn', short: 'H' },
  { id: 'pixel', label: 'Pixel art', short: 'P' },
];
export const styleLabel = (id: StyleId) => STYLES.find((s) => s.id === id)!.label;
export const otherStyle = (id: StyleId): StyleId => (id === 'pixel' ? 'hand' : 'pixel');

export const PRESETS: { id: PresetId; label: string; qty: (c: Card) => number }[] = [
  { id: 'base_reddit', label: 'CC base + Reddit', qty: (c) => Math.max(c.qty.ccBase, c.qty.reddit) },
  { id: 'base_mod_reddit', label: "CC base + Kaycee's Mod + Reddit", qty: (c) => Math.max(c.qty.ccBase + c.qty.ccMod, c.qty.reddit) },
  { id: 'base', label: 'CrypticCrafter base only', qty: (c) => c.qty.ccBase },
  { id: 'base_mod', label: "CrypticCrafter base + Kaycee's Mod", qty: (c) => c.qty.ccBase + c.qty.ccMod },
  { id: 'reddit', label: 'Reddit (ES) only', qty: (c) => c.qty.reddit },
];

export const TYPES = [...new Set(CARDS.map((c) => c.type))];
export const PILES = [...new Set(CARDS.map((c) => c.pile))];
export const CUSTOM_SOURCE = 'My own cards';
export const SOURCES = [...new Set(CARDS.map((c) => c.foundIn)), CUSTOM_SOURCE];

/** Default backs for a card type (same rules as the spreadsheet import): one back per category. */
export function defaultBacks(type: string): { pixel: ImageRef; hand: ImageRef } {
  if (type === 'Squirrel') return { pixel: 'pixel:squirrel', hand: 'hand:ardillas' };
  if (type === 'Death card') return { pixel: 'pixel:deathcard', hand: 'hand:cartas' };
  if (type === 'Upgrade') return { pixel: 'pixel:upgrade', hand: 'hand:upgrade' };
  if (type === 'Token / Swap') return { pixel: 'pixel:swap', hand: 'hand:swap' };
  if (type === 'Item') return { pixel: 'pixel:item', hand: 'hand:objetos' };
  if (type === 'Smoke') return { pixel: 'pixel:smoke', hand: 'hand:smoke' };
  if (type === 'Totem' || type === 'Sigil') return { pixel: 'pixel:common', hand: 'hand:totems' };
  if (type === 'Trial' || type === 'Boon') return { pixel: 'pixel:common', hand: 'hand:pruebas_beneficios' };
  return { pixel: 'pixel:common', hand: 'hand:cartas' };
}

/** Pile a card of this type is kept in. */
const pileFor = (type: string): Pile =>
  type === 'Upgrade' ? 'Upgrade pile' : type === 'Token / Swap' ? 'Swap pile' : type === 'Smoke' ? 'Smoke pile' : 'Main';

/** A new, empty card of the given type, printed once by default. */
export function newCustomCard(type: string, order: number): Card {
  const backs = defaultBacks(type);
  return {
    id: `own_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    order,
    name: `New ${type.toLowerCase()}`,
    nameEs: '',
    type,
    pile: pileFor(type),
    qty: { ccBase: 1, ccMod: 0, reddit: 1 },
    foundIn: CUSTOM_SOURCE,
    special: '',
    verified: false,
    notes: '',
    art: { pixel: { front: null, back: backs.pixel }, hand: { front: null, back: backs.hand } },
    custom: true,
  };
}

export const CARDS_PER_SHEET = 9;

/**
 * Upgrade and Swap piles (CrypticCrafter rulebook p.17): cards that only enter play through another card.
 * Upgrade pile: grown-up forms of Fledgling cards. Swap pile: cards a sigil or item creates.
 */
export const PILE_INFO: Record<string, string> = {
  'Upgrade pile': 'Upgrade pile: the grown-up form of a Fledgling card. It replaces that card after it survives a turn, with full health.',
  'Swap pile': 'Swap pile: cards that a sigil or an item puts into play. Search the pile for it when needed.',
  'Smoke pile': 'Smoke pile: a player who loses a life takes The Greater Smoke from it.',
};

/** Where each Upgrade/Swap pile card comes from, by card id. */
export const PILE_SOURCES: Record<string, string> = {
  bullfrog__upgrade_pile: "Tadpole grows into it (Kaycee's Mod).",
  dire_wolf__upgrade_pile: "Dire Wolf Pup grows into it (Kaycee's Mod).",
  elk__upgrade_pile: "Elk Fawn grows into it.",
  hydra__upgrade_pile: "Curious Egg hatches into it (Kaycee's Mod).",
  mothman__upgrade_pile: "Strange Pupa grows into it (Strange Larva → Strange Pupa → Mothman).",
  raven__upgrade_pile: "Raven Egg hatches into it, including eggs laid by the Cuckoo.",
  strange_pupa__upgrade_pile: "Strange Larva grows into it; it grows into Mothman.",
  wolf__upgrade_pile: "Wolf Cub grows into it; Caged Wolf also becomes a Wolf.",
  bee__swap_pile: "Bees Within (Beehive): a Bee enters your hand each time it is struck.",
  bell_tentacle__swap_pile: "Great Kraken (Kaycee's Mod): it surfaces as one of the three tentacles.",
  black_goat__swap_pile: "Black Goat Bottle item: a Black Goat enters your hand.",
  broken_egg__swap_pile: "Cuckoo (Kaycee's Mod): lays an egg in the opposing space; this is the one that never hatches.",
  chime__swap_pile: "Bellist (The Daus): Chimes are placed in the empty spaces next to it.",
  dam__swap_pile: "Dam Builder (Beaver): Dams are placed in the empty spaces next to it.",
  field_mice_no_sigil__swap_pile: "Fecundity (Field Mice): the copy that enters your hand, without the sigil.",
  golden_pelt__swap_pile: "Pelt (Kaycee's Mod). The CrypticCrafter rulebook doesn't say what gives it; probably the Skinning Knife.",
  hand_tentacle__swap_pile: "Great Kraken (Kaycee's Mod): it surfaces as one of the three tentacles.",
  mirror_tentacle__swap_pile: "Great Kraken (Kaycee's Mod): it surfaces as one of the three tentacles.",
  mud_turtle__swap_pile: "Mud Turtle (Kaycee's Mod): its version once the shell has been broken.",
  opossum__swap_pile: "Frozen Away (Frozen Opossum): when it dies, an Opossum takes its place.",
  rabbit__swap_pile: "Rabbit Hole (Warren): a Rabbit enters your hand when it is played.",
  rabbit_pelt__swap_pile: "Pelt (Kaycee's Mod). The CrypticCrafter rulebook doesn't say what gives it; probably the Skinning Knife.",
  raven_egg__swap_pile: "Cuckoo (Kaycee's Mod): lays an egg in the opposing space; it hatches into a Raven.",
  vertebrae__swap_pile: "Bone Shedder (Long Elk): drops a Vertebrae in the space it leaves.",
  wolf_pelt__swap_pile: "Pelt (Kaycee's Mod). The CrypticCrafter rulebook doesn't say what gives it; probably the Skinning Knife.",
  worker_ant__swap_pile: "Ant Spawner (Ant Queen): a Worker Ant enters your hand when it is played.",
  wriggling_tail__swap_pile: "Loose Tail (Skink): when first struck, it drops this tail and moves aside.",
};

export function parseRef(ref: ImageRef) {
  const i = ref.indexOf(':');
  return { set: ref.slice(0, i), key: ref.slice(i + 1) };
}
export const isCustom = (ref: ImageRef) => ref.startsWith('custom:');

/** URL of a bundled image (sets pixel/blank/hand). Custom images are resolved by the store. */
export function assetUrl(ref: ImageRef, side: Side, variant: Variant, size: ImageSize = 'thumb') {
  const { set, key } = parseRef(ref);
  const path = (side === 'back' ? 'backs/' : '') + key;
  const base = `${import.meta.env.BASE_URL}cards/${set}`;
  if (set === 'hand') {
    return size === 'thumb' ? `${base}/thumb/${path}.jpg` : `${base}/full/${path}${ASSETS.handExt[path] ?? '.jpg'}`;
  }
  return `${base}/${variant}/${path}.png`;
}

/** Short readable name of an image reference ("hand: vibora", "custom: My upload"). */
export function refLabel(ref: ImageRef | null, customNames: Record<string, string>) {
  if (!ref) return '';
  const { set, key } = parseRef(ref);
  if (set === 'custom') return `custom: ${customNames[key] ?? '(deleted)'}`;
  return `${set}: ${key.split('/').at(-1)!.replace(/_/g, ' ')}`;
}

// Spreadsheet rows whose English name isn't the card's title.
const TITLE_EN: Record<string, string> = { Squirrels: 'Squirrel', Aquasquirrels: 'Aquasquirrel' };

/** English card title derived from the spreadsheet name: "Pelt Lice (new sigil)" -> "Pelt Lice". */
export function defaultTitleEn(card: Card) {
  return TITLE_EN[card.name] ?? card.name.replace(/\s*\(.*?\)\s*/g, ' ').replace(/^(Sigil|Totem|Trial): /, '').trim();
}

export function resolveCard(card: Card, state: Persisted): ResolvedCard {
  const o = state.overrides[card.id] ?? {};
  const presetQty = PRESETS.find((p) => p.id === state.preset)!.qty(card);
  const art = Object.fromEntries(
    STYLES.map(({ id }) => [id, { ...card.art[id], ...o.art?.[id] }]),
  ) as Record<StyleId, StyleArt>;
  const pref = state.preferredStyle;
  const style = art[pref].front || !art[otherStyle(pref)].front ? pref : otherStyle(pref);
  return {
    card,
    presetQty,
    qty: o.qty ?? presetQty,
    art,
    style,
    front: art[style].front,
    back: art[style].back,
    verified: o.verified ?? card.verified,
    note: o.note ?? '',
    changed: Object.keys(o).length > 0,
    titleEn: o.titleEn ?? defaultTitleEn(card),
  };
}
