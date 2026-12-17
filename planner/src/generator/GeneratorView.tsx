import { useMemo, useRef, useState } from 'react';
import { downloadBlob, useStore } from '../store';
import type { CustomImage, ResolvedCard } from '../types';
import { GEN_ASSETS, assetLabel, genUrl, hasGlow } from './assets';
import { AssetPicker } from './AssetPicker';
import { GLOW } from './layout';
import { canvasToBlob, renderCard } from './render';
import { EMPTY_SPEC, FRAME_LABELS, localizedSpec, tribesOf, tribeValue, type GenSpec } from './spec';
import { usePreview } from './usePreview';
import { PageHeader } from '../layout/PageHeader';
import { REFERENCE, cardTitle, knownSpec, savedGenerated } from './known';

const PORTRAITS = new Set(GEN_ASSETS.portraits.map((p) => p.key));

// English card name -> portrait texture, where the texture name differs from the card name.
const PORTRAIT_ALIASES: Record<string, string> = {
  'Aquasquirrels': 'aquasquirrel', 'Squirrels': 'squirrel', 'Dire Wolf Pup': 'direwolfcub', 'Dire Wolf': 'direwolf',
  'Flying Ant': 'antflying', 'Worker Ant': 'ant', 'Stoat (Natural)': 'stoat', 'Wild Bull': 'bull',
  'Great Kraken': 'kraken', 'Pelt Lice (new sigil)': 'lice', 'Zombie Parrot': 'skeletonparrot',
  'Skeleton Crew': 'skeletonpirate', 'Moose Buck': 'moose', 'Great White': 'shark', 'Broken Egg': 'brokenegg',
  'Elk': 'deer', 'Elk Fawn': 'deercub', 'Golden Pelt': 'pelt_golden', 'Rabbit Pelt': 'pelt_hare', 'Wolf Pelt': 'pelt_wolf',
  'Mud Turtle': 'mudturtle', 'Turkey Vulture': 'vulture', 'River Otter': 'otter', 'River Snapper': 'turtle',
  'Corpse Maggots': 'maggots', 'Black Goat': 'goat', 'Pack Mule': 'mule', 'Strange Larva': 'mothman_1',
  'Strange Pupa': 'mothman_2', 'Mothman': 'mothman_3', 'Wriggling Tail': 'skink_tail', 'Vertebrae': '',
};

function guessPortrait(name: string): string | null {
  const alias = PORTRAIT_ALIASES[name];
  const key = `portrait_${alias ?? name.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z]/g, '')}`;
  return alias !== '' && PORTRAITS.has(key) ? key : null;
}

/** Starting spec for a card: its saved generator spec, vladde's version, or a guess. */
function initialSpec(r: ResolvedCard | undefined, images: Pick<CustomImage, 'id' | 'spec'>[]): { spec: GenSpec; replaceId?: string } {
  if (!r) return { spec: EMPTY_SPEC };
  const saved = savedGenerated(r, images);
  if (saved) return { spec: saved.spec, replaceId: saved.id };
  const known = knownSpec(r, images);
  if (known) return { spec: known };
  const name = cardTitle(r);
  const frame = r.card.type === 'Rare creature' ? 'card_empty_rare' : r.card.type === 'Item' ? 'card_terrain_empty' : 'card_empty';
  return { spec: { ...EMPTY_SPEC, name, frame, portrait: guessPortrait(r.card.name) } };
}

interface Props {
  cards: ResolvedCard[];
  targetId: string | null;
  onTargetChange: (id: string | null) => void;
}

