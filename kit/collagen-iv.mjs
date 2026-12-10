/**
 * kit/collagen-iv.mjs
 * Reusable Type IV Collagen structural builders:
 *   - collagenIVProtomer(): 7S domain, triple helix, NC1 trimer (alpha112 / alpha345 / alpha556)
 *   - collagenIVNetwork(): Polygonal basement membrane lattice (NC1 hexamers + 7S tetramers)
 * Zero runtime dependencies; follows the { svg, anchors } contract.
 */

const ISOFORM_COLORS = {
  '112': ['#3182ce', '#63b3ed', '#dd6b20'], // alpha1, alpha1, alpha2
  '345': ['#2f855a', '#805ad5', '#d69e2e'], // alpha3, alpha4, alpha5
  '556': ['#d69e2e', '#ecc94b', '#c53030'], // alpha5, alpha5, alpha6
};

const DEFAULT_PALETTE = {
  nc1Hexamer: 'var(--org-col4-nc1, #805ad5)',
  domain7s: 'var(--org-col4-7s, #2b6cb0)',
  strand: 'var(--org-col4-strand, #4a5568)',
  disrupted: 'var(--org-inhibit, #e53e3e)',
  ink: 'var(--ink, #1f2428)',
};

const fmt = (n) => Number(n.toFixed(2));

/**
 * Builds a single Type IV Collagen protomer (7S -> Triple Helix -> NC1 Trimer).
 *
 * @param {object} opts
 * @param {string} [opts.id='col4-protomer-1']
 * @param {number} [opts.x=0]
 * @param {number} [opts.y=0]
 * @param {number} [opts.length=320]
 * @param {'112'|'345'|'556'} [opts.isoform='345']
 * @param {boolean} [opts.misfolded=false]     Unwinds triple helix & disrupts NC1 trimer
 * @param {boolean} [opts.showLabels=true]
 * @param {number} [opts.angle=0]
 * @returns {{ svg: string, anchors: object }}
 */
export function collagenIVProtomer(opts = {}) {
  const {
    id = 'col4-protomer-1',
    x = 0,
    y = 0,
    length = 320,
    isoform = '345',
    misfolded = false,
    showLabels = true,
    angle = 0,
  } = opts;

  const colors = ISOFORM_COLORS[isoform] || ISOFORM_COLORS['345'];
  const halfLen = length / 2;
  const s7End = -halfLen + length * 0.14;
  const helixEnd = halfLen - 28;
  const helixLen = helixEnd - s7End;

  // Build 3 braided sine-wave strands for the triple helix
  const steps = 48;
  const amp = misfolded ? 13 : 6.5;
  const turns = misfolded ? 3.5 : 7.5;
  const strands = colors.map((col, idx) => {
    const phase = (idx * 2 * Math.PI) / 3;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = s7End + t * helixLen;
      // If misfolded, strands splay apart in the middle-to-C-terminal half
      const splay = misfolded ? (idx - 1) * 10 * Math.sin(t * Math.PI) : 0;
      const py = Math.sin(t * turns * Math.PI * 2 + phase) * amp + splay;
      pts.push(`${i === 0 ? 'M' : 'L'} ${fmt(px)} ${fmt(py)}`);
    }
    return `<path class="col4-chain" d="${pts.join(' ')}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round" />`;
  });

  // 7S N-terminal domain (parallel overlapping bundle on left)
  const s7Svg = colors
    .map((col, idx) => {
      const sy = (idx - 1) * 4.5;
      return `<line x1="${fmt(-halfLen)}" y1="${fmt(sy)}" x2="${fmt(s7End)}" y2="${fmt(sy)}"
                    stroke="${col}" stroke-width="3" stroke-linecap="round" />`;
    })
    .join('');

  // NC1 C-terminal globular trimer (3 lobes on right; separated if misfolded)
  const spread = misfolded ? 11 : 5.5;
  const nc1X = helixEnd + 12;
  const nc1Svg = `
    <g class="col4-nc1-trimer" transform="translate(${fmt(nc1X)}, 0)">
      <circle cx="${fmt(-2)}" cy="${fmt(-spread)}" r="7.5" fill="${colors[0]}" stroke="${DEFAULT_PALETTE.ink}" stroke-width="1.1" />
      <circle cx="${fmt(-2)}" cy="${fmt(spread)}" r="7.5" fill="${colors[1]}" stroke="${DEFAULT_PALETTE.ink}" stroke-width="1.1" />
      <circle cx="${fmt(spread * 1.1)}" cy="0" r="7.5" fill="${colors[2]}" stroke="${DEFAULT_PALETTE.ink}" stroke-width="1.1" />
    </g>`;

  const labelsSvg = showLabels
    ? `
      <text x="${fmt(-halfLen + 18)}" y="24" text-anchor="middle" font-size="9.5" font-weight="600" fill="${DEFAULT_PALETTE.ink}">7S</text>
      <text x="0" y="24" text-anchor="middle" font-size="9.5" font-weight="600" fill="${DEFAULT_PALETTE.ink}">Triple Helix (α${isoform})</text>
      <text x="${fmt(nc1X + 2)}" y="24" text-anchor="middle" font-size="9.5" font-weight="600" fill="${DEFAULT_PALETTE.ink}">NC1</text>`
    : '';

  const svg = `
<g id="${id}" class="organelle collagen-iv-protomer" transform="translate(${fmt(x)}, ${fmt(y)}) rotate(${fmt(angle)})">
  <g class="col4-7s">${s7Svg}</g>
  <g class="col4-helix">${strands.join('')}</g>
  ${nc1Svg}
  ${labelsSvg}
</g>`.trim();

  const anchors = {
    domain7S: { x: fmt(x - halfLen + 18), y: fmt(y) },
    tripleHelix: { x: fmt(x), y: fmt(y) },
    nc1Trimer: { x: fmt(x + nc1X), y: fmt(y) },
  };

  return { svg, anchors };
}

