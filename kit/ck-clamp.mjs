/**
 * kit/ck-clamp.mjs
 * Dual-membrane (OMM + IMM) Creatine Kinase (CK) Clamp & OXPHOS schematic:
 *   - Buffer Z / Cytoplasm: Stepwise PCr titration + exogenous CK equilibrium
 *   - OMM: VDAC channel
 *   - IMS: Mitochondrial CK (CKmt) shuttle + Cytochrome c
 *   - IMM: Complexes I–IV, CoQ, F0F1 ATP Synthase (V), ANT, and UCP
 * Zero runtime dependencies; follows the { svg, anchors } contract.
 */

const DEFAULT_PALETTE = {
  headFill: 'var(--org-lipid-head, #d9822b)',
  headStroke: 'var(--org-lipid-head-stroke, #8f4f12)',
  tailStroke: 'var(--org-lipid-tail, #b88a58)',
  coreFill: 'var(--org-lipid-core, rgba(245, 222, 179, 0.25))',
  bufferBg: 'var(--org-buffer-bg, rgba(237, 242, 247, 0.45))',
  imsBg: 'var(--org-ims-fill, rgba(243, 214, 200, 0.22))',
  matrixBg: 'var(--org-matrix-fill, rgba(247, 185, 126, 0.20))',
  c1: 'var(--org-etc-c1, #2f855a)',
  c2: 'var(--org-etc-c2, #38a169)',
  coq: 'var(--org-etc-coq, #d69e2e)',
  c3: 'var(--org-etc-c3, #2b6cb0)',
  cytc: 'var(--org-etc-cytc, #c53030)',
  c4: 'var(--org-etc-c4, #319795)',
  c5: 'var(--org-etc-c5, #2b6cb0)',
  c5Light: 'var(--org-etc-c5-hi, #90cdf4)',
  vdac: 'var(--org-vdac, #6b46c1)',
  ck: 'var(--org-ck, #4a5568)',
  ant: 'var(--org-ant, #805ad5)',
  ucp: 'var(--org-ucp, #c53030)',
  atp: 'var(--org-atp-pill, #2f855a)',
  adp: 'var(--org-adp-pill, #975a16)',
  pcr: 'var(--org-pcr-pill, #d53f8c)',
  protonUp: 'var(--org-proton-up, #2f855a)',
  protonDown: 'var(--org-proton-down, #2b6cb0)',
  leak: 'var(--org-leak, #c53030)',
  electron: 'var(--org-electron, #dd6b20)',
  ink: 'var(--ink, #1f2428)',
};

const fmt = (n) => Number(n.toFixed(2));

/**
 * Renders a horizontal phospholipid bilayer at yCenter with automatic gaps for proteins.
 */
function bilayerStrip(halfW, yCenter, halfThick, gaps, P) {
  const headR = 3.8;
  const pitch = headR * 2.25;
  const count = Math.floor((halfW * 2) / pitch);
  const startX = -((count - 1) * pitch) / 2;
  const tailLen = halfThick - headR - 1;

  const tails = [];
  const heads = [];

  for (let i = 0; i < count; i++) {
    const lx = startX + i * pitch;
    const blockTop = gaps.some((g) => g.leaflet !== 'bottom' && Math.abs(lx - g.x) < g.halfW);
    const blockBot = gaps.some((g) => g.leaflet !== 'top' && Math.abs(lx - g.x) < g.halfW);

    if (!blockTop) {
      const ty1 = yCenter - halfThick + headR;
      const ty2 = ty1 + tailLen;
      tails.push(
        `<line x1="${fmt(lx - 1.4)}" y1="${fmt(ty1)}" x2="${fmt(lx - 1.4)}" y2="${fmt(ty2)}" stroke="${P.tailStroke}" stroke-width="0.95" />`,
        `<line x1="${fmt(lx + 1.4)}" y1="${fmt(ty1)}" x2="${fmt(lx + 1.4)}" y2="${fmt(ty2)}" stroke="${P.tailStroke}" stroke-width="0.95" />`
      );
      heads.push(
        `<circle cx="${fmt(lx)}" cy="${fmt(yCenter - halfThick)}" r="${fmt(headR)}" fill="${P.headFill}" stroke="${P.headStroke}" stroke-width="0.8" />`
      );
    }

    if (!blockBot) {
      const by1 = yCenter + halfThick - headR;
      const by2 = by1 - tailLen;
      tails.push(
        `<line x1="${fmt(lx - 1.4)}" y1="${fmt(by1)}" x2="${fmt(lx - 1.4)}" y2="${fmt(by2)}" stroke="${P.tailStroke}" stroke-width="0.95" />`,
        `<line x1="${fmt(lx + 1.4)}" y1="${fmt(by1)}" x2="${fmt(lx + 1.4)}" y2="${fmt(by2)}" stroke="${P.tailStroke}" stroke-width="0.95" />`
      );
      heads.push(
        `<circle cx="${fmt(lx)}" cy="${fmt(yCenter + halfThick)}" r="${fmt(headR)}" fill="${P.headFill}" stroke="${P.headStroke}" stroke-width="0.8" />`
      );
    }
  }

  return `
    <rect x="${fmt(-halfW)}" y="${fmt(yCenter - halfThick)}" width="${fmt(halfW * 2)}" height="${fmt(halfThick * 2)}" rx="3" fill="${P.coreFill}" />
    <g class="ck-tails">${tails.join('')}</g>
    <g class="ck-heads">${heads.join('')}</g>
  `;
}

