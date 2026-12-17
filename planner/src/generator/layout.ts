/**
 * Card layout, measured from vladde's pixel cards (scripts/calibrate/).
 *
 * The game card is 125x190 ("native"). vladde's cards are 691x1050 ("hi-res"): the native card
 * (frame, tribe watermark, portrait) is enlarged with nearest-neighbour, then cost, sigils,
 * stats and the name are drawn on top at hi-res.
 */
export const NATIVE = { w: 125, h: 190 };
export const HIRES = { w: 691, h: 1050 };

/** Text colour per frame (name, stats, description); black when not listed. */
export const TEXT_COLORS: Record<string, string> = {
  card_empty_rare_colored: 'rgb(98, 202, 153)', // the frame's own vine green
};

/** Glowing eyes: default colour, and the soft halo drawn around them at hi-res (blur radius in px, strength 0-1). */
export const GLOW = { color: '#fff1c4', blur: 14, strength: 0.85 };

/** Colour vladde's "border" variant fills the transparent card corners with. */
export const BORDER_FILL = 'rgb(174, 144, 161)';

export interface Rect { x: number; y: number; w: number; h: number }

export const LAYOUT = {
  /**
   * Native. Portrait area; game portraits are exactly 114x94. Other images are centred in it
   * (shrunk to fit when larger); full-card (125x190) portraits are drawn at 0,0.
   */
  portrait: { x: 6, y: 33, w: 114, h: 94 },
  /**
   * Native, drawn under the portrait at 40% opacity. One slot per tribe, filled in order: single-tribe
   * cards use the first; Amalgam (vladde) shows all five, three across the top and two lower down.
   */
  tribe: {
    opacity: 0.4,
    slots: [
      { x: -2, y: 1, w: 46, h: 63 },
      { x: 40, y: 1, w: 46, h: 63 },
      { x: 81, y: 2, w: 46, h: 63 },
      { x: 16, y: 82, w: 46, h: 63 },
      { x: 63, y: 83, w: 46, h: 63 },
    ] as Rect[],
  },
  /**
   * Native, inside the 114x94 portrait. Death card portraits: the game only has the parts (head = hair/hat
   * with a hole for the face, eyes and mouth = black blocks with the features cut out), so the silhouette
   * under them (face, neck, shoulders) is drawn here, shaped after the Reddit hand-drawn death cards.
   * The face also fills each head's hole row by row (`fillRows`, up to `fillMax` pixels wide).
   * Eyes and mouth are centred on `cx`; they cut through the silhouette so the card shows through.
   */
  deathFace: {
    cx: 57.5,
    eyesY: 46,
    mouthY: 66,
    face: { x: 35, y: 30, w: 45, h: 55, r: 4 },
    neck: { x: 49, y: 82, w: 17, h: 9 },
    shoulders: { cx: 57.5, cy: 103.5, rx: 38.5, ry: 17.5 },
    fillRows: [20, 84] as [number, number],
    fillMax: 60,
  },
  /** Hi-res. Cost textures are 64x64, right-aligned with a soft smudge behind the icons. */
  cost: { x: 375, y: 111, w: 284, h: 282 },
  /** Hi-res. One sigil centred; two sigils diagonal (first bottom-left, second top-right). */
  sigilOne: { x: 221, y: 733, w: 253, h: 253 },
  sigilTwo: [
    { x: 180, y: 833, w: 180, h: 180 },
    { x: 331, y: 720, w: 180, h: 180 },
  ] as Rect[],
  /**
   * Native. Special attack icon replacing the attack number (49x49 textures).
   * The textures have different padding, so some icons get their own rect.
   */
  statIcon: {
    default: { x: 1, y: 128, w: 44, h: 44 },              // ants: matches vladde's Ant Queen / Worker Ant
    sacrifices: { x: -3, y: 128, w: 44, h: 44 },          // dagger centred over the claw (game's Red Hart)
    bell: { x: 4, y: 131, w: 38, h: 38 },                 // ~14% smaller than vladde, same centre
    cardsinhand: { x: 4, y: 131, w: 38, h: 38 },
  } as Record<string, Rect>,
  /** Name: Heavyweight, stretched horizontally, centred; shrinks to fit maxWidth. */
  name: {
    size: 129, stretch: 1.06, cx: 344.5, cy: 94.5, maxWidth: 593,
    /** Frames whose corner decoration leaves less room for the name. */
    maxWidthByFrame: { card_empty_rare_colored: 514 } as Record<string, number>,
  },
  /**
   * Description in the bottom box instead of stats (e.g. Magickal Bleach). Measured from the game card:
   * letters 52px tall, a new line every 60px, starting under the divider.
   */
  description: { x: 46, top: 720, maxX: 640, size: 63, stretch: 1.02, lineHeight: 60 },
  /** Stats: Heavyweight, left-aligned at a pen position on the baseline. */
  stats: {
    size: 208,
    stretch: 1.03,
    attack: { x: 68, baseline: 898, maxWidth: 170 },
    health: { x: 544, baseline: 985, maxWidth: 130 },
  },
};
