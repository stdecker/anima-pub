/**
 * kit/mito-lipids.mjs
 * Reusable mitochondrial membrane lipid & supercomplex builders:
 *   - cardiolipinCrista(): Curved IMM crista with PC/PE/CL geometry, CI-CIII2-CIV supercomplex,
 *                          and a continuous clDepletion (0 -> 1) electron leak / ROS state
 *   - lipidShapes(): Side-by-side PC (cylindrical), PE (conical), and CL (4-chain conical) key
 * Zero runtime dependencies; follows the { svg, anchors } contract.
 */

const DEFAULT_PALETTE = {
  pcHead: 'var(--org-lipid-pc, #a0aec0)',
  pcStroke: 'var(--org-lipid-pc-stroke, #4a5568)',
  peHead: 'var(--org-lipid-pe, #dd6b20)',
  peStroke: 'var(--org-lipid-pe-stroke, #9c4221)',
  clHead: 'var(--org-lipid-cl, #d53f8c)',
  clStroke: 'var(--org-lipid-cl-stroke, #97266d)',
  tailStroke: 'var(--org-lipid-tail, #b88a58)',
  clTail: 'var(--org-lipid-cl-tail, #b83280)',
  c1: 'var(--org-etc-c1, #2b6cb0)',
  c3: 'var(--org-etc-c3, #5a67d8)',
  c4: 'var(--org-etc-c4, #319795)',
  electron: 'var(--org-electron, #dd6b20)',
  ros: 'var(--org-inhibit, #e53e3e)',
  rosGlow: 'var(--org-ros-glow, rgba(229, 62, 62, 0.22))',
  ink: 'var(--ink, #1f2428)',
};

const fmt = (n) => Number(n.toFixed(2));

/**
 * Draws a single phospholipid oriented along a local normal (nx, ny pointing inward toward tails).
 * type: 'PC' (cylindrical, 2 straight tails), 'PE' (small head, 2 splayed tails), 'CL' (double head, 4 splayed tails)
 */
function drawLipid(x, y, nx, ny, type, P) {
  const tx = -ny; // Tangent vector
  const ty = nx;
  const tailLen = 13;

  if (type === 'CL') {
    // Cardiolipin: compact dimeric headgroup + 4 widely splayed acyl chains (strong negative curvature)
    const tails = [-4.2, -1.6, 1.6, 4.2]
      .map((s) => {
        const x1 = x + tx * (s * 0.45) + nx * 3;
        const y1 = y + ty * (s * 0.45) + ny * 3;
        const x2 = x + tx * (s * 1.45) + nx * tailLen;
        const y2 = y + ty * (s * 1.45) + ny * tailLen;
        return `<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${P.clTail}" stroke-width="1.15" />`;
      })
      .join('');
    return `
      <g class="lipid-cl">
        ${tails}
        <circle cx="${fmt(x - tx * 2.2)}" cy="${fmt(y - ty * 2.2)}" r="3.1" fill="${P.clHead}" stroke="${P.clStroke}" stroke-width="0.85" />
        <circle cx="${fmt(x + tx * 2.2)}" cy="${fmt(y + ty * 2.2)}" r="3.1" fill="${P.clHead}" stroke="${P.clStroke}" stroke-width="0.85" />
      </g>`;
  }

  if (type === 'PE') {
    // Phosphatidylethanolamine: smaller headgroup + 2 splayed tails
    const tails = [-1, 1]
      .map((dir) => {
        const x1 = x + tx * (dir * 1.4) + nx * 3;
        const y1 = y + ty * (dir * 1.4) + ny * 3;
        const x2 = x + tx * (dir * 4.2) + nx * tailLen;
        const y2 = y + ty * (dir * 4.2) + ny * tailLen;
        return `<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${P.tailStroke}" stroke-width="1.1" />`;
      })
      .join('');
    return `
      <g class="lipid-pe">
        ${tails}
        <circle cx="${fmt(x)}" cy="${fmt(y)}" r="3.4" fill="${P.peHead}" stroke="${P.peStroke}" stroke-width="0.85" />
      </g>`;
  }

  // Default: PC (cylindrical: larger headgroup + 2 parallel tails)
  const tails = [-1.8, 1.8]
    .map((off) => {
      const x1 = x + tx * off + nx * 4;
      const y1 = y + ty * off + ny * 4;
      const x2 = x + tx * off + nx * tailLen;
      const y2 = y + ty * off + ny * tailLen;
      return `<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${P.tailStroke}" stroke-width="1.05" />`;
    })
    .join('');
  return `
    <g class="lipid-pc">
      ${tails}
      <circle cx="${fmt(x)}" cy="${fmt(y)}" r="4.5" fill="${P.pcHead}" stroke="${P.pcStroke}" stroke-width="0.9" />
    </g>`;
}

