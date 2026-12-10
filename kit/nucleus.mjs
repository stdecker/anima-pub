/**
 * kit/nucleus.mjs
 * Reusable 3/4 cutaway nucleus with double nuclear envelope, pores, chromatin, and nucleolus.
 */

const DEFAULT_PALETTE = {
  envelopeOuter: 'var(--org-nuc-outer, #7a68a6)',
  envelopeShade: 'var(--org-nuc-shade, #55457d)',
  perinuclear: 'var(--org-nuc-pns, #d6cce8)',
  nucleoplasm: 'var(--org-nuc-plasm, #ece6f7)',
  nucleolus: 'var(--org-nuc-nucleolus, #49386e)',
  chromatin: 'var(--org-nuc-chromatin, #6e5a9e)',
  poreRing: 'var(--org-nuc-pore, #e2d9f3)',
  poreCore: 'var(--org-nuc-pore-core, #3c2d5e)',
  ink: 'var(--ink, #1f2428)',
};

const fmt = (n) => Number(n.toFixed(2));

/**
 * Builds a 3/4 cutaway nucleus.
 *
 * @param {object} opts
 * @param {string} [opts.id='nucleus-1']
 * @param {number} [opts.x=0]
 * @param {number} [opts.y=0]
 * @param {number} [opts.radius=88]
 * @param {number} [opts.poreCount=10]
 * @param {boolean} [opts.showChromatin=true]
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function nucleus(opts = {}) {
  const {
    id = 'nucleus-1',
    x = 0,
    y = 0,
    radius = 88,
    poreCount = 10,
    showChromatin = true,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const rOut = radius;
  const rPns = radius * 0.91;
  const rIn = radius * 0.84;
  const nucR = radius * 0.3;

  // Wedge cutaway removes the upper-right quadrant (from -95 deg to 10 deg)
  const a1 = (-95 * Math.PI) / 180;
  const a2 = (10 * Math.PI) / 180;
  const wedge = (r) =>
    `M 0 0 L ${fmt(r * Math.cos(a1))} ${fmt(r * Math.sin(a1))} A ${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(r * Math.cos(a2))} ${fmt(r * Math.sin(a2))} Z`;

  // Nuclear pores distributed across the uncut shell (lower-left 255 degrees)
  const pores = [];
  const poreCoords = [
    [-0.58, -0.35], [-0.72, 0.08], [-0.45, 0.55], [-0.08, 0.72],
    [0.36, 0.62], [0.64, 0.34], [-0.32, -0.64], [-0.18, 0.28],
    [-0.52, 0.22], [0.18, 0.42],
  ].slice(0, poreCount);

  for (const [fx, fy] of poreCoords) {
    const px = fx * rOut;
    const py = fy * rOut;
    pores.push(`
      <g transform="translate(${fmt(px)}, ${fmt(py)})">
        <ellipse cx="0" cy="0" rx="5.2" ry="3.8" fill="${P.poreRing}" stroke="${P.ink}" stroke-width="0.9" />
        <ellipse cx="0" cy="0" rx="2.1" ry="1.5" fill="${P.poreCore}" />
      </g>`);
  }

  // Chromatin strands visible inside the cutaway quadrant
  const chromatinSvg = showChromatin
    ? `
      <g class="nucleus-chromatin" fill="none" stroke="${P.chromatin}" stroke-width="1.5" stroke-linecap="round" opacity="0.75">
        <path d="M ${fmt(rIn * 0.12)} ${fmt(-rIn * 0.72)} C ${fmt(rIn * 0.35)} ${fmt(-rIn * 0.55)}, ${fmt(rIn * 0.18)} ${fmt(-rIn * 0.32)}, ${fmt(rIn * 0.48)} ${fmt(-rIn * 0.22)}" />
        <path d="M ${fmt(rIn * 0.45)} ${fmt(-rIn * 0.62)} C ${fmt(rIn * 0.65)} ${fmt(-rIn * 0.45)}, ${fmt(rIn * 0.52)} ${fmt(-rIn * 0.18)}, ${fmt(rIn * 0.78)} ${fmt(-rIn * 0.08)}" />
        <path d="M ${fmt(rIn * 0.24)} ${fmt(-rIn * 0.15)} C ${fmt(rIn * 0.42)} ${fmt(-rIn * 0.02)}, ${fmt(rIn * 0.58)} ${fmt(-rIn * 0.12)}, ${fmt(rIn * 0.72)} ${fmt(rIn * 0.05)}" />
      </g>`
    : '';

  const svg = `
<g id="${id}" class="organelle nucleus" transform="translate(${fmt(x)}, ${fmt(y)})">
  <defs>
    <radialGradient id="${id}-shell-grad" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="${P.envelopeOuter}" />
      <stop offset="100%" stop-color="${P.envelopeShade}" />
    </radialGradient>
    <radialGradient id="${id}-nucleolus-grad" cx="35%" cy="35%" r="65%">
      <stop offset="0%" stop-color="${P.envelopeOuter}" />
      <stop offset="100%" stop-color="${P.nucleolus}" />
    </radialGradient>
  </defs>

  <!-- 1. Outer Nuclear Membrane (ONM) sphere -->
  <circle cx="0" cy="0" r="${fmt(rOut)}" fill="url(#${id}-shell-grad)" stroke="${P.ink}" stroke-width="1.6" />

  <!-- 2. Nuclear Pore Complexes (NPCs) on outer surface -->
  <g class="nuclear-pores">${pores.join('')}</g>

  <!-- 3. Cutaway layers: Perinuclear space & Inner Nuclear Membrane (INM) -->
  <path class="nucleus-pns" d="${wedge(rOut)}" fill="${P.perinuclear}" stroke="${P.ink}" stroke-width="1.3" />
  <path class="nucleus-inm" d="${wedge(rPns)}" fill="${P.nucleoplasm}" stroke="${P.envelopeShade}" stroke-width="1.4" />

  <!-- 4. Chromatin & Nucleolus inside cutaway -->
  ${chromatinSvg}
  <circle class="nucleus-nucleolus" cx="${fmt(rIn * 0.24)}" cy="${fmt(-rIn * 0.24)}" r="${fmt(nucR)}"
          fill="url(#${id}-nucleolus-grad)" stroke="${P.ink}" stroke-width="1.2" />
</g>`.trim();

  const anchors = {
    outerEnvelope: { x: fmt(x - rOut * 0.75), y: fmt(y - rOut * 0.65) },
    perinuclearSpace: { x: fmt(x + rOut * 0.15), y: fmt(y - rOut * 0.94) },
    nuclearPore: { x: fmt(x - rOut * 0.58), y: fmt(y - rOut * 0.35) },
    chromatin: { x: fmt(x + rIn * 0.58), y: fmt(y - rIn * 0.35) },
    nucleolus: { x: fmt(x + rIn * 0.24), y: fmt(y - rIn * 0.24) },
  };

  return { svg, anchors };
}