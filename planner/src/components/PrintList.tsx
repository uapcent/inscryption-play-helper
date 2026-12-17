import { refLabel } from '../data';
import { useStore } from '../store';
import type { ResolvedCard } from '../types';
import { Thumb } from './CardFace';
import { QtyStepper } from './QtyStepper';
import { StyleMark } from './StyleMark';

interface Props {
  cards: ResolvedCard[];
  onEdit: (id: string) => void;
  editingId?: string | null;
}

/** The deck as a table; cards with no copies are dimmed. */
export function PrintList({ cards, onEdit, editingId }: Props) {
  const { images } = useStore();
  const names = Object.fromEntries(images.map((i) => [i.id, i.name]));
  return (
    <table className="print-list">
      <thead>
        <tr>
          <th>Front</th><th>Back</th><th>Card</th><th>Style</th><th>Type</th><th>Pile</th><th>Copies</th><th>Notes</th>
        </tr>
      </thead>
      <tbody>
        {cards.map((r) => (
          <tr
            key={r.card.id}
            className={[r.front ? '' : 'row-missing', r.qty === 0 ? 'row-zero' : '', r.card.id === editingId ? 'row-selected' : ''].join(' ')}
          >
            <td><button type="button" className="thumb-btn" onClick={() => onEdit(r.card.id)}><Thumb imageRef={r.front} side="front" title={refLabel(r.front, names)} titleEn={r.titleEn} /></button></td>
            <td><Thumb imageRef={r.back} side="back" title={refLabel(r.back, names)} /></td>
            <td>
              <button type="button" className="link row-name" onClick={() => onEdit(r.card.id)}>{r.card.name}</button>
              <div className="es">{r.card.nameEs}</div>
            </td>
            <td><StyleMark r={r} /></td>
            <td>{r.card.type}</td>
            <td>{r.card.pile}</td>
            <td><QtyStepper r={r} /></td>
            <td className="notes-cell">{[r.note, r.card.special].filter(Boolean).join(' · ')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
