import { knownSpec } from '../generator/known';
import type { CustomImage, ResolvedCard } from '../types';
import { CARD_RULES, ITEMS, SIGILS, SIGIL_CARD_KEYS, STAT_SIGILS, type ItemRule, type SigilRule } from './data';

export interface CardSigil extends SigilRule {
  /** Texture to show: "sigils/<key>" or "stats/<key>_stat_icon"; none for sigils without one. */
  icon?: string;
}

const sigil = (key: string): CardSigil =>
  SIGILS[key] ? { ...SIGILS[key], icon: `sigils/${key}` } : { name: key.replace(/^ability_/, ''), text: 'No description yet.', when: '', icon: `sigils/${key}` };

/**
 * What the rulebook says about a card: its sigils (read from its generator spec, so only
 * known for vladde's and generated pixel cards), card-specific notes, and its item effect.
 */
export function rulesFor(r: ResolvedCard, images: Pick<CustomImage, 'id' | 'spec'>[]) {
  const special = CARD_RULES[r.card.id];
  const sigils: CardSigil[] = [];
  if (special?.sigils) {
    // Rulebook sigils keep their texture as icon; the others have none.
    for (const s of special.sigils) {
      const key = Object.keys(SIGILS).find((k) => SIGILS[k] === s);
      sigils.push(key ? sigil(key) : s);
    }
  } else {
    const spec = knownSpec(r, images);
    for (const key of spec?.sigils ?? []) sigils.push(sigil(key));
    const stat = spec?.attack?.startsWith('icon:') ? spec.attack.slice(5) : null;
    if (stat && STAT_SIGILS[stat]) sigils.push({ ...STAT_SIGILS[stat], icon: `stats/${stat}_stat_icon` });
  }
  // Totem sigil cards ("Sigil: Airborne") explain the sigil they grant.
  const totemKey = r.card.name.startsWith('Sigil: ') ? SIGIL_CARD_KEYS[r.card.name.slice(7)] : undefined;
  if (totemKey && !sigils.length) sigils.push(sigil(totemKey));
  const item: ItemRule | undefined = ITEMS[r.card.id];
  return { sigils, notes: special?.text ?? [], item };
}
