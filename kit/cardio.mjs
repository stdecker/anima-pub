/**
 * kit/cardio.mjs
 * Reusable cardiovascular builders:
 *   - vesselCutaway(): Capillary or arteriole with endothelium, basement membrane, VSM, RBCs
 *   - cardiomyocyte(): Branched striated heart muscle cell with intercalated discs
 * Zero runtime dependencies; follows the { svg, anchors } contract.
 */

const DEFAULT_PALETTE = {
  lumen: 'var(--org-lumen, #fff5f5)',
  endoFill: 'var(--org-endo-hi, #feb2b2)',
  endoStroke: 'var(--org-endo, #c53030)',
  bmStroke: 'var(--org-gbm-densa, #b7791f)',
  vsmFill: 'var(--org-vsm-fill, #f6ad55)',
  vsmStroke: 'var(--org-vsm-stroke, #9c4221)',
  rbcFill: 'var(--org-rbc, #e53e3e)',
  rbcDimple: 'var(--org-rbc-dimple, #9b2c2c)',
  cardioFill: 'var(--org-cardio-fill, #fed7d7)',
  cardioStroke: 'var(--org-cardio-stroke, #9b2c2c)',
  intercalated: 'var(--org-ic-disc, #2b6cb0)',
  nucleus: 'var(--org-nuc-outer, #7a68a6)',
  ink: 'var(--ink, #1f2428)',
};

const fmt = (n) => Number(n.toFixed(2));

/**
 * Builds a longitudinal cutaway blood vessel (capillary or arteriole).
 *
 * @param {object} opts
 * @param {string} [opts.id='vessel-1']
 * @param {number} [opts.x=0]
 * @param {number} [opts.y=0]
 * @param {number} [opts.length=360]
 * @param {'capillary'|'arteriole'} [opts.vesselType='arteriole']
 * @param {number} [opts.dilation=0]        -1 (constricted) to +1 (dilated)
 * @param {boolean} [opts.showRbcs=true]
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function vesselCutaway(opts = {}) {
  const {
    id = 'vessel-1',
    x = 0,
    y = 0,
    length = 360,
    vesselType = 'arteriole',
    dilation = 0,
    showRbcs = true,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const halfLen = length / 2;
  const d = Math.max(-1, Math.min(1, dilation));
  const baseLumenR = vesselType === 'capillary' ? 22 : 34;
  const lumenR = baseLumenR * (1 + d * 0.28);
  const endoH = 9;
  const vsmH = vesselType === 'arteriole' ? 14 : 0;

  // Endothelial cells lining top and bottom walls
  const cellCount = 6;
  const cellW = length / cellCount;
  const endoCells = [];
  for (let i = 0; i < cellCount; i++) {
    const cx = -halfLen + i * cellW;
    endoCells.push(
      `<rect x="${fmt(cx + 1)}" y="${fmt(-lumenR - endoH)}" width="${fmt(cellW - 2)}" height="${fmt(endoH)}" rx="4" fill="${P.endoFill}" stroke="${P.endoStroke}" stroke-width="1.1" />`,
      `<ellipse cx="${fmt(cx + cellW / 2)}" cy="${fmt(-lumenR - endoH / 2)}" rx="6" ry="2.2" fill="${P.endoStroke}" opacity="0.65" />`,
      `<rect x="${fmt(cx + 1)}" y="${fmt(lumenR)}" width="${fmt(cellW - 2)}" height="${fmt(endoH)}" rx="4" fill="${P.endoFill}" stroke="${P.endoStroke}" stroke-width="1.1" />`,
      `<ellipse cx="${fmt(cx + cellW / 2)}" cy="${fmt(lumenR + endoH / 2)}" rx="6" ry="2.2" fill="${P.endoStroke}" opacity="0.65" />`
    );
  }

  // Optional Vascular Smooth Muscle (VSM) rings for arterioles
  let vsmSvg = '';
  if (vesselType === 'arteriole') {
    const vsmCount = 10;
    const vStep = length / vsmCount;
    const rings = [];
    for (let i = 0; i < vsmCount; i++) {
      const vx = -halfLen + i * vStep + 1.5;
      rings.push(
        `<rect x="${fmt(vx)}" y="${fmt(-lumenR - endoH - vsmH - 2)}" width="${fmt(vStep - 3)}" height="${fmt(vsmH)}" rx="5" fill="${P.vsmFill}" stroke="${P.vsmStroke}" stroke-width="1.1" />`,
        `<rect x="${fmt(vx)}" y="${fmt(lumenR + endoH + 2)}" width="${fmt(vStep - 3)}" height="${fmt(vsmH)}" rx="5" fill="${P.vsmFill}" stroke="${P.vsmStroke}" stroke-width="1.1" />`
      );
    }
    vsmSvg = `<g class="vessel-vsm">${rings.join('')}</g>`;
  }

  // Biconcave RBCs inside lumen
  const rbcsSvg = showRbcs
    ? `
      <g class="vessel-rbcs">
        ${[
          [-halfLen * 0.55, -lumenR * 0.22, -12],
          [-halfLen * 0.12, lumenR * 0.18, 15],
          [halfLen * 0.28, -lumenR * 0.15, -8],
          [halfLen * 0.62, lumenR * 0.1, 10],
        ]
          .map(
            ([rx, ry, rot]) => `
            <g transform="translate(${fmt(rx)}, ${fmt(ry)}) rotate(${rot})">
              <ellipse cx="0" cy="0" rx="13" ry="7.5" fill="${P.rbcFill}" stroke="${P.ink}" stroke-width="0.9" />
              <ellipse cx="0" cy="0" rx="6" ry="2.8" fill="${P.rbcDimple}" opacity="0.55" />
            </g>`
          )
          .join('')}
      </g>`
    : '';

  const svg = `
<g id="${id}" class="organelle vessel-cutaway" transform="translate(${fmt(x)}, ${fmt(y)})">
  <!-- Lumen -->
  <rect x="${fmt(-halfLen)}" y="${fmt(-lumenR)}" width="${fmt(length)}" height="${fmt(lumenR * 2)}" fill="${P.lumen}" />

  <!-- Basement Membrane -->
  <line x1="${fmt(-halfLen)}" y1="${fmt(-lumenR - endoH - 1)}" x2="${fmt(halfLen)}" y2="${fmt(-lumenR - endoH - 1)}"
        stroke="${P.bmStroke}" stroke-width="2" />
  <line x1="${fmt(-halfLen)}" y1="${fmt(lumenR + endoH + 1)}" x2="${fmt(halfLen)}" y2="${fmt(lumenR + endoH + 1)}"
        stroke="${P.bmStroke}" stroke-width="2" />

  ${vsmSvg}
  <g class="vessel-endothelium">${endoCells.join('')}</g>
  ${rbcsSvg}
</g>`.trim();

  const anchors = {
    lumen: { x: fmt(x), y: fmt(y) },
    endothelium: { x: fmt(x - halfLen * 0.35), y: fmt(y - lumenR - endoH / 2) },
    basementMembrane: { x: fmt(x), y: fmt(y - lumenR - endoH - 1) },
    smoothMuscle:
      vesselType === 'arteriole'
        ? { x: fmt(x + halfLen * 0.3), y: fmt(y - lumenR - endoH - vsmH / 2 - 2) }
        : null,
  };

  return { svg, anchors };
}

/**
 * Builds a branched striated cardiomyocyte with intercalated discs and central nucleus.
 */
