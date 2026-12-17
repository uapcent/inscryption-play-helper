import { useMemo, useState, type ReactNode } from 'react';
import { FileText } from 'lucide-react';
import { CARDS, resolveCard } from '../data';
import { useStore } from '../store';
import { CardFace } from '../components/CardFace';
import { PageHeader } from '../layout/PageHeader';
import { DEFINITIONS, ITEMS, OTHER_SIGILS, SIGILS, STAT_SIGILS, type SigilRule } from '../rules/data';
import { Linked } from '../rules/Linked';
import { RulesBoard } from '../rules/RulesBoard';

const PDF = `${import.meta.env.BASE_URL}rules/crypticcrafter-rulebook-v250614.pdf`;
const gen = (path: string) => `${import.meta.env.BASE_URL}gen/${path}.png`;

const SECTIONS: { id: string; title: string }[] = [
  { id: 'about', title: 'The game' },
  { id: 'box', title: 'What’s in the box' },
  { id: 'setup', title: 'Setup' },
  { id: 'types', title: 'Types of cards' },
  { id: 'draft', title: 'Dealing the cards' },
  { id: 'turn', title: 'Gameplay' },
  { id: 'costs', title: 'Card costs' },
  { id: 'scale', title: 'The scale' },
  { id: 'health', title: 'Health and power' },
  { id: 'further', title: 'Further rules' },
  { id: 'death', title: 'Player death' },
  { id: 'deathcards', title: 'Death cards' },
  { id: 'items', title: 'Items' },
  { id: 'piles', title: 'Upgrades and swaps' },
  { id: 'details', title: 'Card details' },
  { id: 'unused', title: 'Extra and unused cards' },
  { id: 'sigils', title: 'Sigils' },
  { id: 'words', title: 'Words used' },
];

/** A rules section. Its text gets hover hints, unless `plain` (lists that link each entry themselves). */
function Section({ id, title, plain, children }: { id: string; title: string; plain?: boolean; children: ReactNode }) {
  return (
    <section id={`rules-${id}`} className="rules-section">
      <h2>{title}</h2>
      {plain ? children : <Linked>{children}</Linked>}
    </section>
  );
}

