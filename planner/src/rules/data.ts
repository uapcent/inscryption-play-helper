/**
 * Rules data, condensed from CrypticCrafter's Inscryption rulebook (v250614).
 * Sigils are keyed by their game texture (public/gen/sigils), so a card's generator spec
 * tells which ones it has. Sigils the rulebook doesn't cover (mostly Kaycee's Mod) are
 * described from the video game and marked `fromGame`.
 */

export interface SigilRule {
  name: string;
  text: string;
  /** When it takes effect. */
  when: string;
  /** Where the extra cards it needs are kept. */
  pile?: string;
  /** Not in CrypticCrafter's rulebook: described from the video game. */
  fromGame?: boolean;
}

/** By sigil texture key ("ability_flying"). */
export const SIGILS: Record<string, SigilRule> = {
  ability_sharp: { name: 'Sharp Quills', text: 'Whenever this card is struck, the striking card takes 1 damage.', when: 'When struck' },
  ability_flying: { name: 'Airborne', text: 'Ignores the card opposite and strikes the adversary directly.', when: 'On attack' },
  ability_reach: { name: 'Mighty Leap', text: 'Blocks opposing Airborne cards: they strike this card instead of the player.', when: 'Always active' },
  ability_evolve_1: { name: 'Fledgling', text: 'After surviving one turn, this card grows into its stronger form.', when: 'At the start of your next turn', pile: 'Stronger forms are in the Upgrades pile.' },
  ability_drawcopyondeath: { name: 'Unkillable', text: 'When this card dies, it returns to your hand.', when: 'On death' },
  ability_buffneighbours: { name: 'Leader', text: 'Cards on both sides of this one get +1 power.', when: 'Always active' },
  ability_deathtouch: { name: 'Touch of Death', text: 'Any card this one strikes dies at once.', when: 'On attack' },
  ability_whackamole: { name: 'Burrower', text: 'Moves to any empty space of yours that is being struck, to block the attack.', when: 'Always active' },
  ability_guarddog: { name: 'Guardian', text: 'When the adversary plays a card opposite one of your empty spaces, this card moves there.', when: 'Always active' },
  ability_corpseeater: { name: 'Corpse Eater', text: 'When one of your cards dies in combat, you may play this card from your hand in its space for free, even on the adversary’s turn.', when: 'Always active' },
  ability_quadruplebones: { name: 'Bone King', text: 'When this card dies, you get 4 bones instead of 1.', when: 'On death' },
  ability_drawrabbits: { name: 'Rabbit Hole', text: 'When played, a Rabbit goes into your hand.', when: 'When played', pile: 'Rabbits are in the Swaps pile.' },
  ability_debuffenemy: { name: 'Stinky', text: 'The card opposite this one has 1 less power.', when: 'Always active' },
  ability_splitstrike: { name: 'Bifurcated Strike', text: 'Strikes the two spaces diagonally opposite (left and right of the space across), not the one straight across.', when: 'On attack' },
  ability_tristrike: { name: 'Trifurcated Strike', text: 'Strikes the space across and the spaces to its left and right.', when: 'On attack' },
  ability_submerge: { name: 'Waterborne', text: 'Turned face down on the adversary’s turn: attacks on its space hit you directly.', when: 'On the adversary’s turn' },
  ability_tailonhit: { name: 'Loose Tail', text: 'The first time it would be struck, a Wriggling Tail takes its place and takes the hit, and this card moves right (or left if there’s no room).', when: 'The first time it is struck', pile: 'Wriggling Tail is in the Swaps pile.' },
  ability_sacrificial: { name: 'Many Lives', text: 'When sacrificed, it doesn’t die: it stays on the board.', when: 'When sacrificed' },
  ability_tripleblood: { name: 'Worthy Sacrifice', text: 'Counts as 3 blood when sacrificed. Blood left over is lost.', when: 'When sacrificed' },
  ability_drawcopy: { name: 'Fecundity', text: 'When played, a copy of this card without this sigil goes into your hand.', when: 'When played', pile: 'The copy is in the Swaps pile.' },
  ability_strafe: { name: 'Sprinter', text: 'After your turn, moves one space to your right; when it can’t, it turns around and keeps going the other way.', when: 'After attacking' },
  ability_strafepush: { name: 'Hefty', text: 'Moves like Sprinter, pushing the cards in its way along with it.', when: 'After attacking' },
  ability_drawant: { name: 'Ant Spawner', text: 'When played, an Ant goes into your hand.', when: 'When played', pile: 'Ants are in the Swaps pile.' },
  ability_beesonhit: { name: 'Bees Within', text: 'Whenever this card is struck, a Bee goes into your hand.', when: 'When struck', pile: 'Bees are in the Swaps pile.' },
  ability_randomconsumable: { name: 'Trinket Bearer', text: 'When played, you draw an item.', when: 'When played', pile: 'From the Items pile.' },
  ability_randomability: { name: 'Amorphous', text: 'Turn over cards from the shared draw pile until one has a single sigil: this card gains that sigil.', when: 'When played' },
  ability_tutor: { name: 'Hoarder', text: 'When played, choose any card from your deck and add it to your hand. Show it to your adversary, then shuffle your deck.', when: 'When played' },
  ability_createdams: { name: 'Dam Builder', text: 'When played, Dams fill the empty spaces on both sides of it.', when: 'When played', pile: 'Dams are in the Swaps pile.' },
  ability_createbells: { name: 'Bellist', text: 'When played, Chimes fill the empty spaces on both sides of it. When a Chime is struck, The Daus strikes back at the attacker.', when: 'When played', pile: 'Chimes are in the Swaps pile.' },
  ability_icecube: { name: 'Frozen Away', text: 'When this card dies, an Opossum takes its place.', when: 'On death', pile: 'The Opossum is in the Swaps pile.' },

  // Not in the rulebook (Kaycee's Mod and other game sigils used by generated cards).
  ability_bonedigger: { name: 'Bone Digger', text: 'At the end of your turn, you get 1 bone.', when: 'At the end of your turn', fromGame: true },
  ability_brittle: { name: 'Brittle', text: 'After attacking, this card dies.', when: 'After attacking', fromGame: true },
  ability_deathshield: { name: 'Armored', text: 'The first time this card would take damage, the damage is blocked.', when: 'The first time it is struck', fromGame: true },
  ability_doublestrike: { name: 'Double Strike', text: 'Strikes the space across twice.', when: 'On attack', fromGame: true },
  ability_gainattackonkill: { name: 'Blood Lust', text: 'Each time this card kills a card it strikes, it gains 1 power.', when: 'On attack', fromGame: true },
  ability_morsel: { name: 'Morsel', text: 'When sacrificed, the card it was sacrificed for gains its power and health.', when: 'When sacrificed', fromGame: true },
  ability_opponentbones: { name: 'Scavenger', text: 'While this card is on the board, you also get bones when the adversary’s cards die.', when: 'Always active', fromGame: true },
  ability_preventattack: { name: 'Repulsive', text: 'Cards don’t attack this card.', when: 'Always active', fromGame: true },
  ability_strafeswap: { name: 'Rampager', text: 'After your turn, moves one space along, swapping places with any card in the way; turns around at the edge.', when: 'After attacking', fromGame: true },
  ability_createegg: { name: 'Brood Parasite', text: 'When played, an egg is placed in the space across from it, if empty.', when: 'When played', fromGame: true },
  ability_submergesquid: { name: 'Waterborne (Kraken)', text: 'Like Waterborne; when it comes back up, it turns into a random tentacle card.', when: 'On the adversary’s turn', fromGame: true },
};

