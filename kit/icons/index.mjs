/**
 * kit/icons/index.mjs
 * The icon registry. Each icon has an id, title, group, search tags and a basis:
 *   structure  outline traced from a Protein Data Bank entry (kit/protein-shapes.mjs, and kit/pdb-shapes.mjs for added ones)
 *   formula    skeletal formula whose molecular formula is tested
 *   schematic  simplified drawing that shows arrangement or function, not real shape
 */
import { pens, standalone } from './core.mjs';
import { MITO_ICONS } from './mitochondria.mjs';
import { PDB_ICONS } from './pdb.mjs';
import { TRANSPORT_ICONS } from './membrane-proteins.mjs';
import { MOLECULE_ICONS } from './molecules.mjs';
import { KIDNEY_ICONS, ALPORT_ICONS } from './kidney.mjs';
import { METABOLIC_ICONS } from './metabolic.mjs';
import { LAB_ICONS } from './lab.mjs';
import { CLINICAL_ICONS } from './clinical.mjs';
import { fit } from './soft.mjs';
import { SOFT_KIDNEY } from './soft-kidney.mjs';
import { SOFT_PROTEINS } from './soft-proteins.mjs';
import { SOFT_STUDIES } from './soft-studies.mjs';
import { SOFT_ORGANS } from './soft-organs.mjs';
import { SOFT_PEOPLE } from './soft-people.mjs';
import { SOFT_BATCH } from './soft-batch.mjs';
import { SOFT_SKIN } from './soft-skin.mjs';
import { SOFT_DEVICE } from './soft-device.mjs';
import { SOFT_FLUIDS } from './soft-fluids.mjs';
import { SOFT_SCENES } from './soft-scenes.mjs';
import { SOFT_INSTRUMENTS } from './soft-instruments.mjs';
import { HUMANS, HUMAN_TITLES } from './soft-human.mjs';
import { SOFT_ANATOMY } from './soft-anatomy.mjs';
import { SOFT_CELLS } from './soft-cells.mjs';
import { SOFT_SYSTEMS } from './soft-systems.mjs';

const tagsFor = (id) => ['person', 'participant', ...(/woman|girl/.test(id) ? ['female'] : /man|boy/.test(id) ? ['male'] : ['gender-neutral']), ...(/obese/.test(id) ? ['obesity'] : []), ...(/older/.test(id) ? ['elderly', 'aging'] : /teen/.test(id) ? ['adolescent'] : /boy|girl|child/.test(id) ? ['young', 'pediatric'] : ['adult'])];
const PEOPLE_ICONS = Object.keys(HUMANS).map((id) => ({ id, title: HUMAN_TITLES[id], tags: tagsFor(id) }));
const EXTRA_ICONS = [{ id: 'mouse-brown', title: 'Mouse, brown coat', tags: ['animal model'] }, { id: 'rat', title: 'Rat', tags: ['animal model'] }, { id: 'antibody', title: 'Antibody (IgG)', basis: 'schematic', tags: ['immunoglobulin', 'western blot', 'elisa'] }];

const HYDRATION_ICONS = [
  ['skin-dark', 'Skin cross-section, dark skin', ['melanin', 'epidermis', 'skin tone']], ['skin-hydrated', 'Skin, well hydrated', ['tissue water', 'dermis']], ['skin-dehydrated', 'Skin, dehydrated', ['tissue water', 'dermis', 'hypohydration']],
  ['melanin-low', 'Epidermis with little melanin', ['melanocyte', 'skin tone']], ['melanin-high', 'Epidermis with more melanin', ['melanocyte', 'skin tone']], ['capillaries', 'Skin capillary loops', ['microcirculation', 'papillary dermis']], ['light-wavelengths', 'Light of different colours reaching different depths in skin', ['optical', 'led', 'penetration']],
  ['wearable-outer', 'Wearable sensor band, outer side', ['device', 'screenless', 'band']], ['wearable-exploded', 'Wearable sensor, parts pulled apart', ['device', 'circuit board', 'battery']], ['phone-app', 'Phone app', ['device', 'data']], ['wearable-sync', 'Wearable sending data to a phone', ['device', 'wireless']], ['wearable-body-sites', 'Sensor sites on the body', ['device', 'wrist', 'arm', 'thigh']],
  ['fluid-shift-dehydration', 'Water leaving cells during dehydration', ['osmosis', 'fluid shift', 'interstitial']], ['fluid-shift-rehydration', 'Water returning to cells after drinking', ['osmosis', 'fluid shift', 'interstitial']], ['cell-hydrated', 'Cell, normal volume', ['cell volume']], ['cell-shrunken', 'Cell losing water', ['hypertonic', 'cell volume']], ['cell-swollen', 'Cell taking up water', ['hypotonic', 'cell volume']],
  ['plasma-volume-normal', 'Normal plasma volume', ['blood', 'hematocrit']], ['plasma-volume-low', 'Low plasma volume', ['blood', 'hematocrit', 'dehydration']], ['vasopressin-axis', 'Vasopressin from the pituitary acting on the kidney', ['copeptin', 'adh', 'thirst']],
  ['drinking', 'Drinking water', ['hydration', 'rehydration']], ['weigh-in', 'Person on a scale', ['body mass', 'weight']], ['iv-infusion-lying', 'IV infusion while lying down', ['infusion', 'saline', 'wearable']], ['sleeping', 'Sleeping with a wearable', ['overnight', 'wearable']], ['sauna-wearable', 'Infrared sauna, head and arms out, wearable on the wrist', ['heat', 'sweat', 'wearable', 'infrared', 'ir sauna']],
].map(([id, title, tags]) => ({ id, title, tags, basis: 'schematic' }));

