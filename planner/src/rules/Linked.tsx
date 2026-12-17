import { cloneElement, isValidElement, useState, type ReactElement, type ReactNode } from 'react';
import { CARDS, resolveCard } from '../data';
import { useStore } from '../store';
import { CardFace } from '../components/CardFace';
import { DEFINITIONS, OTHER_SIGILS, SIGILS, STAT_SIGILS, type SigilRule } from './data';

/** Card names the rules mention, by the words used in the text (plural allowed). */
const CARD_NAMES: Record<string, string> = {
  'Squirrel': 'squirrels', 'Greater Smoke': 'greater_smoke', 'Smoke': 'smoke', 'Wriggling Tail': 'wriggling_tail__swap_pile',
  'Dam': 'dam__swap_pile', 'Chime': 'chime__swap_pile', 'Vertebrae': 'vertebrae__swap_pile', 'Opossum': 'opossum__swap_pile',
  'Black Goat': 'black_goat__swap_pile', 'Rabbit': 'rabbit__swap_pile', 'Bee': 'bee__swap_pile', 'Ant': 'worker_ant__swap_pile',
  'Raven Egg': 'raven_egg__swap_pile', 'Raven': 'raven__upgrade_pile', 'Wolf Cub': 'wolf_cub', 'Wolf': 'wolf__upgrade_pile',
  'Elk Fawn': 'elk_fawn', 'Elk': 'elk__upgrade_pile', 'Strange Larva': 'strange_larva', 'Strange Pupa': 'strange_pupa__upgrade_pile',
  'Mothman': 'mothman', 'Caged Wolf': 'caged_wolf', 'The Daus': 'the_daus', 'Long Elk': 'long_elk', 'Cat': 'cat', 'Undead Cat': 'undead_cat',
  'Amalgam': 'amalgam', 'Ouroboros': 'ouroboros', 'Child 13': 'child_13', 'Hungry Child': 'hungry_child', 'Great White': 'great_white',
  'Grizzly': 'grizzly', 'Leshy': 'leshy', 'Sexy Black Goat': 'sexy_black_goat', 'Boulder': 'boulder', 'Stoat': 'stoat', 'Mantis God': 'mantis_god',
};

/** Defined words and the forms they appear in. */
const TERM_FORMS: Record<string, string[]> = {
  Strike: ['strike', 'strikes'], Struck: ['struck'], Damage: ['damage'], Power: ['power'], Adjacent: ['adjacent'],
  Adversary: ['adversary', 'adversary’s', 'adversaries'], Opposing: ['opposing'], Perish: ['perish', 'perishes', 'perishing'],
  Sacrifice: ['sacrifice', 'sacrificed', 'sacrifices', 'sacrificing'], 'Empty space': ['empty space', 'empty spaces'],
};

type Target = { kind: 'term'; word: string; text: string } | { kind: 'card'; id: string } | { kind: 'sigil'; rule: SigilRule & { icon?: string } };

const targets = new Map<string, Target>();
for (const [word, forms] of Object.entries(TERM_FORMS)) {
  const text = DEFINITIONS.find(([w]) => w === word)?.[1] ?? '';
  for (const f of forms) targets.set(f.toLowerCase(), { kind: 'term', word, text });
}
for (const [name, id] of Object.entries(CARD_NAMES)) {
  if (!CARDS.some((c) => c.id === id)) continue;
  targets.set(name.toLowerCase(), { kind: 'card', id });
  targets.set(`${name.toLowerCase()}s`, { kind: 'card', id });
}
for (const [k, s] of Object.entries(SIGILS)) targets.set(s.name.toLowerCase(), { kind: 'sigil', rule: { ...s, icon: `sigils/${k}` } });
// Stat sigils named after everyday words ("Bones", "Sacrifices") would match ordinary text.
for (const [k, s] of Object.entries(STAT_SIGILS)) {
  if (!['bones', 'sacrifices'].includes(k)) targets.set(s.name.toLowerCase(), { kind: 'sigil', rule: { ...s, icon: `stats/${k}_stat_icon` } });
}
for (const s of OTHER_SIGILS) targets.set(s.name.toLowerCase(), { kind: 'sigil', rule: s });

/** Card and sigil names only match when capitalised, so "cat" in a sentence or a plain word isn't linked. */
const isName = (t: Target) => t.kind !== 'term';
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PATTERN = new RegExp(`\\b(${[...targets.keys()].sort((a, b) => b.length - a.length).map(escape).join('|')})(?![\\w’'])`, 'gi');

/** Key of what a mention points to, so each thing is linked once per block. */
const targetKey = (t: Target) => (t.kind === 'term' ? `t:${t.word}` : t.kind === 'card' ? `c:${t.id}` : `s:${t.rule.name}`);

function linkText(text: string, seen: Set<string>, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(PATTERN)) {
    const target = targets.get(m[0].toLowerCase());
    if (!target || (isName(target) && !/^[A-Z0-9]/.test(m[0])) || seen.has(targetKey(target))) continue;
    seen.add(targetKey(target));
    out.push(text.slice(last, m.index));
    out.push(<Hint key={`${keyBase}-${m.index}`} target={target}>{m[0]}</Hint>);
    last = m.index! + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

function walk(node: ReactNode, seen: Set<string>, keyBase: string): ReactNode {
  if (typeof node === 'string') return linkText(node, seen, keyBase);
  if (Array.isArray(node)) return node.map((n, i) => walk(n, seen, `${keyBase}.${i}`));
  if (isValidElement(node)) {
    const el = node as ReactElement<{ children?: ReactNode; className?: string }>;
    // Leave links, buttons and existing hints alone.
    if (typeof el.type === 'string' && ['a', 'button', 'img'].includes(el.type)) return el;
    if (el.props.children === undefined) return el;
    // Clones end up in arrays, so each gets a key from its position (React warns about unkeyed ones).
    return cloneElement(el, { key: el.key ?? keyBase, children: walk(el.props.children, seen, keyBase) });
  }
  return node;
}

/**
 * Rules text with hover hints: the first mention of a defined word, a special card or a sigil
 * in the block gets a dotted underline and a tooltip (definition, card art, or what the sigil does).
 */
export function Linked({ children }: { children: ReactNode }) {
  return <>{walk(children, new Set(), 'l')}</>;
}

function Hint({ target, children }: { target: Target; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const show = () => setOpen(true);
  const hide = () => setOpen(false);
  return (
    <span className={`hint hint-${target.kind}`} tabIndex={0} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      {children}
      {open && <span className="hint-tip" role="tooltip"><HintBody target={target} /></span>}
    </span>
  );
}

function HintBody({ target }: { target: Target }) {
  const { state } = useStore();
  if (target.kind === 'term') return <><b>{target.word}</b>{target.text}</>;
  if (target.kind === 'sigil') {
    const s = target.rule;
    return (
      <>
        <span className="hint-sigil-head">
          {s.icon && <img src={`${import.meta.env.BASE_URL}gen/${s.icon}.png`} alt="" className="pixelated" />}
          <b>{s.name}</b>
        </span>
        {s.text}
        {s.when && <em>{s.when}</em>}
      </>
    );
  }
  const card = CARDS.find((c) => c.id === target.id)!;
  const r = resolveCard(card, state);
  return (
    <span className="hint-card-art">
      <CardFace card={card} imageRef={r.front} side="front" titleEn={r.titleEn} />
    </span>
  );
}