/** Sigils printed in place of the attack number, by stat icon key ("ants"). */
export const STAT_SIGILS: Record<string, SigilRule> = {
  ants: { name: 'Ant Damage', text: 'Power equals the number of your Ants in play.', when: 'Always active' },
  bell: { name: 'Ringer', text: 'Power depends on how close it is to the bell: 4 in the closest space, down to 1 in the farthest.', when: 'Always active' },
  cardsinhand: { name: 'Handy', text: 'Power equals the number of cards in your hand.', when: 'Always active' },
  sacrifices: { name: 'Sacrifices', text: 'Power equals the number of cards you’ve sacrificed this game.', when: 'Always active', fromGame: true },
  bones: { name: 'Bones', text: 'Power equals the number of bones you have.', when: 'Always active', fromGame: true },
};

/** Rulebook sigils that no texture or stat icon stands for. */
export const OTHER_SIGILS: SigilRule[] = [
  { name: 'Reborn', text: 'Like Unkillable, but each time it returns it gains +1 power and +1 health. Resets every full game.', when: 'On death' },
  { name: 'Bone Shedder', text: 'Moves like Sprinter and leaves a Vertebrae in the space it leaves.', when: 'After attacking', pile: 'Vertebrae are in the Swaps pile.' },
  { name: 'Awoken', text: 'When sacrificed, the card swaps to its other version.', when: 'When sacrificed' },
  { name: 'Rorrim', text: 'Power equals the power of the card across from it, or 0 if there is none.', when: 'Always active' },
];

