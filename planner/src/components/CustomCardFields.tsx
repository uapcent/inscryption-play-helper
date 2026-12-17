import { PILES, TYPES } from '../data';
import { useStore } from '../store';
import type { Pile, ResolvedCard } from '../types';

/** Name, Spanish name, type and pile of a card you made yourself, plus delete. */
export function CustomCardFields({ r, onDeleted }: { r: ResolvedCard; onDeleted: () => void }) {
  const { updateCustomCard, deleteCustomCard } = useStore();
  const c = r.card;
  return (
    <div className="custom-fields">
      <label className="field">
        <span>Card name (English)</span>
        <input type="text" value={c.name} onChange={(e) => updateCustomCard(c.id, { name: e.target.value })} />
      </label>
      <label className="field">
        <span>Nombre (Español) — used as the title in the card generator</span>
        <input type="text" value={c.nameEs} onChange={(e) => updateCustomCard(c.id, { nameEs: e.target.value })} />
      </label>
      <div className="custom-row">
        <label className="field">
          <span>Category</span>
          <select value={c.type} onChange={(e) => updateCustomCard(c.id, { type: e.target.value })}>
            {TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Pile</span>
          <select value={c.pile} onChange={(e) => updateCustomCard(c.id, { pile: e.target.value as Pile })}>
            {PILES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
      </div>
      <button
        type="button"
        className="danger"
        onClick={() => { if (confirm(`Delete "${c.name}"? This removes the card and its settings.`)) { deleteCustomCard(c.id); onDeleted(); } }}
      >
        Delete this card
      </button>
    </div>
  );
}
