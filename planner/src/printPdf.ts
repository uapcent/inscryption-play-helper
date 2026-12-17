import { PDFDocument, rgb, type PDFImage } from 'pdf-lib';
import { parseRef } from './data';
import { imageBlob, put } from './exportImages';
import type { CustomImage, ImageRef, Language, ResolvedCard, Side, Variant } from './types';

/**
 * Print-shop PDF for Imprenta Soriano ("Baraja de cartas"): A4 portrait, 9 cards per sheet (3×3),
 * 3 mm bleed per side, cut marks outside the grid, odd pages = fronts, even pages = backs.
 * Backs are placed in mirrored columns so they line up when the sheet is printed double-sided
 * and flipped on the long edge.
 */
export interface CardSize { id: string; label: string; w: number; h: number }

export const CARD_SIZES: CardSize[] = [
  // The hand-drawn pack is 1489×2232 px = 56×87 mm + 3 mm bleed (the Reddit pack's 2.2"×3.43" US game size).
  { id: '56x87', label: '56 × 87 mm (US game, what the art is made for)', w: 56, h: 87 },
  // CrypticCrafter's physical set uses bridge size.
  { id: '57x89', label: '57 × 89 mm (bridge, like CrypticCrafter)', w: 57, h: 89 },
];

const MM = 72 / 25.4;
const PAGE = { w: 210, h: 297 };
const COLS = 3;
const ROWS = 3;
const BLEED = 3;
/** Raster resolution of each card; the shop asks for at least 300. */
const PPI = 400;
const MARK_GAP = 1.5;
const MARK_MAX = 5;

const px = (mm: number) => Math.round((mm / 25.4) * PPI);

async function loadBitmap(blob: Blob) {
  return createImageBitmap(blob);
}

/**
 * Draws one card into a bleed-sized canvas. Hand-drawn art already contains the bleed (2:3 images,
 * frame 1.5 mm inside the trim line), so it fills the whole canvas. Other art (pixel cards, generated
 * cards, uploads) has no bleed: it is fitted inside the trim box and its edge pixels are stretched
 * out to the bleed edge.
 */
async function renderCard(blob: Blob, hasBleed: boolean, size: CardSize): Promise<Blob> {
  const img = await loadBitmap(blob);
  const b = px(BLEED);
  const tw = px(size.w);
  const th = px(size.h);
  const W = tw + 2 * b;
  const H = th + 2 * b;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  // Small images are pixel art: keep their pixels sharp.
  ctx.imageSmoothingEnabled = img.width >= 1000;
  ctx.imageSmoothingQuality = 'high';

  if (hasBleed) {
    const s = Math.max(W / img.width, H / img.height);
    ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
  } else {
    // Fit inside the trim box: a 691×1050 pixel card then has its frame 1.4–2.7 mm inside the cut,
    // like the hand-drawn cards, so a slightly off cut never clips it.
    const s = Math.min(tw / img.width, th / img.height);
    const iw = Math.round(img.width * s);
    const ih = Math.round(img.height * s);
    const ix = Math.round((W - iw) / 2);
    const iy = Math.round((H - ih) / 2);
    ctx.drawImage(img, ix, iy, iw, ih);
    // Stretch the image's edge pixels out to the bleed edge: sides first, then top/bottom across the full width.
    const snap = document.createElement('canvas');
    snap.width = W;
    snap.height = H;
    const sc = snap.getContext('2d')!;
    sc.drawImage(canvas, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(snap, ix, iy, 1, ih, 0, iy, ix, ih);
    ctx.drawImage(snap, ix + iw - 1, iy, 1, ih, ix + iw, iy, W - ix - iw, ih);
    sc.clearRect(0, 0, W, H);
    sc.drawImage(canvas, 0, 0);
    ctx.drawImage(snap, 0, iy, W, 1, 0, 0, W, iy);
    ctx.drawImage(snap, 0, iy + ih - 1, W, 1, 0, iy + ih, W, H - iy - ih);
  }
  img.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((r) => (r ? resolve(r) : reject(new Error('Could not encode JPEG'))), 'image/jpeg', 0.92),
  );
}

/** True when the image already includes the 3 mm bleed (hand-drawn art, or an upload shaped like it). */
async function includesBleed(ref: ImageRef, blob: Blob, images: CustomImage[]) {
  const { set, key } = parseRef(ref);
  if (set === 'hand') return true;
  if (set !== 'custom' || images.find((i) => i.id === key)?.spec) return false;
  const img = await loadBitmap(blob);
  const res = img.width >= 1000 && Math.abs(img.width / img.height - 2 / 3) < 0.006;
  img.close();
  return res;
}

export interface PdfResult { file: string; cards: number; sheets: number; emptySlots: number; missing: string[] }

