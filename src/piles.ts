/**
 * The piles the printed cards are sorted into: for play, by where each pile goes on the table for the expansions
 * in play, and for storage, by expansion. Plain data and pure functions (`tests/piles.test.ts`): the screen that
 * shows them is `CardsView.tsx`.
 */
import { CARD_GROUPS, type T } from './content.ts';
import { DECK_TRIALS, LESHY_TRIALS, type Player } from './game.ts';

/**
 * Some of the cards of a group: all of them, or only `cards`, of which `copies` go into the pile. Parts with the same
 * `split` are one stack counted out into several piles, so they never pick each other out by name.
 */
export interface Part { group: string; cards?: string[]; copies?: number; label?: T; split?: string }
export interface Pile {
  id: string;
  title: T;
  note?: T;
  /** A player's own pile: their name goes after the title. */
  player?: Player;
  parts: Part[];
}
export interface Section { id: string; title: T; piles: Pile[] }

export interface GroupData { id: string; back: string; cards: { id: string; name: T; qty: number }[] }

/** A group is in play when its expansion is. */
export function inPlay(group: string, kaycee: boolean, pelts: boolean) {
  if (group.startsWith('kaycee:')) return kaycee;
  if (group.startsWith('pelts:')) return pelts;
  return true;
}

const PRINTED_DEATH = ['death_card_1', 'death_card_2', 'death_card_3', 'death_card_4', 'death_card_5', 'death_card_6'];
const trials = (ids: string[]) => ids.map((id) => `trial_${id}`);

const TABLE: Pile[] = [
  { id: 'squirrels-0', player: 0, title: ['Squirrels', 'Ardillas'], parts: [{ group: 'base:squirrels', copies: 10, split: 'squirrels' }] },
  { id: 'squirrels-1', player: 1, title: ['Squirrels', 'Ardillas'], parts: [{ group: 'base:squirrels', copies: 10, split: 'squirrels' }] },
  { id: 'squirrels-spare', title: ['Spare Squirrels', 'Ardillas de reserva'], parts: [{ group: 'base:squirrels', copies: 5, split: 'squirrels' }] },
  {
    id: 'draw',
    title: ['Draw pile', 'Mazo de robo'],
    note: ['All shuffled together.', 'Todas barajadas juntas.'],
    parts: [
      { group: 'base:creatures' },
      { group: 'kaycee:creatures' },
      { group: 'pelts:creatures' },
      { group: 'base:death', cards: PRINTED_DEATH, copies: 2, split: 'death', label: ['2 or so of the printed death cards', 'Unas 2 de las cartas de muerte impresas'] },
    ],
  },
  { id: 'items', title: ['Items', 'Objetos'], parts: [{ group: 'base:items' }, { group: 'kaycee:items' }, { group: 'pelts:items' }] },
  { id: 'smoke', title: ['Smoke', 'Humo'], parts: [{ group: 'base:smoke' }, { group: 'kaycee:smoke' }] },
  { id: 'swaps', title: ['Swaps', 'Intercambios'], note: ['The whole pile, whatever you play with.', 'El montón entero, juguéis con lo que juguéis.'], parts: [{ group: 'base:swaps' }] },
  { id: 'upgrades', title: ['Upgrades', 'Mejoras'], note: ['The whole pile, whatever you play with.', 'El montón entero, juguéis con lo que juguéis.'], parts: [{ group: 'base:upgrades' }] },
  { id: 'pelts', title: ['Pelts', 'Pieles'], parts: [{ group: 'pelts:pelts' }] },
];

const NEAR: Pile[] = [
  { id: 'special', title: ['Leshy and the Undead Cat', 'Leshy y el Gato no muerto'], note: ['Same back as the creatures: keep them out of the draw pile.', 'Mismo dorso que las criaturas: fuera del mazo de robo.'], parts: [{ group: 'base:special' }] },
  { id: 'kaycee-special', title: ['Sexy Black Goat and Hungry Child', 'Cabra negra sexy y Niña hambrienta'], note: ['Same back as the creatures: keep them out of the draw pile.', 'Mismo dorso que las criaturas: fuera del mazo de robo.'], parts: [{ group: 'kaycee:special' }] },
  { id: 'aquasquirrels', title: ['Aquasquirrels', 'Acuardillas'], note: ['For a failed Leshy’s trial.', 'Por si se falla una prueba de Leshy.'], parts: [{ group: 'kaycee:aquasquirrels' }] },
  { id: 'totems', title: ['Totems', 'Tótems'], note: ['For Build a totem.', 'Para Construir un tótem.'], parts: [{ group: 'kaycee:heads' }, { group: 'kaycee:stones' }] },
  {
    id: 'leshy-trials',
    title: ['Leshy’s trials', 'Pruebas de Leshy'],
    parts: [{ group: 'kaycee:trials', cards: trials(LESHY_TRIALS.filter((id) => id !== 'skins')) }, { group: 'pelts:trials' }],
  },
  { id: 'deck-trials', title: ['Deck trials', 'Pruebas de mazo'], parts: [{ group: 'kaycee:trials', cards: trials(DECK_TRIALS) }] },
  { id: 'boons', title: ['Boons', 'Bendiciones'], note: ['Same back as the trials: keep them in their own stack.', 'Mismo dorso que las pruebas: en su propio montón.'], parts: [{ group: 'kaycee:boons' }] },
  { id: 'mule', title: ['Pack Mule', 'Mula de carga'], note: ['For round 2.', 'Para la ronda 2.'], parts: [{ group: 'kaycee:mule' }] },
  { id: 'limoncello', title: ['The Limoncello', 'El Limoncello'], note: ['For the third break.', 'Para el tercer descanso.'], parts: [{ group: 'kaycee:boss' }] },
  {
    id: 'death',
    title: ['Blank death cards', 'Cartas de muerte en blanco'],
    note: ['Apart: one is filled in at the end of the game.', 'Aparte: una se rellena al final de la partida.'],
    parts: [{ group: 'base:death', cards: ['blank_death_cards'], split: 'death' }],
  },
];