// Organs, cells and body systems drawn in the soft style. An entry shows up once its module draws it.
const listed = (drawn, rows) => rows.filter(([id]) => id in drawn).map(([id, title, tags]) => ({ id, title, tags, basis: 'drawing' }));
const ANATOMY_ICONS = listed(SOFT_ANATOMY, [
  ['stomach', 'Stomach', ['organ', 'digestion', 'gastric']], ['intestines', 'Small and large intestine', ['organ', 'gut', 'colon', 'digestion']],
  ['bladder', 'Urinary bladder', ['organ', 'urine', 'renal']], ['spleen', 'Spleen', ['organ', 'immune', 'blood']],
  ['thyroid', 'Thyroid gland', ['organ', 'endocrine', 'larynx']], ['adrenal-gland', 'Adrenal gland on the kidney', ['organ', 'endocrine', 'cortisol', 'aldosterone']],
  ['bone', 'Long bone, cut open', ['organ', 'skeleton', 'marrow', 'cortical', 'trabecular']], ['skeleton', 'Human skeleton', ['skeleton', 'bone', 'anatomy']],
  ['lymph-node', 'Lymph node', ['organ', 'immune', 'lymphatic']], ['hypothalamus-pituitary', 'Hypothalamus and pituitary gland', ['organ', 'brain', 'endocrine', 'vasopressin']],
]);
const CELL_ICONS = listed(SOFT_CELLS, [
  ['neutrophil', 'Neutrophil', ['cell', 'immune', 'white blood cell', 'granulocyte']], ['macrophage', 'Macrophage', ['cell', 'immune', 'phagocyte']],
  ['t-cell', 'T cell', ['cell', 'immune', 'lymphocyte']], ['b-cell', 'B cell', ['cell', 'immune', 'lymphocyte', 'antibody']],
  ['platelets', 'Platelets, resting and activated', ['cell', 'blood', 'clotting', 'thrombocyte']], ['neuron', 'Neuron', ['cell', 'nerve', 'axon', 'dendrite']],
  ['hepatocyte', 'Hepatocyte', ['cell', 'liver']], ['sweat-gland-cells', 'Sweat gland secretory cells', ['cell', 'sweat', 'eccrine', 'secretion']],
]);
const SYSTEM_ICONS = listed(SOFT_SYSTEMS, [
  ['thermoregulation', 'Thermoregulation: brain, skin blood flow and sweating', ['heat', 'temperature', 'hypothalamus', 'sweat', 'vasodilation']],
  ['sweat-gland', 'Eccrine sweat gland in skin', ['sweat', 'skin', 'eccrine', 'gland']], ['circulation', 'Whole-body circulation', ['heart', 'blood', 'artery', 'vein', 'cardiovascular']],
  ['water-balance', 'Body water balance: intake, compartments and losses', ['hydration', 'fluid', 'plasma', 'interstitial', 'intracellular']],
  ['renal-water-handling', 'How the body handles water through the kidney', ['kidney', 'vasopressin', 'urine', 'thirst', 'hydration']],
]);

