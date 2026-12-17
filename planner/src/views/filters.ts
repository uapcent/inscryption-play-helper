import type { ResolvedCard } from '../types';

export interface Filters {
  q: string;
  type: string;
  pile: string;
  source: string;
  hideZero: boolean;
  art: string;
  changed: boolean;
  unverified: boolean;
}
export const NO_FILTERS: Filters = { q: '', type: '', pile: '', source: '', hideZero: false, art: '', changed: false, unverified: false };

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export const ART_FILTERS: { id: string; label: string; test: (r: ResolvedCard) => boolean }[] = [
  { id: 'missing', label: 'Missing art (in the style used)', test: (r) => !r.front },
  { id: 'using:hand', label: 'Printing hand-drawn', test: (r) => r.style === 'hand' && !!r.front },
  { id: 'using:pixel', label: 'Printing pixel art', test: (r) => r.style === 'pixel' && !!r.front },
  { id: 'both', label: 'Has both styles', test: (r) => !!r.art.hand.front && !!r.art.pixel.front },
  { id: 'hand-only', label: 'Only hand-drawn art', test: (r) => !!r.art.hand.front && !r.art.pixel.front },
  { id: 'pixel-only', label: 'Only pixel art', test: (r) => !r.art.hand.front && !!r.art.pixel.front },
  { id: 'none', label: 'No art in any style', test: (r) => !r.art.hand.front && !r.art.pixel.front },
];

/** Everything except the type, which has its own chips. */
export function matches(r: ResolvedCard, f: Filters) {
  const c = r.card;
  if (f.q && !norm(`${c.name} ${c.nameEs} ${c.notes} ${r.note}`).includes(norm(f.q))) return false;
  if (f.pile && c.pile !== f.pile) return false;
  if (f.source && c.foundIn !== f.source) return false;
  if (f.hideZero && r.qty === 0) return false;
  if (f.art && !ART_FILTERS.find((a) => a.id === f.art)!.test(r)) return false;
  if (f.changed && !r.changed) return false;
  if (f.unverified && r.verified) return false;
  return true;
}

/** Cards in the order the deck shows them, for the editor's previous / next. */
export function visibleOrder(cards: ResolvedCard[], filters: Filters) {
  const list = cards.filter((r) => matches(r, filters) && (!filters.type || r.card.type === filters.type));
  const order = [...new Set(list.map((r) => r.card.type))];
  return order.flatMap((t) => list.filter((r) => r.card.type === t).map((r) => r.card.id));
}
