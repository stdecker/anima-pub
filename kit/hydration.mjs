/**
 * kit/hydration.mjs
 * Reusable body fluid & renal water-balance builders:
 *   - fluidCompartments(): ICF / ISF / Plasma chambers with osmotic shift states
 *   - collectingDuctCell(): Principal cell with V2R, cAMP, and ADH-regulated AQP2 channels
 * Zero runtime dependencies; follows the { svg, anchors } contract.
 */

const DEFAULT_PALETTE = {
  icfFill: 'var(--org-icf, #bee3f8)',
  icfStroke: 'var(--org-icf-stroke, #2b6cb0)',
  isfFill: 'var(--org-isf, #c6f6d5)',
  isfStroke: 'var(--org-isf-stroke, #2f855a)',
  plasmaFill: 'var(--org-plasma, #fed7d7)',
  plasmaStroke: 'var(--org-plasma-stroke, #c53030)',
  cellFill: 'var(--org-ptc-fill, #fefcbf)',
  cellStroke: 'var(--org-ptc-stroke, #975a16)',
  aqp2: 'var(--org-channel, #2b6cb0)',
  v2r: 'var(--org-receptor, #805ad5)',
  waterArrow: 'var(--org-proton, #3182ce)',
  ink: 'var(--ink, #1f2428)',
};

const fmt = (n) => Number(n.toFixed(2));

