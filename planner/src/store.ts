import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { get, set } from 'idb-keyval';
import { CARDS, defaultBacks, newCustomCard } from './data';
import type { Card, CardOverride, CustomImage, Language, ImageRef, Persisted, PresetId, Side, StyleId, Variant } from './types';
import type { GenSpec } from './generator/spec';

const DEFAULT_STATE: Persisted = { version: 2, preset: 'base_reddit', variant: 'border', preferredStyle: 'hand', language: 'es', overrides: {}, customCards: [] };

interface ExportFile {
  app: 'inscryption-cards';
  version: number;
  exportedAt: string;
  state: Persisted;
  images: { id: string; name: string; dataUrl: string; spec?: GenSpec }[];
}

/**
 * Upgrades saved/exported state from older versions.
 * v1 had a single front/back per card with bare pixel-art keys ("adder", backs: "common").
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped data from older saves
function migrate(s: any): Persisted {
  if (!s) return DEFAULT_STATE;
  if (s.version === 1) {
    const toRef = (k: string) => (k.startsWith('custom:') ? k : `pixel:${k}`);
    const overrides: Record<string, CardOverride> = {};
    for (const [id, { front, back, ...rest }] of Object.entries<Record<string, unknown>>(s.overrides ?? {})) {
      const o: CardOverride = { ...rest };
      const pixel: { front?: ImageRef | null; back?: ImageRef } = {};
      if (front !== undefined) pixel.front = front === null ? null : toRef(front as string);
      if (back !== undefined) pixel.back = toRef(back as string);
      if (!isEmpty(pixel)) o.art = { pixel };
      overrides[id] = o;
    }
    return { ...DEFAULT_STATE, preset: s.preset ?? DEFAULT_STATE.preset, variant: s.variant ?? DEFAULT_STATE.variant, overrides };
  }
  // Per-card style choices are gone: every card follows the preferred style. Drop old ones.
  const overrides: Record<string, CardOverride> = {};
  for (const [id, o] of Object.entries<CardOverride & { style?: unknown }>(s.overrides ?? {})) {
    const { style: _style, ...rest } = o;
    if (!isEmpty(rest)) overrides[id] = rest;
  }
  return { ...DEFAULT_STATE, ...s, overrides, version: 2 };
}

const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

const isEmpty = (o: object) => Object.keys(o).length === 0;

/** JSON with sorted keys, so equal data always gives the same text. */
const stable = (v: unknown): string =>
  JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x));
const fingerprint = (state: Persisted, images: CustomImage[]) =>
  stable(state) + '|' + images.map((i) => `${i.id}:${i.name}:${i.blob.size}:${stable(i.spec ?? null)}`).join(',');

async function buildExport(state: Persisted, images: CustomImage[]): Promise<ExportFile> {
  return {
    app: 'inscryption-cards',
    version: 2,
    exportedAt: new Date().toISOString(),
    state,
    images: await Promise.all(images.map(async (i) => ({ id: i.id, name: i.name, spec: i.spec, dataUrl: await blobToDataUrl(i.blob) }))),
  };
}

async function parseExport(data: ExportFile) {
  if (data.app !== 'inscryption-cards' || !data.state) throw new Error('Not an Inscryption Cards export file');
  const images: CustomImage[] = await Promise.all(
    (data.images ?? []).map(async (i) => ({ id: i.id, name: i.name, spec: i.spec, blob: await (await fetch(i.dataUrl)).blob() })),
  );
  return { state: migrate(data.state), images, savedAt: data.exportedAt };
}

/** The copy saved in the project (data/memory), or null when there is none or the dev server can't serve it. */
async function fetchMemory() {
  try {
    const res = await fetch('/api/memory');
    if (!res.ok) return null;
    return await parseExport(await res.json());
  } catch {
    return null;
  }
}

/** Applies a patch to one card's override; undefined values remove keys, empty objects are dropped. */
function updateOverride(overrides: Record<string, CardOverride>, id: string, fn: (o: CardOverride) => CardOverride) {
  const next = fn(structuredClone(overrides[id] ?? {}));
  for (const k of Object.keys(next) as (keyof CardOverride)[]) if (next[k] === undefined) delete next[k];
  if (next.art) {
    for (const style of Object.keys(next.art) as StyleId[]) {
      const a = next.art[style]!;
      for (const k of Object.keys(a) as Side[]) if (a[k] === undefined) delete a[k];
      if (isEmpty(a)) delete next.art[style];
    }
    if (isEmpty(next.art)) delete next.art;
  }
  const out = { ...overrides };
  if (isEmpty(next)) delete out[id];
  else out[id] = next;
  return out;
}