/**
 * Builds a curved IMM crista fold with PC/PE/CL lipids, CI-CIII2-CIV supercomplex,
 * and a clDepletion (0 -> 1) state that flattens curvature, dissociates complexes,
 * and triggers electron leak / ROS.
 *
 * @param {object} opts
 * @param {string} [opts.id='mito-lipids-1']
 * @param {number} [opts.x=0]
 * @param {number} [opts.y=0]
 * @param {number} [opts.width=460]
 * @param {number} [opts.clDepletion=0]       0 (intact CL/PE & supercomplex) to 1 (CL-depleted, leaky)
 * @param {boolean} [opts.showLabels=true]
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function cardiolipinCrista(opts = {}) {
  const {
    id = 'mito-lipids-1',
    x = 0,
    y = 0,
    width = 460,
    clDepletion = 0,
    showLabels = true,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const dep = Math.max(0, Math.min(1, clDepletion));
  const halfW = width / 2;

  // Crista arch height flattens as CL is depleted
  const archH = 54 * (1 - dep * 0.68);
  const halfT = 15;

  // Quadratic centerline y(u) for u in [-1, 1]: arch peaks upward at u = 0
  const curvePt = (u) => {
    const px = u * halfW;
    const py = -archH * (1 - u * u);
    const dydx = (2 * archH * u) / halfW;
    const len = Math.hypot(1, dydx);
    // Outward normal pointing UP (toward IMS/crista lumen)
    const nx = dydx / len;
    const ny = -1 / len;
    return { px, py, nx, ny };
  };

  // Supercomplex positions along u: tightly clustered at dep=0, splayed apart at dep=1
  const spread = dep * 0.24;
  const uC1 = -0.18 - spread;
  const uC3 = 0.0;
  const uC4 = 0.18 + spread;

  const isBlocked = (u) =>
    Math.abs(u - uC1) < 0.095 || Math.abs(u - uC3) < 0.085 || Math.abs(u - uC4) < 0.085;

  // Populate top (outer/positive-curvature) and bottom (inner/negative-curvature) leaflets
  const lipidCount = 34;
  const lipids = [];

  for (let i = 0; i <= lipidCount; i++) {
    const u = -0.96 + (i / lipidCount) * 1.92;
    if (isBlocked(u)) continue;

    const { px, py, nx, ny } = curvePt(u);

    // Top leaflet (positive curvature -> enriched in cylindrical PC)
    const topX = px + nx * halfT;
    const topY = py + ny * halfT;
    lipids.push(drawLipid(topX, topY, -nx, -ny, 'PC', P));

    // Bottom leaflet (negative curvature -> enriched in conical CL & PE when intact)
    const botX = px - nx * halfT;
    const botY = py - ny * halfT;
    let botType = 'PC';
    if (Math.abs(u) < 0.58) {
      if (dep < 0.4) {
        botType = i % 2 === 0 ? 'CL' : 'PE';
      } else if (dep < 0.75) {
        botType = i % 3 === 0 ? 'PE' : 'PC';
      }
    } else if (dep < 0.5 && i % 3 === 0) {
      botType = 'PE';
    }
    lipids.push(drawLipid(botX, botY, nx, ny, botType, P));
  }

  // Helper to place a complex tangent to the curved membrane
  const placeComplex = (u, innerMarkup) => {
    const { px, py, nx, ny } = curvePt(u);
    const angle = (Math.atan2(nx, -ny) * 180) / Math.PI;
    return `<g transform="translate(${fmt(px)}, ${fmt(py)}) rotate(${fmt(angle)})">${innerMarkup}</g>`;
  };

  // ETC Supercomplex (CI, CIII2, CIV)
  const c1Svg = placeComplex(
    uC1,
    `<path d="M -16 -20 L 16 -20 L 16 18 L 4 18 L 4 46 Q -6 52 -15 46 L -15 18 L -16 18 Z"
           fill="${P.c1}" stroke="${P.ink}" stroke-width="1.3" stroke-linejoin="round" />
     <text x="0" y="3" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">CI</text>`
  );

  const c3Svg = placeComplex(
    uC3,
    `<rect x="-15" y="-22" width="14" height="44" rx="5" fill="${P.c3}" stroke="${P.ink}" stroke-width="1.25" />
     <rect x="1" y="-22" width="14" height="44" rx="5" fill="${P.c3}" stroke="${P.ink}" stroke-width="1.25" />
     <text x="0" y="3" text-anchor="middle" font-size="10" font-weight="700" fill="#ffffff">CIII₂</text>`
  );

  const c4Svg = placeComplex(
    uC4,
    `<rect x="-14" y="-20" width="28" height="40" rx="6" fill="${P.c4}" stroke="${P.ink}" stroke-width="1.25" />
     <text x="0" y="3" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ffffff">CIV</text>`
  );

  // Electron flow (clean when intact; leaking to O2 -> ROS when CL-depleted)
  const p1 = curvePt(uC1);
  const p3 = curvePt(uC3);
  const p4 = curvePt(uC4);

  const fluxSvg =
    dep < 0.5
      ? `<g class="supercomplex-flux" fill="none" stroke="${P.electron}" stroke-width="2" stroke-dasharray="4 2" marker-end="url(#${id}-e-arrow)">
           <path d="M ${fmt(p1.px + 12)} ${fmt(p1.py)} Q ${fmt((p1.px + p3.px) / 2)} ${fmt(p1.py - 12)} ${fmt(p3.px - 14)} ${fmt(p3.py)}" />
           <path d="M ${fmt(p3.px + 14)} ${fmt(p3.py)} Q ${fmt((p3.px + p4.px) / 2)} ${fmt(p3.py - 12)} ${fmt(p4.px - 12)} ${fmt(p4.py)}" />
         </g>`
      : `<g class="electron-leak-ros">
           <circle cx="${fmt((p1.px + p3.px) / 2)}" cy="${fmt(p1.py - 32)}" r="18" fill="${P.rosGlow}" />
           <path d="M ${fmt(p1.px + 10)} ${fmt(p1.py - 6)} Q ${fmt((p1.px + p3.px) / 2)} ${fmt(p1.py - 18)} ${fmt((p1.px + p3.px) / 2)} ${fmt(p1.py - 28)}"
                 fill="none" stroke="${P.ros}" stroke-width="2" stroke-dasharray="3 2" marker-end="url(#${id}-ros-arrow)" />
           <text x="${fmt((p1.px + p3.px) / 2)}" y="${fmt(p1.py - 32)}" text-anchor="middle" font-size="10" font-weight="700" fill="${P.ros}">e⁻ Leak → O₂•⁻</text>

           <circle cx="${fmt((p3.px + p4.px) / 2)}" cy="${fmt(p3.py - 30)}" r="15" fill="${P.rosGlow}" />
           <path d="M ${fmt(p3.px + 10)} ${fmt(p3.py - 6)} Q ${fmt((p3.px + p4.px) / 2)} ${fmt(p3.py - 16)} ${fmt((p3.px + p4.px) / 2)} ${fmt(p3.py - 26)}"
                 fill="none" stroke="${P.ros}" stroke-width="1.8" stroke-dasharray="3 2" marker-end="url(#${id}-ros-arrow)" />
           <text x="${fmt((p3.px + p4.px) / 2)}" y="${fmt(p3.py - 29)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${P.ros}">ROS</text>
         </g>`;

  const stateLabel =
    dep < 0.5
      ? 'Intact CL / PE: Negative Curvature & Stabilized Respirasome (CI–CIII₂–CIV)'
      : 'CL Depleted: Flattened Crista, Dissociated Complexes & Electron Leak (ROS)';

  const labelsSvg = showLabels
    ? `<text x="0" y="${fmt(-archH - 52)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${dep < 0.5 ? P.ink : P.ros}">${stateLabel}</text>`
    : '';

  const svg = `
<g id="${id}" class="organelle cardiolipin-crista" transform="translate(${fmt(x)}, ${fmt(y)})">
  <defs>
    <marker id="${id}-e-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.electron}" />
    </marker>
    <marker id="${id}-ros-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.ros}" />
    </marker>
  </defs>

  <g class="crista-lipids">${lipids.join('')}</g>
  <g class="crista-supercomplex">
    ${c1Svg}
    ${c3Svg}
    ${c4Svg}
  </g>
  ${fluxSvg}
  ${labelsSvg}
</g>`.trim();

  const anchors = {
    cristaTip: { x: fmt(x), y: fmt(y - archH) },
    supercomplex: { x: fmt(x + p3.px), y: fmt(y + p3.py) },
    clMicrodomain: { x: fmt(x - halfW * 0.35), y: fmt(y + curvePt(-0.35).py + halfT) },
    rosSite: { x: fmt(x + (p1.px + p3.px) / 2), y: fmt(y + p1.py - 32) },
  };

  return { svg, anchors };
}

/**
 * Builds a compact legend comparing PC (cylindrical), PE (conical), and CL (4-chain conical).
 */
