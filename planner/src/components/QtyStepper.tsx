import { useStore } from '../store';
import type { ResolvedCard } from '../types';

export function QtyStepper({ r }: { r: ResolvedCard }) {
  const { patchCard } = useStore();
  const set = (n: number) => {
    const qty = Math.max(0, Math.min(99, Math.round(n) || 0));
    patchCard(r.card.id, { qty: qty === r.presetQty ? undefined : qty });
  };
  const overridden = r.qty !== r.presetQty;
  return (
    <div className="stepper">
      <button type="button" onClick={() => set(r.qty - 1)} disabled={r.qty <= 0} aria-label="Decrease">−</button>
      <input
        type="number"
        min={0}
        max={99}
        value={r.qty}
        onChange={(e) => set(e.target.valueAsNumber)}
        className={overridden ? 'overridden' : ''}
        aria-label={`Copies of ${r.card.name}`}
      />
      <button type="button" onClick={() => set(r.qty + 1)} aria-label="Increase">+</button>
      {overridden && (
        <button type="button" className="link" onClick={() => set(r.presetQty)} title="Back to the preset amount">
          ↺ {r.presetQty}
        </button>
      )}
    </div>
  );
}