export const ICON_GROUPS = [
  ['people', 'People', PEOPLE_ICONS],
  ['mitochondria', 'Mitochondria', MITO_ICONS], ['molecules', 'Ions and molecules', MOLECULE_ICONS], ['kidney', 'Kidney', KIDNEY_ICONS], ['proteostasis', 'Alport and protein folding', ALPORT_ICONS],
  ['metabolic', 'Muscle, organs and diet', METABOLIC_ICONS], ['organs', 'Organs', ANATOMY_ICONS], ['cells', 'Cells', CELL_ICONS], ['systems', 'Body systems', SYSTEM_ICONS], ['lab', 'Lab methods and data', [...LAB_ICONS, ...EXTRA_ICONS]], ['clinical', 'Human studies and hydration', [...CLINICAL_ICONS, ...HYDRATION_ICONS]],
  ...(PDB_ICONS.length ? [['pdb', 'Proteins from the Protein Data Bank', PDB_ICONS]] : []),
];
const schematic = new Set(TRANSPORT_ICONS.map((i) => i.id).concat('ucp1', 'mcu', 'pyruvate-carrier', 'nnt', 'cpt1', 'kim-1'));
const seen = new Map();
for (const [group, , list] of ICON_GROUPS) for (const it of list) if (!seen.has(it.id)) seen.set(it.id, { basis: schematic.has(it.id) ? 'schematic' : 'drawing', ...it, group });
// Softly shaded drawings take the place of the flat ones with the same id.
// Internal tier: exact drawings kept in /private, which git ignores. They replace the generic drawings only when
// ICON_TIER=internal, so an ordinary build never contains them.
export const ICON_TIER = globalThis.process?.env?.ICON_TIER === 'internal' ? 'internal' : 'public';
const PRIVATE = ICON_TIER === 'internal' ? await import('../../private/icons/index.mjs').catch(() => { throw new Error('ICON_TIER=internal needs private/icons/index.mjs, which is not in this copy. Unset ICON_TIER to build the public icons.'); }) : { PRIVATE_ICONS: {}, PRIVATE_META: {}, PRIVATE_NEW: [] };
// Internal-only icons join the group of the icon they are like.
for (const { like, ...e } of PRIVATE.PRIVATE_NEW ?? []) seen.set(e.id, { basis: 'drawing', group: seen.get(like).group, ...e });
for (const [id, build] of Object.entries({ ...SOFT_KIDNEY, ...SOFT_PROTEINS, ...SOFT_STUDIES, ...SOFT_ORGANS, ...SOFT_PEOPLE, ...SOFT_BATCH, ...SOFT_SKIN, ...SOFT_DEVICE, ...SOFT_FLUIDS, ...SOFT_SCENES, ...SOFT_INSTRUMENTS, ...HUMANS, ...SOFT_ANATOMY, ...SOFT_CELLS, ...SOFT_SYSTEMS, ...PRIVATE.PRIVATE_ICONS })) {
  const it = seen.get(id); if (!it) throw new Error(`soft icon "${id}" has no entry in the icon lists`);
  const made = {}; it.soft = true;
  it.draw = ({ T, theme }) => (made[theme] ??= fit(build({ line: T.line, halo: T.page })));
}
for (const [id, meta] of Object.entries(PRIVATE.PRIVATE_META)) Object.assign(seen.get(id), meta);
export const ICONS = [...seen.values()];

const render = (it, theme) => { const c = pens(theme); return c.finish(it.draw(c)); };

/** Draw one icon for use inside a larger figure. Returns the same { svg, anchors } shape as every other builder. */
export function icon(id, { x = 0, y = 0, size = 120, theme = 'light' } = {}) {
  const it = seen.get(id);
  if (!it) throw new Error(`unknown icon "${id}"`);
  const at = (u, v) => ({ x: x + u * size, y: y + v * size });
  return { svg: `<g class="icon" data-icon="${id}" transform="translate(${x} ${y}) scale(${size / 120})">${render(it, theme)}</g>`, anchors: { center: at(0.5, 0.5), top: at(0.5, 0), bottom: at(0.5, 1), left: at(0, 0.5), right: at(1, 0.5) } };
}
/** One icon as a complete SVG file. */
export function iconSvg(id, { theme = 'light', size = 480 } = {}) {
  const it = seen.get(id);
  if (!it) throw new Error(`unknown icon "${id}"`);
  return standalone(render(it, theme), { title: it.title + (it.basis === 'schematic' ? ' (schematic)' : ''), size, box: [-4, -4, 128, 128] });
}
