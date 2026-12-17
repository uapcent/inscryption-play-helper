import type { ImageRef, Language } from '../types';

/** Everything needed to draw one pixel-art card. Texture fields are keys from GEN_ASSETS. */
export interface GenSpec {
  /** Title in Spanish. */
  name: string;
  /** Title in English; empty = the card's English title. */
  nameEn?: string;
  frame: string;
  /** Texture key, or "custom:<id>" for an uploaded portrait (drawn on the native grid). */
  portrait: string | ImageRef | null;
  /** Death card portrait built from parts; replaces `portrait` when set. */
  face?: DeathFace;
  /** Glow colour for the portrait's eyes (game portraits with an emission mask); missing = no glow. */
  glow?: string;
  /** Tribe texture key; a list for cards of several tribes (Amalgam, Hydra). */
  tribe: string | string[] | null;
  cost: string | null;
  sigils: string[];
  /** Number as text, "icon:<key>" for a special stat icon, or null for none. */
  attack: string | null;
  health: string | null;
  /** Text in the bottom box instead of stats (rare, e.g. Magickal Bleach). Enter = new line. */
  description?: string;
  /** English description; empty = the Spanish one. */
  descriptionEn?: string;
}

/** Death card portrait parts: texture keys from GEN_ASSETS.deathcards. */
export interface DeathFace {
  head: string;
  eyes: string;
  mouth: string;
}

// The game's tribe order: watermarks fill the slots in this order.
const TRIBE_ORDER = ['tribeicon_squirrel', 'tribeicon_bird', 'tribeicon_canine', 'tribeicon_hooved', 'tribeicon_reptile', 'tribeicon_insect'];
const tribeRank = (t: string) => (TRIBE_ORDER.indexOf(t) + 1 || TRIBE_ORDER.length + 1);

/** The spec's tribes, in slot order. */
export function tribesOf(spec: Pick<GenSpec, 'tribe'>): string[] {
  const list = spec.tribe === null ? [] : typeof spec.tribe === 'string' ? [spec.tribe] : spec.tribe;
  return [...list].sort((a, b) => tribeRank(a) - tribeRank(b));
}

/** Stored as a plain key when there's one tribe, so single-tribe specs keep their old shape. */
export const tribeValue = (tribes: string[]): GenSpec['tribe'] => (tribes.length === 0 ? null : tribes.length === 1 ? tribes[0] : tribes);

/** The spec with its texts in the given language. */
export function localizedSpec(spec: GenSpec, language: Language, fallbackTitleEn = ''): GenSpec {
  if (language === 'es') return spec;
  // Death cards are named by the player: no fallback to the card's title, so a blank one stays blank.
  const fallback = spec.face ? '' : fallbackTitleEn;
  return { ...spec, name: spec.nameEn?.trim() || fallback || spec.name, description: spec.descriptionEn?.trim() ? spec.descriptionEn : spec.description };
}

export const EMPTY_SPEC: GenSpec = {
  name: '',
  frame: 'card_empty',
  portrait: null,
  tribe: null,
  cost: null,
  sigils: [],
  attack: '0',
  health: '1',
};

export const FRAME_LABELS: Record<string, string> = {
  card_empty: 'Common',
  card_empty_rare: 'Rare',
  card_terrain_empty: 'Terrain',
  card_empty_nostats: 'No stats',
  card_empty_rare_colored: 'Rare (coloured)',
  card_empty_variation_1: 'Common variation 1',
  card_empty_variation_2: 'Common variation 2',
  card_empty_variation_3: 'Common variation 3',
};
