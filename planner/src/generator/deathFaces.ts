import type { ResolvedCard } from '../types';
import { DEATH_PARTS } from './assets';
import type { DeathFace } from './spec';

const face = (head: string, eyes: number, mouth: number): DeathFace =>
  ({ head: `deathcard_head_${head}`, eyes: `deathcard_eyes_${eyes}`, mouth: `deathcard_mouth_${mouth}` });

/** The Reddit pack's six hand-drawn death cards, rebuilt from the game's parts. They're blank: no cost, stats or sigils. */
export const ORIGINAL_FACES: Record<string, DeathFace> = {
  death_card_1: face('wildling', 5, 5),
  death_card_2: face('prospector', 1, 3),
  death_card_3: face('settlerman', 4, 1),
  death_card_4: face('chief', 3, 4),
  death_card_5: face('enchantress', 2, 2),
  death_card_6: face('gravedigger', 6, 6),
};

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
export const randomFace = (): DeathFace => ({
  head: pick(DEATH_PARTS.head).key,
  eyes: pick(DEATH_PARTS.eyes).key,
  mouth: pick(DEATH_PARTS.mouth).key,
});

export const isDeathCard = (r: ResolvedCard) => r.card.type === 'Death card';
