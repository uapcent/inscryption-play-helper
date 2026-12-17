import { useEffect, useState } from 'react';
import { assetUrl, parseRef } from './data';
import { englishFrontJob } from './localized';
import { useStore } from './store';
import type { ImageRef, ImageSize, Side } from './types';

/**
 * URL of an image reference. Pass `titleEn` for card fronts: in English mode pixel-art fronts are
 * re-titled (shown in Spanish until the English version is ready).
 */
export function useImageUrl(ref: ImageRef | null, side: Side, size: ImageSize = 'thumb', titleEn?: string): string | null {
  const { state, customUrls, images } = useStore();
  const job = state.language === 'en' && side === 'front' && ref && titleEn !== undefined
    ? englishFrontJob(ref, titleEn, state.variant, images)
    : null;
  const [english, setEnglish] = useState<{ key: string; url: string } | null>(null);

  useEffect(() => {
    if (!job) return;
    let cancelled = false;
    job.run().then((url) => !cancelled && setEnglish({ key: job.key, url })).catch((e) => console.error('English render failed', e));
    return () => { cancelled = true; };
    // job.key identifies the job
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.key]);

  if (job && english?.key === job.key) return english.url;
  if (!ref) return null;
  const { set, key } = parseRef(ref);
  if (set === 'custom') return customUrls[key] ?? null;
  return assetUrl(ref, side, state.variant, size);
}
