/**
 * kit/kidney.mjs
 * Reusable renal physiology & pathology builders:
 *   - glomerularBarrier(): Podocytes, slit diaphragms, GBM, fenestrated endothelium
 *   - proximalTubuleCell(): Polarized PTC with brush border, tight junctions, basolateral infoldings
 * Zero runtime dependencies; follows the { svg, anchors } contract.
 */

const DEFAULT_PALETTE = {
  podocyte: 'var(--org-podocyte, #805ad5)',
  podocyteShade: 'var(--org-podocyte-shade, #553c9a)',
  slitDiaphragm: 'var(--org-slit, #d69e2e)',
  gbmDensa: 'var(--org-gbm-densa, #b7791f)',
  gbmRara: 'var(--org-gbm-rara, #f6e05e)',
  endothelium: 'var(--org-endo, #e53e3e)',
  endotheliumLight: 'var(--org-endo-hi, #feb2b2)',
  lumenBg: 'var(--org-lumen, rgba(254, 178, 178, 0.22))',
  urinaryBg: 'var(--org-urinary, rgba(235, 248, 255, 0.35))',
  ptcFill: 'var(--org-ptc-fill, #fefcbf)',
  ptcStroke: 'var(--org-ptc-stroke, #975a16)',
  tightJunction: 'var(--org-tj, #2b6cb0)',
  mitoFill: 'var(--org-omm-outer, #c45d3e)',
  nucleusFill: 'var(--org-nuc-outer, #7a68a6)',
  transporterApical: 'var(--org-channel, #2b6cb0)',
  transporterBasal: 'var(--org-transporter, #2f855a)',
  filtrateArrow: 'var(--org-proton, #3182ce)',
  ink: 'var(--ink, #1f2428)',
};

const fmt = (n) => Number(n.toFixed(2));

