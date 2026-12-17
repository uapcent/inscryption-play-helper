import reference from '../data/generator-reference.json';
import { parseRef } from '../data';
import type { CustomImage, ResolvedCard } from '../types';
import type { GenSpec } from './spec';

/** vladde's cards as generator specs (measured by scripts/calibrate/), keyed by pixel-art key. */
export const REFERENCE = reference as Record<string, Omit<GenSpec, 'name'>>;

/** The generated image behind a card's pixel front, when it was made with the generator. */
export function savedGenerated(r: ResolvedCard, images: Pick<CustomImage, 'id' | 'spec'>[]) {
  const front = r.art.pixel.front;
  const img = front?.startsWith('custom:') ? images.find((i) => i.id === front.slice(7)) : undefined;
  return img?.spec ? { spec: img.spec, id: img.id } : null;
}

/** A card's known look: its saved generator spec, or vladde's version (measured); null when unknown. */
export function knownSpec(r: ResolvedCard, images: Pick<CustomImage, 'id' | 'spec'>[]): GenSpec | null {
  const saved = savedGenerated(r, images);
  if (saved) return saved.spec;
  const pixelKey = r.card.art.pixel.front ? parseRef(r.card.art.pixel.front).key : null;
  return pixelKey && REFERENCE[pixelKey] ? { ...REFERENCE[pixelKey], name: cardTitle(r) } : null;
}

export const cardTitle = (r: ResolvedCard) => (r.card.nameEs || r.card.name).toUpperCase().replace(/\s*\(\?\)\s*/g, '');