/** Back in the box whatever you play with. */
const LEFT_OVER: Pile[] = [
  { id: 'box:death', title: ['The other printed death cards', 'El resto de las cartas de muerte impresas'], parts: [{ group: 'base:death', cards: PRINTED_DEATH, copies: 4, split: 'death' }] },
];

const meta = (group: string) => CARD_GROUPS.find((m) => m.id === group)!;
const whole = (prefix: string, group: string): Pile => ({ id: `${prefix}:${group}`, title: meta(group).title, parts: [{ group }] });

/** Where every card goes for a game with these expansions: on the table, near the board, or back in the box. */
export function playSections(kaycee: boolean, pelts: boolean): Section[] {
  const keep = (piles: Pile[]) => piles
    .map((p) => ({ ...p, parts: p.parts.filter((part) => inPlay(part.group, kaycee, pelts)) }))
    .filter((p) => p.parts.length > 0);
  return [
    { id: 'table', title: ['On the table', 'En la mesa'], piles: keep(TABLE) },
    { id: 'near', title: ['Near the board', 'Cerca del tablero'], piles: keep(NEAR) },
    { id: 'box', title: ['Leave in the box', 'Dejad en la caja'], piles: [...LEFT_OVER, ...CARD_GROUPS.filter((m) => !inPlay(m.id, kaycee, pelts)).map((m) => whole('box', m.id))] },
  ];
}

/** Every card, put away by expansion, one stack per set. */
export function storageSections(): Section[] {
  const expansions: [string, T][] = [['base', ['Base game', 'Juego base']], ['kaycee', ['Kaycee’s Mod', 'Kaycee’s Mod']], ['pelts', ['Pelts', 'Pieles']]];
  return expansions.map(([id, title]) => ({
    id,
    title,
    piles: CARD_GROUPS.filter((m) => m.id.startsWith(`${id}:`)).map((m) => whole('store', m.id)),
  }));
}

/** The printed cards a part takes from its group. */
export function partCards(part: Part, groups: GroupData[]) {
  const g = groups.find((x) => x.id === part.group);
  if (!g) return [];
  return part.cards ? g.cards.filter((c) => part.cards!.includes(c.id)) : g.cards;
}

/** How many cards a part puts in its pile. */
export const partCopies = (part: Part, groups: GroupData[]) => part.copies ?? partCards(part, groups).reduce((n, c) => n + c.qty, 0);
export const pileCopies = (pile: Pile, groups: GroupData[]) => pile.parts.reduce((n, p) => n + partCopies(p, groups), 0);
export const sectionCopies = (s: Section, groups: GroupData[]) => s.piles.reduce((n, p) => n + pileCopies(p, groups), 0);
/** The back of a printed card, by card and set. */
export type BackOf = (card: string, group: string) => string;

/** How many cards of each back a pile holds, without the parts of a split stack (those are counted by `split`). */
export function pileBackCounts(pile: Pile, groups: GroupData[], backOf: BackOf, splits = true) {
  const counts = new Map<string, number>();
  for (const part of pile.parts) {
    if (!splits && part.split) continue;
    const cards = partCards(part, groups);
    // A part that takes only some copies takes them from cards that share one back (Squirrels, death cards).
    const shares = part.copies !== undefined ? [{ back: backOf(cards[0].id, part.group), n: part.copies }] : cards.map((c) => ({ back: backOf(c.id, part.group), n: c.qty }));
    for (const { back, n } of shares) counts.set(back, (counts.get(back) ?? 0) + n);
  }
  return counts;
}

/**
 * The cards to pick out by name: when piles of one view share a back, the pile with the most cards of it is sorted
 * by its back and every other pile's cards of that back are picked out by name. A stack split into several piles
 * (the Squirrels, the death cards) counts as one. By pile id, the backs and how many.
 */
export function pickByName(sections: Section[], groups: GroupData[], backOf: BackOf) {
  const piles = sections.flatMap((s) => s.piles);
  // Who holds what: each pile on its own, and each split stack as one.
  const holders = new Map<string, Map<string, number>>(piles.map((p) => [p.id, pileBackCounts(p, groups, backOf, false)]));
  for (const p of piles) {
    for (const part of p.parts.filter((x) => x.split)) {
      const key = `split:${part.split}`;
      const m = holders.get(key) ?? new Map<string, number>();
      for (const [back, n] of pileBackCounts({ ...p, parts: [part] }, groups, backOf)) m.set(back, (m.get(back) ?? 0) + n);
      holders.set(key, m);
    }
  }
  const top = new Map<string, { who: string; n: number }>();
  for (const [who, m] of holders) for (const [back, n] of m) if (n > (top.get(back)?.n ?? 0)) top.set(back, { who, n });
  const out = new Map<string, { back: string; copies: number }[]>();
  for (const p of piles) {
    const counts = new Map<string, number>();
    for (const part of p.parts) {
      const who = part.split ? `split:${part.split}` : p.id;
      for (const [back, n] of pileBackCounts({ ...p, parts: [part] }, groups, backOf)) {
        if (top.get(back)!.who !== who) counts.set(back, (counts.get(back) ?? 0) + n);
      }
    }
    if (counts.size) out.set(p.id, [...counts].map(([back, copies]) => ({ back, copies })));
  }
  return out;
}
