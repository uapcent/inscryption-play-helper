/**
 * Simplified play mat, after the setup diagram in CrypticCrafter's rulebook (page 5):
 * each player's 4 spaces with room for heart tokens, their personal piles, the shared piles
 * on the right, and the scale, candles and bell to the left of the mat.
 */

const W = 100; // card space
const H = 136;
const GAP = 12;

function Space({ x, y, label, kind = 'pile' }: { x: number; y: number; label?: string; kind?: 'pile' | 'play' | 'shared' }) {
  return (
    <g className={`mat-space mat-${kind}`}>
      <rect x={x} y={y} width={W} height={H} rx={8} />
      {kind === 'play' && <text x={x + W / 2} y={y + H / 2 + 14} className="mat-paw">🐾</text>}
      {label && <text x={x + W / 2} y={y + H / 2 + 6} className="mat-label">{label}</text>}
    </g>
  );
}

function Candle({ x, y }: { x: number; y: number }) {
  return (
    <g className="mat-candle">
      <ellipse cx={x + 4} cy={y - 7} rx={4} ry={7} className="mat-flame" />
      <rect x={x} y={y} width={8} height={24} rx={2} />
    </g>
  );
}

export function RulesBoard() {
  const gridX = 400;
  const rowA = 66;
  const rowB = rowA + H + 64;
  const cols = [0, 1, 2, 3].map((i) => gridX + i * (W + GAP));
  const gridW = 4 * W + 3 * GAP;
  const mid = gridX + gridW / 2;
  return (
    <figure className="rules-board">
      <svg viewBox="0 0 1340 480" role="img" aria-labelledby="mat-title mat-desc">
        <title id="mat-title">Play mat layout</title>
        <desc id="mat-desc">
          Player A's side is at the top and player B's at the bottom, each with four play spaces and room for heart tokens.
          Player A's piles are on the left, player B's on the right, the shared piles on the far right. The scale, candles and bell
          are to the left of the mat.
        </desc>
        <defs>
          <marker id="mat-head" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={6} markerHeight={6} orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className="mat-arrow-head" />
          </marker>
        </defs>

        {/* Off the mat: scale with each player's candles at its ends, and the bell */}
        <g className="mat-scale">
          <Candle x={54} y={64} />
          <Candle x={74} y={64} />
          <rect x={50} y={104} width={36} height={262} rx={6} />
          {Array.from({ length: 11 }, (_, i) => <line key={i} x1={50} x2={86} y1={114 + i * 24} y2={114 + i * 24} />)}
          <circle cx={68} cy={234} r={9} className="mat-tooth" />
          <Candle x={54} y={378} />
          <Candle x={74} y={378} />
          <text x={68} y={30} className="mat-label">scale</text>
          <path d="M56,462 Q56,428 68,426 Q80,428 80,462 Z" className="mat-bell" />
          <circle cx={68} cy={466} r={3} className="mat-bell" />
        </g>
        <text x={104} y={452} className="mat-note">bell</text>

        <rect x={140} y={8} width={1192} height={464} rx={18} className="mat" />
        <text x={mid} y={30} className="mat-side">Player A’s side</text>
        <text x={mid} y={462} className="mat-side">Player B’s side</text>

        {/* Heart tokens go behind each card */}
        <rect x={gridX} y={rowA - 22} width={gridW} height={14} rx={7} className="mat-hearts" />
        <rect x={gridX} y={rowB + H + 8} width={gridW} height={14} rx={7} className="mat-hearts" />
        <text x={gridX + gridW + 10} y={rowA - 11} className="mat-note">heart tokens</text>

        {cols.map((x, i) => <Space key={`a${i}`} x={x} y={rowA} kind="play" />)}
        {cols.map((x, i) => <Space key={`b${i}`} x={x} y={rowB} kind="play" />)}

        {/* Order the cards act in */}
        <text x={mid} y={rowA + H + 24} className="mat-note mat-arrow-label">cards act in this order</text>
        <line x1={gridX + gridW} y1={rowA + H + 40} x2={gridX + 4} y2={rowA + H + 40} className="mat-arrow" markerEnd="url(#mat-head)" />

        {/* Player A's piles */}
        <Space x={164} y={44} label="Squirrels" />
        <Space x={276} y={44} label="Deck" />
        <Space x={220} y={300} label="Dead" />
        <text x={276} y={208} className="mat-note mat-mid">player A</text>

        {/* Player B's piles */}
        <Space x={880} y={104} label="Dead" />
        <Space x={852} y={318} label="Deck" />
        <Space x={964} y={318} label="Squirrels" />
        <text x={964} y={300} className="mat-note mat-mid">player B</text>

        {/* Shared piles */}
        <Space x={1096} y={28} label="Draw pile" kind="shared" />
        <Space x={1096} y={174} label="Smoke" kind="shared" />
        <Space x={1208} y={28} label="Items" kind="shared" />
        <Space x={1208} y={174} label="Swaps" kind="shared" />
        <Space x={1208} y={320} label="Upgrades" kind="shared" />
        <text x={1152} y={344} className="mat-note mat-mid">shared</text>
      </svg>
      <figcaption>
        Simplified from the rulebook’s diagram. Dashed spaces are card piles; the lighter ones are shared. Cards act from right to
        left, following the arrow.
      </figcaption>
    </figure>
  );
}
