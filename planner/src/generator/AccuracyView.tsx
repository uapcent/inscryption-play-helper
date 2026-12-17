import { useEffect, useState } from 'react';
import reference from '../data/generator-reference.json';
import { loadImage } from './assets';
import { HIRES } from './layout';
import { renderCard } from './render';
import type { GenSpec } from './spec';
import { PageHeader } from '../layout/PageHeader';

const REFERENCE = reference as Record<string, Omit<GenSpec, 'name'>>;
/** A pixel counts as different when a colour channel differs by more than this (0-255). */
const TOLERANCE = 24;

interface Result {
  key: string;
  diff: number;
  generated: string;
  diffMap: string;
}

/** Rebuilds vladde's cards (without titles) with the generator and measures the difference. */
async function compare(key: string): Promise<Result> {
  const spec: GenSpec = { ...REFERENCE[key], name: '' };
  const [gen, orig] = await Promise.all([
    renderCard(spec, { variant: 'regular', noName: true }),
    loadImage(`${import.meta.env.BASE_URL}cards/blank/regular/${key}.png`),
  ]);
  const o = document.createElement('canvas');
  o.width = HIRES.w;
  o.height = HIRES.h;
  const octx = o.getContext('2d')!;
  octx.drawImage(orig, 0, 0);
  const a = gen.getContext('2d')!.getImageData(0, 0, HIRES.w, HIRES.h).data;
  const b = octx.getImageData(0, 0, HIRES.w, HIRES.h).data;
  const map = octx.createImageData(HIRES.w, HIRES.h);
  let counted = 0;
  let different = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (b[i + 3] < 255) continue; // transparent corners
    counted++;
    const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
    const gray = (b[i] + b[i + 1] + b[i + 2]) / 9;
    if (d > TOLERANCE) {
      different++;
      map.data.set([255, 40, 40, 255], i);
    } else {
      map.data.set([gray, gray, gray, 255], i);
    }
  }
  octx.putImageData(map, 0, 0);
  return { key, diff: different / counted, generated: gen.toDataURL('image/png'), diffMap: o.toDataURL('image/png') };
}

export function AccuracyView() {
  const [results, setResults] = useState<Result[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const keys = Object.keys(REFERENCE);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const k of keys) {
        if (cancelled) return;
        const r = await compare(k).catch(() => null);
        if (r && !cancelled) setResults((list) => [...list, r]);
      }
    })();
    return () => { cancelled = true; };
    // run once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sorted = [...results].sort((x, y) => y.diff - x.diff);
  const avg = results.reduce((s, r) => s + r.diff, 0) / (results.length || 1);
  const good = results.filter((r) => r.diff < 0.02).length;
  const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

  return (
    <div className="page">
      <PageHeader title="Accuracy" subtitle="Every one of vladde's pixel cards rebuilt with the generator and compared pixel by pixel." />
      <div className="page-body accuracy">
        <p className="muted">
          Each card is drawn without its name and compared with vladde's blank template. A pixel counts as different when a
          colour channel is off by more than {TOLERANCE}/255.
        </p>
        <div className="stats">
          <div className="stat-card"><span>Cards compared</span><b>{results.length}/{keys.length}</b></div>
          <div className="stat-card"><span>Average pixels different</span><b>{pct(avg)}</b></div>
          <div className="stat-card"><span>Under 2% different</span><b>{good}</b></div>
        </div>
        <div className="acc-grid">
          {sorted.map((r) => (
            <figure key={r.key} className={r.diff < 0.02 ? 'ok' : r.diff < 0.1 ? 'meh' : 'bad'} onClick={() => setOpen(open === r.key ? null : r.key)}>
              <img src={open === r.key ? r.diffMap : r.generated} alt={r.key} />
              <figcaption>{r.key.replace(/_/g, ' ')} <b>{pct(r.diff)}</b></figcaption>
            </figure>
          ))}
        </div>
        <p className="muted small">Click a card to see where it differs (red). Cards marked red use parts the generator doesn't have yet (missing portraits, terrain stats).</p>
      </div>
    </div>
  );
}