/** "Sigil: X" totem cards in the deck, by the name after "Sigil: ". */
export const SIGIL_CARD_KEYS: Record<string, string> = {
  'Airborne': 'ability_flying', 'Ant': 'ability_drawant', 'Bifurcated Strike': 'ability_splitstrike', 'Bone Digger': 'ability_bonedigger',
  'Bone King': 'ability_quadruplebones', 'Deathtouch': 'ability_deathtouch', 'Guardian': 'ability_guarddog', 'Hefty': 'ability_strafepush',
  'Item Bearer': 'ability_randomconsumable', 'Leader': 'ability_buffneighbours', 'Many Lives': 'ability_sacrificial', 'Mighty Leap': 'ability_reach',
  'Sharp Quills': 'ability_sharp', 'Sprinter': 'ability_strafe', 'Stinky': 'ability_debuffenemy', 'Trifurcated Strike': 'ability_tristrike',
  'Unkillable': 'ability_drawcopyondeath', 'Waterborne': 'ability_submerge', 'Worthy Sacrifice': 'ability_tripleblood',
};

/** Card-specific rules from the rulebook, by card id. A `sigils` list replaces what the card's art says. */
export const CARD_RULES: Record<string, { text: string[]; sigils?: SigilRule[] }> = {
  long_elk: {
    text: ['Leaves a Vertebrae in the space it moves out of.'],
    sigils: [SIGILS.ability_deathtouch, OTHER_SIGILS[1]],
  },
  the_daus: {
    text: ['When played, Chimes go in both spaces next to it unless taken.', 'When a Chime is damaged, The Daus deals 2 damage to the attacker, wherever it is.', 'Chimes can’t be sacrificed.'],
  },
  cat: { text: ['Optional: after being sacrificed 9 times it becomes the Undead Cat. Keep count with a bone behind the card.'] },
  amalgam: { text: ['Tribes don’t matter in the base game, so it has no extra effect. With Kaycee’s Mod it counts as any tribe you choose.'] },
  ouroboros: {
    text: ['Not used by default: too much to keep track of. If you use it, sleeve it and write the upgrades on.'],
    sigils: [OTHER_SIGILS[0]],
  },
  child_13: { text: ['Not used by default. Each sacrifice switches it between its sleeping and flying versions; after 13 in a row it becomes the Hungry Child.'] },
  child_13_awake: { text: ['Not used by default. Each sacrifice switches it between its sleeping and flying versions; after 13 in a row it becomes the Hungry Child.'] },
  mothman: { text: ['Not used by default (too hard to counter). Can’t be picked up directly: it grows from the Strange Larva.'] },
  strange_larva: { text: ['Grows: Strange Larva → Strange Pupa → Mothman. Not used by default.'] },
  great_white: { text: ['Not used by default: too hard to counter.'] },
  grizzly: { text: ['Not used by default: too hard to counter.'] },
  greater_smoke: { text: ['The player who loses a life gets this card from the Smoke pile.'] },
  leshy: { text: ['Printed for looks; not used in play.'] },
  smoke: { text: ['Printed for looks; not used in play.'] },
  sexy_black_goat: { text: ['Printed for looks; not used in play.'] },
};

