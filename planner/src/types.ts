import type { GenSpec } from './generator/spec';

export type Pile = 'Main' | 'Swap pile' | 'Upgrade pile' | 'Smoke pile';

/** Art styles a card can be printed in. */
export type StyleId = 'pixel' | 'hand';

/**
 * Image reference: "<set>:<key>" where set is "pixel", "blank" or "hand" (bundled art in
 * public/cards) or "custom" (an image you uploaded, key = its id).
 * Whether it points to a front or a back depends on the slot it is used in.
 */
export type ImageRef = string;

export interface StyleArt {
  /** null = no art for this side (placeholder). */
  front: ImageRef | null;
  back: ImageRef;
}

/** One physical card row from the "Combined" tab of the spreadsheet. */
export interface Card {
  id: string;
  order: number;
  name: string;
  nameEs: string;
  type: string;
  pile: Pile;
  qty: { ccBase: number; ccMod: number; reddit: number };
  foundIn: string;
  special: string;
  verified: boolean;
  notes: string;
  /** Default art per style, matched by the import script. */
  art: Record<StyleId, StyleArt>;
  /** Made in the app ("+ New card"), not from the spreadsheet. */
  custom?: true;
}

export type Side = 'front' | 'back';
export type Variant = 'regular' | 'border';
export type ImageSize = 'thumb' | 'full';
export type Language = 'es' | 'en';
export type PresetId = 'base_reddit' | 'base_mod_reddit' | 'base' | 'base_mod' | 'reddit';

/** User changes on top of the spreadsheet data. Missing keys mean "use the default". */
export interface CardOverride {
  qty?: number;
  verified?: boolean;
  note?: string;
  /** English title for pixel-art cards; missing = derived from the English name. */
  titleEn?: string;
  art?: Partial<Record<StyleId, Partial<StyleArt>>>;
}

export interface Persisted {
  version: 2;
  preset: PresetId;
  /** Edge variant of the pixel art sets. */
  variant: Variant;
  preferredStyle: StyleId;
  /** Language card titles are shown and exported in (pixel art only; hand-drawn art is Spanish). */
  language: Language;
  overrides: Record<string, CardOverride>;
  /** Cards you made yourself; they live next to the spreadsheet cards. */
  customCards: Card[];
}

export interface CustomImage {
  id: string;
  name: string;
  blob: Blob;
  /** Set for images made with the card generator, so they can be edited again. */
  spec?: GenSpec;
}

/** A card with the preset and the user's overrides applied. */
export interface ResolvedCard {
  card: Card;
  presetQty: number;
  qty: number;
  art: Record<StyleId, StyleArt>;
  /** Style used for printing: the preferred style if the card has art in it, else the other one. */
  style: StyleId;
  front: ImageRef | null;
  back: ImageRef;
  verified: boolean;
  note: string;
  changed: boolean;
  /** English title (override or derived from the English name). */
  titleEn: string;
}
