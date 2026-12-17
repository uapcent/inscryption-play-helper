import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';
import { PRESETS, STYLES, defaultTitleEn } from '../data';
import { useStore } from '../store';
import type { ResolvedCard, Side, StyleId } from '../types';
import { useImageUrl } from '../useImageUrl';
import { Badges } from './Badges';
import { CardFace } from './CardFace';
import { ImagePicker } from './ImagePicker';
import { QtyStepper } from './QtyStepper';
import { CustomCardFields } from './CustomCardFields';
import { CardRulesInfo } from '../rules/CardRulesInfo';

interface Props {
  r: ResolvedCard;
  onClose: () => void;
  onNav: (dir: -1 | 1) => void;
  onGenerate: (cardId: string) => void;
}

interface Slot { style: StyleId; side: Side }

function SlotPreview({ r, slot, active, onSelect }: { r: ResolvedCard; slot: Slot; active: boolean; onSelect: () => void }) {
  const ref = r.art[slot.style][slot.side];
  const full = useImageUrl(ref, slot.side, 'full');
  return (
    <figure className={active ? 'active' : ''} onClick={onSelect} title={active ? 'Close the image list' : `Change the ${slot.side} image`}>
      <CardFace card={r.card} imageRef={ref} side={slot.side} titleEn={slot.side === 'front' ? r.titleEn : undefined} />
      <figcaption>
        {slot.side === 'front' ? 'Front' : 'Back'}
        {full && <a href={full} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} title="Open full size">↗</a>}
      </figcaption>
    </figure>
  );
}

export function CardEditor({ r, onClose, onNav, onGenerate }: Props) {
  const { patchCard, setArt, resetCard, state, images } = useStore();
  /** Art slot whose image list is open; null = closed, so viewing a card shows only its information. */
  const [slot, setSlot] = useState<Slot | null>(null);
  const c = r.card;
  const isSlot = (s: Slot) => s.style === slot?.style && s.side === slot.side;
  const toggleSlot = (s: Slot) => setSlot(isSlot(s) ? null : s);

  // Moving to another card closes the image list.
  const [lastId, setLastId] = useState(c.id);
  if (lastId !== c.id) {
    setLastId(c.id);
    setSlot(null);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest('input, textarea, select')) return;
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onNav(-1);
      if (e.key === 'ArrowRight') onNav(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, onNav]);

  const defaultRef = slot ? c.art[slot.style][slot.side] : null;
  const pixelFront = r.art.pixel.front;
  const isGenerated = !!pixelFront?.startsWith('custom:') && !!images.find((i) => i.id === pixelFront.slice(7))?.spec;

  const slotLabel = slot ? `${STYLES.find((s) => s.id === slot.style)!.label} ${slot.side}` : '';

  return (
    <aside className="editor" aria-label={`Edit ${c.name}`}>
      <header className="editor-head">
        <button type="button" className="icon-btn" onClick={() => onNav(-1)} title="Previous card (←)" aria-label="Previous card"><ChevronLeft size={18} /></button>
        <div className="editor-title">
          <h2>{c.name}</h2>
          <p>{[c.nameEs, c.type, c.pile].filter(Boolean).join(' · ')}</p>
        </div>
        <button type="button" className="icon-btn" onClick={() => onNav(1)} title="Next card (→)" aria-label="Next card"><ChevronRight size={18} /></button>
        <button type="button" className="icon-btn" onClick={onClose} title="Close (Esc)" aria-label="Close"><X size={18} /></button>
      </header>

      <div className="editor-scroll">
        <Badges r={r} />
        <CardRulesInfo r={r} />

        <section className="editor-section">
          <h3>Copies</h3>
          <div className="copies-row">
            <QtyStepper r={r} />
            <label className="check">
              <input
                type="checkbox"
                checked={r.verified}
                onChange={(e) => patchCard(c.id, { verified: e.target.checked === c.verified ? undefined : e.target.checked })}
              />
              Verified against the art
            </label>
          </div>
          <details className="sources">
            <summary>Where {r.presetQty} comes from</summary>
            <table className="mini-table">
              <tbody>
                <tr><th>CrypticCrafter base</th><td>{c.qty.ccBase}</td></tr>
                <tr><th>Kaycee's Mod</th><td>{c.qty.ccMod}</td></tr>
                <tr><th>Reddit (ES)</th><td>{c.qty.reddit}</td></tr>
                <tr className="total"><th>Card lists: {PRESETS.find((p) => p.id === state.preset)!.label}</th><td>{r.presetQty}</td></tr>
              </tbody>
            </table>
          </details>
        </section>

        <section className="editor-section">
          <h3>Art</h3>
          <p className="muted small">Click a front or back to change its image. The card prints in the preferred art style (Settings) when it has art in it.</p>
          <div className="style-cols">
            {STYLES.map((s) => (
              <div key={s.id} className={`style-row ${r.style === s.id ? 'chosen' : ''}`}>
                <div className="style-pick">
                  <b>{s.label}</b>
                  {r.style === s.id && <span className="muted">printing</span>}
                </div>
                <div className="preview-pair">
                  {(['front', 'back'] as Side[]).map((side) => (
                    <SlotPreview key={side} r={r} slot={{ style: s.id, side }} active={isSlot({ style: s.id, side })} onSelect={() => toggleSlot({ style: s.id, side })} />
                  ))}
                </div>
                {s.id === 'pixel' && (
                  <button type="button" className="link gen-link" onClick={() => onGenerate(c.id)}>
                    {isGenerated ? '✎ Edit in the generator' : '✦ Make one in the generator'}
                  </button>
                )}
              </div>
            ))}
          </div>

          {slot && (
            <div className="picker-pane">
              <div className="picker-head">
                <h4>Images for: {slotLabel}</h4>
                <button type="button" className="btn" onClick={() => setSlot(null)}>Done</button>
              </div>
              <ImagePicker
                key={slot.style + slot.side}
                style={slot.style}
                side={slot.side}
                value={r.art[slot.style][slot.side]}
                defaultValue={defaultRef}
                onChange={(ref) => setArt(c.id, slot.style, slot.side, ref === defaultRef || (slot.side === 'back' && ref === null) ? undefined : ref)}
              />
            </div>
          )}
        </section>

        <section className="editor-section">
          <h3>Details</h3>
          {c.custom && <CustomCardFields r={r} onDeleted={onClose} />}
          <label className="field">
            <span>English title <small className="muted">(used on pixel art in English)</small></span>
            <input
              type="text"
              value={r.titleEn}
              onChange={(e) => patchCard(c.id, { titleEn: e.target.value === defaultTitleEn(c) ? undefined : e.target.value })}
            />
          </label>
          {c.special && <p className="note note-special">{c.special}</p>}
          {c.notes && <p className="note">{c.notes}</p>}
          <label className="field">
            <span>My notes</span>
            <textarea
              rows={3}
              value={r.note}
              onChange={(e) => patchCard(c.id, { note: e.target.value || undefined })}
              placeholder="Anything to remember about this card"
            />
          </label>
          {r.changed && (
            <button type="button" className="btn danger" onClick={() => resetCard(c.id)}>
              <RotateCcw size={15} /> Reset this card
            </button>
          )}
        </section>
      </div>
    </aside>
  );
}