export interface ItemRule { name: string; text: string; icon?: string }

/** Items by card id; `icon` is a rulebook item icon from the game (public/gen/items). */
export const ITEMS: Record<string, ItemRule> = {
  pliers: { name: 'Pliers', text: 'Pull out a tooth: you gain 1 point on the scale.', icon: 'rulebookitemicon_pliers' },
  scissors: { name: 'Scissors', text: 'Cut up one of your adversary’s cards on the board: it dies.', icon: 'rulebookitemicon_scissors' },
  hour_glass: { name: 'Hourglass', text: 'Your adversary skips their next turn.', icon: 'rulebookitemicon_hourglass' },
  harpie_s_fan: { name: 'Harpie’s Birdleg Fan', text: 'This turn, all your cards attack as if they had Airborne.', icon: 'rulebookitemicon_birdlegfan' },
  fish_hook: { name: 'Fish Hook', text: 'Take one of your adversary’s cards as your own. You need an empty space to put it in.', icon: 'rulebookitemicon_fishhook' },
  magpie_s_lens: { name: 'Magpie’s Lens', text: 'Use Hoarder once: pick any card from your deck into your hand.', icon: 'rulebookitemicon_magnifyingglass' },
  squirrel_bottle: { name: 'Squirrel in a Bottle', text: 'Add a Squirrel to your hand. The item goes back under the item pile.', icon: 'rulebookitemicon_squirrelbottle' },
  black_goat_bottle: { name: 'Black Goat in a Bottle', text: 'Add a Black Goat (Swaps pile) to your hand. The item goes back under the item pile.', icon: 'rulebookitemicon_goatbottle' },
  frozen_opossum: { name: 'Frozen Away', text: 'Played on the board. When it dies, an Opossum (Swaps pile) takes its place.', icon: 'rulebookitemicon_frozenopossumbottle' },
  hoggy_bank: { name: 'Hoggy Bank', text: 'Gain 4 bones at once. The item goes back under the item pile.', icon: 'rulebookitemicon_piggybank' },
  caged_wolf: { name: 'Caged Wolf', text: 'Played on the board (it has a cost). When it dies, a Wolf (Upgrades pile) takes its place.' },
};

/** Item icons for items the rulebook doesn't describe, shown on the Rules page. */
export const OTHER_ITEM_ICONS: Record<string, string> = {
  wiseclock: 'rulebookitemicon_pocketwatch',
  special_dagger: 'rulebookitemicon_specialdagger',
  skinning_knife: 'rulebookitemicon_trapperknife',
  magickal_bleach: 'rulebookitemicon_bleachpot',
};

export const DEFINITIONS: [string, string][] = [
  ['Strike', 'What the attacking card does.'],
  ['Struck', 'What happens to the card being attacked.'],
  ['Damage', 'The result of a strike that lands.'],
  ['Power', 'The number used to work out the damage of a strike (bottom left).'],
  ['Adjacent', 'The spaces to the left and right of a card.'],
  ['Adversary', 'The other player.'],
  ['Opposing', 'The space straight across, on the adversary’s side.'],
  ['Perish', 'When a card dies or is killed.'],
  ['Sacrifice', 'Killing one of your own cards to get blood.'],
  ['Empty space', 'A space with no card of any kind in it.'],
];