export function GeneratorView({ cards, targetId, onTargetChange }: Props) {
  const store = useStore();
  const { state, images, customUrls } = store;
  const target = cards.find((r) => r.card.id === targetId);
  const [{ spec, replaceId }, setDraft] = useState(() => initialSpec(target, images));
  const [tab, setTab] = useState<'portrait' | 'sigils' | 'tribe' | 'cost'>('portrait');
  const [status, setStatus] = useState('');
  const uploadRef = useRef<HTMLInputElement>(null);

  // Switching the target card loads its starting spec.
  const [lastTarget, setLastTarget] = useState(targetId);
  if (lastTarget !== targetId) {
    setLastTarget(targetId);
    setDraft(initialSpec(target, images));
    setStatus('');
  }

  const set = (patch: Partial<GenSpec>) => setDraft((d) => ({ ...d, spec: { ...d.spec, ...patch } }));
  const customUrl = (id: string) => customUrls[id];
  /** What the preview and downloads show: the spec in the selected card language. */
  const shown = localizedSpec(spec, state.language, target?.titleEn ?? '');

  const previewRef = usePreview(shown, state.variant, customUrls, setStatus);

  const sortedCards = useMemo(
    () => [...cards].sort((a, b) => Number(!!a.art.pixel.front) - Number(!!b.art.pixel.front) || a.card.order - b.card.order),
    [cards],
  );

  const save = async () => {
    if (!target) return;
    const blob = await canvasToBlob(await renderCard(spec, { variant: state.variant, customUrl }));
    const ref = store.saveGenerated(blob, `${spec.name || target.card.name} (generated)`, spec, replaceId);
    store.setArt(target.card.id, 'pixel', 'front', ref);
    setDraft((d) => ({ ...d, replaceId: ref.slice(7) }));
    setStatus(`Saved as the pixel-art front of ${target.card.name} (both languages).`);
  };
  const download = async () => {
    const blob = await canvasToBlob(await renderCard(shown, { variant: state.variant, customUrl }));
    downloadBlob(blob, `${(shown.name || 'card').toLowerCase().replace(/[^a-z0-9]+/gi, '_')}_${state.language}.png`);
  };
  const uploadPortrait = async (file: File | undefined) => {
    if (!file) return;
    const ref = await store.addImage(file);
    set({ portrait: ref });
  };

  const toggleSigil = (key: string | null) => {
    if (!key) return set({ sigils: [] });
    const has = spec.sigils.includes(key);
    set({ sigils: has ? spec.sigils.filter((s) => s !== key) : [...spec.sigils, key].slice(-2) });
  };

  const tribes = tribesOf(spec);
  const toggleTribe = (key: string | null) => {
    if (!key) return set({ tribe: null });
    set({ tribe: tribeValue(tribes.includes(key) ? tribes.filter((t) => t !== key) : [...tribes, key]) });
  };

  const portraitIsCustom = spec.portrait?.startsWith('custom:');
  const canGlow = hasGlow(spec.portrait);
  const isIcon = spec.attack?.startsWith('icon:');

  return (
    <div className="page">
      <PageHeader title="Card generator" subtitle="Pixel-art cards in vladde's style, built from the game's own textures." />
      <div className="page-body generator">
        <section className="gen-preview">
          <div ref={previewRef} className="gen-canvas-wrap" />
          <p className="muted small">
            Drawn like vladde's cards: 125×190 game card enlarged, cost, sigils, stats and name at full size.
            Edges follow the “Pixel art edges” setting.
          </p>
        </section>

        <section className="gen-form">
          <label className="field">
            <span>Save to card</span>
            <select value={targetId ?? ''} onChange={(e) => onTargetChange(e.target.value || null)}>
              <option value="">— none (download only) —</option>
              {sortedCards.map((r) => (
                <option key={r.card.id} value={r.card.id}>
                  {r.art.pixel.front ? '' : '• '}{r.card.name}{r.card.pile !== 'Main' ? ` (${r.card.pile})` : ''}
                </option>
              ))}
            </select>
            <small className="muted">• = no pixel art yet</small>
          </label>

          <div className="gen-row">
            <label className="field grow">
              <span>Name (Español)</span>
              <input type="text" value={spec.name} onChange={(e) => set({ name: e.target.value })} placeholder="NOMBRE" />
            </label>
            <label className="field grow">
              <span>Name (English)</span>
              <input type="text" value={spec.nameEn ?? ''} onChange={(e) => set({ nameEn: e.target.value || undefined })} placeholder={target?.titleEn || 'NAME'} />
            </label>
            <label className="field">
              <span>Frame</span>
              <select value={spec.frame} onChange={(e) => set({ frame: e.target.value })}>
                {GEN_ASSETS.frames.map((f) => <option key={f.key} value={f.key}>{FRAME_LABELS[f.key] ?? assetLabel(f.key)}</option>)}
              </select>
            </label>
          </div>

          <div className="gen-row">
            <label className="field">
              <span>Attack</span>
              <div className="gen-stat">
                <select value={isIcon ? spec.attack! : spec.attack === null ? 'none' : 'number'} onChange={(e) => {
                  const v = e.target.value;
                  set({ attack: v === 'number' ? '0' : v === 'none' ? null : v });
                }}>
                  <option value="number">Number</option>
                  {GEN_ASSETS.stats.map((s) => <option key={s.key} value={`icon:${s.key.replace('_stat_icon', '')}`}>Icon: {assetLabel(s.key)}</option>)}
                  <option value="none">None</option>
                </select>
                {!isIcon && spec.attack !== null && (
                  <input type="number" min={0} max={99} value={spec.attack} onChange={(e) => set({ attack: String(Math.max(0, e.target.valueAsNumber || 0)) })} />
                )}
              </div>
            </label>
            <label className="field">
              <span>Health</span>
              <input type="number" min={0} max={99} value={spec.health ?? ''} placeholder="–"
                onChange={(e) => set({ health: e.target.value === '' ? null : String(Math.max(0, e.target.valueAsNumber || 0)) })} />
            </label>
            <label className="field">
              <span>Start from</span>
              <select value="" onChange={(e) => e.target.value && setDraft((d) => ({ ...d, spec: { ...REFERENCE[e.target.value], name: d.spec.name, nameEn: d.spec.nameEn } }))}>
                <option value="">vladde card…</option>
                {Object.keys(REFERENCE).map((k) => <option key={k} value={k}>{k.replace(/_/g, ' ')}</option>)}
              </select>
            </label>
          </div>

          <div className="field">
            <span>Description <small className="muted">(optional, replaces the stats look; Enter = new line, leading spaces indent to avoid the claw and heart)</small></span>
            <div className="gen-row">
              <textarea className="grow" rows={3} value={spec.description ?? ''} aria-label="Description (Español)" placeholder="Español: p. ej. LAS CARTAS DE TU ADVERSARIO…"
                onChange={(e) => set({ description: e.target.value || undefined })} />
              <textarea className="grow" rows={3} value={spec.descriptionEn ?? ''} aria-label="Description (English)" placeholder="English (empty = same as Spanish): YOUR ADVERSARY'S CARDS…"
                onChange={(e) => set({ descriptionEn: e.target.value || undefined })} />
            </div>
          </div>

          <div className="gen-summary">
            <span><b>Portrait</b> {spec.portrait ? (portraitIsCustom ? 'uploaded' : assetLabel(spec.portrait)) : '—'}{canGlow && spec.glow ? ' (glowing eyes)' : ''}</span>
            <span><b>Tribe</b> {tribes.length ? tribes.map(assetLabel).join(' + ') : '—'}</span>
            <span><b>Cost</b> {spec.cost ? assetLabel(spec.cost) : '—'}</span>
            <span><b>Sigils</b> {spec.sigils.length ? spec.sigils.map(assetLabel).join(' + ') : '—'}</span>
          </div>

          <div className="tabs">
            {(['portrait', 'sigils', 'tribe', 'cost'] as const).map((t) => (
              <button key={t} type="button" className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
            ))}
          </div>

          {tab === 'portrait' && (
            <AssetPicker folder="portraits" items={GEN_ASSETS.portraits.filter((p) => p.w >= 100)} value={spec.portrait}
              onPick={(k) => set({ portrait: k })} noneLabel="No portrait"
              extra={<>
                <button type="button" onClick={() => uploadRef.current?.click()} title="Drawn on the game grid inside the portrait area (114×94 pixels); larger images are shrunk to fit">Upload portrait…</button>
                <input ref={uploadRef} type="file" accept="image/png" hidden onChange={(e) => { uploadPortrait(e.target.files?.[0]); e.target.value = ''; }} />
                <label className="check" title={canGlow ? "Lights up the eyes with the game's emission mask" : 'This portrait has no glow mask in the game'}>
                  <input type="checkbox" disabled={!canGlow} checked={canGlow && !!spec.glow} onChange={(e) => set({ glow: e.target.checked ? spec.glow ?? GLOW.color : undefined })} />
                  Glowing eyes
                </label>
                {canGlow && spec.glow && (
                  <input type="color" value={spec.glow} onChange={(e) => set({ glow: e.target.value })} title="Glow colour" aria-label="Glow colour" />
                )}
              </>} />
          )}
          {tab === 'sigils' && (
            <>
              <p className="muted small">Pick up to two. Click a picked sigil again to remove it. Order: first bottom-left, second top-right.</p>
              <AssetPicker folder="sigils" items={GEN_ASSETS.sigils} value={spec.sigils} onPick={toggleSigil} noneLabel="No sigils"
                extra={<span className="gen-chips">{spec.sigils.map((s) => (
                  <button key={s} type="button" onClick={() => toggleSigil(s)} title="Remove">
                    <img src={genUrl('sigils', s)} alt="" className="pixelated" /> ×
                  </button>
                ))}</span>} />
            </>
          )}
          {tab === 'tribe' && (
            <>
              <p className="muted small">Usually one. Click more to add them (Amalgam, Hydra); click a picked tribe again to remove it.</p>
              <AssetPicker folder="tribes" items={GEN_ASSETS.tribes} value={tribes} onPick={toggleTribe} noneLabel="No tribe" />
            </>
          )}
          {tab === 'cost' && <AssetPicker folder="costs" items={GEN_ASSETS.costs} value={spec.cost} onPick={(k) => set({ cost: k })} noneLabel="Free" />}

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
