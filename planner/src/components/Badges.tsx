import { PILE_INFO, PILE_SOURCES, parseRef } from '../data';
import { useStore } from '../store';
import type { ResolvedCard } from '../types';

const SOURCE_CLASS: Record<string, string> = {
  'Both': 'b-both',
  'Reddit only': 'b-reddit',
  'CrypticCrafter only': 'b-cc',
  "Kaycee's Mod only": 'b-mod',
  'Skipped': 'b-muted',
};

export function Badges({ r }: { r: ResolvedCard }) {
  const c = r.card;
  const { images } = useStore();
  const needsCheck = /verify/i.test(c.notes);
  // Uploaded fronts not made with the generator: a flat picture with its title painted in.
  const front = r.front ? parseRef(r.front) : null;
  const flatImage = front?.set === 'custom' && !images.find((i) => i.id === front.key)?.spec;
  return (
    <div className="badges">
      {c.pile !== 'Main' && (
        <span className="badge b-pile" title={[PILE_SOURCES[c.id], PILE_INFO[c.pile], 'Printed with a different back, so it never mixes with the Main pile.'].filter(Boolean).join('\n')}>
          {c.pile}
        </span>
      )}
      <span className={`badge ${SOURCE_CLASS[c.foundIn] ?? ''}`}>{c.foundIn}</span>
      {c.special && <span className="badge b-special" title={c.special}>special</span>}
      {needsCheck && <span className="badge b-warn" title={c.notes}>check art</span>}
      {flatImage && (
        <span className="badge b-warn" title="Plain uploaded image, not made with the generator: it can't be edited, translated to English or follow the edge setting">
          flat image
        </span>
      )}
      {r.verified && <span className="badge b-ok" title="Verified">✓</span>}
    </div>
  );
}
