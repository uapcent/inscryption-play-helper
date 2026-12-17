import { useStore } from '../store';
import type { ResolvedCard } from '../types';
import { rulesFor } from './cardRules';

/** The card's sigils with a tooltip each, plus rulebook notes and item effects. Shown when viewing a card. */
export function CardRulesInfo({ r }: { r: ResolvedCard }) {
  const { images } = useStore();
  const { sigils, notes, item } = rulesFor(r, images);
  if (!sigils.length && !notes.length && !item) return null;
  return (
    <div className="card-rules">
      {sigils.length > 0 && (
        <ul className="sigil-chips">
          {sigils.map((s) => (
            <li key={s.name} className="sigil-chip" tabIndex={0}>
              {s.icon ? <img src={`${import.meta.env.BASE_URL}gen/${s.icon}.png`} alt="" className="pixelated" /> : <span className="sigil-noicon">✦</span>}
              <span>{s.name}</span>
              <span className="tip" role="tooltip">
                <b>{s.name}</b>
                {s.text}
                {s.when && <em>{s.when}</em>}
                {s.pile && <small>{s.pile}</small>}
                {s.fromGame && <small className="from-game">Not in the CrypticCrafter rulebook: works like in the video game.</small>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {item && <p className="rule-note"><b>Item:</b> {item.text}</p>}
      {notes.map((n) => <p key={n} className="rule-note">{n}</p>)}
    </div>
  );
}
