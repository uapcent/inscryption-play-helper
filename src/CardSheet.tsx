import { useEffect, useRef, useState } from 'react';
import { CARD_GROUPS, type T } from './content';
import cardData from './data/cards.json';
import itemData from './data/items.json';
import { CARD_NOTES } from './notes';
import { SigilEntry, sigilByKey } from './Sigils';
import { partCards, playSections, storageSections } from './piles';
import { backGuessed, backName, backOf, backUrl, frontUrl, inPlanner } from './printed';
import { TutorialPlayer } from './TutorialPlayer';
import { iconUrl, useT } from './ui';

export interface CardRow { id: string; name: T; qty: number; sigils?: string[] }
export interface CardGroup { id: string; back: string; cards: CardRow[] }
export const GROUPS = cardData as unknown as CardGroup[];
const ITEMS = itemData as unknown as Record<string, { icon?: string; text: T; note?: T }>;

const locate = (id: string) => {
  for (const g of GROUPS) {
    const card = g.cards.find((c) => c.id === id);
    if (card) return { group: g, card };
  }
  return null;
};

/** The titles of the piles a card goes into, each once. */
function pilesOf(card: string, sections: ReturnType<typeof playSections>) {
  const titles = sections.flatMap((s) => s.piles.filter((p) => p.parts.some((part) => partCards(part, GROUPS).some((c) => c.id === card))).map((p) => ({ section: s.title, pile: p.title })));
  return titles.filter((x, i) => titles.findIndex((y) => y.pile[0] === x.pile[0]) === i);
}

/** A front for a card the planner has no art for: its name and sigils on a plain card, drawn here. */
function PlainFront({ card }: { card: CardRow }) {
  const t = useT();
  const sigils = (card.sigils ?? []).map(sigilByKey).filter((s) => s !== undefined);
  return (
    <span className="plain-front">
      <b>{t(card.name)}</b>
      <span className="plain-sigils">{sigils.map((s) => <img key={s!.key} src={iconUrl(s!.icon)} alt="" />)}</span>
      <small>{inPlanner(card.id) ? t(['No art yet', 'Aún sin dibujo']) : t(['Not in the planner', 'No está en el planificador'])}</small>
    </span>
  );
}

/** The printed card, large, with its back peeking out from behind. Tap it to turn it over. */
function PrintedCard({ card, group }: { card: CardRow; group: CardGroup }) {
  const t = useT();
  const [turned, setTurned] = useState(false);
  const front = frontUrl(card.id);
  const back = backOf(card.id, group.id);
  const face = front ? <img src={front} alt="" /> : <PlainFront card={card} />;
  return (
    <figure className="printed">
      <button type="button" className={`printed-turn${turned ? ' turned' : ''}`} aria-pressed={turned} aria-label={turned ? t(['Show the front', 'Ver el anverso']) : t(['Show the back', 'Ver el dorso'])} onClick={() => setTurned(!turned)}>
        <span className="printed-peek" aria-hidden="true">{turned ? face : <img src={backUrl(back)} alt="" />}</span>
        <span className="printed-flip">
          <span className="printed-side">{face}</span>
          <span className="printed-side printed-back"><img src={backUrl(back)} alt="" /></span>
        </span>
      </button>
      <figcaption>{t(backName(back.startsWith('icon:') ? `pixel:${back.slice(5)}` : back))}{backGuessed(card.id) && t([' (likely)', ' (probable)'])} · {turned ? t(['tap for the front', 'toca para el anverso']) : t(['tap for the back', 'toca para el dorso'])}</figcaption>
    </figure>
  );
}

/** A card's page: the printed card front and back, where it goes, its sigils, its notes, and its tutorial if it has one. */
export function CardSheet({ id, kaycee, pelts, onClose }: { id: string; kaycee: boolean; pelts: boolean; onClose: () => void }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const [showing, setShowing] = useState(false);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  useEffect(() => setShowing(false), [id]);
  // A tutorial takes over the page: its table, caption and buttons all fit on a phone.
  useEffect(() => {
    if (showing) ref.current?.scrollTo(0, 0);
  }, [showing]);
  const found = locate(id);
  if (!found) return null;
  const { group, card } = found;
  const meta = CARD_GROUPS.find((m) => m.id === group.id);
  const note = CARD_NOTES[id];
  const item = ITEMS[id];
  const sigils = (card.sigils ?? []).map(sigilByKey).filter((s) => s !== undefined);
  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="sheet-body">
        <button type="button" className="sheet-close" aria-label={t(['Close', 'Cerrar'])} onClick={() => ref.current?.close()}>×</button>
        <header className={`sheet-head${showing ? ' small' : ''}`}>
          {showing ? <img src={frontUrl(card.id) ?? backUrl(backOf(card.id, group.id))} alt="" /> : <PrintedCard card={card} group={group} />}
          <div>
            <h2>{t(card.name)}</h2>
            <p className="note">{card.qty > 1 ? t([`${card.qty} copies`, `${card.qty} copias`]) : t(['1 copy', '1 copia'])}</p>
            {!showing && (
              <dl className="card-where">
                <dt>{t(['This game', 'Esta partida'])}</dt>
                <dd>{pilesOf(card.id, playSections(kaycee, pelts)).map((p) => t(p.pile)).join(' · ')}</dd>
                <dt>{t(['In the box', 'En la caja'])}</dt>
                <dd>{pilesOf(card.id, storageSections()).map((p) => `${t(p.section)} · ${t(p.pile)}`).join(', ') || (meta && t(meta.title))}</dd>
              </dl>
            )}
          </div>
        </header>
        {!showing && item && (
          <section className="card">
            <div className="item-effect">
              {item.icon && <img src={iconUrl(item.icon)} alt="" />}
              <div>
                <p>{t(item.text)}</p>
                {item.note && <p className="muted note">{t(item.note)}</p>}
              </div>
            </div>
          </section>
        )}
        {!showing && note?.notes?.map((n) => <p className="sheet-note" key={n[0]}>{t(n)}</p>)}
        {!showing && sigils.length > 0 && <ul className="sheet-sigils">{sigils.map((s) => <SigilEntry key={s!.key} s={s!} />)}</ul>}
        {note?.tutorial && !showing && <button type="button" className="primary wide" onClick={() => setShowing(true)}>{t(['See how it works', 'Ver cómo funciona'])}</button>}
        {note?.tutorial && showing && (
          <>
            <TutorialPlayer id={note.tutorial} kaycee={kaycee} />
            <button type="button" className="wide" onClick={() => setShowing(false)}>{t(['Back to the card', 'Volver a la carta'])}</button>
          </>
        )}
        {!item && !note?.notes && sigils.length === 0 && !note?.tutorial && <p className="muted">{t(['Nothing special: it just fights.', 'Nada especial: simplemente lucha.'])}</p>}
      </div>
    </dialog>
  );
}