/**
 * Builds a 3-compartment body fluid schematic (ICF, ISF, Plasma).
 *
 * @param {object} opts
 * @param {string} [opts.id='fluid-comp-1']
 * @param {number} [opts.x=0]
 * @param {number} [opts.y=0]
 * @param {number} [opts.width=380]
 * @param {number} [opts.height=130]
 * @param {'euhydrated'|'dehydrated'|'overhydrated'} [opts.state='euhydrated']
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function fluidCompartments(opts = {}) {
  const {
    id = 'fluid-comp-1',
    x = 0,
    y = 0,
    width = 380,
    height = 130,
    state = 'euhydrated',
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const halfW = width / 2;
  const halfH = height / 2;

  // Baseline proportions: ICF 66%, ISF 25%, Plasma 9%
  const icfW = width * 0.62;
  const isfW = width * 0.25;
  const plasmaW = width * 0.13;

  // Fluid level heights shift based on hydration state
  const levels = {
    euhydrated: { icf: 0.78, isf: 0.78, plasma: 0.78, shiftDir: 0 },
    dehydrated: { icf: 0.62, isf: 0.56, plasma: 0.52, shiftDir: 1 }, // Water shifts ICF -> ECF
    overhydrated: { icf: 0.92, isf: 0.88, plasma: 0.85, shiftDir: -1 }, // Water shifts ECF -> ICF
  }[state] || { icf: 0.78, isf: 0.78, plasma: 0.78, shiftDir: 0 };

  const chamber = (cx, cw, frac, fill, stroke, label) => {
    const h = height * frac;
    const topY = halfH - h;
    return `
      <rect x="${fmt(cx)}" y="${fmt(-halfH)}" width="${fmt(cw)}" height="${fmt(height)}" fill="none" stroke="${P.ink}" stroke-width="1.2" opacity="0.35" />
      <rect x="${fmt(cx + 1)}" y="${fmt(topY)}" width="${fmt(cw - 2)}" height="${fmt(h - 1)}" fill="${fill}" stroke="${stroke}" stroke-width="1.4" />
      <text x="${fmt(cx + cw / 2)}" y="${fmt(halfH - 12)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${P.ink}">${label}</text>`;
  };

  const xIcf = -halfW;
  const xIsf = xIcf + icfW;
  const xPlasma = xIsf + isfW;

  // Osmotic shift arrows across cell membrane & capillary wall
  let arrowSvg = '';
  if (levels.shiftDir !== 0) {
    const dir = levels.shiftDir; // +1 = right (ICF -> ISF -> Plasma), -1 = left
    arrowSvg = `
      <g class="fluid-shift-arrows" stroke="${P.waterArrow}" stroke-width="2.2" marker-end="url(#${id}-warrow)">
        <line x1="${fmt(xIsf - dir * 16)}" y1="0" x2="${fmt(xIsf + dir * 16)}" y2="0" />
        <line x1="${fmt(xPlasma - dir * 14)}" y1="0" x2="${fmt(xPlasma + dir * 14)}" y2="0" />
      </g>`;
  }

  const svg = `
<g id="${id}" class="organelle fluid-compartments" transform="translate(${fmt(x)}, ${fmt(y)})">
  <defs>
    <marker id="${id}-warrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.waterArrow}" />
    </marker>
  </defs>

  ${chamber(xIcf, icfW, levels.icf, P.icfFill, P.icfStroke, 'ICF (~67%)')}
  ${chamber(xIsf, isfW, levels.isf, P.isfFill, P.isfStroke, 'ISF (~25%)')}
  ${chamber(xPlasma, plasmaW, levels.plasma, P.plasmaFill, P.plasmaStroke, 'Plasma')}

  <!-- Membrane dividers -->
  <line x1="${fmt(xIsf)}" y1="${fmt(-halfH)}" x2="${fmt(xIsf)}" y2="${fmt(halfH)}" stroke="${P.ink}" stroke-width="2.2" stroke-dasharray="4 2" />
  <line x1="${fmt(xPlasma)}" y1="${fmt(-halfH)}" x2="${fmt(xPlasma)}" y2="${fmt(halfH)}" stroke="${P.ink}" stroke-width="1.8" stroke-dasharray="2 2" />

  ${arrowSvg}
</g>`.trim();

  const anchors = {
    icf: { x: fmt(x + xIcf + icfW / 2), y: fmt(y) },
    isf: { x: fmt(x + xIsf + isfW / 2), y: fmt(y) },
    plasma: { x: fmt(x + xPlasma + plasmaW / 2), y: fmt(y) },
    cellMembrane: { x: fmt(x + xIsf), y: fmt(y - halfH) },
  };

  return { svg, anchors };
}

/**
 * Builds a renal collecting duct principal cell with ADH (AVP)-regulated AQP2 trafficking.
 *
 * @param {object} opts
 * @param {string} [opts.id='cd-cell-1']
 * @param {number} [opts.x=0]
 * @param {number} [opts.y=0]
 * @param {number} [opts.width=170]
 * @param {number} [opts.height=130]
 * @param {boolean} [opts.adhActive=true]   true: AQP2 inserted in apical membrane; false: sequestered in vesicles
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function collectingDuctCell(opts = {}) {
  const {
    id = 'cd-cell-1',
    x = 0,
    y = 0,
    width = 170,
    height = 130,
    adhActive = true,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const halfW = width / 2;
  const halfH = height / 2;

  // Apical AQP2 channels (inserted on left wall if adhActive, else stored in intracellular vesicles)
  const aqp2Svg = adhActive
    ? `
      <g class="cd-aqp2-apical">
        <rect x="${fmt(-halfW - 5)}" y="-30" width="10" height="14" rx="2.5" fill="${P.aqp2}" stroke="${P.ink}" stroke-width="1" />
        <rect x="${fmt(-halfW - 5)}" y="14" width="10" height="14" rx="2.5" fill="${P.aqp2}" stroke="${P.ink}" stroke-width="1" />
        <line x1="${fmt(-halfW - 34)}" y1="-23" x2="${fmt(-halfW + 18)}" y2="-23" stroke="${P.waterArrow}" stroke-width="2" marker-end="url(#${id}-h2o)" />
        <line x1="${fmt(-halfW - 34)}" y1="21" x2="${fmt(-halfW + 18)}" y2="21" stroke="${P.waterArrow}" stroke-width="2" marker-end="url(#${id}-h2o)" />
      </g>`
    : `
      <g class="cd-aqp2-vesicles">
        <circle cx="${fmt(-halfW + 34)}" cy="-20" r="11" fill="none" stroke="${P.aqp2}" stroke-width="1.6" stroke-dasharray="3 2" />
        <circle cx="${fmt(-halfW + 34)}" cy="22" r="11" fill="none" stroke="${P.aqp2}" stroke-width="1.6" stroke-dasharray="3 2" />
      </g>`;

  // Basolateral V2R receptor + constitutive AQP3/4 exit channels on right wall
  const basolateralSvg = `
    <g class="cd-basolateral">
      <rect x="${fmt(halfW - 5)}" y="-10" width="12" height="20" rx="4" fill="${P.v2r}" stroke="${P.ink}" stroke-width="1.1" />
      <rect x="${fmt(halfW - 5)}" y="30" width="10" height="12" rx="2.5" fill="${P.aqp2}" stroke="${P.ink}" stroke-width="1" opacity="0.75" />
    </g>`;

  const svg = `
<g id="${id}" class="organelle collecting-duct-cell" transform="translate(${fmt(x)}, ${fmt(y)})">
  <defs>
    <marker id="${id}-h2o" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.waterArrow}" />
    </marker>
  </defs>

  <!-- Principal cell body (Left = Apical Lumen, Right = Basolateral Interstitium) -->
  <rect x="${fmt(-halfW)}" y="${fmt(-halfH)}" width="${fmt(width)}" height="${fmt(height)}" rx="8"
        fill="${P.cellFill}" stroke="${P.cellStroke}" stroke-width="1.8" />

  <!-- Nucleus -->
  <ellipse cx="14" cy="-16" rx="22" ry="16" fill="var(--org-nuc-outer, #7a68a6)" stroke="${P.ink}" stroke-width="1.1" opacity="0.8" />

  ${aqp2Svg}
  ${basolateralSvg}

  <text x="${fmt(-halfW - 8)}" y="${fmt(-halfH - 8)}" text-anchor="end" font-size="9.5" font-weight="600" fill="${P.ink}">Lumen</text>
  <text x="${fmt(halfW + 8)}" y="${fmt(-halfH - 8)}" text-anchor="start" font-size="9.5" font-weight="600" fill="${P.ink}">Interstitium</text>
</g>`.trim();

  const anchors = {
    apicalMembrane: { x: fmt(x - halfW), y: fmt(y) },
    aqp2: { x: fmt(x - halfW), y: fmt(y - 23) },
    v2Receptor: { x: fmt(x + halfW), y: fmt(y) },
    basolateralMembrane: { x: fmt(x + halfW), y: fmt(y + 36) },
  };

  return { svg, anchors };
}