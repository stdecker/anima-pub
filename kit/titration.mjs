/**
 * kit/titration.mjs
 * A stepwise titration: one column per step, as tall as the running total, with each addition marked inside it and a
 * dosing tip over the current step. Fits any sequential-addition protocol (CK clamp, SUIT, inhibitor titrations).
 * Zero dependencies; follows the { svg, anchors } contract.
 */

const TITRATION_PALETTE = {
  fill: 'var(--org-titrant, #b83280)',
  empty: 'var(--org-titrant-empty, #f3e3ec)',
  rule: 'var(--org-titration-rule, #6b7280)',
  text: 'var(--ink, #1f2428)',
  soft: 'var(--org-titration-soft, #4b5560)',
  glass: 'var(--org-tip, #e9eef3)',
  ink: 'var(--ink, #1f2428)',
};

const fmt = (n) => Number(n.toFixed(2));

/**
 * @param {object} opts
 * @param {string} [opts.id='titration-1']
 * @param {number} [opts.x=0] @param {number} [opts.y=0] Left end of the baseline
 * @param {number} [opts.width=240] @param {number} [opts.height=110] Plot area above the baseline
 * @param {number[]} [opts.additions] Amount added at each step; columns show the running total
 * @param {number} [opts.step=0] Current step, may be fractional while moving between steps
 * @param {number} [opts.drop=0] 0..1, a droplet falling from the tip
 * @param {boolean} [opts.showTip=true]
 * @param {number} [opts.fontSize=12]
 * @param {string[]} [opts.labels] One label per column; the running totals by default
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: { tip, current, steps: object[] } }}
 */
export function titrationSeries(opts = {}) {
  const { id = 'titration-1', x = 0, y = 0, width = 240, height = 110, additions = [1, 5, 9, 6], step = 0, drop = 0, showTip = true, fontSize = 12, palette = {} } = opts;
  const P = { ...TITRATION_PALETTE, ...palette };
  const totals = additions.reduce((all, amount) => [...all, (all.at(-1) ?? 0) + amount], []);
  const labels = opts.labels ?? totals.map(String);
  const n = additions.length;
  const pitch = width / n;
  const bar = pitch * 0.62;
  const tall = (amount) => (amount / totals[n - 1]) * height;
  const at = Math.max(0, Math.min(n - 1, step));
  const near = Math.round(at);
  const k = height / 110;
  const pen = Math.max(0.5, Math.min(1, k * 1.2));

  const steps = totals.map((total, i) => ({ x: fmt(x + pitch * (i + 0.5)), y: fmt(y - tall(total)), width: fmt(bar), height: fmt(tall(total)), total }));
  const columns = steps.map((s, i) => {
    const done = Math.max(0, Math.min(1, at - i + 1)); // 1 once this step has been dosed
    const left = fmt(s.x - bar / 2);
    const marks = totals.slice(0, i).map((t) => `M ${left} ${fmt(y - tall(t))} L ${fmt(s.x + bar / 2)} ${fmt(y - tall(t))}`).join(' ');
    return `<g class="titration-step" data-step="${i}"${i === near ? ' data-current=""' : ''}>
      <rect x="${left}" y="${s.y}" width="${s.width}" height="${s.height}" fill="${P.empty}"/>
      <rect x="${left}" y="${s.y}" width="${s.width}" height="${s.height}" fill="${P.fill}" opacity="${fmt(done * (i === near ? 1 : 0.38))}"/>
      ${marks ? `<path class="iso-line" d="${marks}" style="fill:none;stroke:${P.ink};stroke-width:${fmt(0.8 * pen)};opacity:0.55"/>` : ''}
      <rect x="${left}" y="${s.y}" width="${s.width}" height="${s.height}" fill="none" stroke="${P.ink}" stroke-width="${fmt((i === near ? 1.5 : 0.9) * pen)}"/>
      <text x="${s.x}" y="${fmt(y + fontSize * 1.15)}" text-anchor="middle" font-size="${fontSize}" font-weight="${i === near ? 700 : 400}" fill="${i === near ? P.text : P.soft}">${labels[i]}</text>
    </g>`;
  }).join('');

  const lo = Math.floor(at);
  const hi = Math.min(n - 1, lo + 1);
  const u = at - lo;
  const tipX = steps[lo].x + (steps[hi].x - steps[lo].x) * u;
  const surface = steps[lo].y + (steps[hi].y - steps[lo].y) * u;
  const tipY = surface - 15 * k;
  const tip = showTip
    ? `<g class="titration-tip" transform="translate(${fmt(tipX)} ${fmt(tipY)}) scale(${fmt(k)})">
      <path d="M -2 0 L -8 -34 L 8 -34 L 2 0 Z" fill="${P.glass}" stroke="${P.ink}" stroke-width="${fmt(1.1 / Math.max(k, 0.6))}" stroke-linejoin="round"/>
      <path d="M -2 0 L -5.2 -18 L 5.2 -18 L 2 0 Z" fill="${P.fill}"/>
      <rect x="-9.5" y="-40" width="19" height="6" rx="1.5" fill="${P.glass}" stroke="${P.ink}" stroke-width="${fmt(1.1 / Math.max(k, 0.6))}"/>
      ${drop > 0 && drop < 1 ? `<path d="M 0 ${fmt(1 + drop * 9)} c 2.6 3.2 2.6 5.4 0 5.4 c -2.6 0 -2.6 -2.2 0 -5.4 Z" fill="${P.fill}" opacity="${fmt(Math.min(1, (1 - drop) * 4))}"/>` : ''}
    </g>`
    : '';

  const svg = `<g id="${id}" class="titration-series">${columns}<path class="iso-line" d="M ${fmt(steps[0].x - bar / 2)} ${fmt(y)} L ${fmt(steps[n - 1].x + bar / 2)} ${fmt(y)}" style="fill:none;stroke:${P.ink};stroke-width:${fmt(1.2 * pen)}"/>${tip}</g>`;
  return { svg, anchors: { tip: { x: fmt(tipX), y: fmt(tipY) }, current: steps[near], steps } };
}