/**
 * Builds a cross-section of the Glomerular Filtration Barrier (GFB).
 *
 * @param {object} opts
 * @param {string} [opts.id='gfb-1']
 * @param {number} [opts.x=0]
 * @param {number} [opts.y=0]
 * @param {number} [opts.width=420]
 * @param {number} [opts.effacement=0]         0 (normal pedicels) to 1 (flattened effacement)
 * @param {number} [opts.gbmThickening=0]      0 (normal GBM) to 1 (thickened/lamellated GBM)
 * @param {boolean} [opts.showFiltrate=true]   Filtration direction arrows (capillary -> urinary)
 * @param {boolean} [opts.showLabels=true]
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function glomerularBarrier(opts = {}) {
  const {
    id = 'gfb-1',
    x = 0,
    y = 0,
    width = 420,
    effacement = 0,
    gbmThickening = 0,
    showFiltrate = true,
    showLabels = true,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const halfW = width / 2;
  const eff = Math.max(0, Math.min(1, effacement));
  const thick = Math.max(0, Math.min(1, gbmThickening));

  // Vertical layout centered around GBM (y = 0)
  const gbmH = 18 + thick * 18;
  const gbmTop = -gbmH / 2;
  const gbmBot = gbmH / 2;

  // 1. Podocyte foot processes (pedicels) sitting on top of GBM
  const pedicelCount = 7;
  const pitch = (width - 36) / pedicelCount;
  const pedicelW = pitch * (0.58 + eff * 0.39); // Widens and merges as effacement -> 1
  const pedicelH = 38 - eff * 16; // Flattens as effacement -> 1
  const pedicels = [];
  const slits = [];

  for (let i = 0; i < pedicelCount; i++) {
    const cx = -halfW + 18 + pitch * (i + 0.5);
    const left = cx - pedicelW / 2;
    const right = cx + pedicelW / 2;
    const topY = gbmTop - pedicelH;

    pedicels.push(
      `<path class="gfb-pedicel"
             d="M ${fmt(left)} ${fmt(gbmTop)}
                C ${fmt(left - 2)} ${fmt(gbmTop - pedicelH * 0.6)}, ${fmt(cx - pedicelW * 0.35)} ${fmt(topY)}, ${fmt(cx)} ${fmt(topY)}
                C ${fmt(cx + pedicelW * 0.35)} ${fmt(topY)}, ${fmt(right + 2)} ${fmt(gbmTop - pedicelH * 0.6)}, ${fmt(right)} ${fmt(gbmTop)} Z"
             fill="${i % 2 === 0 ? P.podocyte : P.podocyteShade}" stroke="${P.ink}" stroke-width="1.2" />`
    );

    // Slit diaphragm bridges between adjacent pedicels (vanish at high effacement)
    if (i < pedicelCount - 1 && eff < 0.8) {
      const nextLeft = -halfW + 18 + pitch * (i + 1.5) - pedicelW / 2;
      const slitY = gbmTop - 7;
      slits.push(
        `<line class="gfb-slit" x1="${fmt(right)}" y1="${fmt(slitY)}" x2="${fmt(nextLeft)}" y2="${fmt(slitY)}"
               stroke="${P.slitDiaphragm}" stroke-width="2.2" stroke-dasharray="2 1.5" opacity="${fmt(1 - eff)}" />`
      );
    }
  }

  // 2. Three-layer GBM (lamina rara externa / densa / interna) + optional lamellation lines
  const densaH = gbmH * 0.52;
  const lamellation =
    thick > 0.25
      ? `<path d="M ${fmt(-halfW + 8)} ${fmt(-2)} Q ${fmt(-halfW * 0.3)} ${fmt(-5)} 0 ${fmt(1)} T ${fmt(halfW - 8)} ${fmt(-2)}"
               fill="none" stroke="${P.ink}" stroke-width="0.9" stroke-dasharray="6 4" opacity="${fmt(thick * 0.65)}" />
         <path d="M ${fmt(-halfW + 14)} ${fmt(4)} Q ${fmt(-halfW * 0.2)} ${fmt(1)} ${fmt(halfW * 0.25)} ${fmt(5)} T ${fmt(halfW - 12)} ${fmt(3)}"
               fill="none" stroke="${P.ink}" stroke-width="0.8" stroke-dasharray="5 5" opacity="${fmt(thick * 0.55)}" />`
      : '';

  // 3. Fenestrated glomerular endothelium (segmented blocks with 70-100 nm pores)
  const endoY = gbmBot + 2;
  const endoH = 14;
  const segCount = 8;
  const segPitch = width / segCount;
  const fenestraGap = 11;
  const endoSegs = [];

  for (let i = 0; i < segCount; i++) {
    const sx = -halfW + i * segPitch + fenestraGap / 2;
    const sw = segPitch - fenestraGap;
    endoSegs.push(
      `<rect class="gfb-endo-seg" x="${fmt(sx)}" y="${fmt(endoY)}" width="${fmt(sw)}" height="${fmt(endoH)}" rx="5"
             fill="${P.endotheliumLight}" stroke="${P.endothelium}" stroke-width="1.4" />`
    );
  }

  // 4. Optional filtration arrows (capillary lumen -> urinary space)
  const arrowsSvg = showFiltrate
    ? `
      <g class="gfb-filtrate" stroke="${P.filtrateArrow}" stroke-width="1.8" fill="none" stroke-dasharray="3 2" marker-end="url(#${id}-arrow)">
        <line x1="${fmt(-halfW * 0.45)}" y1="${fmt(endoY + endoH + 28)}" x2="${fmt(-halfW * 0.45)}" y2="${fmt(gbmTop - pedicelH - 18)}" />
        <line x1="${fmt(halfW * 0.45)}" y1="${fmt(endoY + endoH + 28)}" x2="${fmt(halfW * 0.45)}" y2="${fmt(gbmTop - pedicelH - 18)}" />
      </g>`
    : '';

  const labelsSvg = showLabels
    ? `
      <text x="${fmt(-halfW + 8)}" y="${fmt(gbmTop - pedicelH - 22)}" font-size="10" font-weight="600" fill="${P.ink}" opacity="0.75">Bowman's Space (Urinary)</text>
      <text x="${fmt(-halfW + 8)}" y="${fmt(endoY + endoH + 34)}" font-size="10" font-weight="600" fill="${P.ink}" opacity="0.75">Glomerular Capillary Lumen</text>`
    : '';

  const svg = `
<g id="${id}" class="organelle glomerular-barrier" transform="translate(${fmt(x)}, ${fmt(y)})">
  <defs>
    <marker id="${id}-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.filtrateArrow}" />
    </marker>
  </defs>

  <!-- Compartment backdrops -->
  <rect x="${fmt(-halfW)}" y="${fmt(gbmTop - pedicelH - 36)}" width="${fmt(width)}" height="${fmt(pedicelH + 36)}" fill="${P.urinaryBg}" rx="4" />
  <rect x="${fmt(-halfW)}" y="${fmt(endoY + endoH)}" width="${fmt(width)}" height="44" fill="${P.lumenBg}" rx="4" />

  <!-- Glomerular Basement Membrane (GBM) -->
  <rect class="gfb-gbm-outer" x="${fmt(-halfW)}" y="${fmt(gbmTop)}" width="${fmt(width)}" height="${fmt(gbmH)}"
        fill="${P.gbmRara}" stroke="${P.gbmDensa}" stroke-width="1.2" />
  <rect class="gfb-gbm-densa" x="${fmt(-halfW)}" y="${fmt(-densaH / 2)}" width="${fmt(width)}" height="${fmt(densaH)}"
        fill="${P.gbmDensa}" opacity="0.45" />
  ${lamellation}

  <!-- Podocytes & Slit Diaphragms -->
  <g class="gfb-pedicels">${pedicels.join('')}</g>
  <g class="gfb-slits">${slits.join('')}</g>

  <!-- Fenestrated Endothelium -->
  <g class="gfb-endothelium">${endoSegs.join('')}</g>

  ${arrowsSvg}
  ${labelsSvg}
</g>`.trim();

  const anchors = {
    podocyteFootProcess: { x: fmt(x), y: fmt(y + gbmTop - pedicelH * 0.5) },
    slitDiaphragm: { x: fmt(x + pitch * 0.5), y: fmt(y + gbmTop - 7) },
    gbm: { x: fmt(x - halfW * 0.2), y: fmt(y) },
    fenestratedEndothelium: { x: fmt(x + halfW * 0.25), y: fmt(y + endoY + endoH / 2) },
  };

  return { svg, anchors };
}

/**
 * Builds a polarized Proximal Tubule Epithelial Cell (PTC).
 *
 * @param {object} opts
 * @param {string} [opts.id='ptc-1']
 * @param {number} [opts.x=0]
 * @param {number} [opts.y=0]
 * @param {number} [opts.width=180]
 * @param {number} [opts.height=170]
 * @param {number} [opts.brushBorderLoss=0]     0 (intact microvilli) to 1 (shed/injured)
 * @param {boolean} [opts.showTransporters=true] Apical SGLT2/NHE3 + Basolateral Na+/K+-ATPase
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function proximalTubuleCell(opts = {}) {
  const {
    id = 'ptc-1',
    x = 0,
    y = 0,
    width = 180,
    height = 170,
    brushBorderLoss = 0,
    showTransporters = true,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const halfW = width / 2;
  const halfH = height / 2;
  const loss = Math.max(0, Math.min(1, brushBorderLoss));

  // Apical brush border (dense microvilli along top edge)
  const villiCount = 12;
  const vStep = (width - 16) / villiCount;
  const vHeight = 24 * (1 - loss * 0.85);
  const topEdge = -halfH + 26;

  let pathD = `M ${fmt(-halfW)} ${fmt(topEdge)}`;
  for (let i = 0; i < villiCount; i++) {
    const vx = -halfW + 8 + i * vStep;
    pathD += ` L ${fmt(vx)} ${fmt(topEdge)}`;
    pathD += ` Q ${fmt(vx + vStep * 0.25)} ${fmt(topEdge - vHeight)} ${fmt(vx + vStep * 0.5)} ${fmt(topEdge - vHeight)}`;
    pathD += ` Q ${fmt(vx + vStep * 0.75)} ${fmt(topEdge - vHeight)} ${fmt(vx + vStep)} ${fmt(topEdge)}`;
  }

  // Right wall + Basolateral infoldings along bottom + Left wall
  const botEdge = halfH - 14;
  pathD += ` L ${fmt(halfW)} ${fmt(topEdge)} L ${fmt(halfW)} ${fmt(botEdge)}`;

  const infolds = 5;
  const iStep = (width - 24) / infolds;
  for (let i = infolds - 1; i >= 0; i--) {
    const ix = -halfW + 12 + (i + 0.5) * iStep;
    pathD += ` L ${fmt(ix + 5)} ${fmt(botEdge)} L ${fmt(ix + 3)} ${fmt(botEdge - 30)} Q ${fmt(ix)} ${fmt(botEdge - 34)} ${fmt(ix - 3)} ${fmt(botEdge - 30)} L ${fmt(ix - 5)} ${fmt(botEdge)}`;
  }
  pathD += ` L ${fmt(-halfW)} ${fmt(botEdge)} Z`;

  // Elongated basal mitochondria nestled between basolateral infoldings
  const mitos = [];
  for (let i = 0; i < infolds - 1; i++) {
    const mx = -halfW + 12 + (i + 1) * iStep;
    mitos.push(
      `<ellipse cx="${fmt(mx)}" cy="${fmt(botEdge - 24)}" rx="7" ry="16"
                fill="${P.mitoFill}" stroke="${P.ink}" stroke-width="1" opacity="0.88" />`
    );
  }

  // Tight junctions on upper lateral walls
  const tjSvg = `
    <g class="ptc-tight-junctions">
      <rect x="${fmt(-halfW - 4)}" y="${fmt(topEdge + 8)}" width="8" height="14" rx="2" fill="${P.tightJunction}" stroke="${P.ink}" stroke-width="0.9" />
      <rect x="${fmt(halfW - 4)}" y="${fmt(topEdge + 8)}" width="8" height="14" rx="2" fill="${P.tightJunction}" stroke="${P.ink}" stroke-width="0.9" />
    </g>`;

  // Optional transporters (Apical SGLT2 + Basolateral Na+/K+-ATPase)
  const transportersSvg = showTransporters
    ? `
      <g class="ptc-transporters">
        <rect x="${fmt(-22)}" y="${fmt(topEdge - 6)}" width="16" height="12" rx="3" fill="${P.transporterApical}" stroke="${P.ink}" stroke-width="1" />
        <rect x="${fmt(14)}" y="${fmt(botEdge - 6)}" width="18" height="12" rx="4" fill="${P.transporterBasal}" stroke="${P.ink}" stroke-width="1" />
      </g>`
    : '';

  const svg = `
<g id="${id}" class="organelle proximal-tubule-cell" transform="translate(${fmt(x)}, ${fmt(y)})">
  <!-- Tubular Basement Membrane (TBM) -->
  <rect x="${fmt(-halfW - 8)}" y="${fmt(botEdge + 2)}" width="${fmt(width + 16)}" height="10" rx="3"
        fill="${P.gbmRara}" stroke="${P.gbmDensa}" stroke-width="1.2" />

  <!-- Cell body with brush border and basolateral infoldings -->
  <path class="ptc-body" d="${pathD}" fill="${P.ptcFill}" stroke="${P.ptcStroke}" stroke-width="1.6" stroke-linejoin="round" />

  <!-- Nucleus -->
  <ellipse class="ptc-nucleus" cx="0" cy="${fmt(-6)}" rx="26" ry="20"
           fill="${P.nucleusFill}" stroke="${P.ink}" stroke-width="1.2" opacity="0.85" />

  <!-- Basal mitochondria -->
  <g class="ptc-mitochondria">${mitos.join('')}</g>

  ${tjSvg}
  ${transportersSvg}
</g>`.trim();

  const anchors = {
    brushBorder: { x: fmt(x), y: fmt(y + topEdge - vHeight * 0.6) },
    tightJunction: { x: fmt(x + halfW), y: fmt(y + topEdge + 15) },
    nucleus: { x: fmt(x), y: fmt(y - 6) },
    basolateralInfolding: { x: fmt(x - halfW * 0.3), y: fmt(y + botEdge - 16) },
    tbm: { x: fmt(x), y: fmt(y + botEdge + 7) },
  };

  return { svg, anchors };
}

/**
 * Builds a whole Glomerular Corpuscle cutaway:
 * afferent/efferent arterioles, capillary tuft, Bowman's capsule/space, and urinary pole.
 *
 * @param {object} opts
 * @param {string} [opts.id='corpuscle-1']
 * @param {number} [opts.x=0]
 * @param {number} [opts.y=0]
 * @param {number} [opts.radius=68]            Outer Bowman's capsule radius
 * @param {number} [opts.tuftScale=1]          < 1 shrinks tuft (expands Bowman's space)
 * @param {boolean} [opts.showFibrosis=false]  Adds periglomerular/tuft collagen overlay
 * @param {boolean} [opts.showLabels=true]
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function glomerularCorpuscle(opts = {}) {
  const {
    id = 'corpuscle-1',
    x = 0,
    y = 0,
    radius = 68,
    tuftScale = 1,
    showFibrosis = false,
    showLabels = true,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const rOut = radius;
  const rIn = radius * 0.88;
  const ts = Math.max(0.65, Math.min(1.1, tuftScale));

  // Bowman's capsule C-shape open on the right for the urinary pole (PT neck)
  const neckY = rOut * 0.24;
  const neckX = rOut * 0.96;
  const capsuleOuter = `
    M ${fmt(neckX)} ${fmt(-neckY)}
    A ${fmt(rOut)} ${fmt(rOut)} 0 1 0 ${fmt(neckX)} ${fmt(neckY)}
    L ${fmt(rOut + 42)} ${fmt(neckY)}
    L ${fmt(rOut + 42)} ${fmt(-neckY)} Z`;

  const capsuleInner = `
    M ${fmt(neckX - 2)} ${fmt(-neckY + 5)}
    A ${fmt(rIn)} ${fmt(rIn)} 0 1 0 ${fmt(neckX - 2)} ${fmt(neckY - 5)}
    L ${fmt(rOut + 42)} ${fmt(neckY - 5)}
    L ${fmt(rOut + 42)} ${fmt(-neckY + 5)} Z`;

  // Afferent (wider, upper-left) and Efferent (narrower, lower-left) arterioles
  const arteriolesSvg = `
    <g class="corpuscle-arterioles">
      <!-- Afferent arteriole -->
      <path d="M ${fmt(-rOut - 38)} ${fmt(-rOut * 0.52)} Q ${fmt(-rOut * 0.85)} ${fmt(-rOut * 0.42)} ${fmt(-rOut * 0.48)} ${fmt(-rOut * 0.22)}"
            fill="none" stroke="${P.endothelium}" stroke-width="13" stroke-linecap="round" />
      <path d="M ${fmt(-rOut - 38)} ${fmt(-rOut * 0.52)} Q ${fmt(-rOut * 0.85)} ${fmt(-rOut * 0.42)} ${fmt(-rOut * 0.48)} ${fmt(-rOut * 0.22)}"
            fill="none" stroke="${P.endotheliumLight}" stroke-width="7.5" stroke-linecap="round" />
      <!-- Efferent arteriole -->
      <path d="M ${fmt(-rOut * 0.48)} ${fmt(rOut * 0.22)} Q ${fmt(-rOut * 0.85)} ${fmt(rOut * 0.42)} ${fmt(-rOut - 38)} ${fmt(rOut * 0.52)}"
            fill="none" stroke="${P.endothelium}" stroke-width="9.5" stroke-linecap="round" />
      <path d="M ${fmt(-rOut * 0.48)} ${fmt(rOut * 0.22)} Q ${fmt(-rOut * 0.85)} ${fmt(rOut * 0.42)} ${fmt(-rOut - 38)} ${fmt(rOut * 0.52)}"
            fill="none" stroke="${P.endotheliumLight}" stroke-width="4.8" stroke-linecap="round" />
    </g>`;

  // Looped glomerular capillary tuft centered slightly left of Bowman's center
  const tuftLoops = `
    <g class="corpuscle-tuft" transform="translate(${fmt(-rOut * 0.08)}, 0) scale(${fmt(ts)})">
      <path d="M -26 -14 C -10 -46, 30 -44, 34 -16 C 38 6, 4 12, -4 0 C -12 -12, 16 -24, 24 -6
               C 34 16, 18 44, -8 40 C -28 36, -34 10, -14 4 C 6 -2, 22 18, 6 28 C -10 38, -28 24, -26 14"
            fill="none" stroke="${P.endothelium}" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M -26 -14 C -10 -46, 30 -44, 34 -16 C 38 6, 4 12, -4 0 C -12 -12, 16 -24, 24 -6
               C 34 16, 18 44, -8 40 C -28 36, -34 10, -14 4 C 6 -2, 22 18, 6 28 C -10 38, -28 24, -26 14"
            fill="none" stroke="${P.endotheliumLight}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
    </g>`;

  // Optional Trichrome-blue fibrosis overlay along capsule & tuft
  const fibrosisSvg = showFibrosis
    ? `<circle cx="0" cy="0" r="${fmt(rOut + 4)}" fill="none" stroke="#3182ce" stroke-width="4" stroke-dasharray="10 4" opacity="0.55" />
       <ellipse cx="${fmt(-rOut * 0.08)}" cy="0" rx="${fmt(rIn * 0.58 * ts)}" ry="${fmt(rIn * 0.52 * ts)}" fill="#3182ce" opacity="0.18" />`
    : '';

  const labelsSvg = showLabels
    ? `
      <text x="0" y="${fmt(-rOut - 10)}" text-anchor="middle" font-size="10" font-weight="700" fill="${P.ink}">Glomerular Corpuscle</text>
      <text x="${fmt(-rOut - 38)}" y="${fmt(-rOut * 0.68)}" text-anchor="middle" font-size="8.5" font-weight="600" fill="${P.endothelium}">Afferent</text>
      <text x="${fmt(-rOut - 38)}" y="${fmt(rOut * 0.74)}" text-anchor="middle" font-size="8.5" font-weight="600" fill="${P.endothelium}">Efferent</text>`
    : '';

  const svg = `
<g id="${id}" class="organelle glomerular-corpuscle" transform="translate(${fmt(x)}, ${fmt(y)})">
  <!-- Bowman's Capsule wall & Bowman's Space -->
  <path class="corpuscle-capsule" d="${capsuleOuter}" fill="${P.ptcFill}" stroke="${P.ptcStroke}" stroke-width="1.8" stroke-linejoin="round" />
  <path class="corpuscle-bowmans-space" d="${capsuleInner}" fill="${P.urinaryBg}" stroke="${P.ptcStroke}" stroke-width="1" />

  ${arteriolesSvg}
  ${tuftLoops}
  ${fibrosisSvg}
  ${labelsSvg}
</g>`.trim();

  const anchors = {
    afferentArteriole: { x: fmt(x - rOut - 24), y: fmt(y - rOut * 0.48) },
    efferentArteriole: { x: fmt(x - rOut - 24), y: fmt(y + rOut * 0.48) },
    capillaryTuft: { x: fmt(x - rOut * 0.08), y: fmt(y) },
    bowmansSpace: { x: fmt(x + rIn * 0.62), y: fmt(y - rIn * 0.48) },
    bowmansCapsule: { x: fmt(x), y: fmt(y - rOut) },
    urinaryPole: { x: fmt(x + rOut + 24), y: fmt(y) },
  };

  return { svg, anchors };
}

/**
 * Builds a full schematic Nephron Map (Glom -> PT -> Loop of Henle -> DT -> Collecting Duct)
 * with segment highlighting and SGLT2 / NKCC2 / AQP2 transporter anchors.
 *
 * @param {object} opts
 * @param {string} [opts.id='nephron-1']
 * @param {number} [opts.x=0]
 * @param {number} [opts.y=0]
 * @param {number} [opts.scale=1]
 * @param {'glom'|'pt'|'loop'|'dt'|'cd'|null} [opts.highlightSegment=null]
 * @param {boolean} [opts.showTransporters=true]
 * @param {boolean} [opts.showLabels=true]
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function nephronMap(opts = {}) {
  const {
    id = 'nephron-1',
    x = 0,
    y = 0,
    scale = 1,
    highlightSegment = null,
    showTransporters = true,
    showLabels = true,
    palette = {},
  } = opts;

  const P = {
    glom: 'var(--seg-glom, #2f9e8f)',
    pt: 'var(--seg-pt, #4c8cbf)',
    loop: 'var(--seg-loop, #a0aec0)',
    tal: 'var(--seg-tal, #718096)',
    dt: 'var(--seg-dt, #b565a7)',
    cd: 'var(--seg-cd, #d69e2e)',
    ink: DEFAULT_PALETTE.ink,
    ...palette,
  };

  const op = (seg) => (!highlightSegment || highlightSegment === seg ? '1' : '0.28');

  const badge = (bx, by, label, color) => `
    <g class="nephron-marker" transform="translate(${fmt(bx)}, ${fmt(by)})">
      <rect x="-24" y="-9" width="48" height="18" rx="9" fill="${color}" stroke="${P.ink}" stroke-width="0.9" />
      <text x="0" y="3.5" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ffffff">${label}</text>
    </g>`;

  const svg = `
<g id="${id}" class="organelle nephron-map" transform="translate(${fmt(x)}, ${fmt(y)}) scale(${fmt(scale)})">
  <!-- Cortex / Medulla boundary line -->
  <line x1="-185" y1="12" x2="185" y2="12" stroke="${P.ink}" stroke-width="1" stroke-dasharray="5 4" opacity="0.35" />
  ${
    showLabels
      ? `<text x="-180" y="4" font-size="8.5" font-weight="600" fill="${P.ink}" opacity="0.55">Cortex</text>
         <text x="-180" y="24" font-size="8.5" font-weight="600" fill="${P.ink}" opacity="0.55">Medulla</text>`
      : ''
  }

  <!-- 1. Glomerulus (top-left) -->
  <g class="nephron-glom" opacity="${op('glom')}">
    <circle cx="-135" cy="-68" r="24" fill="${DEFAULT_PALETTE.urinaryBg}" stroke="${P.glom}" stroke-width="3" />
    <path d="M -146 -74 C -138 -86, -122 -84, -122 -70 C -122 -58, -142 -56, -142 -66 C -142 -74, -128 -74, -128 -62 C -128 -52, -144 -52, -146 -62"
          fill="none" stroke="${P.glom}" stroke-width="3.5" stroke-linecap="round" />
    ${showLabels ? `<text x="-135" y="-100" text-anchor="middle" font-size="9.5" font-weight="700" fill="${P.glom}">Glomerulus</text>` : ''}
  </g>

  <!-- 2. Proximal Tubule (PCT + PST) -->
  <g class="nephron-pt" opacity="${op('pt')}">
    <path d="M -111 -68 C -92 -68, -94 -92, -74 -90 C -54 -88, -68 -52, -46 -52 C -26 -52, -40 -86, -20 -82 C -4 -78, -12 -32, -16 14"
          fill="none" stroke="${P.pt}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" />
    ${showLabels ? `<text x="-64" y="-102" text-anchor="middle" font-size="9.5" font-weight="700" fill="${P.pt}">Proximal Tubule (PT)</text>` : ''}
    ${showTransporters ? badge(-56, -34, 'SGLT2', P.pt) : ''}
  </g>

  <!-- 3. Loop of Henle (Thin Descending + Hairpin + Thick Ascending Limb) -->
  <g class="nephron-loop" opacity="${op('loop')}">
    <!-- Thin descending + hairpin -->
    <path d="M -16 14 L -16 106 C -16 124, 16 124, 16 106 L 16 64"
          fill="none" stroke="${P.loop}" stroke-width="6.5" stroke-linecap="round" />
    <!-- Thick Ascending Limb (TAL) -->
    <path d="M 16 64 L 16 -64"
          fill="none" stroke="${P.tal}" stroke-width="10.5" stroke-linecap="round" />
    ${showLabels ? `<text x="0" y="138" text-anchor="middle" font-size="9" font-weight="700" fill="${P.tal}">Loop of Henle</text>` : ''}
    ${showTransporters ? badge(52, 28, 'NKCC2', P.tal) : ''}
  </g>

  <!-- 4. Distal Tubule (DCT) -->
  <g class="nephron-dt" opacity="${op('dt')}">
    <path d="M 16 -64 C 16 -84, 44 -86, 52 -66 C 60 -46, 82 -88, 102 -74 C 114 -66, 122 -64, 134 -64"
          fill="none" stroke="${P.dt}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" />
    ${showLabels ? `<text x="74" y="-96" text-anchor="middle" font-size="9.5" font-weight="700" fill="${P.dt}">Distal Tubule (DT)</text>` : ''}
  </g>

  <!-- 5. Collecting Duct (CD) -->
  <g class="nephron-cd" opacity="${op('cd')}">
    <path d="M 134 -88 L 134 126" fill="none" stroke="${P.cd}" stroke-width="13" stroke-linecap="round" />
    <!-- Side tributary stubs -->
    <line x1="134" y1="-22" x2="152" y2="-30" stroke="${P.cd}" stroke-width="7" stroke-linecap="round" />
    <line x1="134" y1="42" x2="152" y2="34" stroke="${P.cd}" stroke-width="7" stroke-linecap="round" />
    ${showLabels ? `<text x="134" y="-102" text-anchor="middle" font-size="9.5" font-weight="700" fill="${P.cd}">Collecting Duct</text>` : ''}
    ${showTransporters ? badge(134, 72, 'AQP2', P.cd) : ''}
  </g>
</g>`.trim();

  const anchors = {
    glomerulus: { x: fmt(x - 135 * scale), y: fmt(y - 68 * scale) },
    proximalTubule: { x: fmt(x - 64 * scale), y: fmt(y - 72 * scale) },
    sglt2: { x: fmt(x - 56 * scale), y: fmt(y - 34 * scale) },
    loopOfHenle: { x: fmt(x), y: fmt(y + 114 * scale) },
    nkcc2: { x: fmt(x + 16 * scale), y: fmt(y + 28 * scale) },
    distalTubule: { x: fmt(x + 74 * scale), y: fmt(y - 72 * scale) },
    collectingDuct: { x: fmt(x + 134 * scale), y: fmt(y + 18 * scale) },
    aqp2: { x: fmt(x + 134 * scale), y: fmt(y + 72 * scale) },
  };

  return { svg, anchors };
}