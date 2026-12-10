/**
 * kit/nucleotide-carriers.mjs
 * The two proteins that ADP and ATP cross between the buffer and the mitochondrial matrix.
 *   - vdacPore(): outer-membrane beta barrel with the front wall cut away and the helix lying midway inside the pore.
 *   - antCarrier(): the ADP/ATP carrier. Transmembrane helices rock about the central binding site, so the cavity
 *     opens to one side or the other, never to both.
 * Both are drawn upright for a membrane centred on y with the intermembrane-space or buffer side up.
 * Shapes are schematic, not traced from coordinates. Zero dependencies; follows the { svg, anchors } contract.
 */

const CARRIER_PALETTE = {
  body: 'var(--org-carrier, #8f8ac0)',
  light: 'var(--org-carrier-hi, #b9b5dc)',
  dark: 'var(--org-carrier-lo, #5d588f)',
  cavity: 'var(--org-carrier-cavity, #37345a)',
  helix: 'var(--org-carrier-helix, #e6e3f5)',
  ink: 'var(--ink, #1f2428)',
};

const fmt = (n) => Number(n.toFixed(2));
const line = (d, stroke, width, opacity = 1) => `<path class="iso-line" d="${d}" style="fill:none;stroke:${stroke};stroke-width:${width};opacity:${opacity}"/>`;