export function useAppStore() {
  const [state, setState] = useState<Persisted>(DEFAULT_STATE);
  const [images, setImages] = useState<CustomImage[]>([]);
  const [loaded, setLoaded] = useState(false);

  /** Fingerprint of what was last saved to / loaded from memory (data/memory), to show unsaved changes. */
  const [memoryKey, setMemoryKey] = useState<string | null>(null);
  const [memorySavedAt, setMemorySavedAt] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [s, i] = await Promise.all([get('state'), get<CustomImage[]>('images')]).catch((e) => {
        console.error('Could not load saved data', e);
        return [undefined, undefined];
      });
      const memory = await fetchMemory();
      if (!s && !i?.length && memory) {
        // Nothing in this browser yet: start from the copy saved in the project.
        setState(memory.state);
        setImages(memory.images);
      } else {
        setState(migrate(s));
        if (i) setImages(i);
      }
      if (memory) {
        setMemoryKey(fingerprint(memory.state, memory.images));
        setMemorySavedAt(memory.savedAt);
      }
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (loaded) set('state', state).catch((e) => console.error('Could not save state', e));
  }, [state, loaded]);
  useEffect(() => {
    if (loaded) set('images', images).catch((e) => console.error('Could not save images', e));
  }, [images, loaded]);

  const customUrls = useMemo(
    () => Object.fromEntries(images.map((i) => [i.id, URL.createObjectURL(i.blob)])) as Record<string, string>,
    [images],
  );
  useEffect(() => () => Object.values(customUrls).forEach((u) => URL.revokeObjectURL(u)), [customUrls]);

  const setPreset = useCallback((preset: PresetId) => setState((s) => ({ ...s, preset })), []);
  const setVariant = useCallback((variant: Variant) => setState((s) => ({ ...s, variant })), []);
  const setPreferredStyle = useCallback((preferredStyle: StyleId) => setState((s) => ({ ...s, preferredStyle })), []);
  const setLanguage = useCallback((language: Language) => setState((s) => ({ ...s, language })), []);

  type Simple = Pick<CardOverride, 'qty' | 'verified' | 'note' | 'titleEn'>;
  const patchCard = useCallback(
    (id: string, patch: Partial<Simple>) =>
      setState((s) => ({ ...s, overrides: updateOverride(s.overrides, id, (o) => ({ ...o, ...patch })) })),
    [],
  );
  /** Sets one art slot; undefined restores the default image for that slot. */
  const setArt = useCallback(
    (id: string, style: StyleId, side: Side, ref: ImageRef | null | undefined) =>
      setState((s) => ({
        ...s,
        overrides: updateOverride(s.overrides, id, (o) => ({
          ...o,
          art: { ...o.art, [style]: { ...o.art?.[style], [side]: ref } },
        })),
      })),
    [],
  );
  const resetCard = useCallback(
    (id: string) => setState((s) => ({ ...s, overrides: updateOverride(s.overrides, id, () => ({})) })),
    [],
  );
  const resetAll = useCallback(() => setState((s) => ({ ...s, overrides: {} })), []);

  /** Adds an empty card of this type at the end of its category; returns its id. */
  const addCustomCard = useCallback((type: string) => {
    const card = newCustomCard(type, CARDS.length + Date.now());
    setState((s) => ({ ...s, customCards: [...s.customCards, card] }));
    return card.id;
  }, []);
  const updateCustomCard = useCallback((id: string, patch: Partial<Pick<Card, 'name' | 'nameEs' | 'type' | 'pile' | 'notes'>>) => {
    setState((s) => ({
      ...s,
      customCards: s.customCards.map((c) => {
        if (c.id !== id) return c;
        const next = { ...c, ...patch };
        if (patch.type && patch.type !== c.type) {
          // Keep default backs in line with the type.
          const backs = defaultBacks(patch.type);
          next.art = { pixel: { ...c.art.pixel, back: backs.pixel }, hand: { ...c.art.hand, back: backs.hand } };
        }
        return next;
      }),
    }));
  }, []);
  const deleteCustomCard = useCallback((id: string) => {
    setState((s) => {
      const overrides = { ...s.overrides };
      delete overrides[id];
      return { ...s, overrides, customCards: s.customCards.filter((c) => c.id !== id) };
    });
  }, []);

  const addImage = useCallback(async (file: File) => {
    const img: CustomImage = { id: crypto.randomUUID(), name: file.name.replace(/\.[^.]+$/, ''), blob: file };
    setImages((list) => [...list, img]);
    return `custom:${img.id}`;
  }, []);
  /** Stores a generated card image; replaces the previous image with the same id when editing. */
  const saveGenerated = useCallback((blob: Blob, name: string, spec: GenSpec, replaceId?: string) => {
    const img: CustomImage = { id: replaceId ?? crypto.randomUUID(), name, blob, spec };
    setImages((list) => (replaceId && list.some((i) => i.id === replaceId) ? list.map((i) => (i.id === replaceId ? img : i)) : [...list, img]));
    return `custom:${img.id}`;
  }, []);
  const removeImage = useCallback((id: string) => setImages((list) => list.filter((i) => i.id !== id)), []);

  const exportJson = useCallback(
    async () => new Blob([JSON.stringify(await buildExport(state, images), null, 2)], { type: 'application/json' }),
    [state, images],
  );

  const importJson = useCallback(async (file: File) => {
    const data = await parseExport(JSON.parse(await file.text()));
    setState(data.state);
    setImages(data.images);
  }, []);

  /** Writes everything to data/memory in the project (dev server endpoint, see scripts/memory-plugin.ts). */
  const saveToMemory = useCallback(async () => {
    const data = await buildExport(state, images);
    const res = await fetch('/api/memory', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
    setMemoryKey(fingerprint(state, images));
    setMemorySavedAt(data.exportedAt);
  }, [state, images]);

  const loadFromMemory = useCallback(async () => {
    const memory = await fetchMemory();
    if (!memory) throw new Error('Nothing saved to memory yet');
    setState(memory.state);
    setImages(memory.images);
    setMemoryKey(fingerprint(memory.state, memory.images));
    setMemorySavedAt(memory.savedAt);
  }, []);

  const memory = {
    savedAt: memorySavedAt,
    unsaved: memoryKey === null ? true : memoryKey !== fingerprint(state, images),
  };

  return {
    loaded, state, images, customUrls,
    setPreset, setVariant, setPreferredStyle, setLanguage, patchCard, setArt, resetCard, resetAll,
    addCustomCard, updateCustomCard, deleteCustomCard,
    addImage, saveGenerated, removeImage, exportJson, importJson,
    memory, saveToMemory, loadFromMemory,
  };
}

export type AppStore = ReturnType<typeof useAppStore>;

export const StoreContext = createContext<AppStore | null>(null);

export function useStore() {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore must be used inside StoreContext');
  return s;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
