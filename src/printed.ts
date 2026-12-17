/**
 * The printed cards, as the planner would print them (`tools/printed-cards.mjs` writes `data/printed.json` and the
 * images in `public/printed/`): each card's front and back, so the helper shows what is on the table.
 */
import type { T } from './content';
import { GROUPS } from './CardSheet';
import printedData from './data/printed.json';

interface Printed { style: string; cards: Record<string, { style: string; front?: string; back?: string }>; backs: Record<string, string> }
const PRINTED = printedData as unknown as Printed;
const base = import.meta.env.BASE_URL;

/** The back most printed cards of a set have, or of the sets the helper gave the same back. */
function likelyBack(group: string) {
  const g = GROUPS.find((x) => x.id === group);
  const tally = (cards: string[]) => {
    const n = new Map<string, number>();
    for (const c of cards) { const b = PRINTED.cards[c]?.back; if (b) n.set(b, (n.get(b) ?? 0) + 1); }
    return [...n].sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  return tally(g?.cards.map((c) => c.id) ?? []) ?? tally(GROUPS.filter((x) => x.back === g?.back).flatMap((x) => x.cards.map((c) => c.id)));
}

/**
 * A card's printed back. A card the planner doesn't have gets the back most cards of its set were printed with
 * (`backGuessed` tells), or, with none to go by, the back the helper knew it by, marked "icon:".
 */
export function backOf(card: string, group: string) {
  return PRINTED.cards[card]?.back ?? likelyBack(group) ?? `icon:${GROUPS.find((g) => g.id === group)?.back ?? 'common'}`;
}
export const backGuessed = (card: string) => !PRINTED.cards[card]?.back;

export const frontUrl = (card: string) => {
  const f = PRINTED.cards[card]?.front;
  return f ? `${base}printed/fronts/${f}` : null;
};

export function backUrl(back: string) {
  if (back.startsWith('icon:')) return `${base}icons/backs/${back.slice(5)}.png`;
  return `${base}printed/backs/${PRINTED.backs[back]}`;
}

/** The planner has this card. */
export const inPlanner = (card: string) => card in PRINTED.cards;
/** It's printed in the hand-drawn style, not the pixel art of the rest. */
export const handDrawn = (card: string) => PRINTED.cards[card]?.style === 'hand';

const NAMES: Record<string, T> = {
  common: ['common', 'común'],
  squirrel: ['squirrel', 'de ardilla'],
  ardillas: ['squirrel', 'de ardilla'],
  smoke: ['Smoke', 'de Humo'],
  deathcard: ['death card', 'de carta de muerte'],
  item: ['item', 'de objeto'],
  objetos: ['item', 'de objeto'],
  swap: ['swap', 'de intercambio'],
  upgrade: ['upgrade', 'de mejora'],
  bee: ['bee', 'de abeja'],
  cartas: ['common', 'común'],
  pruebas_beneficios: ['trials and boons', 'de pruebas y bendiciones'],
  totems: ['totem', 'de tótem'],
};

/** "Common back", "Item back (hand-drawn)"… */
export function backName(back: string): T {
  const i = back.indexOf(':');
  const set = back.slice(0, i);
  const key = back.slice(i + 1);
  const n = NAMES[key] ?? [key, key];
  const hand = set === 'hand' ? [' (hand-drawn)', ' (dibujado)'] : ['', ''];
  return [`${n[0][0].toUpperCase()}${n[0].slice(1)} back${hand[0]}`, `Dorso ${n[1]}${hand[1]}`];
}
