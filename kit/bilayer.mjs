/**
 * kit/bilayer.mjs
 * Reusable phospholipid bilayer segment with automatic gapping for embedded proteins.
 */

const DEFAULT_PALETTE = {
  headFill: 'var(--org-lipid-head, #d9822b)',
  headStroke: 'var(--org-lipid-head-stroke, #8f4f12)',
  tailStroke: 'var(--org-lipid-tail, #b88a58)',
  coreFill: 'var(--org-lipid-core, rgba(245, 222, 179, 0.25))',
  channelFill: 'var(--org-channel, #2b6cb0)',
  transporterFill: 'var(--org-transporter, #2f855a)',
  receptorFill: 'var(--org-receptor, #805ad5)',
  ink: 'var(--ink, #1f2428)',
};

const fmt = (n) => Number(n.toFixed(2));

function proteinSvg(p, x, halfThick, P) {
  const h = halfThick * 2.5;
  if (p.type === 'channel') {
    const w = p.width || 22;
    const pore = w * 0.28;
    return `
      <g class="membrane-protein channel" transform="translate(${fmt(x)}, 0)">
        <rect x="${fmt(-w / 2)}" y="${fmt(-h / 2)}" width="${fmt((w - pore) / 2)}" height="${fmt(h)}" rx="4"
              fill="${P.channelFill}" stroke="${P.ink}" stroke-width="1.2" />
        <rect x="${fmt(pore / 2)}" y="${fmt(-h / 2)}" width="${fmt((w - pore) / 2)}" height="${fmt(h)}" rx="4"
              fill="${P.channelFill}" stroke="${P.ink}" stroke-width="1.2" />
      </g>`;
  }

  if (p.type === 'receptor') {
    const w = p.width || 18;
    return `
      <g class="membrane-protein receptor" transform="translate(${fmt(x)}, 0)">
        <path d="M ${fmt(-w * 0.65)} ${fmt(-h * 0.72)}
                 C ${fmt(-w * 0.65)} ${fmt(-h * 0.42)}, ${fmt(-w * 0.28)} ${fmt(-h * 0.42)}, ${fmt(-w * 0.28)} ${fmt(-h * 0.28)}
                 L ${fmt(-w * 0.28)} ${fmt(h * 0.55)}
                 L ${fmt(w * 0.28)} ${fmt(h * 0.55)}
                 L ${fmt(w * 0.28)} ${fmt(-h * 0.28)}
                 C ${fmt(w * 0.28)} ${fmt(-h * 0.42)}, ${fmt(w * 0.65)} ${fmt(-h * 0.42)}, ${fmt(w * 0.65)} ${fmt(-h * 0.72)}
                 L ${fmt(w * 0.35)} ${fmt(-h * 0.72)}
                 C ${fmt(w * 0.35)} ${fmt(-h * 0.52)}, ${fmt(-w * 0.35)} ${fmt(-h * 0.52)}, ${fmt(-w * 0.35)} ${fmt(-h * 0.72)} Z"
              fill="${P.receptorFill}" stroke="${P.ink}" stroke-width="1.2" stroke-linejoin="round" />
      </g>`;
  }

  // Default: transporter (two-lobe carrier)
  const w = p.width || 24;
  return `
    <g class="membrane-protein transporter" transform="translate(${fmt(x)}, 0)">
      <ellipse cx="${fmt(-w * 0.24)}" cy="0" rx="${fmt(w * 0.32)}" ry="${fmt(h * 0.52)}"
               fill="${P.transporterFill}" stroke="${P.ink}" stroke-width="1.2" />
      <ellipse cx="${fmt(w * 0.24)}" cy="0" rx="${fmt(w * 0.32)}" ry="${fmt(h * 0.52)}"
               fill="${P.transporterFill}" stroke="${P.ink}" stroke-width="1.2" />
    </g>`;
}

/**
 * Builds a phospholipid bilayer segment.
 *
 * @param {object} opts
 * @param {string} [opts.id='bilayer-1']
 * @param {number} [opts.x=0]             Center X
 * @param {number} [opts.y=0]             Center Y
 * @param {number} [opts.length=360]      Total membrane length
 * @param {number} [opts.thickness=34]    Distance between outer and inner head centers
 * @param {number} [opts.headRadius=5.2]  Phospholipid head radius
 * @param {number} [opts.angle=0]         Rotation in degrees
 * @param {Array<{t:number, type:'channel'|'transporter'|'receptor', width?:number, id?:string}>} [opts.proteins=[]]
 * @param {object} [opts.palette]
 * @returns {{ svg: string, anchors: object }}
 */
