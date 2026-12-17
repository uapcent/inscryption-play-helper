import reference from './data/generator-reference.json';
import { assetUrl, parseRef } from './data';
import { canvasToBlob, renderCard, renderTitled } from './generator/render';
import { localizedSpec } from './generator/spec';
import type { CustomImage, ImageRef, Variant } from './types';

const REFERENCE = reference as Record<string, { frame: string }>;
const cache = new Map<string, Promise<string>>();
/** vladde cards whose title is part of the art (identical in his blank set): shown as they are. */
const TITLE_IN_ART = new Set(['squid_bell', 'squid_cards', 'squid_mirror', 'leshy', 'hungry_child', 'blank']);

// One stable object URL per uploaded image, so the generator's image cache can reuse it.
const blobUrls = new WeakMap<Blob, string>();
/** Resolves "custom:<id>" portraits of generated cards (RenderOptions.customUrl). */
export function customUrlResolver(images: CustomImage[]) {
  return (id: string) => {
    const blob = images.find((i) => i.id === id)?.blob;
    if (!blob) return undefined;
    let url = blobUrls.get(blob);
    if (!url) blobUrls.set(blob, (url = URL.createObjectURL(blob)));
    return url;
  };
}

function cached(key: string, make: () => Promise<HTMLCanvasElement>) {
  let p = cache.get(key);
  if (!p) {
    p = make().then(canvasToBlob).then((b) => URL.createObjectURL(b));
    cache.set(key, p);
    p.catch(() => cache.delete(key));
  }
  return p;
}

/**
 * English rendering of a pixel-art front, or null when the image can't be translated
 * (hand-drawn art, plain uploads): those keep their Spanish image.
 */
export function englishFrontJob(ref: ImageRef, titleEn: string, variant: Variant, images: CustomImage[]) {
  const { set, key } = parseRef(ref);
  if (set === 'pixel' && !TITLE_IN_ART.has(key)) {
    return {
      key: `pixel|${key}|${variant}|${titleEn}`,
      run: () => cached(`pixel|${key}|${variant}|${titleEn}`, () =>
        renderTitled(assetUrl(`blank:${key}`, 'front', variant, 'full'), titleEn, REFERENCE[key]?.frame ?? 'card_empty')),
    };
  }
  if (set === 'custom') {
    const img = images.find((i) => i.id === key);
    if (!img?.spec) return null;
    const spec = localizedSpec(img.spec, 'en', titleEn);
    const k = `custom|${key}|${img.blob.size}|${variant}|${JSON.stringify(spec)}`;
    return { key: k, run: () => cached(k, () => renderCard(spec, { variant, customUrl: customUrlResolver(images) })) };
  }
  return null;
}

/** True when a front can be shown in English. */
export function translatable(ref: ImageRef | null, images: CustomImage[]) {
  if (!ref) return false;
  const { set, key } = parseRef(ref);
  if (set === 'pixel') return !TITLE_IN_ART.has(key);
  return set === 'custom' && !!images.find((i) => i.id === key)?.spec;
}
