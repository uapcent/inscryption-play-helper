import { useRef, useState } from 'react';
import { ASSETS } from '../data';
import { useStore } from '../store';
import type { ImageRef, Side, StyleId } from '../types';
import { Thumb } from './CardFace';

interface Props {
  style: StyleId;
  side: Side;
  value: ImageRef | null;
  defaultValue: ImageRef | null;
  onChange: (ref: ImageRef | null) => void;
}

const label = (key: string) => key.split('/').at(-1)!.replace(/_/g, ' ');

/** Grid of images (bundled art for the style + your uploads) to fill one art slot of a card. */
export function ImagePicker({ style, side, value, defaultValue, onChange }: Props) {
  const { images, addImage, removeImage } = useStore();
  const [query, setQuery] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const q = query.trim().toLowerCase();
  const match = (text: string) => !q || text.toLowerCase().includes(q);
  const list = side === 'front' ? 'fronts' : 'backs';
  const sections: { title: string; refs: ImageRef[] }[] =
    style === 'hand'
      ? [{ title: 'Hand-drawn', refs: ASSETS.hand[list].map((k) => `hand:${k}`) }]
      : [
          { title: 'Pixel art', refs: ASSETS.pixel[list].map((k) => `pixel:${k}`) },
          ...(side === 'front' ? [{ title: 'Blank pixel templates (no title)', refs: ASSETS.blank.fronts.map((k) => `blank:${k}`) }] : []),
        ];

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    let last: ImageRef | null = null;
    for (const f of Array.from(files)) last = await addImage(f);
    onChange(last);
  };

  const option = (ref: ImageRef | null, text: string, extra?: React.ReactNode) => (
    <div key={ref ?? '__none'} className={`pick ${value === ref ? 'picked' : ''}`}>
      <button type="button" onClick={() => onChange(ref)} title={text}>
        <Thumb imageRef={ref} side={side} title={text} />
        <span>{text}{ref === defaultValue && <small> (default)</small>}</span>
      </button>
      {extra}
    </div>
  );

  const customs = images.filter((i) => match(i.name));
  return (
    <div className="picker">
      <div className="picker-bar">
        <input type="search" placeholder={`Search ${side} images…`} value={query} onChange={(e) => setQuery(e.target.value)} />
        <button type="button" onClick={() => fileRef.current?.click()}>Upload image…</button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
      </div>
      <div className="picker-scroll">
        {(side === 'front' && !q) || customs.length > 0 ? (
          <>
            <h4>Your uploads</h4>
            <div className="picker-grid">
              {side === 'front' && !q && option(null, 'No image')}
              {customs.map((i) =>
                option(`custom:${i.id}`, i.name,
                  <button
                    type="button"
                    className="pick-del"
                    title="Delete this uploaded image"
                    onClick={() => { if (confirm(`Delete uploaded image "${i.name}"? Cards using it will show a placeholder.`)) removeImage(i.id); }}
                  >×</button>,
                ),
              )}
            </div>
          </>
        ) : null}
        {sections.map(({ title, refs }) => {
          const shown = refs.filter((r) => match(r));
          if (!shown.length) return null;
          return (
            <section key={title}>
              <h4>{title} <small>{shown.length}</small></h4>
              <div className="picker-grid">{shown.map((r) => option(r, label(r.slice(r.indexOf(':') + 1))))}</div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