/**
 * Builds a polygonal Type IV Collagen basement membrane meshwork
 * with 7S tetramer hubs and NC1 hexamer dimers.
 *
 * @param {object} opts
 * @param {string} [opts.id='col4-net-1']
 * @param {number} [opts.x=0]
 * @param {number} [opts.y=0]
 * @param {number} [opts.width=360]
 * @param {number} [opts.height=160]
 * @param {'112'|'345'|'556'} [opts.isoform='345']
 * @param {boolean} [opts.disrupted=false]    Simulates broken/missing cross-links
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function collagenIVNetwork(opts = {}) {
  const {
    id = 'col4-net-1',
    x = 0,
    y = 0,
    width = 360,
    height = 160,
    isoform = '345',
    disrupted = false,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const cols = ISOFORM_COLORS[isoform] || ISOFORM_COLORS['345'];
  const halfW = width / 2;
  const halfH = height / 2;

  // 7S tetramer nodes arranged in a staggered lattice
  const nodes = [
    { id: 'n0', x: -halfW * 0.78, y: -halfH * 0.55 },
    { id: 'n1', x: -halfW * 0.12, y: -halfH * 0.65 },
    { id: 'n2', x: halfW * 0.65, y: -halfH * 0.5 },
    { id: 'n3', x: -halfW * 0.52, y: halfH * 0.52 },
    { id: 'n4', x: halfW * 0.18, y: halfH * 0.58 },
    { id: 'n5', x: halfW * 0.82, y: halfH * 0.45 },
  ];

  // Connections between 7S hubs; each midpoint hosts an NC1 hexamer dimer
  const edges = [
    [0, 1], [1, 2], [0, 3], [1, 3], [1, 4], [2, 4], [2, 5], [3, 4], [4, 5],
  ];

  const strandsSvg = [];
  const nc1Svg = [];

  edges.forEach(([aIdx, bIdx], idx) => {
    const a = nodes[aIdx];
    const b = nodes[bIdx];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const broken = disrupted && (idx === 3 || idx === 4 || idx === 6);

    if (broken) {
      // Severed/unlinked strands
      strandsSvg.push(
        `<line x1="${fmt(a.x)}" y1="${fmt(a.y)}" x2="${fmt(a.x + (mx - a.x) * 0.65)}" y2="${fmt(a.y + (my - a.y) * 0.65)}"
               stroke="${P.disrupted}" stroke-width="2" stroke-dasharray="4 3" />`,
        `<line x1="${fmt(b.x)}" y1="${fmt(b.y)}" x2="${fmt(b.x + (mx - b.x) * 0.65)}" y2="${fmt(b.y + (my - b.y) * 0.65)}"
               stroke="${P.disrupted}" stroke-width="2" stroke-dasharray="4 3" />`
      );
    } else {
      strandsSvg.push(
        `<line x1="${fmt(a.x)}" y1="${fmt(a.y)}" x2="${fmt(b.x)}" y2="${fmt(b.y)}"
               stroke="${cols[0]}" stroke-width="2.4" opacity="0.88" />`
      );
      // NC1 hexamer (two paired trimer globes at midpoint)
      nc1Svg.push(`
        <g class="col4-nc1-hexamer" transform="translate(${fmt(mx)}, ${fmt(my)})">
          <circle cx="-3.5" cy="0" r="4.5" fill="${cols[1]}" stroke="${P.ink}" stroke-width="0.9" />
          <circle cx="3.5" cy="0" r="4.5" fill="${cols[2]}" stroke="${P.ink}" stroke-width="0.9" />
        </g>`);
    }
  });

  // 7S tetramer hubs (4-way cross-linked boxes)
  const hubsSvg = nodes
    .map(
      (n) => `
      <rect class="col4-7s-tetramer" x="${fmt(n.x - 6)}" y="${fmt(n.y - 6)}" width="12" height="12" rx="2.5"
            transform="rotate(45, ${fmt(n.x)}, ${fmt(n.y)})"
            fill="${P.domain7s}" stroke="${P.ink}" stroke-width="1.1" />`
    )
    .join('');

  const svg = `
<g id="${id}" class="organelle collagen-iv-network" transform="translate(${fmt(x)}, ${fmt(y)})">
  <g class="col4-net-strands">${strandsSvg.join('')}</g>
  <g class="col4-net-nc1">${nc1Svg.join('')}</g>
  <g class="col4-net-7s">${hubsSvg}</g>
</g>`.trim();

  const anchors = {
    tetramer7S: { x: fmt(x + nodes[1].x), y: fmt(y + nodes[1].y) },
    hexamerNC1: { x: fmt(x + (nodes[0].x + nodes[1].x) / 2), y: fmt(y + (nodes[0].y + nodes[1].y) / 2) },
  };

  return { svg, anchors };
}