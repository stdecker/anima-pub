/**
 * kit/oxphos.mjs
 * High-detail Inner Mitochondrial Membrane (crista) OXPHOS strip:
 * Complexes I–IV, CoQ (ubiquinone), Cytochrome c, and F0F1 ATP Synthase (Complex V).
 * The complexes are traced from published structures (see protein-shapes.mjs) and share one scale with the membrane.
 * Zero runtime dependencies; follows the { svg, anchors } contract.
 */

import { proteinShape } from './proteins.mjs';

const DEFAULT_PALETTE = {
  headFill: 'var(--org-lipid-head, #d9822b)',
  headStroke: 'var(--org-lipid-head-stroke, #8f4f12)',
  tailStroke: 'var(--org-lipid-tail, #b88a58)',
  coreFill: 'var(--org-lipid-core, rgba(245, 222, 179, 0.28))',
  imsBg: 'var(--org-ims-fill, rgba(243, 214, 200, 0.25))',
  matrixBg: 'var(--org-matrix-fill, rgba(247, 185, 126, 0.22))',
  c1: '#5b7896',
  c2: '#4f8f8b',
  coq: 'var(--org-etc-coq, #d69e2e)',
  c3: '#6c74a8',
  cytc: '#c4574b',
  c4: '#8a6a9e',
  c5: '#3f76ad',
  electron: 'var(--org-electron, #dd6b20)',
  proton: 'var(--org-proton, #2b6cb0)',
  inhibit: 'var(--org-inhibit, #e53e3e)',
  ink: 'var(--ink, #1f2428)',
  label: 'var(--ink, #1f2428)',
};

const fmt = (n) => Number(n.toFixed(2));

/**
 * Draws the lipid bilayer with automatic gaps where complexes span the membrane.
 */
function cristaMembrane(halfW, halfThick, gaps, P) {
  const headR = 4.6;
  const pitch = headR * 2.25;
  const count = Math.floor((halfW * 2) / pitch);
  const startX = -((count - 1) * pitch) / 2;
  const tailLen = halfThick - headR - 1.2;

  const tails = [];
  const heads = [];

  for (let i = 0; i < count; i++) {
    const lx = startX + i * pitch;
    const blockedTop = gaps.some((g) => g.leaflet !== 'bottom' && Math.abs(lx - g.x) < g.halfW);
    const blockedBot = gaps.some((g) => g.leaflet !== 'top' && Math.abs(lx - g.x) < g.halfW);

    if (!blockedTop) {
      const ty1 = -halfThick + headR;
      const ty2 = ty1 + tailLen;
      tails.push(
        `<path d="M ${fmt(lx - 1.8)} ${fmt(ty1)} Q ${fmt(lx - 3)} ${fmt(ty1 + tailLen * 0.5)} ${fmt(lx - 1.2)} ${fmt(ty2)}" fill="none" stroke="${P.tailStroke}" stroke-width="1.05" />`,
        `<path d="M ${fmt(lx + 1.8)} ${fmt(ty1)} Q ${fmt(lx + 3)} ${fmt(ty1 + tailLen * 0.5)} ${fmt(lx + 1.2)} ${fmt(ty2)}" fill="none" stroke="${P.tailStroke}" stroke-width="1.05" />`
      );
      heads.push(
        `<circle cx="${fmt(lx)}" cy="${fmt(-halfThick)}" r="${fmt(headR)}" fill="${P.headFill}" stroke="${P.headStroke}" stroke-width="0.9" />`
      );
    }

    if (!blockedBot) {
      const by1 = halfThick - headR;
      const by2 = by1 - tailLen;
      tails.push(
        `<path d="M ${fmt(lx - 1.8)} ${fmt(by1)} Q ${fmt(lx - 3)} ${fmt(by1 - tailLen * 0.5)} ${fmt(lx - 1.2)} ${fmt(by2)}" fill="none" stroke="${P.tailStroke}" stroke-width="1.05" />`,
        `<path d="M ${fmt(lx + 1.8)} ${fmt(by1)} Q ${fmt(lx + 3)} ${fmt(by1 - tailLen * 0.5)} ${fmt(lx + 1.2)} ${fmt(by2)}" fill="none" stroke="${P.tailStroke}" stroke-width="1.05" />`
      );
      heads.push(
        `<circle cx="${fmt(lx)}" cy="${fmt(halfThick)}" r="${fmt(headR)}" fill="${P.headFill}" stroke="${P.headStroke}" stroke-width="0.9" />`
      );
    }
  }

  return `
    <rect x="${fmt(-halfW)}" y="${fmt(-halfThick)}" width="${fmt(halfW * 2)}" height="${fmt(halfThick * 2)}" rx="4" fill="${P.coreFill}" />
    <g class="oxphos-tails">${tails.join('')}</g>
    <g class="oxphos-heads">${heads.join('')}</g>
  `;
}

