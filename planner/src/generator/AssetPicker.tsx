import { useState } from 'react';
import { assetLabel, genUrl, type GenAsset } from './assets';

interface Props {
  folder: string;
  items: GenAsset[];
  /** Picked key, or several keys for multi-select pickers. */
  value: string | string[] | null;
  onPick: (key: string | null) => void;
  /** Label for the "nothing" option; omit to hide it. */
  noneLabel?: string;
  extra?: React.ReactNode;
}

/** Searchable grid of game textures. */
export function AssetPicker({ folder, items, value, onPick, noneLabel, extra }: Props) {
  const [q, setQ] = useState('');
  const picked = (key: string) => (Array.isArray(value) ? value.includes(key) : value === key);
  const nothing = value === null || (Array.isArray(value) && value.length === 0);
  const shown = q ? items.filter((i) => i.key.toLowerCase().includes(q.toLowerCase().replace(/\s+/g, ''))) : items;
  return (
    <div className="asset-picker">
      <div className="asset-bar">
        <input type="search" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
        {extra}
      </div>
      <div className={`asset-grid asset-${folder}`}>
        {noneLabel && !q && (
          <button type="button" className={nothing ? 'picked' : ''} onClick={() => onPick(null)}>
            <span className="asset-none">∅</span>
            <span>{noneLabel}</span>
          </button>
        )}
        {shown.map((i) => (
          <button key={i.key} type="button" className={picked(i.key) ? 'picked' : ''} onClick={() => onPick(i.key)} title={i.key}>
            <img src={genUrl(folder, i.key)} alt={i.key} loading="lazy" className="pixelated" />
            <span>{assetLabel(i.key)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