export function cardiomyocyte(opts = {}) {
  const { id = 'cardio-1', x = 0, y = 0, scale = 1, palette = {} } = opts;
  const P = { ...DEFAULT_PALETTE, ...palette };

  // Branched Y-shaped cardiomyocyte silhouette
  const bodyPath = `
    M -140 -26 L -15 -26 C 15 -26, 32 -52, 62 -52 L 135 -52 L 135 -16 L 68 -16
    C 48 -16, 42 -6, 42 0 C 42 6, 48 16, 68 16 L 135 16 L 135 52 L 62 52
    C 32 52, 15 26, -15 26 L -140 26 Z`;

  // Faint sarcomere striations
  const striations = [];
  for (let sx = -126; sx <= 122; sx += 14) {
    striations.push(
      `<line x1="${sx}" y1="-48" x2="${sx}" y2="48" stroke="${P.cardioStroke}" stroke-width="1" opacity="0.28" />`
    );
  }

  // Stepped intercalated discs at the three cell junctions
  const icDisc = (dx, yTop, yBot) =>
    `<path d="M ${dx} ${yTop} L ${dx + 4} ${yTop + 8} L ${dx - 3} ${yTop + 16} L ${dx + 4} ${yTop + 24} L ${dx} ${yBot}"
           fill="none" stroke="${P.intercalated}" stroke-width="3.2" stroke-linejoin="round" />`;

  const svg = `
<g id="${id}" class="organelle cardiomyocyte" transform="translate(${fmt(x)}, ${fmt(y)}) scale(${fmt(scale)})">
  <defs>
    <clipPath id="${id}-clip"><path d="${bodyPath}" /></clipPath>
  </defs>

  <path class="cardio-body" d="${bodyPath}" fill="${P.cardioFill}" stroke="${P.cardioStroke}" stroke-width="1.8" stroke-linejoin="round" />
  <g clip-path="url(#${id}-clip)">${striations.join('')}</g>

  <!-- Central oval nucleus -->
  <ellipse cx="-48" cy="0" rx="22" ry="12" fill="${P.nucleus}" stroke="${P.ink}" stroke-width="1.2" opacity="0.88" />

  <!-- Intercalated discs -->
  ${icDisc(-140, -26, 26)}
  ${icDisc(135, -52, -16)}
  ${icDisc(135, 16, 52)}
</g>`.trim();

  const anchors = {
    nucleus: { x: fmt(x - 48 * scale), y: fmt(y) },
    intercalatedDisc: { x: fmt(x + 135 * scale), y: fmt(y - 34 * scale) },
    branchPoint: { x: fmt(x + 28 * scale), y: fmt(y) },
  };

  return { svg, anchors };
}