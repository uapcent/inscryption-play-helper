import { useMemo, useState } from 'react';
import { downloadBlob, useStore } from '../store';
import type { ResolvedCard } from '../types';
import { DEATH_PARTS, GEN_ASSETS, assetLabel, eyesGlow, genUrl } from './assets';
import { AssetPicker } from './AssetPicker';
import { knownSpec, savedGenerated } from './known';
import { ORIGINAL_FACES, isDeathCard, randomFace } from './deathFaces';
import { GLOW } from './layout';
import { canvasToBlob, renderCard } from './render';
import { EMPTY_SPEC, FRAME_LABELS, localizedSpec, type DeathFace, type GenSpec } from './spec';
import { usePreview } from './usePreview';
import { PageHeader } from '../layout/PageHeader';

const BLANK_DEATH: GenSpec = { ...EMPTY_SPEC, attack: null, health: null, face: ORIGINAL_FACES.death_card_1 };

/** Starting spec: the card's saved death card, its original face (Death Card 1-6), or a random face. */
function initialSpec(r: ResolvedCard | undefined, images: Parameters<typeof savedGenerated>[1]): { spec: GenSpec; replaceId?: string } {
  const saved = r && savedGenerated(r, images);
  if (saved?.spec.face) return { spec: saved.spec, replaceId: saved.id };
  const original = r && ORIGINAL_FACES[r.card.id];
  return { spec: { ...BLANK_DEATH, face: original ?? randomFace() }, replaceId: saved?.id };
}

interface Props {
  cards: ResolvedCard[];
  targetId: string | null;
  onTargetChange: (id: string | null) => void;
}

/**
 * Death cards, as Leshy makes them: the cost of one card, the stats of another and the sigils of a third,
 * with a portrait built from a head, eyes and mouth. Drawn by the card generator's renderer.
 */
