/**
 * kit/molecules.mjs
 * Parameterized small-molecule badges & glyphs for bioenergetics and renal pathways.
 */

const MOLECULES = {
  NADH:       { label: 'NADH',       fill: '#2b6cb0', text: '#fff', shape: 'pill' },
  FADH2:      { label: 'FADH₂',      fill: '#319795', text: '#fff', shape: 'pill' },
  O2:         { label: 'O₂',         fill: '#e53e3e', text: '#fff', shape: 'circle' },
  H2O:        { label: 'H₂O',        fill: '#3182ce', text: '#fff', shape: 'circle' },
  'H+':       { label: 'H⁺',         fill: '#2b6cb0', text: '#fff', shape: 'dot' },
  Pi:         { label: 'Pᵢ',         fill: '#d69e2e', text: '#fff', shape: 'circle' },
  pyruvate:   { label: 'Pyruvate',   fill: '#805ad5', text: '#fff', shape: 'pill' },
  fattyAcid:  { label: 'Fatty Acid', fill: '#dd6b20', text: '#fff', shape: 'chain' },
  acetylCoA:  { label: 'Acetyl-CoA', fill: '#6b46c1', text: '#fff', shape: 'pill' },
  superoxide: { label: 'O₂•⁻',       fill: '#c53030', text: '#fff', shape: 'burst' },
  H2O2:       { label: 'H₂O₂',       fill: '#e53e3e', text: '#fff', shape: 'burst' },
  ATP:        { label: 'ATP',        fill: '#2f855a', text: '#fff', shape: 'pill' },
  ADP:        { label: 'ADP',        fill: '#975a16', text: '#fff', shape: 'pill' },
  PCr:        { label: 'PCr',        fill: '#d53f8c', text: '#fff', shape: 'pill' },
  Cr:         { label: 'Cr',         fill: '#edf2f7', text: '#1f2428', shape: 'pill' },
};

const fmt = (n) => Number(n.toFixed(2));

/**
 * Renders any registered small molecule centered at (x, y).
 */
export function molecule(key, opts = {}) {
  const m = MOLECULES[key];
  if (!m) {
    throw new Error(`Unknown molecule "${key}". Available: ${Object.keys(MOLECULES).join(', ')}`);
  }
  const { x = 0, y = 0, scale = 1, id = `mol-${key.replace(/[^a-z0-9]/gi, '')}` } = opts;
  const ink = 'var(--ink, #1f2428)';
  let body = '';

  if (m.shape === 'dot') {
    body = `<circle cx="0" cy="0" r="10" fill="${m.fill}" stroke="${ink}" stroke-width="1" />
            <text x="0" y="3.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="${m.text}">${m.label}</text>`;
  } else if (m.shape === 'circle') {
    body = `<circle cx="0" cy="0" r="13" fill="${m.fill}" stroke="${ink}" stroke-width="1" />
            <text x="0" y="3.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="${m.text}">${m.label}</text>`;
  } else if (m.shape === 'burst') {
    // 8-point ROS starburst
    body = `<polygon points="0,-16 4,-7 13,-11 8,-3 16,2 7,5 10,14 2,8 -3,16 -5,7 -14,10 -8,2 -16,-3 -7,-5 -11,-13 -3,-8"
                     fill="${m.fill}" stroke="${ink}" stroke-width="0.9" />
            <text x="0" y="3.5" text-anchor="middle" font-size="8.5" font-weight="700" fill="${m.text}">${m.label}</text>`;
  } else if (m.shape === 'chain') {
    // Zig-zag acyl tail + COOH head
    body = `<path d="M -30 0 L -22 -6 L -14 6 L -6 -6 L 2 6 L 10 -6 L 18 0" fill="none" stroke="${m.fill}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
            <circle cx="24" cy="0" r="7" fill="${m.fill}" stroke="${ink}" stroke-width="1" />
            <text x="-2" y="18" text-anchor="middle" font-size="8.5" font-weight="700" fill="${ink}">${m.label}</text>`;
  } else {
    const w = Math.max(36, m.label.length * 6.5 + 14);
    body = `<rect x="${fmt(-w / 2)}" y="-10" width="${fmt(w)}" height="20" rx="10" fill="${m.fill}" stroke="${ink}" stroke-width="1" />
            <text x="0" y="3.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="${m.text}">${m.label}</text>`;
  }

  const svg = `<g id="${id}" class="molecule mol-${key}" transform="translate(${fmt(x)}, ${fmt(y)}) scale(${fmt(scale)})">${body}</g>`;
  return { svg, anchors: { center: { x, y } } };
}