function pill(x, y, label, fill, textColor = '#ffffff') {
  const w = Math.max(30, label.length * 6.5 + 10);
  return `
    <g transform="translate(${fmt(x)}, ${fmt(y)})">
      <rect x="${fmt(-w / 2)}" y="-9" width="${fmt(w)}" height="18" rx="9" fill="${fill}" stroke="#1f2428" stroke-width="0.9" />
      <text x="0" y="3.5" text-anchor="middle" font-size="9" font-weight="700" fill="${textColor}">${label}</text>
    </g>`;
}

/**
 * Builds the full OMM + IMM Creatine Kinase (CK) Clamp & OXPHOS schematic.
 *
 * @param {object} opts
 * @param {string} [opts.id='ck-clamp-1']
 * @param {number} [opts.x=0]                  Center X
 * @param {number} [opts.y=0]                  Center Y
 * @param {number} [opts.width=760]            Total schematic width
 * @param {number} [opts.pcrClamp=0.2]         0 (low PCr / high demand / high JO2) to 1 (high PCr / low demand / brake)
 * @param {boolean} [opts.showExogenousCk=true] Show Buffer Z exogenous CK + stepwise PCr reaction
 * @param {boolean} [opts.showUcp=true]        Show Uncoupling Protein (UCP) proton leak
 * @param {boolean} [opts.showDeltaPsi=true]   Show ΔΨmt up/down indicators
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function ckClampSystem(opts = {}) {
  const {
    id = 'ck-clamp-1',
    x = 0,
    y = 0,
    width = 760,
    pcrClamp = 0.2,
    showExogenousCk = true,
    showUcp = true,
    showDeltaPsi = true,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const halfW = width / 2;
  const clamp = Math.max(0, Math.min(1, pcrClamp));
  const fluxOpacity = fmt(1 - clamp * 0.55); // Flux visually dims as PCr "brake" increases

  // Vertical architecture
  const yOmm = -68;
  const yImm = 52;
  const halfT = 13;

  // Horizontal coordinates
  const pos = {
    c1: -halfW * 0.78,
    c2: -halfW * 0.56,
    coq: -halfW * 0.42,
    c3: -halfW * 0.27,
    cytc: -halfW * 0.13,
    c4: 0,
    c5: halfW * 0.27,
    ant: halfW * 0.54, // Aligned vertically with VDAC & CKmt
    ucp: halfW * 0.8,
  };

  const ommGaps = [{ x: pos.ant, halfW: 22, leaflet: 'both' }];
  const immGaps = [
    { x: pos.c1, halfW: 22, leaflet: 'both' },
    { x: pos.c2, halfW: 14, leaflet: 'bottom' },
    { x: pos.c3, halfW: 20, leaflet: 'both' },
    { x: pos.c4, halfW: 18, leaflet: 'both' },
    { x: pos.c5, halfW: 20, leaflet: 'both' },
    { x: pos.ant, halfW: 18, leaflet: 'both' },
    ...(showUcp ? [{ x: pos.ucp, halfW: 16, leaflet: 'both' }] : []),
  ];

  // --- Exogenous CK Clamp in Buffer Z (top) ---
  const yCk = yOmm - 62;
  const exogenousSvg = showExogenousCk
    ? `
      <g class="ck-exogenous">
        <!-- Exogenous CK enzyme hub -->
        <ellipse cx="${fmt(pos.ant - 58)}" cy="${fmt(yCk)}" rx="22" ry="15" fill="${P.ck}" stroke="${P.ink}" stroke-width="1.2" />
        <text x="${fmt(pos.ant - 58)}" y="${fmt(yCk + 3.5)}" text-anchor="middle" font-size="10" font-weight="700" fill="#ffffff">CK</text>

        <!-- PCr -> Cr reaction -->
        ${pill(pos.ant - 148, yCk - 16, 'PCr', P.pcr)}
        ${pill(pos.ant + 24, yCk - 16, 'Cr', '#e2e8f0', P.ink)}
        <path d="M ${fmt(pos.ant - 126)} ${fmt(yCk - 16)} Q ${fmt(pos.ant - 58)} ${fmt(yCk - 28)} ${fmt(pos.ant + 4)} ${fmt(yCk - 16)}"
              fill="none" stroke="${P.ink}" stroke-width="1.4" marker-end="url(#${id}-ink-arrow)" />

        <!-- ADP <-> ATP reaction coupled to VDAC -->
        ${pill(pos.ant - 122, yCk + 20, 'ADP', P.adp)}
        ${pill(pos.ant + 6, yCk + 20, 'ATP', P.atp)}
        <path d="M ${fmt(pos.ant - 98)} ${fmt(yCk + 20)} Q ${fmt(pos.ant - 58)} ${fmt(yCk + 6)} ${fmt(pos.ant - 14)} ${fmt(yCk + 20)}"
              fill="none" stroke="${P.ink}" stroke-width="1.4" marker-end="url(#${id}-ink-arrow)" />

        <!-- Shuttle arrows into/out of VDAC -->
        <path d="M ${fmt(pos.ant + 6)} ${fmt(yCk + 30)} Q ${fmt(pos.ant + 24)} ${fmt(yOmm - 20)} ${fmt(pos.ant + 8)} ${fmt(yOmm - halfT - 4)}"
              fill="none" stroke="${P.ink}" stroke-width="1.2" stroke-dasharray="3 2" marker-end="url(#${id}-ink-arrow)" />
        <text x="${fmt(pos.ant - 148)}" y="${fmt(yCk - 30)}" text-anchor="middle" font-size="8.5" font-weight="600" fill="${P.pcr}">Stepwise</text>
      </g>`
    : '';

  // --- VDAC (OMM), CKmt (IMS), ANT (IMM) vertical energy shuttle ---
  const yCkMt = (yOmm + yImm) / 2;
  const shuttleSvg = `
    <g class="ck-energy-shuttle">
      <!-- VDAC in OMM -->
      <rect x="${fmt(pos.ant - 18)}" y="${fmt(yOmm - halfT - 4)}" width="13" height="${fmt(halfT * 2 + 8)}" rx="4" fill="${P.vdac}" stroke="${P.ink}" stroke-width="1.2" />
      <rect x="${fmt(pos.ant + 5)}" y="${fmt(yOmm - halfT - 4)}" width="13" height="${fmt(halfT * 2 + 8)}" rx="4" fill="${P.vdac}" stroke="${P.ink}" stroke-width="1.2" />
      <text x="${fmt(pos.ant + 24)}" y="${fmt(yOmm + 3)}" font-size="9.5" font-weight="700" fill="${P.vdac}">VDAC</text>

      <!-- Mitochondrial CK (CKmt) in IMS -->
      <ellipse cx="${fmt(pos.ant)}" cy="${fmt(yCkMt)}" rx="24" ry="14" fill="${P.ck}" stroke="${P.ink}" stroke-width="1.2" />
      <text x="${fmt(pos.ant)}" y="${fmt(yCkMt + 3.5)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#ffffff">CKₘₜ</text>

      <!-- ANT in IMM -->
      <path d="M ${fmt(pos.ant - 15)} ${fmt(yImm - halfT - 6)}
               L ${fmt(pos.ant + 15)} ${fmt(yImm - halfT - 6)}
               L ${fmt(pos.ant + 11)} ${fmt(yImm + halfT + 6)}
               L ${fmt(pos.ant - 11)} ${fmt(yImm + halfT + 6)} Z"
            fill="${P.ant}" stroke="${P.ink}" stroke-width="1.25" stroke-linejoin="round" />
      <text x="${fmt(pos.ant)}" y="${fmt(yImm + 3.5)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#ffffff">ANT</text>

      <!-- Vertical ATP/ADP coupling between VDAC -> CKmt -> ANT -->
      <line x1="${fmt(pos.ant)}" y1="${fmt(yOmm + halfT + 4)}" x2="${fmt(pos.ant)}" y2="${fmt(yCkMt - 15)}" stroke="${P.ink}" stroke-width="1.3" />
      <line x1="${fmt(pos.ant)}" y1="${fmt(yCkMt + 15)}" x2="${fmt(pos.ant)}" y2="${fmt(yImm - halfT - 7)}" stroke="${P.ink}" stroke-width="1.3" />

      <!-- Matrix ATP/ADP exchange pills -->
      ${pill(pos.ant - 26, yImm + halfT + 26, 'ADP', P.adp)}
      ${pill(pos.ant + 26, yImm + halfT + 26, 'ATP', P.atp)}
    </g>`;

  // --- IMM OXPHOS Complexes I-V + UCP ---
  const etcSvg = `
    <g class="ck-etc-complexes" transform="translate(0, ${fmt(yImm)})">
      <!-- Complex I -->
      <path d="M ${fmt(pos.c1 - 18)} ${fmt(-halfT - 5)} L ${fmt(pos.c1 + 18)} ${fmt(-halfT - 5)}
               L ${fmt(pos.c1 + 18)} ${fmt(halfT + 6)} L ${fmt(pos.c1 + 4)} ${fmt(halfT + 6)}
               L ${fmt(pos.c1 + 4)} ${fmt(halfT + 38)} Q ${fmt(pos.c1 - 7)} ${fmt(halfT + 46)} ${fmt(pos.c1 - 16)} ${fmt(halfT + 38)}
               L ${fmt(pos.c1 - 16)} ${fmt(halfT + 6)} L ${fmt(pos.c1 - 18)} ${fmt(halfT + 6)} Z"
            fill="${P.c1}" stroke="${P.ink}" stroke-width="1.25" stroke-linejoin="round" />
      <text x="${fmt(pos.c1)}" y="4" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">CI</text>

      <!-- Complex II -->
      <ellipse cx="${fmt(pos.c2)}" cy="${fmt(halfT + 10)}" rx="13" ry="18" fill="${P.c2}" stroke="${P.ink}" stroke-width="1.2" />
      <text x="${fmt(pos.c2)}" y="${fmt(halfT + 14)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ffffff">CII</text>

      <!-- CoQ -->
      <ellipse cx="${fmt(pos.coq)}" cy="0" rx="10" ry="7" fill="${P.coq}" stroke="${P.ink}" stroke-width="1.1" />
      <text x="${fmt(pos.coq)}" y="3.5" text-anchor="middle" font-size="9" font-weight="700" fill="#ffffff">Q</text>

      <!-- Complex III -->
      <rect x="${fmt(pos.c3 - 18)}" y="${fmt(-halfT - 8)}" width="17" height="${fmt(halfT * 2 + 22)}" rx="6" fill="${P.c3}" stroke="${P.ink}" stroke-width="1.2" />
      <rect x="${fmt(pos.c3 + 1)}" y="${fmt(-halfT - 8)}" width="17" height="${fmt(halfT * 2 + 22)}" rx="6" fill="${P.c3}" stroke="${P.ink}" stroke-width="1.2" />
      <text x="${fmt(pos.c3)}" y="4" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ffffff">CIII</text>

      <!-- Cytochrome c -->
      <circle cx="${fmt(pos.cytc)}" cy="${fmt(-halfT - 14)}" r="9.5" fill="${P.cytc}" stroke="${P.ink}" stroke-width="1.1" />
      <text x="${fmt(pos.cytc)}" y="${fmt(-halfT - 11)}" text-anchor="middle" font-size="7.5" font-weight="700" fill="#ffffff">Cyt c</text>

      <!-- Complex IV -->
      <rect x="${fmt(pos.c4 - 16)}" y="${fmt(-halfT - 7)}" width="32" height="${fmt(halfT * 2 + 18)}" rx="7" fill="${P.c4}" stroke="${P.ink}" stroke-width="1.2" />
      <text x="${fmt(pos.c4)}" y="4" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ffffff">CIV</text>

      <!-- Complex V (F0F1 ATP Synthase) -->
      <g transform="translate(${fmt(pos.c5)}, 0)">
        <rect x="-16" y="${fmt(-halfT - 4)}" width="32" height="${fmt(halfT * 2 + 8)}" rx="5" fill="${P.c5}" stroke="${P.ink}" stroke-width="1.2" />
        <rect x="-4" y="${fmt(halfT + 4)}" width="8" height="16" fill="${P.c5Light}" stroke="${P.ink}" stroke-width="1" />
        <ellipse cx="-8" cy="${fmt(halfT + 32)}" rx="10" ry="12" fill="${P.c5}" stroke="${P.ink}" stroke-width="1.1" />
        <ellipse cx="8" cy="${fmt(halfT + 32)}" rx="10" ry="12" fill="${P.c5}" stroke="${P.ink}" stroke-width="1.1" />
        <ellipse cx="0" cy="${fmt(halfT + 34)}" rx="9" ry="12" fill="${P.c5Light}" stroke="${P.ink}" stroke-width="1.1" />
        <text x="0" y="${fmt(halfT + 37)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${P.ink}">CV</text>
      </g>

      <!-- Optional UCP (Uncoupling Protein) -->
      ${
        showUcp
          ? `<g transform="translate(${fmt(pos.ucp)}, 0)">
               <rect x="-14" y="${fmt(-halfT - 5)}" width="28" height="${fmt(halfT * 2 + 10)}" rx="6" fill="${P.ucp}" stroke="${P.ink}" stroke-width="1.2" />
               <text x="0" y="3.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="#ffffff">UCP</text>
             </g>`
          : ''
      }
    </g>`;

  // --- Proton Flux & ΔΨmt Indicators ---
  const deltaPsiSvg = showDeltaPsi
    ? `
      <g class="ck-protons" opacity="${fluxOpacity}">
        <!-- H+ pumped up (CI, CIII, CIV -> ↑ ΔΨmt) -->
        ${[pos.c1, pos.c3, pos.c4]
          .map(
            (px) => `
            <line x1="${fmt(px)}" y1="${fmt(yImm + halfT + 22)}" x2="${fmt(px)}" y2="${fmt(yImm - halfT - 26)}"
                  stroke="${P.protonUp}" stroke-width="1.7" marker-end="url(#${id}-up-arrow)" />
            <text x="${fmt(px)}" y="${fmt(yImm - halfT - 31)}" text-anchor="middle" font-size="9" font-weight="700" fill="${P.protonUp}">↑ ΔΨₘₜ</text>`
          )
          .join('')}

        <!-- H+ return through ATP Synthase (↓ ΔΨmt) -->
        <line x1="${fmt(pos.c5)}" y1="${fmt(yImm - halfT - 26)}" x2="${fmt(pos.c5)}" y2="${fmt(yImm + halfT + 14)}"
              stroke="${P.protonDown}" stroke-width="1.7" marker-end="url(#${id}-down-arrow)" />
        <text x="${fmt(pos.c5)}" y="${fmt(yImm - halfT - 31)}" text-anchor="middle" font-size="9" font-weight="700" fill="${P.protonDown}">↓ ΔΨₘₜ</text>

        <!-- Proton leak through UCP (↓ ΔΨmt) -->
        ${
          showUcp
            ? `<line x1="${fmt(pos.ucp)}" y1="${fmt(yImm - halfT - 26)}" x2="${fmt(pos.ucp)}" y2="${fmt(yImm + halfT + 24)}"
                     stroke="${P.leak}" stroke-width="1.7" stroke-dasharray="3 2" marker-end="url(#${id}-leak-arrow)" />
               <text x="${fmt(pos.ucp)}" y="${fmt(yImm - halfT - 31)}" text-anchor="middle" font-size="9" font-weight="700" fill="${P.leak}">↓ ΔΨₘₜ (Leak)</text>`
            : ''
        }
      </g>`
    : '';

  const svg = `
<g id="${id}" class="organelle ck-clamp-system" transform="translate(${fmt(x)}, ${fmt(y)})">
  <defs>
    <marker id="${id}-ink-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.ink}" />
    </marker>
    <marker id="${id}-up-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.protonUp}" />
    </marker>
    <marker id="${id}-down-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.protonDown}" />
    </marker>
    <marker id="${id}-leak-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.leak}" />
    </marker>
  </defs>

  <!-- Compartment bands -->
  <rect x="${fmt(-halfW)}" y="${fmt(yOmm - 110)}" width="${fmt(width)}" height="${fmt(110 - halfT)}" fill="${P.bufferBg}" rx="4" />
  <rect x="${fmt(-halfW)}" y="${fmt(yOmm + halfT)}" width="${fmt(width)}" height="${fmt(yImm - yOmm - halfT * 2)}" fill="${P.imsBg}" />
  <rect x="${fmt(-halfW)}" y="${fmt(yImm + halfT)}" width="${fmt(width)}" height="72" fill="${P.matrixBg}" rx="4" />

  <!-- Compartment labels (left-aligned) -->
  <text x="${fmt(-halfW + 10)}" y="${fmt(yOmm - 92)}" font-size="9.5" font-weight="700" fill="${P.ink}" opacity="0.72">Cytoplasm / Buffer Z</text>
  <text x="${fmt(-halfW + 10)}" y="${fmt(yOmm + 3)}" font-size="8.5" font-weight="700" fill="${P.ink}" opacity="0.65">OMM</text>
  <text x="${fmt(-halfW + 10)}" y="${fmt(yCkMt - 16)}" font-size="9.5" font-weight="700" fill="${P.ink}" opacity="0.72">Intermembrane Space (IMS)</text>
  <text x="${fmt(-halfW + 10)}" y="${fmt(yImm + halfT + 60)}" font-size="9.5" font-weight="700" fill="${P.ink}" opacity="0.72">Mitochondrial Matrix</text>

  <!-- OMM & IMM Bilayers -->
  ${bilayerStrip(halfW, yOmm, halfT, ommGaps, P)}
  ${bilayerStrip(halfW, yImm, halfT, immGaps, P)}

  <!-- Proteins & Pathways -->
  ${exogenousSvg}
  ${etcSvg}
  ${shuttleSvg}
  ${deltaPsiSvg}
</g>`.trim();

  const anchors = {
    exogenousCk: { x: fmt(x + pos.ant - 58), y: fmt(y + yCk) },
    vdac: { x: fmt(x + pos.ant), y: fmt(y + yOmm) },
    ckMt: { x: fmt(x + pos.ant), y: fmt(y + yCkMt) },
    ant: { x: fmt(x + pos.ant), y: fmt(y + yImm) },
    ucp: showUcp ? { x: fmt(x + pos.ucp), y: fmt(y + yImm) } : null,
    complexI: { x: fmt(x + pos.c1), y: fmt(y + yImm) },
    complexIII: { x: fmt(x + pos.c3), y: fmt(y + yImm) },
    complexIV: { x: fmt(x + pos.c4), y: fmt(y + yImm) },
    atpSynthase: { x: fmt(x + pos.c5), y: fmt(y + yImm + halfT + 32) },
  };

  return { svg, anchors };
}