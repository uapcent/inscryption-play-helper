import { useEffect, useRef } from 'react';
import type { Variant } from '../types';
import { renderCard } from './render';
import type { GenSpec } from './spec';

/** Live preview of a spec: renders (debounced) into the returned element; errors go to onError. */
export function usePreview(spec: GenSpec, variant: Variant, customUrls: Record<string, string>, onError: (msg: string) => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      renderCard(spec, { variant, customUrl: (id) => customUrls[id] })
        .then((c) => {
          if (cancelled || !ref.current) return;
          c.className = 'gen-canvas';
          ref.current.replaceChildren(c);
        })
        .catch((e) => !cancelled && onError(`Preview failed: ${(e as Error).message}`));
    }, 60);
    return () => { cancelled = true; clearTimeout(t); };
    // The spec is compared by content: callers build a new object on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(spec), variant, customUrls]);
  return ref;
}
