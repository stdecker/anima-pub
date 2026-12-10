/**
 * kit/mitochondria.mjs
 * Reusable 3/4 cutaway mitochondrion with outer membrane, intermembrane space, folded cristae and matrix.
 * Zero runtime dependencies; works in standalone build.mjs scripts (light & dark themes).
 */

const DEFAULT_PALETTE = {
  ommOuter: 'var(--org-omm-outer, #c45d3e)',
  ommInner: 'var(--org-omm-inner, #9e4328)',
  ommCutEdge: 'var(--org-omm-cut, #e08264)',
  imsFill: 'var(--org-ims-fill, #f3d6c8)',
  immStroke: 'var(--org-imm-stroke, #8a3119)',
  matrixFill: 'var(--org-matrix-fill, #f7b97e)',
  matrixShade: 'var(--org-matrix-shade, #e59d5c)',
  cristaHighlight: 'var(--org-crista-hi, #fbe0c2)',
  mtDnaStroke: 'var(--org-mtdna, #7d4e2d)',
  granuleFill: 'var(--org-granule, #8c5a32)',
  etcComplex: 'var(--org-etc, #2b6cb0)',
  atpSynthase: 'var(--org-atp, #2f855a)',
  ink: 'var(--ink, #1f2428)',
};

function fmt(n) {
  return Number(n.toFixed(2));
}

/**
 * Generates a rounded capsule path centered at (0, 0) along the X axis.
 */
function capsulePath(halfLen, radius) {
  const straight = Math.max(0, halfLen - radius);
  return [
    `M ${fmt(-straight)} ${fmt(-radius)}`,
    `L ${fmt(straight)} ${fmt(-radius)}`,
    `A ${fmt(radius)} ${fmt(radius)} 0 0 1 ${fmt(straight)} ${fmt(radius)}`,
    `L ${fmt(-straight)} ${fmt(radius)}`,
    `A ${fmt(radius)} ${fmt(radius)} 0 0 1 ${fmt(-straight)} ${fmt(-radius)}`,
    'Z',
  ].join(' ');
}

/**
 * Generates a continuous folded Inner Mitochondrial Membrane (IMM) path
 * with lamellar cristae invaginating into the matrix from top and bottom walls.
 */
function foldedCristaePath(halfLen, radius, cristaeCount) {
  const straight = Math.max(8, halfLen - radius);
  const count = Math.max(3, Math.min(10, cristaeCount));
  const step = (straight * 2) / (count + 0.5);
  const foldWidth = step * 0.34;
  const foldDepth = radius * 1.18; // Invaginates past midline for realistic lamellar look

  const pts = [];
  // Start at top-left before first fold
  const startX = -straight + step * 0.15;
  pts.push(`M ${fmt(startX)} ${fmt(-radius)}`);

  // Top edge with downward-invaginating cristae
  for (let i = 0; i < count; i++) {
    const cx = -straight + step * (i + 0.65);
    if (i % 2 === 0) {
      const leftNeck = cx - foldWidth * 0.5;
      const rightNeck = cx + foldWidth * 0.5;
      const tipY = -radius + foldDepth;
      const tipR = foldWidth * 0.48;

      pts.push(`L ${fmt(leftNeck)} ${fmt(-radius)}`);
      pts.push(`C ${fmt(leftNeck)} ${fmt(-radius + foldDepth * 0.35)}, ${fmt(cx - tipR)} ${fmt(tipY - tipR)}, ${fmt(cx - tipR)} ${fmt(tipY - tipR * 0.4)}`);
      pts.push(`A ${fmt(tipR)} ${fmt(tipR)} 0 0 0 ${fmt(cx + tipR)} ${fmt(tipY - tipR * 0.4)}`);
      pts.push(`C ${fmt(cx + tipR)} ${fmt(tipY - tipR)}, ${fmt(rightNeck)} ${fmt(-radius + foldDepth * 0.35)}, ${fmt(rightNeck)} ${fmt(-radius)}`);
    }
  }

  // Right cap
  pts.push(`L ${fmt(straight)} ${fmt(-radius)}`);
  pts.push(`A ${fmt(radius)} ${fmt(radius)} 0 0 1 ${fmt(straight)} ${fmt(radius)}`);

  // Bottom edge with upward-invaginating cristae (staggered between top folds)
  for (let i = count - 1; i >= 0; i--) {
    const cx = -straight + step * (i + 0.65);
    if (i % 2 === 1) {
      const rightNeck = cx + foldWidth * 0.5;
      const leftNeck = cx - foldWidth * 0.5;
      const tipY = radius - foldDepth;
      const tipR = foldWidth * 0.48;

      pts.push(`L ${fmt(rightNeck)} ${fmt(radius)}`);
      pts.push(`C ${fmt(rightNeck)} ${fmt(radius - foldDepth * 0.35)}, ${fmt(cx + tipR)} ${fmt(tipY + tipR)}, ${fmt(cx + tipR)} ${fmt(tipY + tipR * 0.4)}`);
      pts.push(`A ${fmt(tipR)} ${fmt(tipR)} 0 0 0 ${fmt(cx - tipR)} ${fmt(tipY + tipR * 0.4)}`);
      pts.push(`C ${fmt(cx - tipR)} ${fmt(tipY + tipR)}, ${fmt(leftNeck)} ${fmt(radius - foldDepth * 0.35)}, ${fmt(leftNeck)} ${fmt(radius)}`);
    }
  }

  // Left cap back to start
  pts.push(`L ${fmt(-straight)} ${fmt(radius)}`);
  pts.push(`A ${fmt(radius)} ${fmt(radius)} 0 0 1 ${fmt(-straight)} ${fmt(-radius)}`);
  pts.push('Z');

  return pts.join(' ');
}

