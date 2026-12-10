/**
 * kit/muscle.mjs
 * Reusable skeletal muscle builders:
 *   - sarcomere(): Z-discs, M-line, myosin with cross-bridges, sliding actin filaments
 *   - myofiberCutaway(): Sarcolemma, T-tubules, SR triads, striated myofibrils, mitochondria
 * Zero runtime dependencies; follows the { svg, anchors } contract.
 */

const DEFAULT_PALETTE = {
  zDisc: 'var(--org-zdisc, #2d3748)',
  mLine: 'var(--org-mline, #718096)',
  myosin: 'var(--org-myosin, #c53030)',
  actin: 'var(--org-actin, #3182ce)',
  sarcolemma: 'var(--org-sarcolemma, #d69e2e)',
  sarcolemmaFill: 'var(--org-sarcolemma-fill, #fefcbf)',
  tTubule: 'var(--org-ttubule, #3182ce)',
  srFill: 'var(--org-sr-fill, #bee3f8)',
  srStroke: 'var(--org-sr-stroke, #2b6cb0)',
  myofibril: 'var(--org-myofibril, #feb2b2)',
  myofibrilStroke: 'var(--org-myofibril-stroke, #9b2c2c)',
  mitoFill: 'var(--org-omm-outer, #c45d3e)',
  caIon: 'var(--org-ca, #38a169)',
  ink: 'var(--ink, #1f2428)',
};

const fmt = (n) => Number(n.toFixed(2));

function zDiscPath(x, halfH, teeth = 7) {
  const step = (halfH * 2) / teeth;
  const pts = [`M ${fmt(x)} ${fmt(-halfH)}`];
  for (let i = 0; i < teeth; i++) {
    const yMid = -halfH + (i + 0.5) * step;
    const yEnd = -halfH + (i + 1) * step;
    const dx = i % 2 === 0 ? 5 : -5;
    pts.push(`L ${fmt(x + dx)} ${fmt(yMid)} L ${fmt(x)} ${fmt(yEnd)}`);
  }
  return pts.join(' ');
}

