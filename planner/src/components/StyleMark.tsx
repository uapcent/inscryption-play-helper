import { STYLES } from '../data';
import type { ResolvedCard } from '../types';

/** H / P marker: which art styles a card has (crossed out = none yet) and which one it prints. */
export function StyleMark({ r }: { r: ResolvedCard }) {
  const title = STYLES.map((s) => `${s.label}: ${r.art[s.id].front ? (r.style === s.id ? 'printing' : 'available') : 'no art yet'}`).join('\n');
  return (
    <span className="style-mark" title={title} aria-label={title}>
      {STYLES.map((s) => (
        <span key={s.id} className={`${r.style === s.id ? 'on' : ''} ${r.art[s.id].front ? '' : 'no-art'}`}>{s.short}</span>
      ))}
    </span>
  );
}