export function lipidShapes(opts = {}) {
  const { id = 'lipid-shapes-1', x = 0, y = 0, palette = {} } = opts;
  const P = { ...DEFAULT_PALETTE, ...palette };

  const svg = `
<g id="${id}" class="organelle lipid-shapes-legend" transform="translate(${fmt(x)}, ${fmt(y)})">
  <!-- PC: Cylindrical -->
  <g transform="translate(-70, 0)">
    <polygon points="-7,-10 7,-10 7,16 -7,16" fill="rgba(160,174,192,0.18)" stroke="${P.pcStroke}" stroke-width="0.8" stroke-dasharray="2 2" />
    ${drawLipid(0, -5, 0, 1, 'PC', P)}
    <text x="0" y="29" text-anchor="middle" font-size="9.5" font-weight="700" fill="${P.ink}">PC</text>
    <text x="0" y="40" text-anchor="middle" font-size="8" fill="${P.ink}" opacity="0.75">Cylindrical</text>
  </g>

  <!-- PE: Conical -->
  <g transform="translate(0, 0)">
    <polygon points="-4,-10 4,-10 9,16 -9,16" fill="rgba(221,107,32,0.14)" stroke="${P.peStroke}" stroke-width="0.8" stroke-dasharray="2 2" />
    ${drawLipid(0, -5, 0, 1, 'PE', P)}
    <text x="0" y="29" text-anchor="middle" font-size="9.5" font-weight="700" fill="${P.peStroke}">PE</text>
    <text x="0" y="40" text-anchor="middle" font-size="8" fill="${P.ink}" opacity="0.75">Conical</text>
  </g>

  <!-- CL: Inverted Cone (4 acyl chains) -->
  <g transform="translate(74, 0)">
    <polygon points="-6,-10 6,-10 13,16 -13,16" fill="rgba(213,63,140,0.14)" stroke="${P.clStroke}" stroke-width="0.8" stroke-dasharray="2 2" />
    ${drawLipid(0, -5, 0, 1, 'CL', P)}
    <text x="0" y="29" text-anchor="middle" font-size="9.5" font-weight="700" fill="${P.clStroke}">CL</text>
    <text x="0" y="40" text-anchor="middle" font-size="8" fill="${P.ink}" opacity="0.75">4-Chain Cone</text>
  </g>
</g>`.trim();

  return {
    svg,
    anchors: {
      pc: { x: fmt(x - 70), y: fmt(y) },
      pe: { x: fmt(x), y: fmt(y) },
      cl: { x: fmt(x + 74), y: fmt(y) },
    },
  };
}