/**
 * Builds an interactive sarcomere with sliding-filament contraction.
 *
 * @param {object} opts
 * @param {string} [opts.id='sarcomere-1']
 * @param {number} [opts.x=0]
 * @param {number} [opts.y=0]
 * @param {number} [opts.relaxedWidth=340]
 * @param {number} [opts.height=120]
 * @param {number} [opts.contraction=0]     0 (relaxed) to 1 (fully contracted)
 * @param {boolean} [opts.showLabels=true]
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function sarcomere(opts = {}) {
  const {
    id = 'sarcomere-1',
    x = 0,
    y = 0,
    relaxedWidth = 340,
    height = 120,
    contraction = 0,
    showLabels = true,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const c = Math.max(0, Math.min(1, contraction));
  const halfH = height / 2;

  // Z-discs move inward as contraction increases; myosin length stays constant (A-band)
  const currentHalfW = (relaxedWidth / 2) * (1 - c * 0.34);
  const myosinHalfLen = relaxedWidth * 0.28;
  const actinLen = relaxedWidth * 0.34;

  const myosinRows = [-halfH * 0.52, 0, halfH * 0.52];
  const actinRows = [-halfH * 0.78, -halfH * 0.26, halfH * 0.26, halfH * 0.78];

  // Thick myosin filaments + cross-bridge heads
  const myosinSvg = myosinRows
    .map((ry) => {
      const heads = [];
      for (let hx = 16; hx <= myosinHalfLen - 8; hx += 16) {
        heads.push(
          `<line x1="${fmt(hx)}" y1="${fmt(ry)}" x2="${fmt(hx + 4)}" y2="${fmt(ry - 6)}" stroke="${P.myosin}" stroke-width="1.6" />`,
          `<line x1="${fmt(hx)}" y1="${fmt(ry)}" x2="${fmt(hx + 4)}" y2="${fmt(ry + 6)}" stroke="${P.myosin}" stroke-width="1.6" />`,
          `<line x1="${fmt(-hx)}" y1="${fmt(ry)}" x2="${fmt(-hx - 4)}" y2="${fmt(ry - 6)}" stroke="${P.myosin}" stroke-width="1.6" />`,
          `<line x1="${fmt(-hx)}" y1="${fmt(ry)}" x2="${fmt(-hx - 4)}" y2="${fmt(ry + 6)}" stroke="${P.myosin}" stroke-width="1.6" />`
        );
      }
      return `
        <g class="sarcomere-myosin">
          <line x1="${fmt(-myosinHalfLen)}" y1="${fmt(ry)}" x2="${fmt(myosinHalfLen)}" y2="${fmt(ry)}"
                stroke="${P.myosin}" stroke-width="5.5" stroke-linecap="round" />
          ${heads.join('')}
        </g>`;
    })
    .join('');

  // Thin actin filaments anchored to left and right Z-discs
  const actinSvg = actinRows
    .map(
      (ry) => `
      <line x1="${fmt(-currentHalfW)}" y1="${fmt(ry)}" x2="${fmt(-currentHalfW + actinLen)}" y2="${fmt(ry)}"
            stroke="${P.actin}" stroke-width="2.6" stroke-linecap="round" />
      <line x1="${fmt(currentHalfW)}" y1="${fmt(ry)}" x2="${fmt(currentHalfW - actinLen)}" y2="${fmt(ry)}"
            stroke="${P.actin}" stroke-width="2.6" stroke-linecap="round" />`
    )
    .join('');

  const labelsSvg = showLabels
    ? `
      <text x="${fmt(-currentHalfW)}" y="${fmt(-halfH - 10)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${P.ink}">Z-disc</text>
      <text x="0" y="${fmt(-halfH - 10)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${P.ink}">M-line</text>
      <text x="${fmt(currentHalfW)}" y="${fmt(-halfH - 10)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${P.ink}">Z-disc</text>`
    : '';

  const svg = `
<g id="${id}" class="organelle sarcomere" transform="translate(${fmt(x)}, ${fmt(y)})">
  <!-- M-line -->
  <line class="sarcomere-mline" x1="0" y1="${fmt(-halfH + 4)}" x2="0" y2="${fmt(halfH - 4)}"
        stroke="${P.mLine}" stroke-width="2.2" stroke-dasharray="4 2" />

  <!-- Thin (Actin) and Thick (Myosin) filaments -->
  <g class="sarcomere-actin">${actinSvg}</g>
  <g class="sarcomere-myosin-group">${myosinSvg}</g>

  <!-- Left & Right Z-discs -->
  <path class="sarcomere-zdisc-left" d="${zDiscPath(-currentHalfW, halfH)}" fill="none" stroke="${P.zDisc}" stroke-width="3" stroke-linejoin="round" />
  <path class="sarcomere-zdisc-right" d="${zDiscPath(currentHalfW, halfH)}" fill="none" stroke="${P.zDisc}" stroke-width="3" stroke-linejoin="round" />

  ${labelsSvg}
</g>`.trim();

  const anchors = {
    zDiscLeft: { x: fmt(x - currentHalfW), y: fmt(y) },
    zDiscRight: { x: fmt(x + currentHalfW), y: fmt(y) },
    mLine: { x: fmt(x), y: fmt(y) },
    myosin: { x: fmt(x + myosinHalfLen * 0.45), y: fmt(y) },
    actin: { x: fmt(x - currentHalfW + actinLen * 0.4), y: fmt(y - halfH * 0.26) },
  };

  return { svg, anchors };
}

/**
 * Builds a longitudinal cutaway of a skeletal muscle fiber (myofiber)
 * showing sarcolemma, T-tubules, SR triads, striated myofibrils, and mitochondria.
 */
