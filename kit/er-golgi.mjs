/**
 * kit/er-golgi.mjs
 * Reusable Rough Endoplasmic Reticulum and Golgi Apparatus builders.
 */

const DEFAULT_PALETTE = {
  erMembrane: 'var(--org-er-mem, #4c8c99)',
  erLumen: 'var(--org-er-lumen, #cde7ec)',
  ribosome: 'var(--org-ribosome, #2d3748)',
  golgiMembrane: 'var(--org-golgi-mem, #c06c84)',
  golgiLumen: 'var(--org-golgi-lumen, #f6d5de)',
  vesicleFill: 'var(--org-vesicle, #f6d5de)',
  ink: 'var(--ink, #1f2428)',
};

const fmt = (n) => Number(n.toFixed(2));

/**
 * Helper: builds a curved cisterna ribbon (rounded crescent sheet).
 */
function cisternaPath(halfW, bend, thick) {
  const r = thick / 2;
  return [
    `M ${fmt(-halfW)} ${fmt(-r)}`,
    `Q 0 ${fmt(-bend - r)} ${fmt(halfW)} ${fmt(-r)}`,
    `A ${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(halfW)} ${fmt(r)}`,
    `Q 0 ${fmt(-bend + r)} ${fmt(-halfW)} ${fmt(r)}`,
    `A ${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(-halfW)} ${fmt(-r)}`,
    'Z',
  ].join(' ');
}

/**
 * Builds stacked Rough ER cisternae studded with ribosomes.
 */
export function roughER(opts = {}) {
  const {
    id = 'rough-er-1',
    x = 0,
    y = 0,
    width = 170,
    stacks = 4,
    angle = 0,
    showRibosomes = true,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const spacing = 22;
  const thick = 11;
  const layers = [];
  const ribosomes = [];

  for (let i = 0; i < stacks; i++) {
    const ly = (i - (stacks - 1) / 2) * spacing;
    const hw = (width * (1 - i * 0.06)) / 2;
    const bend = 16 + i * 2;
    const d = cisternaPath(hw, bend, thick);

    layers.push(
      `<path class="er-cisterna" d="${d}" transform="translate(0, ${fmt(ly)})"
             fill="${P.erLumen}" stroke="${P.erMembrane}" stroke-width="2.1" />`
    );

    if (showRibosomes) {
      const dots = 7;
      for (let j = 0; j < dots; j++) {
        const t = -0.82 + (j / (dots - 1)) * 1.64;
        const rx = t * hw;
        const curveY = ly - (1 - t * t) * (bend * 0.5) - thick * 0.65;
        ribosomes.push(
          `<circle cx="${fmt(rx)}" cy="${fmt(curveY)}" r="2.1" fill="${P.ribosome}" />`
        );
      }
    }
  }

  const svg = `
<g id="${id}" class="organelle rough-er" transform="translate(${fmt(x)}, ${fmt(y)}) rotate(${fmt(angle)})">
  <g class="er-stacks">${layers.join('\n')}</g>
  <g class="er-ribosomes">${ribosomes.join('')}</g>
</g>`.trim();

  const anchors = {
    cisterna: { x: fmt(x), y: fmt(y - ((stacks - 1) / 2) * spacing) },
    lumen: { x: fmt(x), y: fmt(y) },
    ribosome: { x: fmt(x - width * 0.25), y: fmt(y - ((stacks - 1) / 2) * spacing - 10) },
  };

  return { svg, anchors };
}

/**
 * Builds a Golgi apparatus (cis -> medial -> trans stacks) with budding vesicles.
 */
export function golgiApparatus(opts = {}) {
  const {
    id = 'golgi-1',
    x = 0,
    y = 0,
    width = 160,
    stacks = 5,
    angle = 0,
    showVesicles = true,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const spacing = 18;
  const layers = [];

  for (let i = 0; i < stacks; i++) {
    const ly = (i - (stacks - 1) / 2) * spacing;
    const scale = 0.82 + Math.sin((i / Math.max(1, stacks - 1)) * Math.PI) * 0.22;
    const hw = (width * scale) / 2;
    const bend = 18 - i * 1.5;
    const thick = 9.5;
    const d = cisternaPath(hw, bend, thick);

    layers.push(`
      <g transform="translate(0, ${fmt(ly)})">
        <path class="golgi-cisterna" d="${d}" fill="${P.golgiLumen}" stroke="${P.golgiMembrane}" stroke-width="2" />
        <circle cx="${fmt(-hw)}" cy="0" r="${fmt(thick * 0.72)}" fill="${P.golgiLumen}" stroke="${P.golgiMembrane}" stroke-width="1.8" />
        <circle cx="${fmt(hw)}" cy="0" r="${fmt(thick * 0.72)}" fill="${P.golgiLumen}" stroke="${P.golgiMembrane}" stroke-width="1.8" />
      </g>`);
  }

  const vesiclesSvg = showVesicles
    ? `
      <g class="golgi-vesicles">
        <circle cx="${fmt(-width * 0.56)}" cy="${fmt(-spacing * 1.3)}" r="6.5" fill="${P.vesicleFill}" stroke="${P.golgiMembrane}" stroke-width="1.6" />
        <circle cx="${fmt(width * 0.58)}" cy="${fmt(-spacing * 0.6)}" r="5.5" fill="${P.vesicleFill}" stroke="${P.golgiMembrane}" stroke-width="1.6" />
        <circle cx="${fmt(width * 0.54)}" cy="${fmt(spacing * 1.7)}" r="7.5" fill="${P.vesicleFill}" stroke="${P.golgiMembrane}" stroke-width="1.6" />
        <circle cx="${fmt(-width * 0.35)}" cy="${fmt(spacing * 2.4)}" r="6.0" fill="${P.vesicleFill}" stroke="${P.golgiMembrane}" stroke-width="1.6" />
      </g>`
    : '';

  const svg = `
<g id="${id}" class="organelle golgi" transform="translate(${fmt(x)}, ${fmt(y)}) rotate(${fmt(angle)})">
  <g class="golgi-stacks">${layers.join('\n')}</g>
  ${vesiclesSvg}
</g>`.trim();

  const anchors = {
    cisFace: { x: fmt(x), y: fmt(y - ((stacks - 1) / 2) * spacing - 14) },
    transFace: { x: fmt(x), y: fmt(y + ((stacks - 1) / 2) * spacing + 14) },
    secretoryVesicle: { x: fmt(x + width * 0.54), y: fmt(y + spacing * 1.7) },
  };

  return { svg, anchors };
}