function inhibitorBadge(x, y, label, P, labelY = 24) {
  return `
    <g class="oxphos-inhibitor" transform="translate(${fmt(x)}, ${fmt(y)})">
      <line x1="-10" y1="-10" x2="10" y2="10" stroke="${P.inhibit}" stroke-width="2.6" stroke-linecap="round" />
      <line x1="10" y1="-10" x2="-10" y2="10" stroke="${P.inhibit}" stroke-width="2.6" stroke-linecap="round" />
      <text x="0" y="${fmt(labelY)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="700" fill="${P.inhibit}">${label}</text>
    </g>`;
}

/**
 * Builds an Inner Mitochondrial Membrane OXPHOS strip.
 *
 * @param {object} opts
 * @param {string} [opts.id='oxphos-1']
 * @param {number} [opts.x=0]                   Center X
 * @param {number} [opts.y=0]                   Center Y
 * @param {number} [opts.width=760]             Total membrane width; below about 700 the complexes crowd
 * @param {number} [opts.thickness=34]          Bilayer thickness
 * @param {boolean} [opts.showCompartments=true] Subtle IMS / Matrix background bands
 * @param {boolean} [opts.showElectronPath=true] Dashed e- transfer pathway
 * @param {boolean} [opts.showProtonArrows=true] H+ pumping & ATP synthase return arrows
 * @param {boolean} [opts.showLabels=true]      Complex I–V, Q, Cyt c labels
 * @param {'rotenone'|'antimycin'|'cyanide'|'oligomycin'|null} [opts.inhibitor=null]
 * @param {number} [opts.outline=1.1]           Protein outline width
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function oxphosStrip(opts = {}) {
  const {
    id = 'oxphos-1',
    x = 0,
    y = 0,
    width = 760,
    thickness = 34,
    showCompartments = true,
    showElectronPath = true,
    showProtonArrows = true,
    showLabels = true,
    inhibitor = null,
    outline = 1.1,
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const halfW = width / 2;
  const halfT = thickness / 2;

  // Head centres of the two leaflets sit about 38 angstroms apart, which sets the scale of every protein.
  const scale = thickness / 38;
  const build = (name, color, at, flip) => proteinShape({ name, id: `${id}-${name}`, x: at, scale, color, flip, ink: P.ink, line: outline });
  const order = [['c1', 'complexI'], ['c2', 'complexII'], ['c3', 'complexIII'], ['c4', 'complexIV'], ['c5', 'atpSynthase', true]];
  const box = Object.fromEntries(order.map(([key, name, flip]) => [key, build(name, P[key], 0, flip).box]));
  const used = order.reduce((sum, [key]) => sum + box[key].right - box[key].left, 0);
  const space = (width - used) / (order.length + 1.4);
  const pos = {};
  let cursor = -halfW + space * 0.5;
  for (const [key] of order) {
    // Coenzyme Q needs room inside the membrane between II and III.
    if (key === 'c3') cursor += space * 0.9;
    pos[key] = cursor - box[key].left;
    cursor += box[key].right - box[key].left + space;
  }
  pos.coq = (pos.c2 + box.c2.beltRight + pos.c3 + box.c3.beltLeft) / 2;
  pos.cytc = (pos.c3 + box.c3.right + pos.c4 + box.c4.left) / 2;
  const cytcY = Math.min(box.c3.top, box.c4.top) - 17 * scale;

  // Membrane gaps so phospholipids don't clip through complexes
  const gaps = order.map(([key]) => ({ x: pos[key] + (box[key].beltLeft + box[key].beltRight) / 2, halfW: (box[key].beltRight - box[key].beltLeft) / 2 + 1, leaflet: 'both' }));

  const compartmentsSvg = showCompartments
    ? `
      <rect x="${fmt(-halfW)}" y="${fmt(-halfT - 96)}" width="${fmt(width)}" height="96" fill="${P.imsBg}" rx="4" />
      <rect x="${fmt(-halfW)}" y="${fmt(halfT)}" width="${fmt(width)}" height="162" fill="${P.matrixBg}" rx="4" />
      <text x="${fmt(-halfW + 10)}" y="${fmt(-halfT - 78)}" font-size="10.5" font-weight="600" fill="${P.label}" opacity="0.75">Intermembrane space</text>
      <text x="${fmt(-halfW + 10)}" y="${fmt(halfT + 152)}" font-size="10.5" font-weight="600" fill="${P.label}" opacity="0.75">Matrix</text>
    `
    : '';

  const numeral = (key, value, dx, dy, size = 12) => (showLabels ? `<text x="${fmt(pos[key] + dx * scale)}" y="${fmt(dy * scale + size * 0.36)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="700" fill="#ffffff">${value}</text>` : '');
  const complexes = order.map(([key, name, flip]) => `<g class="oxphos-complex ${key}">${build(name, P[key], pos[key], flip).svg}</g>`).join('');
  const numerals = numeral('c1', 'I', 55, 6) + numeral('c2', 'II', -22, 66) + numeral('c3', 'III', 0, 8) + numeral('c4', 'IV', -22, 0) + numeral('c5', 'V', 0, 118);

  // Coenzyme Q: the ring is the part that carries electrons, the isoprenoid tail keeps it in the membrane
  const q = 8.5 * scale;
  const coqSvg = `
    <g id="${id}-coq" class="oxphos-carrier coq" transform="translate(${fmt(pos.coq)} 0)">
      <path d="M 0 ${fmt(-q)} L ${fmt(q * 0.87)} ${fmt(-q / 2)} L ${fmt(q * 0.87)} ${fmt(q / 2)} L 0 ${fmt(q)} L ${fmt(-q * 0.87)} ${fmt(q / 2)} L ${fmt(-q * 0.87)} ${fmt(-q / 2)} Z" fill="${P.coq}" stroke="${P.ink}" stroke-width="${fmt(outline)}" stroke-linejoin="round" />
      ${showLabels ? `<text y="3.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="700" fill="${P.ink}">Q</text>` : ''}
    </g>`;
  const cytcSvg = `<g class="oxphos-carrier cytc">${proteinShape({ name: 'cytochromeC', id: `${id}-cytc`, x: pos.cytc, y: cytcY, scale, color: P.cytc, ink: P.ink, line: outline }).svg}${showLabels ? `<text x="${fmt(pos.cytc)}" y="${fmt(cytcY + 3.5)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="700" fill="#ffffff">c</text>` : ''}</g>`;

  // Electron flow dashed path
  const electronSvg = showElectronPath
    ? `
      <g class="oxphos-electrons" fill="none" stroke="${P.electron}" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#${id}-e-arrow)">
        <path d="M ${fmt(pos.c1 - 110 * scale)} ${fmt(120 * scale)} Q ${fmt(pos.c1 - 70 * scale)} ${fmt(50 * scale)} ${fmt(pos.c1 - 40 * scale)} ${fmt(26 * scale)}" />
        <path d="M ${fmt(pos.c2 - 20 * scale)} ${fmt(58 * scale)} Q ${fmt(pos.c2)} ${fmt(26 * scale)} ${fmt(pos.coq - 11 * scale)} 2" />
        <path d="M ${fmt(pos.coq + 10 * scale)} 0 L ${fmt(pos.c3 - 40 * scale)} 0" />
        <path d="M ${fmt(pos.c3 + 30 * scale)} ${fmt(-40 * scale)} Q ${fmt(pos.c3 + 48 * scale)} ${fmt(cytcY)} ${fmt(pos.cytc - 24 * scale)} ${fmt(cytcY)}" />
        <path d="M ${fmt(pos.cytc + 22 * scale)} ${fmt(cytcY)} Q ${fmt(pos.c4 - 16 * scale)} ${fmt(cytcY)} ${fmt(pos.c4 - 8 * scale)} ${fmt(-42 * scale)}" />
      </g>`
    : '';

  // Proton pumping arrows (I, III, IV up to IMS; V down to Matrix)
  const protonSvg = showProtonArrows
    ? `
      <g class="oxphos-protons" stroke="${P.proton}" stroke-width="1.8" fill="none">
        ${['c1', 'c3', 'c4'].map((key) => `<line x1="${fmt(pos[key])}" y1="${fmt(box[key].top - 4)}" x2="${fmt(pos[key])}" y2="${fmt(box[key].top - 24)}" marker-end="url(#${id}-h-arrow)" /><text x="${fmt(pos[key])}" y="${fmt(box[key].top - 29)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="700" fill="${P.proton}" stroke="none">H⁺</text>`).join('')}
        <line x1="${fmt(pos.c5 - 30 * scale)}" y1="${fmt(box.c5.top - 26)}" x2="${fmt(pos.c5 - 30 * scale)}" y2="${fmt(box.c5.top - 4)}" marker-end="url(#${id}-h-arrow)" /><text x="${fmt(pos.c5 - 30 * scale)}" y="${fmt(box.c5.top - 31)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="700" fill="${P.proton}" stroke="none">H⁺</text>
      </g>`
    : '';

  // Optional inhibitor overlay
  let inhibitorSvg = '';
  if (inhibitor === 'rotenone') inhibitorSvg = inhibitorBadge(pos.c1, 0, 'Rotenone', P, box.c1.bottom + 14);
  else if (inhibitor === 'antimycin') inhibitorSvg = inhibitorBadge(pos.c3, 0, 'Antimycin A', P, box.c3.bottom + 14);
  else if (inhibitor === 'cyanide') inhibitorSvg = inhibitorBadge(pos.c4, 0, 'CN⁻ / Azide', P, box.c4.bottom + 14);
  else if (inhibitor === 'oligomycin') inhibitorSvg = inhibitorBadge(pos.c5, 0, 'Oligomycin', P, box.c5.bottom + 14);

  const svg = `
<g id="${id}" class="organelle oxphos-strip" transform="translate(${fmt(x)}, ${fmt(y)})">
  <defs>
    <marker id="${id}-e-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.electron}" />
    </marker>
    <marker id="${id}-h-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.proton}" />
    </marker>
  </defs>

  ${compartmentsSvg}
  ${cristaMembrane(halfW, halfT, gaps, P)}
  ${coqSvg}
  ${complexes}
  ${cytcSvg}
  ${numerals}
  ${electronSvg}
  ${protonSvg}
  ${inhibitorSvg}
</g>`.trim();

  const at = (key, dx, dy) => ({ x: fmt(x + pos[key] + dx * scale), y: fmt(y + dy * scale) });
  const sides = (key) => ({ left: fmt(x + pos[key] + box[key].left), right: fmt(x + pos[key] + box[key].right), top: fmt(y + box[key].top), bottom: fmt(y + box[key].bottom) });
  const anchors = {
    complexI: { ...at('c1', 0, 0), ...sides('c1') },
    complexII: { ...at('c2', -22, 66), ...sides('c2') },
    coq: at('coq', 0, 0),
    complexIII: { ...at('c3', 0, 0), ...sides('c3') },
    cytC: { x: fmt(x + pos.cytc), y: fmt(y + cytcY) },
    complexIV: { ...at('c4', 0, 0), ...sides('c4') },
    atpSynthase: { ...at('c5', 0, 120), ...sides('c5') },
    protonEntry: at('c5', -30, -40),
  };

  return { svg, anchors, scale };
}