/**
 * VDAC, the outer-membrane pore.
 *
 * @param {object} opts
 * @param {string} [opts.id='vdac-1']
 * @param {number} [opts.x=0] @param {number} [opts.y=0] Centre of the pore, on the membrane mid-plane
 * @param {number} [opts.scale=1] Outer width 42, height 56 at scale 1
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function vdacPore(opts = {}) {
  const { id = 'vdac-1', x = 0, y = 0, scale = 1, palette = {} } = opts;
  const P = { ...CARRIER_PALETTE, ...palette };
  const w = 21;
  const h = 26;
  const rim = 5;
  const win = 13;

  // Strands run at a tilt. On the flanks they are clipped by the wall, in the window by the opening.
  const wall = `M ${-w} ${-h} A ${w} ${rim} 0 0 0 ${w} ${-h} L ${w} ${h} C ${w} ${fmt(h + rim * 0.5523)} ${fmt(w * 0.5523)} ${h + rim} 0 ${h + rim} C ${fmt(-w * 0.5523)} ${h + rim} ${-w} ${fmt(h + rim * 0.5523)} ${-w} ${h} Z`;
  const opening = `M ${-win} ${-h + 3.6} L ${win} ${-h + 3.6} L ${win} ${h + 3.6} L ${-win} ${h + 3.6} Z`;
  const flank = [];
  const arc = (px) => rim * Math.sqrt(1 - (px / w) ** 2); // both rims are the same ellipse, so strands stop exactly on them
  for (const x0 of [-18.6, -15.8, 14.2, 17]) flank.push(`M ${x0} ${fmt(-h + arc(x0))} L ${fmt(x0 + 1.6)} ${fmt(h + arc(x0 + 1.6))}`);
  const back = [-10, -5.6, -1.2, 3.2, 7.6].map((x0) => `M ${x0 + 2.2} ${-h + 3.6} L ${x0} ${h + 3.6}`);
  const coil = Array.from({ length: 6 }, (_, i) => `<ellipse cx="${fmt(-7.5 + i * 3)}" cy="${fmt(0.6 * Math.sin(i))}" rx="2.1" ry="4" transform="rotate(16 ${fmt(-7.5 + i * 3)} 0)" fill="${P.helix}" stroke="${P.ink}" stroke-width="0.55"/>`).join('');

  const svg = `
<g id="${id}" class="organelle vdac-pore" transform="translate(${fmt(x)} ${fmt(y)}) scale(${fmt(scale)})">
  <path d="${wall}" fill="${P.body}" stroke="${P.ink}" stroke-width="1.2" stroke-linejoin="round"/>
  ${line(flank.join(' '), P.dark, 0.9)}
  <path class="vdac-window" d="${opening}" fill="${P.cavity}" stroke="${P.ink}" stroke-width="0.8" stroke-linejoin="round"/>
  ${line(back.join(' '), P.body, 1.5, 0.85)}
  <g class="vdac-helix">${coil}</g>
  <ellipse cx="0" cy="${-h}" rx="${w}" ry="${rim}" fill="${P.light}" stroke="${P.ink}" stroke-width="1.2"/>
  <ellipse cx="0" cy="${-h}" rx="${w - 4.5}" ry="${rim - 1.7}" fill="${P.cavity}" stroke="${P.ink}" stroke-width="0.7"/>
</g>`.trim();

  const at = (px, py) => ({ x: fmt(x + px * scale), y: fmt(y + py * scale) });
  return { svg, anchors: { center: at(0, 0), cytosolicMouth: at(0, -h), imsMouth: at(0, h + rim), helix: at(0, 0), left: at(-w, 0), right: at(w, 0) } };
}

/**
 * The ADP/ATP carrier (ANT).
 *
 * @param {object} opts
 * @param {string} [opts.id='ant-1']
 * @param {number} [opts.x=0] @param {number} [opts.y=0] Centre, on the membrane mid-plane
 * @param {number} [opts.scale=1] About 44 wide and 60 high at scale 1
 * @param {number} [opts.facing=1] 1 cavity open to the intermembrane space, -1 open to the matrix, 0 occluded
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function antCarrier(opts = {}) {
  const { id = 'ant-1', x = 0, y = 0, scale = 1, facing = 1, palette = {} } = opts;
  const P = { ...CARRIER_PALETTE, ...palette };
  const g = Math.max(-1, Math.min(1, facing));
  const tilt = g * 11;
  const L = 27;

  const helix = (cx, angle, fill, half = L, r = 4.3) => {
    const turns = [];
    for (let at = -half + 5; at < half - 3; at += 5) turns.push(`M ${fmt(-r + 0.2)} ${fmt(at + 1.6)} L ${fmt(r - 0.2)} ${fmt(at - 1.6)}`);
    return `<g transform="translate(${fmt(cx)} 0) rotate(${fmt(angle)})"><rect x="${fmt(-r)}" y="${-half}" width="${r * 2}" height="${half * 2}" rx="${r}" fill="${fill}" stroke="${P.ink}" stroke-width="0.95"/>${line(turns.join(' '), P.ink, 0.6, 0.45)}</g>`;
  };
  const rad = (tilt * Math.PI) / 180;
  const top = (cx) => [cx + Math.sin(rad) * Math.sign(cx) * L, -L];
  const bottom = (cx) => [cx - Math.sin(rad) * Math.sign(cx) * L, L];
  const [tx] = top(9.5);
  const [bx] = bottom(9.5);
  const cavity = `M ${fmt(-tx)} ${-L + 3} L ${fmt(tx)} ${-L + 3} L 7 0 L ${fmt(bx)} ${L - 3} L ${fmt(-bx)} ${L - 3} L -7 0 Z`;
  const loop = (cx, side, sign) => {
    const [a, c] = side < 0 ? [top(cx * 9.5), top(cx * 17.5)] : [bottom(cx * 9.5), bottom(cx * 17.5)];
    const out = side * (L + 6 + sign);
    return `<path d="M ${fmt(a[0])} ${fmt(side * (L - 1))} C ${fmt(a[0])} ${fmt(out)} ${fmt(c[0])} ${fmt(out)} ${fmt(c[0])} ${fmt(side * (L - 1))}" fill="none" stroke="${P.ink}" stroke-width="3.1"/><path d="M ${fmt(a[0])} ${fmt(side * (L - 1))} C ${fmt(a[0])} ${fmt(out)} ${fmt(c[0])} ${fmt(out)} ${fmt(c[0])} ${fmt(side * (L - 1))}" fill="none" stroke="${P.light}" stroke-width="1.5"/>`;
  };

  const svg = `
<g id="${id}" class="organelle ant-carrier" data-facing="${g > 0.2 ? 'ims' : g < -0.2 ? 'matrix' : 'occluded'}" transform="translate(${fmt(x)} ${fmt(y)}) scale(${fmt(scale)})">
  ${helix(-4.4, tilt * 0.35 * -1, P.dark, L - 2)}${helix(4.4, tilt * 0.35, P.dark, L - 2)}
  <path class="ant-cavity" d="${cavity}" fill="${P.cavity}" opacity="0.72"/>
  ${loop(-1, 1, 0)}${loop(1, 1, 0)}
  ${helix(-17.5, -tilt * 0.8, P.body)}${helix(17.5, tilt * 0.8, P.body)}
  ${helix(-10, -tilt, P.light)}${helix(10, tilt, P.light)}
  ${loop(-1, -1, 0)}${loop(1, -1, 0)}
</g>`.trim();

  const at = (px, py) => ({ x: fmt(x + px * scale), y: fmt(y + py * scale) });
  return { svg, anchors: { center: at(0, 0), bindingSite: at(0, 0), imsMouth: at(0, -L - 6), matrixMouth: at(0, L + 6), left: at(-22, 0), right: at(22, 0) } };
}
