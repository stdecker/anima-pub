/**
 * kit/creatine-kinase.mjs
 * Creatine kinase drawn from its known architecture, plus the four metabolites it handles.
 *   - Cytosolic enzyme: a dimer. Each subunit has a small N-terminal domain, a large domain built on an
 *     eight-stranded antiparallel sheet flanked by helices, and an active-site cleft between the two.
 *   - Mitochondrial enzyme: an octamer of four dimers around a central channel.
 *   - metaboliteToken(): PCr, Cr, ADP and ATP. Phosphate count is drawn, so transfer can be read without text.
 * Shapes are schematic, not traced from coordinates. Zero dependencies; follows the { svg, anchors } contract.
 */

const CK_PALETTE = {
  large: 'var(--org-ck-large, #8793a3)',
  small: 'var(--org-ck-small, #a9b4c1)',
  cleft: 'var(--org-ck-cleft, #3d4754)',
  strand: 'var(--org-ck-strand, #e4e9ee)',
  helix: 'var(--org-ck-helix, #6c7989)',
  channel: 'var(--org-ck-channel, #3d4754)',
  ink: 'var(--ink, #1f2428)',
};

const TOKEN_PALETTE = {
  creatine: 'var(--org-creatine, #b83280)',
  nucleoside: 'var(--org-nucleoside, #0f766e)',
  phosphate: 'var(--org-phosphate, #e07b1a)',
  ink: 'var(--ink, #1f2428)',
};

const fmt = (n) => Number(n.toFixed(2));
const mix = (a, b, t) => a + (b - a) * t;