/**
 * Builds a longitudinal 3/4 isometric cutaway mitochondrion.
 *
 * @param {object} opts
 * @param {string} [opts.id='mito-1']       Unique SVG group ID
 * @param {number} [opts.x=0]               Center X in SVG space
 * @param {number} [opts.y=0]               Center Y in SVG space
 * @param {number} [opts.length=220]        Total length of the organelle
 * @param {number} [opts.radius=56]         Outer cross-sectional radius
 * @param {number} [opts.angle=-22]         Isometric tilt angle in degrees
 * @param {number} [opts.depth=26]          3D isometric extrusion depth for the lower shell
 * @param {number} [opts.cristaeCount=7]    Number of lamellar cristae folds (3–10)
 * @param {boolean} [opts.showMatrixDetails=true] Render mtDNA rings & matrix granules
 * @param {boolean} [opts.showEtc=false]    Render schematic ETC complexes & ATP synthase along a crista
 * @param {object} [opts.palette]           Optional color token overrides
 * @returns {{ svg: string, anchors: object }}
 */
export function mitochondrion(opts = {}) {
  const {
    id = 'mito-1',
    x = 0,
    y = 0,
    length = 220,
    radius = 56,
    angle = -22,
    depth = 26,
    cristaeCount = 7,
    showMatrixDetails = true,
    showEtc = false,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const halfLen = length / 2;
  const ommWall = Math.max(4, radius * 0.11);
  const imsGap = Math.max(4.5, radius * 0.12);
  const immRadius = radius - ommWall - imsGap;
  const immHalfLen = halfLen - ommWall - imsGap;

  const outerHull = capsulePath(halfLen, radius);
  const innerShellWall = capsulePath(halfLen - ommWall, radius - ommWall);
  const cristaePath = foldedCristaePath(immHalfLen, immRadius, cristaeCount);

  // Fold positions, matching foldedCristaePath(): even folds hang from the top wall, odd folds rise from the bottom
  const immStraight = Math.max(8, immHalfLen - immRadius);
  const foldCount = Math.max(3, Math.min(10, cristaeCount));
  const foldStep = (immStraight * 2) / (foldCount + 0.5);
  const foldWidth = foldStep * 0.34;
  const foldX = (i) => -immStraight + foldStep * (i + 0.65);
  const foldDir = (i) => (i % 2 === 0 ? 1 : -1);
  const tipY = foldDir(0) * immRadius * 0.18;
  const pocketY = immRadius * 0.62; // Matrix pocket between a fold tip and the opposite wall
  const pocketR = Math.min(foldStep * 0.42, immRadius * 0.22);

  // Subtle internal matrix details (circular mtDNA + dense granules)
  const matrixDetails = [];
  if (showMatrixDetails) {
    for (let i = 0; i < foldCount; i++) {
      const px = foldX(i);
      const py = foldDir(i) * pocketY;
      if (i % 3 === 1) {
        // Closed, gently supercoiled mtDNA loop
        const pts = [];
        for (let k = 0; k <= 40; k++) {
          const a = (k / 40) * Math.PI * 2;
          const r = pocketR * (0.84 + 0.16 * Math.cos(a * 5));
          pts.push(`${k === 0 ? 'M' : 'L'} ${fmt(px + r * Math.cos(a))} ${fmt(py + r * 0.8 * Math.sin(a))}`);
        }
        matrixDetails.push(`<path class="mito-mtdna" d="${pts.join(' ')} Z" fill="none" stroke="${P.mtDnaStroke}" stroke-width="1.3" stroke-linejoin="round" />`);
      } else {
        for (const [dx, dy, r] of [[-0.55, 0.1, 1.9], [0.35, -0.35, 1.5], [0.5, 0.5, 2.1]]) {
          matrixDetails.push(`<circle class="mito-granule" cx="${fmt(px + dx * pocketR)}" cy="${fmt(py + dy * pocketR)}" r="${r}" fill="${P.granuleFill}" />`);
        }
      }
    }
  }
  const matrixDetailsSvg = matrixDetails.length
    ? `<g class="mito-matrix-details" opacity="0.65">${matrixDetails.join('')}</g>`
    : '';

  // Schematic respiratory complexes on the flanks of a central crista, ATP synthase at its tip (heads face the matrix)
  const etcFold = Math.floor((foldCount - 1) / 4) * 2;
  const etcX = foldX(etcFold);
  const etcSvg = showEtc
    ? (() => {
        const flank = foldWidth * 0.5;
        const size = Math.min(3.4, foldStep * 0.12);
        const complexes = [-0.74, -0.5, -0.26]
          .flatMap((fy) => [-1, 1].map((side) =>
            `<rect class="mito-etc-complex" x="${fmt(etcX + side * flank - size)}" y="${fmt(immRadius * fy - size * 0.7)}" width="${fmt(size * 2)}" height="${fmt(size * 1.4)}" rx="${fmt(size * 0.6)}" fill="${P.etcComplex}" stroke="${P.ink}" stroke-width="0.7" />`))
          .join('');
        const synthases = [-1, 1]
          .map((side) => {
            const a = Math.PI / 2 - side * 0.62;
            const r = foldWidth * 0.48;
            const bx = etcX + r * Math.cos(a);
            const by = tipY - r * 0.4 + r * Math.sin(a);
            const hx = bx + Math.cos(a) * size * 2.1;
            const hy = by + Math.sin(a) * size * 2.1;
            return `<g class="mito-atp-synthase"><line x1="${fmt(bx)}" y1="${fmt(by)}" x2="${fmt(hx)}" y2="${fmt(hy)}" stroke="${P.atpSynthase}" stroke-width="1.6" /><circle cx="${fmt(hx)}" cy="${fmt(hy)}" r="${fmt(size)}" fill="${P.atpSynthase}" stroke="${P.ink}" stroke-width="0.7" /></g>`;
          })
          .join('');
        return `<g class="mito-etc">${complexes}${synthases}</g>`;
      })()
    : '';

  // Lower half of the outer shell, swept down behind the cut face to give the 3/4 view
  const shellStraight = Math.max(0, halfLen - radius);
  const shellPath = [
    `M ${fmt(-shellStraight - radius)} 0`,
    `A ${fmt(radius)} ${fmt(radius + depth)} 0 0 0 ${fmt(-shellStraight)} ${fmt(radius + depth)}`,
    `L ${fmt(shellStraight)} ${fmt(radius + depth)}`,
    `A ${fmt(radius)} ${fmt(radius + depth)} 0 0 0 ${fmt(shellStraight + radius)} 0`,
    'Z',
  ].join(' ');

  const svg = `
<g id="${id}" class="organelle mitochondrion" transform="translate(${fmt(x)}, ${fmt(y)}) rotate(${fmt(angle)})">
  <defs>
    <linearGradient id="${id}-shell-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.45" stop-color="${P.ommOuter}" />
      <stop offset="1" stop-color="${P.ommInner}" />
    </linearGradient>
    <linearGradient id="${id}-matrix-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${P.matrixFill}" />
      <stop offset="1" stop-color="${P.matrixShade}" />
    </linearGradient>
  </defs>

  <!-- 1. Outer surface of the lower shell -->
  <path class="mito-shell" d="${shellPath}" fill="url(#${id}-shell-grad)" stroke="${P.ink}" stroke-width="1.6" stroke-linejoin="round" />

  <!-- 2. Cut edge of the Outer Mitochondrial Membrane (OMM) -->
  <path class="mito-omm" d="${outerHull}" fill="${P.ommCutEdge}" stroke="${P.ink}" stroke-width="1.6" />

  <!-- 3. Intermembrane space, continuous with the space inside each crista -->
  <path class="mito-ims" d="${innerShellWall}" fill="${P.imsFill}" stroke="${P.ommInner}" stroke-width="1.1" />

  <!-- 4. Matrix, bounded by the folded Inner Mitochondrial Membrane (IMM) -->
  <path class="mito-imm" d="${cristaePath}" fill="url(#${id}-matrix-grad)" stroke="${P.immStroke}" stroke-width="2.6" stroke-linejoin="round" />
  <path class="mito-imm-highlight" d="${cristaePath}" fill="none" stroke="${P.cristaHighlight}" stroke-width="0.8" stroke-linejoin="round" />

  ${matrixDetailsSvg}
  ${etcSvg}
</g>`.trim();

  // Anchors follow the tilt, so callouts land on the drawn part
  const rad = (angle * Math.PI) / 180;
  const at = (px, py) => ({
    x: fmt(x + px * Math.cos(rad) - py * Math.sin(rad)),
    y: fmt(y + px * Math.sin(rad) + py * Math.cos(rad)),
  });

  const anchors = {
    outerMembrane: at(0, -radius + ommWall / 2),
    intermembraneSpace: at(foldX(1), -radius + ommWall + imsGap / 2),
    innerMembrane: at(foldX(1), -immRadius),
    crista: at(etcX, -immRadius * 0.4),
    matrix: at(foldX(1), -pocketY),
    atpSynthase: at(etcX, tipY + foldWidth * 0.4),
  };

  return { svg, anchors };
}