export function lipidBilayer(opts = {}) {
  const {
    id = 'bilayer-1',
    x = 0,
    y = 0,
    length = 360,
    thickness = 34,
    headRadius = 5.2,
    angle = 0,
    proteins = [],
    palette = {},
  } = opts;

  const P = { ...DEFAULT_PALETTE, ...palette };
  const halfLen = length / 2;
  const halfThick = thickness / 2;
  const pitch = headRadius * 2.25;
  const count = Math.floor(length / pitch);
  const startX = -((count - 1) * pitch) / 2;
  const tailLen = halfThick - headRadius - 1.5;

  const gaps = proteins.map((p) => ({
    cx: -halfLen + p.t * length,
    halfGap: (p.width || 22) / 2 + headRadius * 0.7,
    protein: p,
  }));

  const heads = [];
  const tails = [];

  for (let i = 0; i < count; i++) {
    const lx = startX + i * pitch;
    if (gaps.some((g) => Math.abs(lx - g.cx) < g.halfGap)) continue;

    // Top leaflet tails + head
    const ty1 = -halfThick + headRadius;
    const ty2 = ty1 + tailLen;
    tails.push(
      `<path d="M ${fmt(lx - 2)} ${fmt(ty1)} Q ${fmt(lx - 3.5)} ${fmt(ty1 + tailLen * 0.5)} ${fmt(lx - 1.5)} ${fmt(ty2)}" fill="none" stroke="${P.tailStroke}" stroke-width="1.15" />`,
      `<path d="M ${fmt(lx + 2)} ${fmt(ty1)} Q ${fmt(lx + 3.5)} ${fmt(ty1 + tailLen * 0.5)} ${fmt(lx + 1.5)} ${fmt(ty2)}" fill="none" stroke="${P.tailStroke}" stroke-width="1.15" />`
    );
    heads.push(
      `<circle cx="${fmt(lx)}" cy="${fmt(-halfThick)}" r="${fmt(headRadius)}" fill="${P.headFill}" stroke="${P.headStroke}" stroke-width="1" />`
    );

    // Bottom leaflet tails + head
    const by1 = halfThick - headRadius;
    const by2 = by1 - tailLen;
    tails.push(
      `<path d="M ${fmt(lx - 2)} ${fmt(by1)} Q ${fmt(lx - 3.5)} ${fmt(by1 - tailLen * 0.5)} ${fmt(lx - 1.5)} ${fmt(by2)}" fill="none" stroke="${P.tailStroke}" stroke-width="1.15" />`,
      `<path d="M ${fmt(lx + 2)} ${fmt(by1)} Q ${fmt(lx + 3.5)} ${fmt(by1 - tailLen * 0.5)} ${fmt(lx + 1.5)} ${fmt(by2)}" fill="none" stroke="${P.tailStroke}" stroke-width="1.15" />`
    );
    heads.push(
      `<circle cx="${fmt(lx)}" cy="${fmt(halfThick)}" r="${fmt(headRadius)}" fill="${P.headFill}" stroke="${P.headStroke}" stroke-width="1" />`
    );
  }

  const proteinsMarkup = gaps.map((g) => proteinSvg(g.protein, g.cx, halfThick, P)).join('\n');

  const svg = `
<g id="${id}" class="organelle lipid-bilayer" transform="translate(${fmt(x)}, ${fmt(y)}) rotate(${fmt(angle)})">
  <rect x="${fmt(-halfLen)}" y="${fmt(-halfThick)}" width="${fmt(length)}" height="${fmt(thickness)}"
        rx="4" fill="${P.coreFill}" />
  <g class="bilayer-tails">${tails.join('')}</g>
  <g class="bilayer-heads">${heads.join('')}</g>
  <g class="bilayer-proteins">${proteinsMarkup}</g>
</g>`.trim();

  const rad = (angle * Math.PI) / 180;
  const toWorld = (lx, ly) => ({
    x: fmt(x + lx * Math.cos(rad) - ly * Math.sin(rad)),
    y: fmt(y + lx * Math.sin(rad) + ly * Math.cos(rad)),
  });

  const anchors = {
    outerLeaflet: toWorld(-halfLen * 0.6, -halfThick - headRadius),
    innerLeaflet: toWorld(-halfLen * 0.6, halfThick + headRadius),
    hydrophobicCore: toWorld(halfLen * 0.5, 0),
    proteins: gaps.map((g, idx) => ({
      id: g.protein.id || `${id}-p${idx + 1}`,
      type: g.protein.type,
      ...toWorld(g.cx, 0),
    })),
  };

  return { svg, anchors };
}