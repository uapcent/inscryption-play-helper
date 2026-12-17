import { useContext, useState } from 'react';
import { CARD_GROUPS } from './content';
import { GROUPS } from './CardSheet';
import { CARD_NOTES } from './notes';
import { inPlay, partCards, partCopies, pickByName, pileBackCounts, pileCopies, playSections, sectionCopies, storageSections, type Pile } from './piles';
import { backName, backOf, backUrl } from './printed';
import { CardSheetContext, iconUrl, useT } from './ui';

/** Lower case without accents, so "vibora" finds "Víbora". */
const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** A small fan of the pile's printed backs: one of each back it mixes, or more of the one back for a bigger pile. */
function Backs({ backs, count }: { backs: string[]; count: number }) {
  const shown = backs.length > 1 ? backs.slice(0, 3) : Array.from({ length: Math.min(3, Math.ceil(count / 4)) }, () => backs[0]);
  return (
    <span className="back-fan" aria-hidden="true">
      {shown.map((back, i) => (
        <img key={i} src={backUrl(back)} alt="" style={{ transform: `translateX(${(i - (shown.length - 1)) * 5}px) rotate(${(i - (shown.length - 1)) * 5}deg)` }} />
      ))}
    </span>
  );
}

function PileRow({ pile, i, names, out, byName }: { pile: Pile; i: number; names: [string, string]; out?: boolean; byName?: { back: string; copies: number }[] }) {
  const t = useT();
  const open = useContext(CardSheetContext);
  const n = pileCopies(pile, GROUPS);
  const title = pile.player === undefined ? t(pile.title) : `${t(pile.title)}: ${names[pile.player] || t([`Player ${pile.player + 1}`, `Jugador ${pile.player + 1}`])}`;
  // A pile made of several sets shows each one under its own heading.
  const headed = pile.parts.length > 1 || pile.parts.some((p) => p.label);
  return (
    <details className={`card-group${out ? ' out' : ''}`} style={{ animationDelay: `${Math.min(i, 10) * 45}ms` }}>
      <summary>
        <Backs backs={[...pileBackCounts(pile, GROUPS, backOf)].sort((a, b) => b[1] - a[1]).map(([b]) => b)} count={n} />
        <span className="group-text">
          <b>{title}</b>
          {pile.note && <small>{t(pile.note)}</small>}
          {byName?.map((s) => (
            <em key={s.back}>{s.copies === n
              ? t([`Pick out by name: ${t(backName(s.back)).toLowerCase()}`, `Sácalas por su nombre: ${t(backName(s.back)).toLowerCase()}`])
              : t([`Pick ${s.copies} out by name: ${t(backName(s.back)).toLowerCase()}`, `Saca ${s.copies} por su nombre: ${t(backName(s.back)).toLowerCase()}`])}</em>
          ))}
        </span>
        <span className="group-count">{n}</span>
      </summary>
      {pile.parts.map((part, k) => {
        const cards = partCards(part, GROUPS);
        const meta = CARD_GROUPS.find((m) => m.id === part.group);
        return (
          <div key={k} className="pile-part">
            {headed && <h4>{part.label ? t(part.label) : meta && t(meta.title)} <i>{partCopies(part, GROUPS)}</i></h4>}
            <ul className="card-names">
              {cards.map((c) => (
                <li key={c.id}>
                  <button type="button" className={`card-name${CARD_NOTES[c.id]?.tutorial ? ' tricky' : ''}`} onClick={() => open(c.id)}>{t(c.name)}{c.qty > 1 && <i> ×{c.qty}</i>}</button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </details>
  );
}

/**
 * Sorting the printed cards: for play, into the piles of a game with these expansions; for storage, back into the
 * box by expansion. Tap a pile for what's in it, and a name for what the card does.
 */
export function CardsView({ kaycee, pelts, names = ['', ''] }: { kaycee: boolean; pelts: boolean; names?: [string, string] }) {
  const t = useT();
  const open = useContext(CardSheetContext);
  const [mode, setMode] = useState<'play' | 'storage'>('play');
  const [q, setQ] = useState('');
  const query = plain(q.trim());
  const found = query
    ? GROUPS.flatMap((g) => g.cards.filter((c) => plain(`${c.name[0]} ${c.name[1]}`).includes(query)).map((c) => ({ c, g, left: !inPlay(g.id, kaycee, pelts) })))
    : [];
  const sections = mode === 'play' ? playSections(kaycee, pelts) : storageSections();
  const box = sections.find((s) => s.id === 'box');
  const byName = pickByName(sections, GROUPS, backOf);
  let i = 0;
  // The search box stays at the same place in the page whatever is typed: if React rebuilt it, it
  // would lose the focus and a phone would hide its keyboard after the first letter.
  return (
    <>
      <h1>{t(['Your cards', 'Vuestras cartas'])}</h1>
      <div className="sort-mode" role="group" aria-label={t(['Sort for', 'Ordenar para'])}>
        <button type="button" className={mode === 'play' ? 'on' : ''} aria-pressed={mode === 'play'} onClick={() => setMode('play')}>{t(['For play', 'Para jugar'])}</button>
        <button type="button" className={mode === 'storage' ? 'on' : ''} aria-pressed={mode === 'storage'} onClick={() => setMode('storage')}>{t(['For the box', 'Para guardar'])}</button>
      </div>
      {!query && <p className="lead">{mode === 'play'
        ? t(['Where each card goes for this game. Tap a pile for its cards, and a name for what the card does.', 'Dónde va cada carta en esta partida. Toca un montón para ver sus cartas, y un nombre para saber qué hace.'])
        : t(['Putting them away: one stack per set, by expansion. Tap a stack for its cards.', 'Para guardarlas: un montón por grupo, por expansión. Toca un montón para ver sus cartas.'])}</p>}
      <input type="search" className="search" placeholder={t(['Search a card or an item', 'Buscar una carta o un objeto'])} aria-label={t(['Search a card or an item', 'Buscar una carta o un objeto'])} value={q} onChange={(e) => setQ(e.target.value)} />
      {query ? (
        <>
          <ul className="found">
            {found.map(({ c, g, left }) => (
              <li key={c.id}>
                <button type="button" className="found-card" onClick={() => open(c.id)}>
                  <img src={backUrl(backOf(c.id, g.id))} alt="" />
                  <span><b>{t(c.name)}</b>{left && <em>{t(['In the box this game', 'En la caja en esta partida'])}</em>}</span>
                  {CARD_NOTES[c.id]?.tutorial && <small>{t(['Tutorial', 'Tutorial'])}</small>}
                </button>
              </li>
            ))}
          </ul>
          {!found.length && <p className="muted">{t(['No card matches.', 'Ninguna carta coincide.'])}</p>}
        </>
      ) : (
        sections.map((s) => (
          <section key={`${mode}:${s.id}`}>
            <h2>{t(s.title)}: {sectionCopies(s, GROUPS)} {t(['cards', 'cartas'])}</h2>
            {s.piles.length === 0
              ? <p className="muted">{t(['Nothing: you’re playing with everything.', 'Nada: jugáis con todo.'])}</p>
              : (
                <>
                  {s === box && s.piles.some((p) => byName.has(p.id)) && (
                    <p className="warning">{t(['Careful: some of these share a back with cards you’re using, so pull them out by name. They’re marked below.', 'Ojo: algunas comparten dorso con cartas que sí usáis, así que sacadlas por su nombre. Están marcadas abajo.'])}</p>
                  )}
                  <div className="card-groups">{s.piles.map((p) => <PileRow key={p.id} pile={p} i={i++} names={names} out={s === box} byName={byName.get(p.id)} />)}</div>
                </>
              )}
          </section>
        ))
      )}
    </>
  );
}
