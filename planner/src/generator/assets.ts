import manifest from '../data/generator-assets.json';
import accentsMeta from '../data/generator-accents.json';

export interface GenAsset { key: string; w: number; h: number }
export const GEN_ASSETS = manifest as Record<'frames' | 'portraits' | 'emission' | 'sigils' | 'costs' | 'tribes' | 'stats' | 'deathcards' | 'items', GenAsset[]>;

/** Game portraits with an emission mask (glowing eyes), stored under the portrait's key. */
const EMISSION = new Set(GEN_ASSETS.emission?.map((e) => e.key));
export const hasGlow = (portrait: string | null) => !!portrait && EMISSION.has(portrait);

/** Death card portrait parts by kind; eyes have a glow mask under "<key>_emission". */
const deathParts = (kind: 'head' | 'eyes' | 'mouth') =>
  (GEN_ASSETS.deathcards ?? []).filter((a) => a.key.startsWith(`deathcard_${kind}_`) && !a.key.endsWith('_emission'));
export const DEATH_PARTS = { head: deathParts('head'), eyes: deathParts('eyes'), mouth: deathParts('mouth') };
const DEATH_EMISSION = new Set(GEN_ASSETS.deathcards?.filter((a) => a.key.endsWith('_emission')).map((a) => a.key.replace(/_emission$/, '')));
export const eyesGlow = (eyes: string) => DEATH_EMISSION.has(eyes);

export interface AccentGlyph { file: string; capHeight: number; top: number; bottom: number; width: number }
/** Accented capitals cut from vladde's titles (the font file has none). */
export const ACCENTS = accentsMeta as Record<string, AccentGlyph>;

const base = `${import.meta.env.BASE_URL}gen/`;
export const genUrl = (folder: string, key: string) => `${base}${folder}/${key}.png`;

const images = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(url: string): Promise<HTMLImageElement> {
  let p = images.get(url);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Could not load ${url}`));
      img.src = url;
    });
    images.set(url, p);
    p.catch(() => images.delete(url));
  }
  return p;
}

export const FONT_FAMILY = 'InscryptionHeavyweight';
let fontReady: Promise<void> | null = null;
export function loadFont() {
  fontReady ??= new FontFace(FONT_FAMILY, `url(${base}heavyweight.ttf)`).load().then((f) => {
    document.fonts.add(f);
  });
  return fontReady;
}

/** Readable label for a texture key ("ability_deathtouch" -> "deathtouch"). */
export const assetLabel = (key: string) =>
  key.replace(/^(portrait_|ability_|cost_|tribeicon_|card_|deathcard_(head|eyes|mouth)_)/, '').replace(/_stat_icon$/, '').replace(/_/g, ' ');