export function myofiberCutaway(opts = {}) {
  const {
    id = 'myofiber-1',
    x = 0,
    y = 0,
    width = 320,
    height = 140,
    calciumRelease = false,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const halfW = width / 2;
  const halfH = height / 2;

  // Stacked cylindrical myofibrils with striations
  const fibrilYs = [-halfH * 0.46, 0, halfH * 0.46];
  const fibrilH = height * 0.24;
  const fibrilsSvg = fibrilYs
    .map((fy) => {
      const striations = [];
      for (let sx = -halfW + 24; sx < halfW - 20; sx += 22) {
        striations.push(
          `<line x1="${fmt(sx)}" y1="${fmt(fy - fibrilH / 2)}" x2="${fmt(sx)}" y2="${fmt(fy + fibrilH / 2)}"
                 stroke="${P.myofibrilStroke}" stroke-width="1.3" opacity="0.55" />`
        );
      }
      return `
        <rect x="${fmt(-halfW + 10)}" y="${fmt(fy - fibrilH / 2)}" width="${fmt(width - 20)}" height="${fmt(fibrilH)}" rx="6"
              fill="${P.myofibril}" stroke="${P.myofibrilStroke}" stroke-width="1.3" />
        ${striations.join('')}`;
    })
    .join('');

  // T-tubule invaginations + flanking SR terminal cisternae (triads)
  const triadXs = [-halfW * 0.36, halfW * 0.36];
  const triadsSvg = triadXs
    .map(
      (tx) => `
      <g class="myofiber-triad" transform="translate(${fmt(tx)}, 0)">
        <rect x="-14" y="${fmt(-halfH + 14)}" width="9" height="${fmt(height - 28)}" rx="4"
              fill="${P.srFill}" stroke="${P.srStroke}" stroke-width="1.2" opacity="0.9" />
        <rect x="5" y="${fmt(-halfH + 14)}" width="9" height="${fmt(height - 28)}" rx="4"
              fill="${P.srFill}" stroke="${P.srStroke}" stroke-width="1.2" opacity="0.9" />
        <rect x="-3" y="${fmt(-halfH)}" width="6" height="${fmt(height - 8)}" rx="2"
              fill="${P.tTubule}" stroke="${P.ink}" stroke-width="1" />
      </g>`
    )
    .join('');

  // Intermyofibrillar mitochondria
  const mitosSvg = `
    <ellipse cx="${fmt(-halfW * 0.68)}" cy="${fmt(-halfH * 0.23)}" rx="12" ry="6" fill="${P.mitoFill}" stroke="${P.ink}" stroke-width="1" />
    <ellipse cx="0" cy="${fmt(halfH * 0.23)}" rx="13" ry="6" fill="${P.mitoFill}" stroke="${P.ink}" stroke-width="1" />
    <ellipse cx="${fmt(halfW * 0.68)}" cy="${fmt(-halfH * 0.23)}" rx="12" ry="6" fill="${P.mitoFill}" stroke="${P.ink}" stroke-width="1" />`;

  // Optional Ca2+ release cloud around triads
  const caSvg = calciumRelease
    ? `
      <g class="myofiber-ca-ions" fill="${P.caIon}">
        <circle cx="${fmt(triadXs[0] - 20)}" cy="-16" r="2.6" />
        <circle cx="${fmt(triadXs[0] + 19)}" cy="12" r="2.6" />
        <circle cx="${fmt(triadXs[0] - 18)}" cy="22" r="2.4" />
        <circle cx="${fmt(triadXs[1] - 20)}" cy="-10" r="2.6" />
        <circle cx="${fmt(triadXs[1] + 20)}" cy="18" r="2.4" />
        <circle cx="${fmt(triadXs[1] - 18)}" cy="24" r="2.6" />
      </g>`
    : '';

  const svg = `
<g id="${id}" class="organelle myofiber" transform="translate(${fmt(x)}, ${fmt(y)})">
  <!-- Sarcolemma outer sheath -->
  <rect x="${fmt(-halfW)}" y="${fmt(-halfH)}" width="${fmt(width)}" height="${fmt(height)}" rx="16"
        fill="${P.sarcolemmaFill}" stroke="${P.sarcolemma}" stroke-width="3" />
  <g class="myofiber-fibrils">${fibrilsSvg}</g>
  <g class="myofiber-mitos">${mitosSvg}</g>
  <g class="myofiber-triads">${triadsSvg}</g>
  ${caSvg}
</g>`.trim();

  const anchors = {
    sarcolemma: { x: fmt(x - halfW * 0.5), y: fmt(y - halfH) },
    tTubule: { x: fmt(x + triadXs[0]), y: fmt(y - halfH + 8) },
    sarcoplasmicReticulum: { x: fmt(x + triadXs[0] + 10), y: fmt(y) },
    myofibril: { x: fmt(x), y: fmt(y) },
  };

  return { svg, anchors };
}