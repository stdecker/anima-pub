/**
 * kit/renal-transport.mjs
 * Parameterized renal membrane transporters with exact physiological stoichiometry.
 */

const TRANSPORTERS = {
  NaKATPase: { label: 'Na⁺/K⁺-ATPase', fill: '#2f855a', mode: 'antiport', left: '3 Na⁺', right: '2 K⁺', atp: true },
  SGLT2:     { label: 'SGLT2',         fill: '#2b6cb0', mode: 'symport',  left: '1 Na⁺ + 1 Gluc', right: null },
  NHE3:      { label: 'NHE3',          fill: '#319795', mode: 'antiport', left: '1 Na⁺', right: '1 H⁺' },
  NKCC2:     { label: 'NKCC2',         fill: '#5a67d8', mode: 'symport',  left: 'Na⁺ + K⁺ + 2 Cl⁻', right: null },
  NCC:       { label: 'NCC',           fill: '#805ad5', mode: 'symport',  left: 'Na⁺ + Cl⁻', right: null },
  ENaC:      { label: 'ENaC',          fill: '#d69e2e', mode: 'channel',  left: 'Na⁺', right: null },
  AQP2:      { label: 'AQP2',          fill: '#3182ce', mode: 'channel',  left: 'H₂O', right: null },
};

const fmt = (n) => Number(n.toFixed(2));

/**
 * Renders a renal transporter oriented horizontally (Lumen/Outside on left -> Cell/Blood on right).
 * Rotate via `angle` (e.g., 90 for vertical apical/basolateral membranes).
 */
export function renalTransporter(key, opts = {}) {
  const t = TRANSPORTERS[key];
  if (!t) {
    throw new Error(`Unknown transporter "${key}". Available: ${Object.keys(TRANSPORTERS).join(', ')}`);
  }
  const { x = 0, y = 0, angle = 0, scale = 1, showArrows = true, id = `tx-${key}` } = opts;
  const ink = 'var(--ink, #1f2428)';

  const body =
    t.mode === 'channel'
      ? `<rect x="-12" y="-14" width="24" height="10" rx="4" fill="${t.fill}" stroke="${ink}" stroke-width="1.2" />
         <rect x="-12" y="4" width="24" height="10" rx="4" fill="${t.fill}" stroke="${ink}" stroke-width="1.2" />`
      : `<ellipse cx="0" cy="0" rx="14" ry="18" fill="${t.fill}" stroke="${ink}" stroke-width="1.25" />`;

  const arrows = showArrows
    ? `
      <line x1="-34" y1="${t.mode === 'antiport' ? -5 : 0}" x2="34" y2="${t.mode === 'antiport' ? -5 : 0}"
            stroke="${ink}" stroke-width="1.6" marker-end="url(#${id}-arr)" />
      <text x="-38" y="${t.mode === 'antiport' ? -2 : 3}" text-anchor="end" font-size="8.5" font-weight="700" fill="${ink}">${t.left}</text>
      ${
        t.mode === 'antiport'
          ? `<line x1="34" y1="6" x2="-34" y2="6" stroke="${ink}" stroke-width="1.6" marker-end="url(#${id}-arr)" />
             <text x="38" y="9" text-anchor="start" font-size="8.5" font-weight="700" fill="${ink}">${t.right}</text>`
          : ''
      }
      ${t.atp ? `<text x="0" y="30" text-anchor="middle" font-size="7.5" font-weight="700" fill="#2f855a">ATP → ADP</text>` : ''}
    `
    : '';

  const svg = `
<g id="${id}" class="renal-transporter tx-${key}" transform="translate(${fmt(x)}, ${fmt(y)}) rotate(${fmt(angle)}) scale(${fmt(scale)})">
  <defs>
    <marker id="${id}-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${ink}" />
    </marker>
  </defs>
  ${body}
  ${arrows}
  <text x="0" y="-22" text-anchor="middle" font-size="9" font-weight="700" fill="${t.fill}">${t.label}</text>
</g>`.trim();

  return { svg, anchors: { center: { x, y } } };
}