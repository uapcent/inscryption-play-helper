# Inscryption print planner

Part of the Inscryption play helper (the folder above): the helper shows each card as this planner prints it, front
and back, from `data/memory/state.json`. Save to memory and commit, and the helper follows at its next build.

Small local tool to decide which Inscryption board-game cards to print, and how many copies of each.
Data comes from `data/Inscryption_Combined_Card_List.xlsx` (CrypticCrafter + Reddit combined list).

Each card can be printed in one of two **art styles**:

| Style | Source | In `public/cards/` |
|---|---|---|
| Hand-drawn | Reddit (ES) pack, 1489×2232 JPG/PNG | `hand/full` (originals) + `hand/thumb` (460px previews) |
| Pixel art | vladde's Spanish set, 691×1050 PNG (`regular` = rough edges, `border` = filled edges) | `pixel/{regular,border}` |
| (templates) | vladde's set without titles | `blank/{regular,border}` |

## Run

The art packs are copied from `D:/Documents/Manualitats/Inscryption print` (`es/`, `blank/`, `original/`).
Only needed once, or when the packs change:

```bash
npm run assets
npm run import
```

Then:

```bash
npm install
npm run dev        # http://localhost:5199
```

## Features

The sidebar (hide it with the button next to the title) has three parts: **Deck**, **Workshop** and **Print**.
Settings and the save status sit at the bottom.

- **Cards** (Deck): every card, as a grid (front/back flip) or a list. One toolbar has search, a **Filters** popover
  (art, source, pile, only cards with copies, not verified, changed by me), the backs toggle and the layout switch.
  Chips under it jump to one card type. The footer shows the cards to print, the sheets, and empty slots on the last sheet.
- Adjust any card with −/+; the ↺ button returns to the amount from the card lists. The **H / P** marker on each card
  shows which styles it has art in (crossed out = none yet) and which one it prints.
- Click a card to open the **editor panel** on the right; the grid stays visible and ← / → move to the next card.
  Each style has its own front and back slot: pick bundled art, a blank pixel template, or upload your own image. Mark it
  verified, add notes.
