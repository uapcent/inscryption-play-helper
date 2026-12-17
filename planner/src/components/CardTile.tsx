import { memo, useState } from 'react';
import type { ResolvedCard } from '../types';
import { CardFace } from './CardFace';
import { Badges } from './Badges';
import { QtyStepper } from './QtyStepper';
import { StyleMark } from './StyleMark';

interface Props {
  r: ResolvedCard;
  showBacks: boolean;
  onEdit: (id: string) => void;
  /** Open in the editor. */
  selected?: boolean;
}

export const CardTile = memo(function CardTile({ r, showBacks, onEdit, selected }: Props) {
  const [flipped, setFlipped] = useState(false);
  const back = flipped !== showBacks;
  const c = r.card;
  return (
    <article className={`tile ${r.qty === 0 ? 'tile-zero' : ''} ${selected ? 'tile-selected' : ''}`}>
      <div className="tile-art">
        <button type="button" className={`flip ${back ? 'flipped' : ''}`} onClick={() => onEdit(c.id)} title="Edit card">
          <div className="face face-front"><CardFace card={c} imageRef={r.front} side="front" titleEn={r.titleEn} /></div>
          <div className="face face-back"><CardFace card={c} imageRef={r.back} side="back" /></div>
        </button>
        <button type="button" className="flip-btn" onClick={() => setFlipped((f) => !f)} title="Flip card">⟲</button>
        {r.qty > 0 && <span className="qty-chip">×{r.qty}</span>}
      </div>
      <div className="tile-body">
        <div className="tile-title">
          <h3 title={c.name}>{c.name}{r.changed && <span className="dot" title="Changed by you" />}</h3>
          <StyleMark r={r} />
        </div>
        <p className="es">{c.nameEs || ' '}</p>
        <Badges r={r} />
        <QtyStepper r={r} />
      </div>
    </article>
  );
});