export async function exportPrintPdf(
  cards: ResolvedCard[],
  language: Language,
  variant: Variant,
  images: CustomImage[],
  size: CardSize,
  onProgress: (msg: string) => void,
): Promise<PdfResult> {
  const dir = `pdf-${language}`;
  const start = await fetch(`/api/export/start?dir=${dir}`, { method: 'POST' });
  if (!start.ok) throw new Error('The export endpoint is not available. Is the app running with npm run dev?');

  // One slot per printed copy, in list order.
  const slots: { card: ResolvedCard; front: ImageRef }[] = [];
  const missing: string[] = [];
  for (const r of cards) {
    if (r.qty <= 0) continue;
    if (!r.front) missing.push(r.card.name);
    else for (let i = 0; i < r.qty; i++) slots.push({ card: r, front: r.front });
  }

  const pdf = await PDFDocument.create();
  pdf.setTitle(`Inscryption cards ${size.id} (${language})`);
  pdf.setCreator('Inscryption print planner');

  // Each distinct image is rasterised and embedded once, then reused for every copy.
  const embedded = new Map<string, PDFImage>();
  const unique = new Set(slots.flatMap((s) => [`front|${s.front}|${s.card.titleEn}`, `back|${s.card.back}`])).size;
  const embed = async (ref: ImageRef, side: Side, titleEn: string) => {
    const key = side === 'front' ? `front|${ref}|${titleEn}` : `back|${ref}`;
    let img = embedded.get(key);
    if (!img) {
      onProgress(`Drawing card ${embedded.size + 1}/${unique}…`);
      const blob = await imageBlob(ref, side, language, titleEn, variant, images);
      const jpg = await renderCard(blob, await includesBleed(ref, blob, images), size);
      img = await pdf.embedJpg(await jpg.arrayBuffer());
      embedded.set(key, img);
    }
    return img;
  };

  const cw = size.w + 2 * BLEED;
  const ch = size.h + 2 * BLEED;
  const x0 = (PAGE.w - COLS * cw) / 2;
  const y0 = (PAGE.h - ROWS * ch) / 2;
  const markLen = Math.min(MARK_MAX, Math.min(x0, y0) - MARK_GAP - 0.5);
  if (markLen < 2) throw new Error(`${size.label} does not fit 3×3 on A4 with bleed and cut marks`);

  // pdf-lib measures from the bottom-left corner in points; layout here is in mm from the top-left.
  const cutMarks = (page: ReturnType<typeof pdf.addPage>) => {
    const line = (xa: number, ya: number, xb: number, yb: number) =>
      page.drawLine({ start: { x: xa * MM, y: (PAGE.h - ya) * MM }, end: { x: xb * MM, y: (PAGE.h - yb) * MM }, thickness: 0.25, color: rgb(0, 0, 0) });
    const xs = Array.from({ length: COLS }, (_, c) => [x0 + c * cw + BLEED, x0 + c * cw + BLEED + size.w]).flat();
    const ys = Array.from({ length: ROWS }, (_, r) => [y0 + r * ch + BLEED, y0 + r * ch + BLEED + size.h]).flat();
    const top = y0 - MARK_GAP;
    const bottom = y0 + ROWS * ch + MARK_GAP;
    const left = x0 - MARK_GAP;
    const right = x0 + COLS * cw + MARK_GAP;
    for (const x of xs) {
      line(x, top - markLen, x, top);
      line(x, bottom, x, bottom + markLen);
    }
    for (const y of ys) {
      line(left - markLen, y, left, y);
      line(right, y, right + markLen, y);
    }
  };

  const perSheet = COLS * ROWS;
  const sheets = Math.ceil(slots.length / perSheet);
  const rows: string[][] = [['sheet', 'position', 'card', 'title', 'back']];
  for (let s = 0; s < sheets; s++) {
    const sheet = slots.slice(s * perSheet, (s + 1) * perSheet);
    const front = pdf.addPage([PAGE.w * MM, PAGE.h * MM]);
    const back = pdf.addPage([PAGE.w * MM, PAGE.h * MM]);
    for (const [i, slot] of sheet.entries()) {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const y = (PAGE.h - (y0 + (row + 1) * ch)) * MM;
      const place = (page: typeof front, img: PDFImage, c: number) =>
        page.drawImage(img, { x: (x0 + c * cw) * MM, y, width: cw * MM, height: ch * MM });
      place(front, await embed(slot.front, 'front', slot.card.titleEn), col);
      place(back, await embed(slot.card.back, 'back', ''), COLS - 1 - col);
      rows.push([String(s + 1), `row ${row + 1}, col ${col + 1}`, slot.card.card.name, language === 'en' ? slot.card.titleEn : slot.card.card.nameEs, slot.card.back]);
    }
    cutMarks(front);
    cutMarks(back);
  }

  onProgress('Writing PDF…');
  const file = `inscryption-${language}-${size.id}.pdf`;
  await put(`${dir}/${file}`, new Blob([(await pdf.save()) as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }));
  const csv = rows.map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\r\n');
  await put(`${dir}/sheets.csv`, new Blob(['﻿' + csv], { type: 'text/csv' }));
  await put(`${dir}/pedido.txt`, orderNote(size, slots.length, sheets));
  return { file: `exports/${dir}/${file}`, cards: slots.length, sheets, emptySlots: sheets * perSheet - slots.length, missing };
}

/** Text for the "Mostrador" field of the order. */
function orderNote(size: CardSize, cards: number, sheets: number) {
  return [
    'Baraja de cartas - opciones del pedido',
    '',
    '¿Quieres que la montemos nosotros?: NO (ya están montadas)',
    `Cantidad de páginas: ${sheets * 2}`,
    'Número de cartas por hoja: 9',
    'Tipo de corte: corte preciso',
    'Esquinas redondeadas: sí, 3 mm',
    '',
    'Texto para el campo "Mostrador":',
    '',
    `Medida final de carta: ${size.w} x ${size.h} mm (no la estándar 63 x 88).`,
    `Montaje A4 vertical, 9 cartas por hoja (3 x 3), sangrado de ${BLEED} mm por lado y marcas de corte.`,
    'Páginas impares = delanteras, páginas pares = traseras (dorsos ya colocados en espejo para doble cara, volteo por el borde largo).',
    'Hay dorsos diferentes: cada trasera va en la misma página que su delantera.',
    'Esquinas redondeadas de 3 mm (el redondeo no está impreso).',
    `Total: ${cards} cartas en ${sheets} hojas (${sheets * 2} páginas).`,
    '',
  ].join('\r\n');
}
