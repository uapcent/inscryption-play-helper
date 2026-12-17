/**
 * The piles the printed cards are sorted into: for play, by where each pile goes on the table for the expansions
 * in play, and for storage, by expansion. Plain data and pure functions (`tests/piles.test.ts`): the screen that
 * shows them is `CardsView.tsx`.
 */
import { CARD_GROUPS, type T } from './content.ts';
import { DECK_TRIALS, LESHY_TRIALS, type Player } from './game.ts';

/** Some of the cards of a group: all of them, or only `cards`, of which `copies` go into the pile. */
export interface Part { group: string; cards?: string[]; copies?: number; label?: T }
export interface Pile {
  id: string;
  title: T;
  note?: T;
  /** A player's own pile: their name goes after the title. */
  player?: Player;
  /** It shares a back with cards that go elsewhere, so it is picked out by name. */
  byName?: boolean;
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
  { id: 'squirrels-0', player: 0, title: ['Squirrels', 'Ardillas'], parts: [{ group: 'base:squirrels', copies: 10 }] },
  { id: 'squirrels-1', player: 1, title: ['Squirrels', 'Ardillas'], parts: [{ group: 'base:squirrels', copies: 10 }] },
  { id: 'squirrels-spare', title: ['Spare Squirrels', 'Ardillas de reserva'], parts: [{ group: 'base:squirrels', copies: 5 }] },
  {
    id: 'draw',
    title: ['Draw pile', 'Mazo de robo'],
    note: ['All shuffled together.', 'Todas barajadas juntas.'],
    parts: [
      { group: 'base:creatures' },
      { group: 'kaycee:creatures' },
      { group: 'pelts:creatures' },
      { group: 'base:death', cards: PRINTED_DEATH, copies: 2, label: ['2 or so of the printed death cards', 'Unas 2 de las cartas de muerte impresas'] },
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
    parts: [{ group: 'base:death', cards: ['blank_death_cards'] }],
  },
];

/** Back in the box whatever you play with. */
const LEFT_OVER: Pile[] = [
  { id: 'box:death', title: ['The other printed death cards', 'El resto de las cartas de muerte impresas'], parts: [{ group: 'base:death', cards: PRINTED_DEATH, copies: 4 }] },
];

const meta = (group: string) => CARD_GROUPS.find((m) => m.id === group)!;
const whole = (prefix: string, group: string): Pile => ({ id: `${prefix}:${group}`, title: meta(group).title, byName: meta(group).sharedBack, parts: [{ group }] });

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
/** The backs on a pile, each once. */
export const pileBacks = (pile: Pile, groups: GroupData[]) => [...new Set(pile.parts.map((p) => groups.find((g) => g.id === p.group)?.back).filter((b): b is string => !!b))];
