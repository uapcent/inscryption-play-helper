import { parseRef } from '../data';
import { useImageUrl } from '../useImageUrl';
import type { Card, ImageRef, ImageSize, Side } from '../types';

/** Pixel-art sets are scaled with hard edges; photos and drawings smoothly. */
const renderClass = (ref: ImageRef | null) => (ref && ['pixel', 'blank'].includes(parseRef(ref).set) ? ' pixelated' : '');

interface FaceProps {
  card: Card;
  imageRef: ImageRef | null;
  side: Side;
  size?: ImageSize;
  /** English title, for showing pixel-art fronts in English. */
  titleEn?: string;
}

/** Shows a card image, or a text placeholder when there is no art for it. */
export function CardFace({ card, imageRef, side, size, titleEn }: FaceProps) {
  const url = useImageUrl(imageRef, side, size, titleEn);
  if (url) return <img className={`card-img${renderClass(imageRef)}`} src={url} alt={`${card.name} (${side})`} loading="lazy" draggable={false} />;
  return (
    <div className="card-placeholder">
      <span className="ph-type">{card.type}</span>
      <strong>{card.name}</strong>
      {card.nameEs && <em>{card.nameEs}</em>}
      <span className="ph-missing">{imageRef ? 'image not found' : `no ${side} art`}</span>
    </div>
  );
}

/** Small thumbnail for an image reference, used in pickers and the print list. */
export function Thumb({ imageRef, side, title, titleEn }: { imageRef: ImageRef | null; side: Side; title?: string; titleEn?: string }) {
  const url = useImageUrl(imageRef, side, 'thumb', titleEn);
  return url ? (
    <img className={`thumb${renderClass(imageRef)}`} src={url} alt={title ?? imageRef ?? ''} title={title} loading="lazy" draggable={false} />
  ) : (
    <div className="thumb thumb-empty" title={title}>?</div>
  );
}
