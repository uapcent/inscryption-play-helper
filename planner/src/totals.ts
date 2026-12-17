import { CARDS_PER_SHEET, STYLES, refLabel } from './data';
import { translatable } from './localized';
import type { CustomImage, ResolvedCard } from './types';

const copies = (rs: ResolvedCard[]) => rs.reduce((s, r) => s + r.qty, 0);

/** Totals for everything that will be printed (ignores the filters). */
export function printTotals(cards: ResolvedCard[], images: CustomImage[]) {
  const names = Object.fromEntries(images.map((i) => [i.id, i.name]));
  const printed = cards.filter((r) => r.qty > 0);
  const total = copies(printed);
  const noArt = printed.filter((r) => !r.front);
  const untranslated = printed.filter((r) => r.front && !translatable(r.front, images));

  const byBack = new Map<string, number>();
  for (const r of printed) {
    const key = refLabel(r.back, names);
    byBack.set(key, (byBack.get(key) ?? 0) + r.qty);
  }

  // Cards without art are left out of the print PDF, so they don't take a slot.
  const printable = total - copies(noArt);
  const sheets = Math.ceil(printable / CARDS_PER_SHEET);
  return {
    total,
    presetDiff: total - cards.reduce((s, r) => s + r.presetQty, 0),
    different: printed.length,
    sheets,
    freeSlots: sheets * CARDS_PER_SHEET - printable,
    noArt,
    noArtCopies: copies(noArt),
    unverified: printed.filter((r) => !r.verified).length,
    untranslated,
    untranslatedCopies: copies(untranslated),
    byStyle: STYLES.map((s) => ({ ...s, copies: copies(printed.filter((r) => r.style === s.id && r.front)) })),
    byBack: [...byBack].sort((a, b) => b[1] - a[1]),
  };
}
export type PrintTotals = ReturnType<typeof printTotals>;