/** Closed Catmull-Rom outline. */
function smooth(points) {
  const n = points.length;
  let d = `M ${fmt(points[0][0])} ${fmt(points[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [points[(i - 1 + n) % n], points[i], points[(i + 1) % n], points[(i + 2) % n]];
    d += ` C ${fmt(b[0] + (c[0] - a[0]) / 6)} ${fmt(b[1] + (c[1] - a[1]) / 6)} ${fmt(c[0] - (e[0] - b[0]) / 6)} ${fmt(c[1] - (e[1] - b[1]) / 6)} ${fmt(c[0])} ${fmt(c[1])}`;
  }
  return `${d} Z`;
}

const LARGE = [[2, -8], [13, -17], [25, -15], [36, -7], [49, -1], [61, 4], [66, 16], [60, 30], [47, 39], [30, 42], [13, 38], [3, 27], [1, 10]];
const SMALL = [[9, -24], [14, -38], [28, -47], [45, -46], [59, -37], [63, -25], [52, -19], [39, -20], [25, -22]];
const POCKET = [[22, -19], [38, -23], [56, -24], [64, -14], [60, 2], [46, 0], [34, -8]];
const PIVOT = [16, -24];

/** A helix as a short rod with turns. */
function rod(x, y, length, angle, fill, ink) {
  const turns = [];
  for (let at = -length / 2 + 4; at < length / 2 - 2; at += 4.2) turns.push(`M ${fmt(at)} -3.1 L ${fmt(at + 2)} 3.1`);
  return `<g transform="translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(angle)})"><rect x="${fmt(-length / 2)}" y="-3.4" width="${fmt(length)}" height="6.8" rx="3.4" fill="${fill}" stroke="${ink}" stroke-width="0.7"/><path class="iso-line" d="${turns.join(' ')}" style="fill:none;stroke:${ink};stroke-width:0.55;opacity:0.55"/></g>`;
}

/** One subunit on the right of the two-fold axis. `closed` swings the small domain over the cleft. */
function subunit(closed, P) {
  const strands = Array.from({ length: 8 }, (_, i) => {
    const x = 11 + i * 5.7;
    const bow = Math.sin((i / 7) * Math.PI) * 4;
    const y0 = 1 + bow * 0.4 + i * 0.7;
    const y1 = 23 + bow + i * 0.35;
    const up = i % 2 === 0;
    const tip = up ? y0 : y1;
    const s = up ? 1 : -1;
    return `<path d="M ${fmt(x - 1.25)} ${fmt(up ? y1 : y0)} L ${fmt(x - 1.25)} ${fmt(tip + 4 * s)} L ${fmt(x - 2.4)} ${fmt(tip + 4 * s)} L ${fmt(x)} ${fmt(tip)} L ${fmt(x + 2.4)} ${fmt(tip + 4 * s)} L ${fmt(x + 1.25)} ${fmt(tip + 4 * s)} L ${fmt(x + 1.25)} ${fmt(up ? y1 : y0)} Z" fill="${P.strand}" stroke="${P.ink}" stroke-width="0.45" stroke-linejoin="round"/>`;
  }).join('');
  return `
    <path class="ck-pocket" d="${smooth(POCKET)}" fill="${P.cleft}"/>
    <path class="ck-large" d="${smooth(LARGE)}" fill="${P.large}" stroke="${P.ink}" stroke-width="1.2"/>
    ${strands}
    ${rod(20, 33, 24, 8, P.helix, P.ink)}${rod(45, 32, 20, -14, P.helix, P.ink)}${rod(15, -9.5, 15, -12, P.helix, P.ink)}
    <g class="ck-small" transform="rotate(${fmt(closed * 7)} ${PIVOT[0]} ${PIVOT[1]})">
      <path d="${smooth(SMALL)}" fill="${P.small}" stroke="${P.ink}" stroke-width="1.2"/>
      ${rod(28, -37, 22, -16, P.helix, P.ink)}${rod(46, -35, 17, 30, P.helix, P.ink)}${rod(31, -27.5, 20, 4, P.helix, P.ink)}
    </g>`;
}

/**
 * Creatine kinase.
 *
 * @param {object} opts
 * @param {string} [opts.id='ck-1']
 * @param {number} [opts.x=0] Centre x
 * @param {number} [opts.y=0] Centre y
 * @param {number} [opts.scale=1] The dimer is about 132 by 90 units at scale 1
 * @param {'dimer'|'octamer'} [opts.form='dimer'] Cytosolic or mitochondrial form
 * @param {number} [opts.closed=0] 0 open cleft, 1 small domain closed over the substrates
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function creatineKinase(opts = {}) {
  const { id = 'ck-1', x = 0, y = 0, scale = 1, form = 'dimer', closed = 0, palette = {} } = opts;
  const P = { ...CK_PALETTE, ...palette };
  const shut = Math.max(0, Math.min(1, closed));
  const half = subunit(shut, P);
  const at = (px, py) => ({ x: fmt(x + px * scale), y: fmt(y + py * scale) });

  if (form === 'octamer') {
    // Four dimers seen down the four-fold axis: the outer silhouette is close to a square around a central channel.
    const dimer = `<g transform="translate(0 -50) scale(0.62)"><g>${half}</g><g transform="scale(-1 1)">${half}</g></g>`;
    const svg = `
<g id="${id}" class="organelle creatine-kinase" data-form="octamer" transform="translate(${fmt(x)} ${fmt(y)}) scale(${fmt(scale)})">
  <circle class="ck-channel" r="32" fill="${P.channel}"/>
  ${[0, 90, 180, 270].map((angle) => `<g transform="rotate(${angle})">${dimer}</g>`).join('')}
</g>`.trim();
    const site = (angle) => {
      const a = (angle * Math.PI) / 180;
      const [px, py] = [49 * 0.62, -50 - 11 * 0.62];
      return at(px * Math.cos(a) - py * Math.sin(a), px * Math.sin(a) + py * Math.cos(a));
    };
    return { svg, anchors: { center: at(0, 0), channel: at(0, 0), activeSites: [0, 90, 180, 270].map(site), pcrSite: site(0), crSite: site(0), adpSite: site(0), atpSite: site(0), top: at(0, -82), bottom: at(0, 82) } };
  }

  const svg = `
<g id="${id}" class="organelle creatine-kinase" data-form="dimer" transform="translate(${fmt(x)} ${fmt(y)}) scale(${fmt(scale)})">
  <g class="ck-subunit">${half}</g>
  <g class="ck-subunit" transform="scale(-1 1)">${half}</g>
</g>`.trim();
  return {
    svg,
    anchors: {
      center: at(0, 0), top: at(0, -47), bottom: at(0, 42),
      // Both substrates of one reaction sit in the same cleft. Right-hand subunit; mirror x for the left.
      pcrSite: at(41, -13), crSite: at(41, -13), adpSite: at(54, -11), atpSite: at(54, -11),
      activeSites: [at(49, -11), at(-49, -11)],
    },
  };
}

/**
 * A metabolite as a small symbol. Creatine is a rounded square, adenosine a hexagon; each phosphate is one bead.
 *
 * @param {object} opts
 * @param {'PCr'|'Cr'|'ADP'|'ATP'} opts.kind
 * @param {number} [opts.x=0] @param {number} [opts.y=0] Centre of the whole symbol
 * @param {number} [opts.scale=1]
 * @param {number} [opts.angle=0]
 * @param {number} [opts.opacity=1]
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object, width: number }}
 */
export function metaboliteToken(opts = {}) {
  const { kind = 'ATP', x = 0, y = 0, scale = 1, angle = 0, opacity = 1, palette = {} } = opts;
  const P = { ...TOKEN_PALETTE, ...palette };
  const beads = { PCr: 1, Cr: 0, ADP: 2, ATP: 3 }[kind];
  const creatine = kind === 'PCr' || kind === 'Cr';
  const body = 6;
  const bead = 3.6;
  const width = body * 2 + beads * bead * 2 - (beads ? 0.8 * beads : 0);
  const cx = -width / 2 + body;
  const shape = creatine
    ? `<rect x="${fmt(cx - body)}" y="${-body}" width="${body * 2}" height="${body * 2}" rx="3" fill="${P.creatine}" stroke="${P.ink}" stroke-width="0.9"/>`
    : `<path d="M ${Array.from({ length: 6 }, (_, i) => `${fmt(cx + body * 1.06 * Math.cos((i * Math.PI) / 3))} ${fmt(body * 1.06 * Math.sin((i * Math.PI) / 3))}`).join(' L ')} Z" fill="${P.nucleoside}" stroke="${P.ink}" stroke-width="0.9" stroke-linejoin="round"/>`;
  const chain = Array.from({ length: beads }, (_, i) => `<circle cx="${fmt(cx + body + bead - 0.8 + i * (bead * 2 - 0.8))}" cy="0" r="${bead}" fill="${P.phosphate}" stroke="${P.ink}" stroke-width="0.9"/>`).reverse().join('');
  return {
    svg: `<g class="metabolite" data-kind="${kind}" transform="translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(angle)}) scale(${fmt(scale)})"${opacity < 1 ? ` opacity="${fmt(Math.max(0, opacity))}"` : ''}>${chain}${shape}</g>`,
    anchors: { center: { x: fmt(x), y: fmt(y) }, body: { x: fmt(x + cx * scale), y: fmt(y) }, phosphate: { x: fmt(x + (width / 2 - bead) * scale), y: fmt(y) } },
    width: width * scale,
  };
}