- **Settings** (sidebar): card lists (CC base + Reddit, + Kaycee's Mod, CC only, Reddit only), preferred art style,
  card language and pixel art edges, each with a short explanation.
- **Save status** (sidebar): saves into `data/memory`; the ⋯ menu loads the saved copy, exports or imports a file, or
  resets all cards.
- **Print and export** (Print): totals, the print PDF, print images and the CSV list. It also lists what to check
  first (cards without art, cards that stay in Spanish) and totals by art style and by back.

## Categories and backs

Each category has one back, so a category can be told apart by its back (the rulebook gives each shared pile its own
back design). It's a convention, not enforced: any card's back can still be changed, and **Backs** on the Cards page
shows when one is off.

| Category | Pile | Pixel back | Hand-drawn back |
|---|---|---|---|
| Squirrel | Main | vladde's squirrel | ardillas |
| Creature, Rare creature, Special | Main | common | cartas |
| Upgrade | Upgrade pile | upgrade (Fledgling symbol) | upgrade |
| Token / Swap | Swap pile | swap (⇄) | swap |
| Item | Main | item (bag) | objetos |
| Smoke | Smoke pile | smoke | smoke |
| Totem, Sigil | Main | common | totems |
| Trial, Boon | Main | common | pruebas_beneficios |
| Death card | Main | vladde's death card | cartas |

The upgrade, swap, item and smoke backs follow CrypticCrafter's. `scripts/make-backs.mjs` makes them and
`npm run assets` runs it:

- **Pixel art:** CrypticCrafter's backs are the game's bee back with a symbol instead of the bee. The script starts from
  a plain back: `ingoh-textures/frames/card_back_blank.png` (125×190) if you made one, otherwise the bee back with the
  bee and flowers cleared, saved as `public/gen/backs/card_back_blank.generated.png`. To fix it by hand, copy that file to
  `ingoh-textures/frames/card_back_blank.png`, edit it, and run `npm run assets` again.
- **Hand-drawn:** the pack has no plain back, so the common back gets the symbol in a medallion over its eye.
The spreadsheet has no Smoke or Boon category: `scripts/import-xlsx.mjs` moves Greater Smoke and Smoke to Smoke, and the
Reddit boons (Ambidextrous, Bone Lord, Lesser Bone Lord) to Boon, keeping their ids.

## Card generator

The **Card generator** page makes pixel-art cards in vladde's style from the game's own textures
(ingoh.net, `ingoh-textures/` in the pack folder, copied to `public/gen/` by `npm run assets`).
Pick a frame, portrait (or upload a 114×94 one), tribe, cost, up to two sigils, attack and health; the result
is saved as the card's pixel-art front and can be edited again later (✎ in the card editor).

How cards are drawn (`src/generator/layout.ts`): the 125×190 game card (frame, tribe watermark at 40%,
portrait) is enlarged ×5.5 without smoothing, then cost, sigils, stats and the name are drawn at 691×1050.
Name and stats use the Heavyweight font (`public/gen/heavyweight.ttf`); accented capitals the font lacks
(Á É Í Ó Ñ Ü) are glyphs cut from vladde's titles (`public/gen/accents/`). Ú falls back to U.

**Glowing eyes** (Portrait tab): 88 game portraits have an emission mask (`gen/emission/`, the eyes that glow in the
game). Ticking it draws those pixels in a glow colour (default warm white, pickable) with a soft halo; it is greyed
out for portraits without a mask and for uploads.

The **Accuracy** page rebuilds vladde's cards with the generator and shows how many pixels differ.
Known approximations: stats on terrain cards, two-digit stats. The mirror attack icon is not in the textures.

Layout values were measured with the scripts in `scripts/calibrate/` (Python, Pillow, NumPy):
`detect.py` finds the textures used by each of vladde's cards, `detect_stats.py` their stats and writes
`src/data/generator-reference.json`.

## Death cards

The **Death cards** page makes death cards with the card generator's renderer. Like Leshy does, it takes the cost of one
card, the attack and health of another and the sigils of a third. The sources are vladde's measured cards and your
generated ones, and every field can be edited afterwards. The portrait is built from the game's parts
(`ingoh-textures/deathcards/` → `public/gen/deathcards/`): a head (hair or hat), eyes and a mouth. The eyes can glow.

The game files have no layer under those parts, so `src/generator/layout.ts` (`deathFace`) draws the face, neck and
shoulders, shaped after the hand-drawn death cards. The face also fills each head's hole. Eyes and mouth are cut
through it, so the card shows through.

Death Card 1–6 start from the faces of the six hand-drawn originals (`src/generator/deathFaces.ts`), blank like they are.
A death card's name never falls back to the card title, so a blank one stays blank in both languages.

## Rules

**Rules** (Play, in the sidebar) is CrypticCrafter's rulebook (v250614) in short: setup, picking cards, a turn, costs,
combat and the scale, losing a life, death cards, items, the upgrade and swap piles, every sigil (searchable) and the
words the rules use. The full PDF is linked from the page (`public/rules/`). Item icons are the game's rulebook icons
(`ingoh-textures/other/rulebookitemicon_*` → `public/gen/items/`).

Opening a card shows its sigils as chips; hover one for what it does. Sigils are read from the card's generator spec
(vladde's measured cards and generated ones), so hand-drawn-only cards show none. Item cards show their effect, and
cards the rulebook talks about (Long Elk, The Daus, Ouroboros…) show its notes. All of it lives in `src/rules/data.ts`.
Sigils the rulebook doesn't cover (mostly Kaycee's Mod) are described from the video game and marked as such.

## Extras

The **Extras** page offers printable sheets that aren't cards, copied from the pack's `extras/` folder to
`public/extras/` by `npm run assets`: sigil patches (`inscryption.sigil_patches.v2.pdf`) and stat numbers
(`inscryption.numbers.v1.pdf`), cut out and slipped into a card's sleeve when it gains a sigil or its stats change.

## Languages and print export

**Card language** (header) switches card titles between Español and English:

- vladde's pixel cards: English = his blank (untitled) template + the English title, drawn like his Spanish ones.
  Tentacle cards, Leshy and Hungry Child have the title in the art and stay as they are.
- Generated cards: redrawn with their English name/description (generator fields; empty = the card's English title).
- Hand-drawn art and plain uploads have the Spanish title painted in and stay Spanish (the summary counts them).

Each card's **English title** is editable in the card editor (default: the spreadsheet's English name).

**Export images** writes the cards to print, in the selected language, into `exports/<es|en>/`
(git-ignored, regenerated on demand): `fronts/` (one file per card), `backs/` (each back once) and
`print-list.csv` (front, back, copies). Export once per language to get both. Needs `npm run dev`.

## Print PDF (Imprenta Soriano)

**Print PDF** (header, next to the card-size menu) builds `exports/pdf-<es|en>/inscryption-<lang>-<size>.pdf` for
[Imprenta Soriano's "Baraja de cartas"](https://imprentasoriano.com/producto/baraja-de-cartas):

- A4 portrait, 9 cards per sheet (3×3), 3 mm bleed per side, cut marks outside the grid, 400 ppi (shop minimum 300).
- Odd pages are fronts, even pages are backs. Backs sit in mirrored columns, so they line up when printed
  double-sided and flipped on the long edge. Every copy gets its own slot; mixed backs are fine.
- No rounded corners are printed (the shop rounds them, 3 mm).
- `pedido.txt` holds the text for the order's **Mostrador** field (custom size, page order, total);
  `sheets.csv` lists which card is in each slot.

Card size: **56 × 87 mm** (default) is what the art is made for. The hand-drawn pack is exactly 56×87 mm + 3 mm bleed
(the Reddit pack's 2.2"×3.43" boardgamesmaker.com size), and vladde's pixel cards have the same proportions.
The shop's standard 63 × 88 mm is much wider and would distort or crop the art, so ask for the custom size in Mostrador.
57 × 89 mm (bridge, the size of CrypticCrafter's set) is also available.

Hand-drawn art already contains its bleed. Pixel, generated and uploaded art is fitted inside the card and its edge
pixels are stretched into the bleed. Use the **border** edge variant for printing. The PDF is RGB; the shop converts
it to CMYK.

## Your data

Changes are auto-saved in the browser (IndexedDB) for this URL, but that copy is lost when browser data is
cleared and isn't shared between browsers. To keep them for good:

- **Save to memory** writes everything into the project: `data/memory/state.json` plus uploaded and
  generated images in `data/memory/images/`. The button shows **•** while there are unsaved changes.
- **Load from memory** replaces the browser's copy with the saved one. A browser with nothing saved
  (new browser, cleared data) loads it automatically on start.
- These only work while `npm run dev` runs (the dev server writes the files; see `scripts/memory-plugin.ts`).

**Export / Import** do the same with a single JSON file you choose, e.g. for an extra backup.

## Updating the spreadsheet

If you edit the xlsx, regenerate `src/data/cards.json`:

```bash
npm run import
```

Your changes are keyed by card id (English name + pile), so they survive a re-import as long as the names don't change.
When an image file name doesn't match the card, add it to `PIXEL_ALIASES` (English card name → pixel file) or
`HAND_ALIASES` (English card name → hand-drawn file) in `scripts/import-xlsx.mjs`. The import prints any
hand-drawn image it couldn't match to a card.

## Layout

| Path | What |
|---|---|
| `scripts/sync-assets.mjs` | copies the art packs into `public/cards`, builds hand-drawn thumbnails |
| `scripts/import-xlsx.mjs` | xlsx → `src/data/cards.json` (+ asset lists), default art per style |
| `src/data.ts` | presets, card resolution (spreadsheet + your overrides) |
| `src/store.ts` | persisted state, uploads, export/import |
| `src/components/` | UI |
