import { assetUrl, parseRef, refLabel, styleLabel } from './data';
import { canvasToBlob, renderCard } from './generator/render';
import { localizedSpec } from './generator/spec';
import { customUrlResolver, englishFrontJob } from './localized';
import type { CustomImage, ImageRef, Language, ResolvedCard, Side, Variant } from './types';

const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
export const safe = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').toLowerCase();

export async function put(path: string, body: Blob | string) {
  const res = await fetch(`/api/export/file?path=${encodeURIComponent(path)}`, { method: 'POST', body });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
}

/** Full-resolution image for a reference, in the export language where possible. */
export async function imageBlob(ref: ImageRef, side: Side, language: Language, titleEn: string, variant: Variant, images: CustomImage[]): Promise<Blob> {
  const { set, key } = parseRef(ref);
  if (side === 'front' && language === 'en') {
    const job = englishFrontJob(ref, titleEn, variant, images);
    if (job) return (await fetch(await job.run())).blob();
  }
  if (set === 'custom') {
    const img = images.find((i) => i.id === key);
    if (!img) throw new Error('uploaded image was deleted');
    // Generated cards are redrawn so they follow the current edge setting.
    if (img.spec && side === 'front') return canvasToBlob(await renderCard(localizedSpec(img.spec, 'es'), { variant, customUrl: customUrlResolver(images) }));
    return img.blob;
  }
  const res = await fetch(assetUrl(ref, side, variant, 'full'));
  if (!res.ok) throw new Error(`could not load ${ref}`);
  return res.blob();
}

export interface ExportResult { fronts: number; backs: number; copies: number; missing: string[]; untranslated: number }

/**
 * Writes every card that will be printed into exports/<language>/:
 *   fronts/<nnn>_<card>.png   one file per card (print it "copies" times)
 *   backs/<back>.png          each back once
 *   print-list.csv            front file, back file, copies, card, style
 */
export async function exportImages(
  cards: ResolvedCard[],
  language: Language,
  variant: Variant,
  images: CustomImage[],
  onProgress: (done: number, total: number) => void,
): Promise<ExportResult> {
  const printed = cards.filter((r) => r.qty > 0);
  const names = Object.fromEntries(images.map((i) => [i.id, i.name]));
  const start = await fetch(`/api/export/start?lang=${language}`, { method: 'POST' });
  if (!start.ok) throw new Error('The export endpoint is not available. Is the app running with npm run dev?');

  const backs = new Map<ImageRef, string>();
  const rows: string[][] = [['front', 'back', 'copies', 'card', 'title', 'style', 'translated']];
  const missing: string[] = [];
  let fronts = 0;
  let copies = 0;
  let untranslated = 0;

  for (const [i, r] of printed.entries()) {
    onProgress(i, printed.length);
    if (!r.front) {
      missing.push(r.card.name);
      rows.push(['', '', String(r.qty), r.card.name, '', 'NO ART', '']);
      continue;
    }
    const translated = language === 'es' || !!englishFrontJob(r.front, r.titleEn, variant, images);
    if (!translated) untranslated++;
    const front = await imageBlob(r.front, 'front', language, r.titleEn, variant, images);
    const frontFile = `fronts/${String(i + 1).padStart(3, '0')}_${safe(r.card.name)}${r.card.pile === 'Main' ? '' : `_${safe(r.card.pile)}`}.${EXT[front.type] ?? 'png'}`;
    await put(`${language}/${frontFile}`, front);

    let backFile = backs.get(r.back);
    if (!backFile) {
      const back = await imageBlob(r.back, 'back', language, '', variant, images);
      backFile = `backs/${safe(refLabel(r.back, names))}.${EXT[back.type] ?? 'png'}`;
      await put(`${language}/${backFile}`, back);
      backs.set(r.back, backFile);
    }
    rows.push([frontFile, backFile, String(r.qty), r.card.name, language === 'en' ? r.titleEn : r.card.nameEs, styleLabel(r.style), translated ? 'yes' : 'no (Spanish art)']);
    fronts++;
    copies += r.qty;
  }
  onProgress(printed.length, printed.length);

  const csv = rows.map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\r\n');
  await put(`${language}/print-list.csv`, new Blob(['﻿' + csv], { type: 'text/csv' }));
  return { fronts, backs: backs.size, copies, missing, untranslated };
}