export function DeathCardView({ cards, targetId, onTargetChange }: Props) {
  const store = useStore();
  const { state, images, customUrls } = store;
  const target = cards.find((r) => r.card.id === targetId);
  const [{ spec, replaceId }, setDraft] = useState(() => initialSpec(target, images));
  const [tab, setTab] = useState<'face' | 'cost' | 'sigils'>('face');
  const [status, setStatus] = useState('');

  const [lastTarget, setLastTarget] = useState(targetId);
  if (lastTarget !== targetId) {
    setLastTarget(targetId);
    setDraft(initialSpec(target, images));
    setStatus('');
  }

  const set = (patch: Partial<GenSpec>) => setDraft((d) => ({ ...d, spec: { ...d.spec, ...patch } }));
  const setFace = (patch: Partial<DeathFace>) => set({ face: { ...spec.face!, ...patch } });
  const customUrl = (id: string) => customUrls[id];
  const shown = localizedSpec(spec, state.language, '');
  const previewRef = usePreview(shown, state.variant, customUrls, setStatus);

  const targets = useMemo(() => cards.filter(isDeathCard), [cards]);
  /** Cards whose cost, stats and sigils are known (vladde's measured cards and generated ones). */
  const sources = useMemo(
    () => cards.filter((r) => !isDeathCard(r)).flatMap((r) => {
      const s = knownSpec(r, images);
      return s ? [{ r, spec: s }] : [];
    }).sort((a, b) => a.r.card.name.localeCompare(b.r.card.name)),
    [cards, images],
  );
  const [from, setFrom] = useState<{ cost: string; stats: string; sigils: string }>({ cost: '', stats: '', sigils: '' });
  const takeFrom = (part: keyof typeof from, id: string) => {
    setFrom((f) => ({ ...f, [part]: id }));
    const src = sources.find((s) => s.r.card.id === id)?.spec;
    if (!src) return;
    if (part === 'cost') set({ cost: src.cost });
    if (part === 'stats') set({ attack: src.attack, health: src.health });
    if (part === 'sigils') set({ sigils: src.sigils });
  };

  const save = async () => {
    if (!target) return;
    const blob = await canvasToBlob(await renderCard(spec, { variant: state.variant, customUrl }));
    const ref = store.saveGenerated(blob, `${spec.name || target.card.name} (death card)`, spec, replaceId);
    store.setArt(target.card.id, 'pixel', 'front', ref);
    setDraft((d) => ({ ...d, replaceId: ref.slice(7) }));
    setStatus(`Saved as the pixel-art front of ${target.card.name}.`);
  };
  const download = async () => {
    const blob = await canvasToBlob(await renderCard(shown, { variant: state.variant, customUrl }));
    downloadBlob(blob, `${(shown.name || target?.card.name || 'death card').toLowerCase().replace(/[^a-z0-9]+/gi, '_')}_${state.language}.png`);
  };

  const toggleSigil = (key: string | null) => {
    if (!key) return set({ sigils: [] });
    set({ sigils: spec.sigils.includes(key) ? spec.sigils.filter((s) => s !== key) : [...spec.sigils, key].slice(-2) });
  };

  const f = spec.face!;
  const canGlow = eyesGlow(f.eyes);
  const original = target && ORIGINAL_FACES[target.card.id];
  const statNumber = (v: string) => (v === '' ? null : String(Math.max(0, Number(v) || 0)));

  return (
    <div className="page">
      <PageHeader title="Death cards" subtitle="Like Leshy makes them: the cost of one card, the stats of another, the sigils of a third, and a face from the game's parts." />
      <div className="page-body generator">
        <section className="gen-preview">
          <div ref={previewRef} className="gen-canvas-wrap" />
          <p className="muted small">
            The game has only the head, eyes and mouth; the face, neck and shoulders under them are drawn to match
            the hand-drawn death cards.
          </p>
        </section>

        <section className="gen-form">
          <label className="field">
            <span>Save to card</span>
            <select value={targetId ?? ''} onChange={(e) => onTargetChange(e.target.value || null)}>
              <option value="">— none (download only) —</option>
              {targets.map((r) => (
                <option key={r.card.id} value={r.card.id}>{r.art.pixel.front ? '' : '• '}{r.card.name}</option>
              ))}
            </select>
            <small className="muted">• = no pixel art yet. Add more death cards with “+ New card” in the Death card group.</small>
          </label>

          <div className="gen-row">
            <label className="field grow">
              <span>Name (Español)</span>
              <input type="text" value={spec.name} onChange={(e) => set({ name: e.target.value })} placeholder="empty = blank, like the originals" />
            </label>
            <label className="field grow">
              <span>Name (English)</span>
              <input type="text" value={spec.nameEn ?? ''} onChange={(e) => set({ nameEn: e.target.value || undefined })} placeholder="empty = the Spanish name" />
            </label>
            <label className="field">
              <span>Frame</span>
              <select value={spec.frame} onChange={(e) => set({ frame: e.target.value })}>
                {GEN_ASSETS.frames.map((fr) => <option key={fr.key} value={fr.key}>{FRAME_LABELS[fr.key] ?? assetLabel(fr.key)}</option>)}
              </select>
            </label>
          </div>

          <fieldset className="death-from">
            <legend>Combine, like Leshy <small className="muted">(fills the fields below; edit them after)</small></legend>
            {(['cost', 'stats', 'sigils'] as const).map((part) => (
              <label key={part} className="field">
                <span>{part === 'cost' ? 'Cost' : part === 'stats' ? 'Attack & health' : 'Sigils'} from</span>
                <select value={from[part]} onChange={(e) => takeFrom(part, e.target.value)}>
                  <option value="">—</option>
                  {sources.map(({ r, spec: s }) => (
                    <option key={r.card.id} value={r.card.id}>
                      {r.card.name} ({part === 'cost' ? (s.cost ? assetLabel(s.cost) : 'free')
                        : part === 'stats' ? `${s.attack?.replace(/^icon:/, '') ?? '–'}/${s.health ?? '–'}`
                        : s.sigils.length ? s.sigils.map(assetLabel).join(' + ') : 'no sigils'})
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </fieldset>

          <div className="gen-row">
            <label className="field">
              <span>Attack</span>
              <input type="number" min={0} max={99} value={spec.attack?.startsWith('icon:') ? '' : spec.attack ?? ''} placeholder="–"
                onChange={(e) => set({ attack: statNumber(e.target.value) })} />
            </label>
            <label className="field">
              <span>Health</span>
              <input type="number" min={0} max={99} value={spec.health ?? ''} placeholder="–" onChange={(e) => set({ health: statNumber(e.target.value) })} />
            </label>
            {spec.attack?.startsWith('icon:') && <small className="muted">Attack: {assetLabel(spec.attack.slice(5))} icon</small>}
            <button type="button" onClick={() => set({ cost: null, attack: null, health: null, sigils: [] })} title="No cost, stats or sigils, like the original death cards">
              Blank
            </button>
          </div>

          <div className="gen-summary">
            <span><b>Head</b> {assetLabel(f.head)}</span>
            <span><b>Eyes</b> {assetLabel(f.eyes)}</span>
            <span><b>Mouth</b> {assetLabel(f.mouth)}</span>
            <span><b>Cost</b> {spec.cost ? assetLabel(spec.cost) : '—'}</span>
            <span><b>Sigils</b> {spec.sigils.length ? spec.sigils.map(assetLabel).join(' + ') : '—'}</span>
          </div>

          <div className="tabs">
            {(['face', 'cost', 'sigils'] as const).map((t) => (
              <button key={t} type="button" className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
            ))}
          </div>

          {tab === 'face' && (
            <div className="death-face">
              <div className="asset-bar">
                <button type="button" onClick={() => set({ face: randomFace() })}>Random face</button>
                {original && <button type="button" onClick={() => set({ face: original })} title="The face of the hand-drawn card">Original face</button>}
                <label className="check" title={canGlow ? "Lights up the eyes with the game's emission mask" : 'These eyes have no glow mask'}>
                  <input type="checkbox" disabled={!canGlow} checked={canGlow && !!spec.glow} onChange={(e) => set({ glow: e.target.checked ? spec.glow ?? GLOW.color : undefined })} />
                  Glowing eyes
                </label>
                {canGlow && spec.glow && <input type="color" value={spec.glow} onChange={(e) => set({ glow: e.target.value })} title="Glow colour" aria-label="Glow colour" />}
              </div>
              {(['head', 'eyes', 'mouth'] as const).map((part) => (
                <div key={part} className="death-part">
                  <h3>{part[0].toUpperCase() + part.slice(1)}</h3>
                  <div className={`asset-grid asset-deathcards death-${part}`}>
                    {DEATH_PARTS[part].map((a) => (
                      <button key={a.key} type="button" className={f[part] === a.key ? 'picked' : ''} onClick={() => setFace({ [part]: a.key })} title={a.key}>
                        <img src={genUrl('deathcards', a.key)} alt={a.key} className="pixelated" />
                        <span>{assetLabel(a.key)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {tab === 'cost' && <AssetPicker folder="costs" items={GEN_ASSETS.costs} value={spec.cost} onPick={(k) => set({ cost: k })} noneLabel="Free" />}
          {tab === 'sigils' && (
            <>
              <p className="muted small">Pick up to two. Click a picked sigil again to remove it.</p>
              <AssetPicker folder="sigils" items={GEN_ASSETS.sigils} value={spec.sigils} onPick={toggleSigil} noneLabel="No sigils" />
            </>
          )}

          <div className="gen-actions">
            <button type="button" className="primary" disabled={!target} onClick={save}>
              {target ? `${replaceId ? 'Update' : 'Save'} pixel front of ${target.card.name}` : 'Choose a card to save to'}
            </button>
            <button type="button" onClick={download}>Download PNG</button>
            {status && <span className="muted">{status}</span>}
          </div>
        </section>
      </div>
    </div>
  );
}