/** A card from the deck as an example, in the art style being printed. */
function ExampleCard({ id, label }: { id: string; label: string }) {
  const { state } = useStore();
  const card = CARDS.find((c) => c.id === id);
  if (!card) return null;
  const r = resolveCard(card, state);
  return (
    <figure className="rules-example">
      <div><CardFace card={card} imageRef={r.front} side="front" titleEn={r.titleEn} /></div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

interface GlossaryEntry extends SigilRule { icon?: string }

export function RulesView() {
  const [q, setQ] = useState('');
  const glossary = useMemo<GlossaryEntry[]>(() => [
    ...Object.entries(SIGILS).map(([k, s]) => ({ ...s, icon: `sigils/${k}` })),
    ...Object.entries(STAT_SIGILS).map(([k, s]) => ({ ...s, icon: `stats/${k}_stat_icon` })),
    ...OTHER_SIGILS,
  ].sort((a, b) => Number(!!a.fromGame) - Number(!!b.fromGame) || a.name.localeCompare(b.name)), []);
  const shown = glossary.filter((s) => !q || `${s.name} ${s.text}`.toLowerCase().includes(q.toLowerCase()));
  const jump = (id: string) => document.getElementById(`rules-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const link = (id: string, text: string) => <button type="button" className="link" onClick={() => jump(id)}>{text}</button>;

  return (
    <div className="page rules">
      <PageHeader
        title="Rules"
        subtitle="CrypticCrafter's rules for the board game. Hover a dotted word for its meaning, a card or a sigil."
      >
        <a className="btn button-link" href={PDF} target="_blank" rel="noreferrer"><FileText size={16} /> Full rulebook (PDF)</a>
      </PageHeader>

      <nav className="rules-toc" aria-label="Sections">
        {SECTIONS.map((s) => <button key={s.id} type="button" onClick={() => jump(s.id)}>{s.title}</button>)}
      </nav>

      <div className="page-body rules-body">
        <Section id="about" title="The game">
          <p>Inscryption is a two-player game where you battle your adversary using creature cards.</p>
          <p>These creatures have different strengths and weaknesses, symbolised by <b>Sigils</b>.</p>
          <p>At the start of the game, you’ll choose which creatures you want on your side. But don’t get too attached... They may need to be <b>Sacrificed</b>.</p>
          <p>Both players have 2 lives (signified by candles). When a player loses all their lives, the game ends.</p>
          <p>But even in death, players are reborn into a powerful <b>Death Card</b>, which can be played in all future games.</p>
          <p className="muted">A game is 2 or 3 rounds, about 40–60 minutes. CrypticCrafter has video tutorials at <a href="https://www.crypticcrafter.com/videos" target="_blank" rel="noreferrer">crypticcrafter.com/videos</a>.</p>
        </Section>

        <Section id="box" title="What’s in the box">
          <div className="rules-columns">
            <ul>
              <li>Printed play mat, 80 × 30 cm</li>
              <li>Card box with 209 cards:
                <ul>
                  <li>90 normal creatures and 16 rare cards</li>
                  <li>20 Squirrels and 2 Smoke cards</li>
                  <li>7 upgrade, 26 swap and 17 item cards</li>
                  <li>26 bonus cards and 5 blank death cards</li>
                </ul>
              </li>
              <li>50 card sleeves and a death card pen</li>
            </ul>
            <ul>
              <li>Wooden scale with a magnetic golden tooth</li>
              <li>4 LED candles</li>
              <li>50 bone tokens and 50 heart tokens, each in a tin</li>
              <li>Brass bell and a skull coin</li>
              <li>Rulebook and 2 sigil reference guides</li>
              <li>Wooden storage box</li>
            </ul>
          </div>
        </Section>

        <Section id="setup" title="Setup">
          <RulesBoard />
          <ul>
            <li>Deal each player <b>10 Squirrel cards</b> in their squirrel space.</li>
            <li>Place the Item cards, Swap cards, Upgrade cards and Smoke cards in their shared spots on the right side of the board. <i>Note: the back design of the cards is different for each card category.</i></li>
            <li>The remaining cards can be placed in the shared draw pile. <i>Note: some bonus and unused cards have been printed, see {link('unused', 'Extra and unused cards')}.</i></li>
            <li>Place the Scale to the left side, and place the magnetic tooth on the zero space.</li>
            <li>Place the Bell near the scale, or where both players can comfortably reach.</li>
            <li>Place two candles at either end of the scale to show each player’s lives. Remember to turn them on.</li>
            <li>Put the bone and heart tokens to the right of the board, or anywhere both players can reach them.</li>
            <li>Give each player a sigil reference guide.</li>
          </ul>
        </Section>

        <Section id="types" title="Types of cards">
          <p>There are three types of cards:</p>
          <ol>
            <li><b>Normal Creature cards</b>: These take up the majority of the cards, and have various abilities, denoted with Sigils.</li>
            <li><b>Rare Cards</b>: Less common cards with stronger or more powerful abilities. Shown with a golden background and ornate border.</li>
            <li><b>Other Cards</b>: Other cards have a grey background and a symbol in the bottom-left corner. They cannot be sacrificed as they are not 'alive'. These cards are often picked up as an item or are the result of a creature card's sigil effects.</li>
          </ol>
          <div className="rules-examples">
            <ExampleCard id="stoat" label="Creature card" />
            <ExampleCard id="mantis_god" label="Rare card" />
            <ExampleCard id="boulder" label="Other card" />
          </div>
        </Section>

        <Section id="draft" title="Dealing the cards">
          <p>Each player builds a deck of <b>20 creature cards</b>, made up of a selection of creature cards. Choosing the cards is done out in the open, so both players know what their adversary has.</p>
          <p><i>If the rare cards aren’t shuffled into the draw pile yet, add them and shuffle well.</i></p>
          <ol>
            <li>From the communal draw pile, 3 cards are laid face up.</li>
            <li><b>Player A</b> chooses one card. <b>Player B</b> then chooses one card. The remaining card is put to the side.</li>
            <li>Repeat until both have 10 cards. Then the order of picks is switched, and <b>Player B</b> picks first until both have 20.</li>
            <li>Each player shuffles their 20 cards and places them on their personal draw pile. All remaining cards go back to the communal draw pile and aren’t used this game.</li>
          </ol>
          <p>In the rare case a player runs out of creature cards, play goes on: that player simply gets no more.</p>
          <p className="callout"><b>Tip for new players:</b> don’t worry too much about your choices the first time; you’ll learn as you play. A mix of costs works well, e.g. some one-blood cards, some two-blood cards and several bone cards.</p>
        </Section>

        <Section id="turn" title="Gameplay">
          <p>The board is a 4 × 2 grid of paw spaces. Each player owns the 4 spaces on their side. Flip the coin to decide who goes first. On your turn:</p>
          <ol className="rules-steps">
            <li>
              <b>Draw.</b>
              <ul>
                <li>On each player’s first turn, draw 3 creature cards and 1 Squirrel.</li>
                <li>On every other turn you must draw either a creature card from your draw pile, or a Squirrel.</li>
              </ul>
            </li>
            <li>
              <b>Play cards.</b>
              <ul>
                <li>Play as many or as few cards as you like into your spaces, as long as you can pay their cost.</li>
                <li>Only one card per space at a time.</li>
                <li>Don’t forget to collect your bones (see {link('costs', 'Card costs')}).</li>
              </ul>
            </li>
            <li><b>Ring the bell</b> to show your turn is over.</li>
            <li>
              <b>Attack.</b>
              <ul>
                <li>Following the arrow on the board, your cards attack one by one, each dealing damage to the card directly opposite and removing its heart tokens.</li>
                <li>If there is no card opposite, the damage goes straight to your adversary and is measured on the scale.</li>
                <li>Remember your cards’ sigils and what they do.</li>
              </ul>
            </li>
            <li>
              <b>End of turn.</b>
              <ul>
                <li>Your adversary begins their turn.</li>
                <li>Each time the scale lands on 4 against a player, that player gets an item card (see {link('items', 'Items')}).</li>
                <li>When the scale reaches 5 against a player, that player dies and one of their candles goes out (see {link('death', 'Player death')}).</li>
              </ul>
            </li>
          </ol>
          <p className="callout">On each player’s first turn, including the first turn after anyone loses a life, <b>at most 3 damage</b> counts on the scale, however much is dealt. Nobody gets killed before they can defend themselves.</p>
          <p className="muted">Attacks and damage may be changed by a card’s sigils.</p>
        </Section>

        <Section id="costs" title="Card costs">
          <p>Every card has a cost, shown in its top right corner: blood, bones, or simply room on the board.</p>
          <div className="rules-costs">
            <div>
              <img src={gen('costs/cost_1blood')} alt="" className="pixelated" />
              <div>
                <b>Blood</b>
                <ul>
                  <li>To play the card, sacrifice as many of your own creature cards as it shows blood drops.</li>
                  <li>A card can only be sacrificed if it’s already on your side of the board. It dies and goes to your dead pile; Squirrels go back to their pile instead.</li>
                  <li>Each sacrifice gives exactly 1 blood, whatever that card cost (unless a sigil changes it).</li>
                  <li>Blood has to be spent at once on a single card: it can’t be saved or split between cards.</li>
                  <li>Every card you sacrifice must already be on the board before the sacrificing begins.</li>
                </ul>
              </div>
            </div>
            <div>
              <img src={gen('costs/cost_1bone')} alt="" className="pixelated" />
              <div>
                <b>Bones</b>
                <ul>
                  <li>Whenever one of your creatures dies, you get a bone token, kept next to the board on your side.</li>
                  <li>Sacrificed creatures give a bone too (sigils can change this).</li>
                  <li>To play a bone card, remove that many bones from your pile.</li>
                </ul>
              </div>
            </div>
            <div>
              <span className="rules-free">0</span>
              <div><b>No cost</b><ul><li>The card is free to play, like Squirrels.</li></ul></div>
            </div>
          </div>
        </Section>

        <Section id="scale" title="The scale">
          <p>Damage to players is tracked on the scale, which starts at zero. When you deal damage to your adversary, move the tooth towards them by that much; it goes back and forth as both players hit each other.</p>
          <p>If the tooth reaches the end of the scale, 5 damage, that player loses a life (see {link('death', 'Player death')}).</p>
        </Section>

        <Section id="health" title="Health and power">
          <p>A card’s <b>health</b> is the number in its bottom right corner. When you play it, put that many wooden heart tokens behind it.</p>
          <p>At the end of your turn your cards attack the card directly opposite. The damage they deal is the number in the bottom left corner, called <b>power</b>.</p>
          <ul>
            <li>Take the damage away from the opposing card’s health: remove that many heart tokens and put them back in the tin.</li>
            <li>When a card’s health reaches 0 it perishes, goes to the dead pile, and its owner gets a bone.</li>
            <li>If there is no opposing card, the damage goes to the other player on the scale.</li>
          </ul>
          <p className="muted">Health, power and dying may all be changed by sigils.</p>
        </Section>

        <Section id="further" title="Further rules">
          <h3>Squirrels</h3>
          <p>Sacrificed Squirrels go back to their pile, so in practice they never run out.</p>
          <p className="callout"><b>Optional, for advanced play:</b> limit each player to 10 Squirrels per round. Out of Squirrels, out of luck. Both players get all 10 back whenever a player dies.</p>
          <h3>Over damage</h3>
          <p>If a card deals more damage than the opposing card has health left, the extra damage is lost. A card only damages your adversary directly when there is no card opposite it.</p>
          <p className="callout"><b>Optional overdamage rule, for advanced play:</b> every point counts. Damage hits the opposing card first, and whatever is left over hits the player. This is much harder and not recommended for normal games.</p>
        </Section>

        <Section id="death" title="Player death">
          <p>Each player has two lives, shown by two lit candles. A player whose damage reaches 5 loses a life: put out one of their candles. A player who loses both candles loses the game.</p>
          <p>When either player dies, this happens for <b>both</b> players:</p>
          <ul>
            <li>Keep the cards in your hand and all your bones for the next round.</li>
            <li>Cards on the board go to the dead pile. They don’t die, so no bones are given, and cards with the Unkillable sigil are removed from play.</li>
            <li>Draw 3 more cards from your deck and 1 Squirrel.</li>
          </ul>
          <p>Then:</p>
          <ul>
            <li>The player who died takes the special card <b>The Greater Smoke</b> from the Smoke pile.</li>
            <li>The scale goes back to 0.</li>
            <li>The next round begins, and the player who died goes first.</li>
          </ul>
        </Section>

        <Section id="deathcards" title="Death cards">
          <p>After a game ends, the losing player can make a Death Card. Death cards work like normal cards and are shuffled into the deck for future games. Either player can use one.</p>
          <p>The box has 5 blank death cards. Add more or fewer to the draw pile to change how likely it is to pick one up; two is a good start.</p>
          <h3>Making a death card</h3>
          <p>Put a blank card in a sleeve and write on the sleeve with the death card pen or any permanent marker.</p>
          <ol>
            <li>Shuffle the player’s dead pile from the game and reveal 3 cards. If the dead pile has fewer than 9 cards, shuffle in the player’s hand too.</li>
            <li>Pick the <b>cost</b> of one of them and write it on the death card. Discard the other two.</li>
            <li>Reveal 3 more and pick one card’s <b>power and health</b>.</li>
            <li>Do the same again for the <b>sigils</b>.</li>
            <li>Draw a portrait and give your creation a name.</li>
          </ol>
          <p className="muted">If the Fledgling sigil is chosen, the card gets +1 power and +2 health instead. The Death cards page in the Workshop builds these in pixel art.</p>
          <h3>Using death cards</h3>
          <ul>
            <li>Take the sleeves off and put them aside; shuffle the blank cards into the draw pile.</li>
            <li>When a player picks up a blank card, put a sleeve on it and use it as normal. With several death cards in play, shuffle the sleeves before picking one.</li>
            <li>Show your adversary which death card you got.</li>
            <li>Play with the death cards from this session only, or with every death card ever made.</li>
          </ul>
        </Section>

        <Section id="items" title="Items" plain>
          <Linked>
            <p>Playing with items is optional but recommended: they help a player claw back from near death, add twists, and make the game last longer.</p>
            <h3>Item basics</h3>
            <ul>
              <li>Items can be used at any point during your turn, and only once.</li>
              <li>Items without health don’t go on the board; items with health must be placed on it.</li>
              <li>Items are usually free to play; the Caged Wolf is the exception.</li>
              <li>Items cannot be sacrificed.</li>
            </ul>
            <h3>Using items</h3>
            <ul>
              <li>Shuffle the item pile well.</li>
              <li>Each time a player is exactly 4 damage behind, they draw an item card.</li>
              <li>Used items go back to the bottom of the item pile.</li>
              <li>A player can hold several items.</li>
            </ul>
          </Linked>
          <ul className="rules-items">
            {Object.entries(ITEMS).map(([id, it]) => (
              <li key={id}>
                {it.icon ? <img src={gen(`items/${it.icon}`)} alt="" className="pixelated" /> : <span className="rules-item-noicon" />}
                <div><b>{it.name}</b><span><Linked>{it.text}</Linked></span></div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="piles" title="Upgrades and swaps">
          <h3>Upgrades pile</h3>
          <p>Upgrade cards are in the shared spaces at the edge of the mat. When a sigil calls for a new card, search the pile for it by hand.</p>
          <p>A Fledgling card has a stronger version of itself, marked with a symbol on the back. When it grows up, its health is replaced as if it were a brand new card.</p>
          <ul className="rules-chain">
            <li>Raven Egg → Raven</li>
            <li>Wolf Cub → Wolf</li>
            <li>Elk Fawn → Elk</li>
            <li>Strange Larva → Strange Pupa → Mothman</li>
            <li>Caged Wolf → Wolf</li>
          </ul>
          <h3>Swaps pile</h3>
          <p>Some sigils need extra cards, which are kept in the swaps pile. The sigils that need them are Fecundity, Loose Tail, Ant Spawner, Rabbit Hole, Bees Within, Trinket Bearer, Bellist, Dam Builder and the Frozen Away item.</p>
          <p className="muted">For example, Loose Tail gives you a Wriggling Tail card, and Dam Builder gives you up to two Dam cards.</p>
        </Section>

        <Section id="details" title="Card details">
          <p>More about cards whose effect isn’t obvious.</p>
          <dl className="rules-details">
            <dt>Long Elk</dt>
            <dd>Leaves a Vertebrae card in the space it moves out of, every time it moves.</dd>
            <dt>The Daus</dt>
            <dd>When played, a Chime card goes in each space next to it, unless taken. If a Chime is damaged, The Daus deals 2 damage to the attacking card, wherever it is. Chimes can’t be sacrificed.</dd>
            <dt>Cat <small>(optional rule)</small></dt>
            <dd>After being sacrificed 9 times it turns into the Undead Cat. Unlikely in a normal game; keep count with a bone behind the card.</dd>
            <dt>Amalgam</dt>
            <dd>Included, but the base board game has no tribe mechanic, so it has no extra effect. With the Kaycee’s Mod expansion it is a wild card: choose any tribe.</dd>
          </dl>
        </Section>

        <Section id="unused" title="Extra and unused cards">
          <p>Almost every Act 1 card from the video game was printed for completeness, but some didn’t play well in a balanced two-player game. They’re printed but not used. Feel free to try them anyway.</p>
          <h3>Too hard to counter</h3>
          <p>Great White, Grizzly, and Mothman in all three stages.</p>
          <p className="muted">Mothman can’t be picked up directly: you must start with the Strange Larva (Strange Larva → Strange Pupa → Mothman).</p>
          <h3>Too complicated</h3>
          <dl className="rules-details">
            <dt>Ouroboros</dt>
            <dd>Each time it dies it returns to your hand with +1 power and +1 health. Hard to keep track of and quickly unfair. If you want to use it, sleeve it and write the upgrades on.</dd>
            <dt>Child 13</dt>
            <dd>Each time it is sacrificed it switches between its sleeping and flying versions; sacrificed 13 times in a row (very unlikely) it becomes the Hungry Child. Too much to track at once.</dd>
          </dl>
          <h3>Printed for looks</h3>
          <p>Leshy, the standard Smoke cards and the Sexy Black Goat.</p>
        </Section>

        <Section id="sigils" title="Sigils" plain>
          <p>The symbol in the middle of a card’s bottom section, which changes how the card behaves. Not every card has one, and some have several. Open a card on the Cards page to see its sigils explained.</p>
          <input type="search" className="search" placeholder="Search sigils" value={q} onChange={(e) => setQ(e.target.value)} />
          <ul className="rules-sigils">
            {shown.map((s) => (
              <li key={s.name} className={s.fromGame ? 'from-game' : ''}>
                {s.icon ? <img src={gen(s.icon)} alt="" className="pixelated" /> : <span className="sigil-noicon">✦</span>}
                <div>
                  <b>{s.name}</b>
                  <span><Linked>{s.text}</Linked></span>
                  <em>{s.when}{s.pile ? ` · ${s.pile}` : ''}</em>
                  {s.fromGame && <small>Not in the rulebook: works like in the video game.</small>}
                </div>
              </li>
            ))}
          </ul>
          {!shown.length && <p className="muted">No sigil matches.</p>}
        </Section>

        <Section id="words" title="Words used" plain>
          <dl className="rules-words">
            {DEFINITIONS.map(([w, d]) => <div key={w}><dt>{w}</dt><dd>{d}</dd></div>)}
          </dl>
        </Section>
      </div>
    </div>
  );
}
