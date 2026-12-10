/**
 * kit/icons/index.mjs
 * The icon registry. Each icon has an id, title, group, search tags and a basis:
 *   structure  outline traced from a Protein Data Bank entry (kit/protein-shapes.mjs)
 *   formula    skeletal formula whose molecular formula is tested
 *   schematic  simplified drawing that shows arrangement or function, not real shape
 */
import { pens, standalone } from './core.mjs';
import { MITO_ICONS } from './mitochondria.mjs';
import { TRANSPORT_ICONS } from './membrane-proteins.mjs';
import { MOLECULE_ICONS } from './molecules.mjs';
import { KIDNEY_ICONS, ALPORT_ICONS } from './kidney.mjs';
import { METABOLIC_ICONS } from './metabolic.mjs';
import { LAB_ICONS } from './lab.mjs';
import { CLINICAL_ICONS } from './clinical.mjs';

export const ICON_GROUPS = [
  ['mitochondria', 'Mitochondria', MITO_ICONS], ['molecules', 'Ions and molecules', MOLECULE_ICONS], ['kidney', 'Kidney', KIDNEY_ICONS], ['proteostasis', 'Alport and protein folding', ALPORT_ICONS],
  ['metabolic', 'Muscle, organs and diet', METABOLIC_ICONS], ['lab', 'Lab methods and data', LAB_ICONS], ['clinical', 'Human studies and hydration', CLINICAL_ICONS],
];
const schematic = new Set(TRANSPORT_ICONS.map((i) => i.id).concat('ucp1', 'mcu', 'pyruvate-carrier', 'nnt', 'cpt1', 'kim-1'));
const seen = new Map();
for (const [group, , list] of ICON_GROUPS) for (const it of list) if (!seen.has(it.id)) seen.set(it.id, { basis: schematic.has(it.id) ? 'schematic' : 'drawing', ...it, group });
export const ICONS = [...seen.values()];

/** Draw one icon for use inside a larger figure. Returns the same { svg, anchors } shape as every other builder. */
export function icon(id, { x = 0, y = 0, size = 120, theme = 'light' } = {}) {
  const it = seen.get(id);
  if (!it) throw new Error(`unknown icon "${id}"`);
  const at = (u, v) => ({ x: x + u * size, y: y + v * size });
  return { svg: `<g class="icon" data-icon="${id}" transform="translate(${x} ${y}) scale(${size / 120})">${it.draw(pens(theme))}</g>`, anchors: { center: at(0.5, 0.5), top: at(0.5, 0), bottom: at(0.5, 1), left: at(0, 0.5), right: at(1, 0.5) } };
}
/** One icon as a complete SVG file. */
export function iconSvg(id, { theme = 'light', size = 480 } = {}) {
  const it = seen.get(id);
  if (!it) throw new Error(`unknown icon "${id}"`);
  return standalone(it.draw(pens(theme)), { title: it.title + (it.basis === 'schematic' ? ' (schematic)' : ''), size, box: [-4, -4, 128, 128] });
}
