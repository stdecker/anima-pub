/**
 * kit/icons/soft-physiology.mjs
 * Softly shaded organs, organelles, and human physiology icons (cardiovascular, respiratory, neuro, digestive,
 * endocrine, bioenergetics). Plain paths, clipPaths and gradients only (PowerPoint/Illustrator safe).
 */
import { tube, tree, smooth, spline, studio, lighter, darker, mix, art, form } from './soft.mjs';

const rad = (d) => (d * Math.PI) / 180;
const f1 = (v) => Number(v.toFixed(1));
const poly = (pts) => `M${pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}`;

/** 1. Anatomical heart: ventricles, atria, aortic arch with 3 branches, vena cava, pulmonary trunk, coronary vessels. */
export function heart() {
  const s = studio('hrt');
  // Great vessels behind the heart body: superior & inferior vena cava (blue), aortic arch + 3 branches (red), pulmonary trunk (blue-violet).
  const svc = tube([[84, 18, 25], [84, 52, 26], [86, 86, 28]], 26, '#4d78b5', { edge: 1.2, shade: 0.30, shine: 0.50 });
  const ivc = tube([[86, 170, 22], [86, 198, 22]], 22, '#4d78b5', { edge: 1.2, shade: 0.30, shine: 0.45, cap: false });
  const archBranches = tree([
    [[118, 42, 11], [112, 22, 10], [108, 10, 9.5]],
    [[136, 36, 10], [134, 18, 9], [133, 8, 8.5]],
    [[154, 42, 10], [156, 22, 9], [158, 11, 8.5]],
  ], '#d14c48', { layers: 6, edge: 0.9, cap: false }).all;
  const aorta = tube([[118, 92, 28], [116, 62, 28], [128, 40, 27], [150, 42, 25], [160, 66, 23], [158, 104, 22]], 26, '#d14c48', { edge: 1.2, shade: 0.30, shine: 0.52 });
  const svcMouth = `<ellipse cx="84" cy="18" rx="12.5" ry="4.5" fill="#2c4976" stroke="#85a8d8" stroke-width="1.4"/>`;

  // Main muscular heart silhouette (tilted gracefully toward the left apex at bottom-right of image, anatomical left).
  const bodyPts = [[116, 76], [148, 70], [176, 84], [190, 112], [190, 146], [176, 182], [154, 212], [134, 226], [114, 216], [84, 194], [62, 166], [52, 134], [54, 102], [72, 80], [94, 74]];
  const bodyD = smooth(bodyPts);
  const bodyGrad = s.radial([[0, '#ee8e84'], [0.42, '#cf4e49'], [0.82, '#9f3239'], [1, '#842633']], { cx: 0.36, cy: 0.30, r: 0.78 });
  // Subtle right-atrium bulge & left auricle
  const rAtrium = `<path d="M56 106C54 84 74 72 94 78C104 82 106 104 98 120C84 128 60 124 56 106Z" fill="${s.dome('#c4494a', { shine: 0.38, shade: 0.28 })}" stroke="${darker('#c4494a', 0.5)}" stroke-width="1.2"/>`;
  const lAuricle = `<path d="M148 76C166 72 184 84 186 102C184 114 166 116 154 106C146 98 144 82 148 76Z" fill="${s.dome('#d85c54', { shine: 0.42, shade: 0.24 })}" stroke="${darker('#cf4e49', 0.5)}" stroke-width="1.2"/>`;

  // Pulmonary trunk emerging anteriorly from right ventricle and splitting left/right.
  const pulm = tree([
    [[112, 122, 24], [122, 92, 23], [138, 74, 22], [168, 72, 19], [198, 76, 17]],
    [[138, 74, 20], [114, 68, 17], [90, 68, 15]],
  ], '#5c7fb8', { layers: 7, edge: 1.1, shade: 0.28, shine: 0.48 }).all;
  const pulmMouth = `<ellipse cx="198" cy="76" rx="4.2" ry="8.5" fill="#344e7a" stroke="#90addb" stroke-width="1.3"/>`;

  // Anterior interventricular coronary artery & great cardiac vein with fine diagonal branches.
  const sulcus = `<path d="M116 116C124 144 134 176 142 214" fill="none" stroke="#6f1c28" stroke-width="4.5" stroke-linecap="round" opacity="0.28"/>`;
  const corArt = tree([
    [[120, 108, 4.6], [128, 138, 4.0], [137, 172, 3.2], [142, 204, 2.2]],
    [[128, 138, 3.0], [150, 146, 2.4], [170, 156, 1.7]],
    [[133, 158, 2.8], [156, 168, 2.1], [172, 178, 1.4]],
    [[124, 126, 2.6], [104, 142, 2.0], [88, 156, 1.4]],
  ], '#e5584a', { layers: 4, edge: 0.55 }).all;
  const corVein = tree([
    [[124, 112, 3.4], [133, 142, 3.0], [142, 176, 2.3], [147, 200, 1.6]],
    [[133, 142, 2.2], [152, 152, 1.6]],
  ], '#4e78b8', { layers: 4, edge: 0.45 }).all;

  const spec = `<ellipse cx="100" cy="128" rx="34" ry="48" transform="rotate(-18 100 128)" fill="${s.radial([[0, '#ffffff', 0.24], [1, '#ffffff', 0]], { cx: 0.5, cy: 0.5, r: 0.5 })}"/>`;
  const fatGroove = `<path d="M98 110C114 118 134 116 154 106" fill="none" stroke="#f0d79a" stroke-width="5.5" stroke-linecap="round" opacity="0.48"/>`;

  return art(240, 240, s,
    `${ivc}${archBranches}${aorta}${svc}${svcMouth}`
    + `<clipPath id="soft-hrt-b"><path d="${bodyD}"/></clipPath>`
    + `<path d="${bodyD}" fill="${bodyGrad}" stroke="${darker('#cf4e49', 0.52)}" stroke-width="1.5"/>`
    + `<g clip-path="url(#soft-hrt-b)">${spec}${sulcus}${fatGroove}</g>`
    + `${rAtrium}${lAuricle}${pulm}${pulmMouth}${corVein}${corArt}`);
}

/** 2. Anatomical lungs: cartilage-ringed trachea, bronchi, 3-lobed right lung, 2-lobed left lung with cardiac notch. */
export function lungs() {
  const s = studio('lng');
  const lungColor = '#e6948c';
  // Anatomical right lung (viewer's left): superior, middle, inferior lobes.
  const rightD = 'M104 66C92 48 70 50 56 72C36 104 20 152 18 192C18 214 28 224 46 218C68 210 92 204 102 194C110 186 110 162 108 132V82C108 74 106 69 104 66Z';
  // Anatomical left lung (viewer's right): superior & inferior lobes with classic medial cardiac notch.
  const leftD = 'M136 66C148 48 170 50 184 72C204 104 220 152 222 192C222 214 212 224 194 218C176 212 158 206 148 198C138 190 146 174 144 156C142 140 132 132 132 114V82C132 74 134 69 136 66Z';

  const rGrad = s.radial([[0, '#f8c9c0'], [0.45, lungColor], [0.88, '#c26564'], [1, '#a64d52']], { cx: 0.35, cy: 0.3, r: 0.82 });
  const lGrad = s.radial([[0, '#f8c9c0'], [0.45, lungColor], [0.88, '#c26564'], [1, '#a64d52']], { cx: 0.42, cy: 0.3, r: 0.82 });

  // Interlobar fissures (oblique + horizontal on right; oblique on left).
  const fissures = `<path d="M26 164C54 152 84 136 108 124M44 120C68 122 90 124 108 124" fill="none" stroke="${darker(lungColor, 0.46)}" stroke-width="1.35" stroke-linecap="round" opacity="0.62"/>`
    + `<path d="M214 166C188 152 158 136 132 120" fill="none" stroke="${darker(lungColor, 0.46)}" stroke-width="1.35" stroke-linecap="round" opacity="0.62"/>`;

  // Subtle translucent intrapulmonary bronchial tree inside both lungs.
  const bronchi = tree([
    [[120, 82, 14], [96, 102, 11], [72, 114, 7.5], [50, 128, 4.5]],
    [[72, 114, 6.5], [54, 152, 4.2], [44, 184, 3]],
    [[86, 106, 6], [68, 86, 3.8]],
    [[120, 82, 14], [144, 102, 11], [168, 114, 7.5], [190, 128, 4.5]],
    [[168, 114, 6.5], [186, 152, 4.2], [196, 184, 3]],
    [[154, 106, 6], [172, 86, 3.8]],
  ], '#ead9cb', { layers: 5, edge: 0.7, shine: 0.4, shade: 0.22 }).all;

  // Trachea with hyaline cartilage rings.
  const tracheaGrad = s.linear([[0, '#d5c6ba'], [0.28, '#fbf6f0'], [0.65, '#e8ddd2'], [1, '#baa9a0']], [0, 0, 1, 0]);
  const trachea = `<path d="M110 14H130V84C130 92 120 96 120 96C120 96 110 92 110 84Z" fill="${tracheaGrad}" stroke="#8e7d78" stroke-width="1.35"/>`
    + `<ellipse cx="120" cy="14" rx="10" ry="3.6" fill="#7c6866" stroke="#8e7d78" stroke-width="1.2"/>`;
  const rings = [26, 36, 46, 56, 66, 76].map((y) =>
    `<path d="M110 ${y}Q120 ${y + 3.8} 130 ${y}" fill="none" stroke="#9d8b85" stroke-width="1.8" stroke-linecap="round"/>`
    + `<path d="M111 ${y - 1.5}Q120 ${y + 2} 129 ${y - 1.5}" fill="none" stroke="#ffffff" stroke-width="1.1" opacity="0.72"/>`).join('');

  const sheen = `<ellipse cx="64" cy="110" rx="22" ry="44" transform="rotate(14 64 110)" fill="${s.radial([[0, '#ffffff', 0.28], [1, '#ffffff', 0]], { cx: 0.5, cy: 0.5, r: 0.5 })}"/>`
    + `<ellipse cx="176" cy="110" rx="22" ry="44" transform="rotate(-14 176 110)" fill="${s.radial([[0, '#ffffff', 0.24], [1, '#ffffff', 0]], { cx: 0.5, cy: 0.5, r: 0.5 })}"/>`;

  return art(240, 236, s,
    `<clipPath id="soft-lng-c"><path d="${rightD}"/><path d="${leftD}"/></clipPath>`
    + `<path d="${rightD}" fill="${rGrad}" stroke="${darker(lungColor, 0.50)}" stroke-width="1.45" stroke-linejoin="round"/>`
    + `<path d="${leftD}" fill="${lGrad}" stroke="${darker(lungColor, 0.50)}" stroke-width="1.45" stroke-linejoin="round"/>`
    + `<g clip-path="url(#soft-lng-c)" opacity="0.52">${bronchi}</g>`
    + `<g clip-path="url(#soft-lng-c)">${fissures}${sheen}</g>`
    + trachea + rings);
}

/** 3. Lateral human brain: sculpted cerebral gyri & sulci, striated cerebellum, and pons/medulla brainstem. */
export function brain() {
  const s = studio('brn');
  // Brainstem (pons + medulla) descending cleanly from base.
  const stemD = 'M118 148C128 152 138 164 140 178C144 196 146 212 142 222L122 222C122 208 118 194 112 182C102 174 96 164 102 152Z';
  const stem = `<path d="${stemD}" fill="${s.linear([[0, '#f3dfd0'], [0.4, '#e3c4ae'], [1, '#bc9783']], [0, 0, 1, 0])}" stroke="${darker('#d6b29a', 0.48)}" stroke-width="1.35" stroke-linejoin="round"/>`;

  // Cerebellum tucked posteriorly beneath occipital lobe with fine horizontal folia.
  const cblD = 'M132 146C146 138 176 138 194 148C204 156 202 174 188 184C172 194 148 192 136 180C128 170 126 154 132 146Z';
  const cblFolia = [152, 160, 168, 176, 183].map((y) => `<path d="M134 ${y}Q166 ${y - 5} 198 ${y + 2}" fill="none" stroke="#8f545c" stroke-width="1.25" opacity="0.52"/>`).join('');
  const cerebellum = `<clipPath id="soft-brn-cb"><path d="${cblD}"/></clipPath><path d="${cblD}" fill="${s.dome('#d68b86', { shine: 0.36, shade: 0.28 })}" stroke="${darker('#d68b86', 0.5)}" stroke-width="1.35"/><g clip-path="url(#soft-brn-cb)">${cblFolia}</g>`;

  // Cerebrum lateral silhouette (frontal lobe left, temporal lobe bottom-mid, occipital lobe right).
  const cerPts = [[22, 114], [18, 88], [32, 60], [58, 38], [94, 24], [136, 22], [176, 32], [208, 56], [224, 90], [222, 122], [206, 146], [176, 152], [148, 154], [122, 162], [90, 160], [64, 146], [40, 138]];
  const cerD = smooth(cerPts);
  const cerGrad = s.radial([[0, '#fae0d6'], [0.46, '#e8aba2'], [0.85, '#c77c79'], [1, '#ab6266']], { cx: 0.36, cy: 0.28, r: 0.80 });

  // Sculpted sulci & gyri folds (Sylvian fissure, central sulcus, frontal/parietal/temporal convolutions) with soft highlight ridges.
  const sulci = [
    'M62 128C86 118 118 110 156 104C174 100 186 94 194 86', // lateral (Sylvian) fissure
    'M120 26C116 48 112 70 104 94C102 100 98 106 94 112', // central sulcus
    'M36 96C50 86 68 92 78 82C88 72 82 54 96 44', // superior/mid frontal
    'M48 64C64 62 72 50 86 44',
    'M38 122C54 114 64 104 78 108',
    'M142 32C136 52 146 66 134 80C124 90 132 100 144 98', // parietal
    'M166 42C162 60 176 70 166 84',
    'M186 64C198 72 208 86 202 104C196 116 180 116 172 124', // occipital
    'M82 144C104 134 128 136 150 126C166 118 178 126 188 136', // temporal gyri
    'M108 152C122 146 138 148 154 142',
  ];
  const folds = sulci.map((d) =>
    `<path d="${d}" transform="translate(-1.3 -1.4)" fill="none" stroke="#fff4ef" stroke-width="2.6" stroke-linecap="round" opacity="0.45"/>`
    + `<path d="${d}" fill="none" stroke="#934c54" stroke-width="2.3" stroke-linecap="round" opacity="0.72"/>`).join('');

  return art(240, 234, s,
    `${stem}${cerebellum}`
    + `<clipPath id="soft-brn-c"><path d="${cerD}"/></clipPath>`
    + `<path d="${cerD}" fill="${cerGrad}" stroke="${darker('#d68b86', 0.52)}" stroke-width="1.5"/>`
    + `<g clip-path="url(#soft-brn-c)">${folds}</g>`);
}

/** 4. Anatomical liver: right and left hepatic lobes, pearly falciform ligament, and emerald gallbladder peeking below. */
export function liver() {
  const s = studio('lvr');
  // Gallbladder peeking cleanly from under the inferior border of the right lobe.
  const gbD = 'M112 142C102 156 96 174 106 186C116 196 134 188 136 172C138 158 130 146 126 136Z';
  const gb = `<path d="${gbD}" fill="${s.dome('#62a86e', { shine: 0.52, shade: 0.28 })}" stroke="${darker('#62a86e', 0.52)}" stroke-width="1.4" stroke-linejoin="round"/>`
    + `<path d="M111 164Q114 152 122 148" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity="0.45"/>`;

  // Two-lobed liver silhouette (broad rounded right lobe on viewer's left, tapered triangular left lobe extending right).
  const liverD = 'M16 104C14 58 58 34 114 40C156 44 198 52 222 68C230 74 228 86 218 92C194 106 168 112 146 130C122 150 96 184 58 186C28 186 18 148 16 104Z';
  const lGrad = s.radial([[0, '#cf8575'], [0.42, '#a75549'], [0.82, '#7d3737'], [1, '#682b30']], { cx: 0.34, cy: 0.28, r: 0.80 });
  // Subtle inferior shading & glossy dome specular on the right lobe.
  const spec = `<path d="M32 98C36 66 68 48 106 48C78 58 54 74 44 106Z" fill="#ffffff" opacity="0.22"/>`
    + `<ellipse cx="164" cy="70" rx="30" ry="10" transform="rotate(10 164 70)" fill="${s.radial([[0, '#ffffff', 0.22], [1, '#ffffff', 0]], { cx: 0.5, cy: 0.5, r: 0.5 })}"/>`;
  // Pearly falciform ligament dividing the right and left lobes.
  const falc = `<path d="M132 42C128 74 132 106 142 132L134 137C123 110 120 76 124 41Z" fill="${s.linear([[0, '#f9f2e8'], [0.5, '#e8d8ca'], [1, '#c4aea5']], [0, 0, 1, 0])}" stroke="#7f4c4a" stroke-width="0.9"/>`;

  return art(240, 212, s,
    `${gb}`
    + `<clipPath id="soft-lvr-c"><path d="${liverD}"/></clipPath>`
    + `<path d="${liverD}" fill="${lGrad}" stroke="${darker('#a75549', 0.52)}" stroke-width="1.5" stroke-linejoin="round"/>`
    + `<g clip-path="url(#soft-lvr-c)">${spec}${falc}</g>`);
}

/** 5. Lobulated pancreas: acinar head, body and tail with branching main pancreatic duct and scattered islets of Langerhans. */
export function pancreas() {
  const s = studio('pnc');
  const base = '#e4be78';
  // Gently scalloped lobulated pancreas outline (plump C-head on left, tapering tail toward upper-right).
  const bodyPts = [[24, 140], [18, 114], [30, 92], [52, 86], [76, 94], [104, 86], [134, 74], [166, 62], [198, 56], [220, 62], [224, 76], [208, 92], [180, 104], [148, 116], [116, 128], [94, 146], [82, 168], [58, 178], [34, 166]];
  const bodyD = smooth(bodyPts);
  const pGrad = s.radial([[0, '#faebc0'], [0.46, base], [0.85, '#c29248'], [1, '#a87938']], { cx: 0.38, cy: 0.30, r: 0.80 });

  // Soft overlapping acinar lobules sculpting the classic pebbly pancreatic surface.
  const lobules = [
    [46, 110, 16], [70, 114, 15], [52, 138, 17], [74, 148, 15], [56, 162, 13],
    [96, 108, 15], [118, 98, 14], [142, 90, 14], [166, 80, 13], [190, 74, 12], [208, 70, 9],
    [104, 120, 12], [130, 108, 12], [156, 98, 11], [182, 88, 10],
  ].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${s.dome(base, { shine: 0.42, shade: 0.22 })}" stroke="${darker(base, 0.36)}" stroke-width="0.9" opacity="0.72"/>`).join('');

  // Main pancreatic duct (Wirsung) + short interlobular side branches.
  const duct = tree([
    [[44, 156, 6.2], [58, 136, 5.8], [86, 118, 5.4], [122, 104, 4.6], [162, 88, 3.6], [204, 72, 2.2]],
    [[86, 118, 3.2], [78, 98, 2.0]],
    [[116, 106, 3.0], [112, 88, 1.8]],
    [[142, 96, 2.6], [148, 112, 1.6]],
    [[168, 86, 2.2], [164, 70, 1.5]],
    [[64, 132, 3.0], [44, 122, 1.8]],
  ], '#f7efe0', { layers: 4, edge: 0.65, shade: 0.18, shine: 0.4 }).all;

  // Scattered purple-plum islets of Langerhans.
  const islets = [[64, 106], [108, 122], [136, 86], [174, 90], [194, 68], [52, 162]].map(([x, y]) => s.ball(x, y, 5.2, 4.8, '#8d79c4', { sw: 0.75, shine: 0.5 })).join('');

  return art(240, 210, s,
    `<clipPath id="soft-pnc-c"><path d="${bodyD}"/></clipPath>`
    + `<path d="${bodyD}" fill="${pGrad}" stroke="${darker(base, 0.48)}" stroke-width="1.45"/>`
    + `<g clip-path="url(#soft-pnc-c)">${lobules}${duct}${islets}</g>`
    + `<path d="${bodyD}" fill="none" stroke="${darker(base, 0.48)}" stroke-width="1.45"/>`);
}

/** 6. Layered blood vessel cutaway with flowing biconcave red blood cells. */
export function bloodVessel() {
  const s = studio('blv');
  const R = 56; const k = 0.44; const x0 = 66; const x1 = 224;
  // Outer tunica adventitia + media cylindrical wall.
  const wallD = `M${x0} ${-R}H${x1}A${f1(R * k)} ${R} 0 0 1 ${x1} ${R}H${x0}A${f1(R * k)} ${R} 0 0 1 ${x0} ${-R}Z`;
  const wallGrad = s.linear([[0, '#eb978c'], [0.22, '#f5b8ad'], [0.55, '#c94c48'], [0.88, '#8f2c36'], [1, '#a94249']], [0, 0, 0, 1]);
  // Cut cross-section rings on left mouth: adventitia (pale rose), smooth muscle media (coral), endothelium (pink), deep lumen.
  const mouth = `<ellipse cx="${x0}" cy="0" rx="${f1(R * k)}" ry="${R}" fill="${s.dome('#f2c7bc', { shine: 0.4, shade: 0.18 })}" stroke="#87353d" stroke-width="1.4"/>`
    + `<ellipse cx="${x0}" cy="0" rx="${f1(R * 0.84 * k)}" ry="${f1(R * 0.84)}" fill="${s.dome('#dc7970', { shine: 0.35, shade: 0.22 })}" stroke="#9b4246" stroke-width="0.9"/>`
    + `<ellipse cx="${x0 + 1}" cy="0" rx="${f1(R * 0.66 * k)}" ry="${f1(R * 0.66)}" fill="${s.radial([[0, '#5a1622'], [0.65, '#8a232d'], [1, '#b83c40']], { cx: 0.42, cy: 0.5, r: 0.62 })}" stroke="#6b1d27" stroke-width="1.0"/>`;

  // Flowing biconcave red blood cells (some inside lumen, some emerging into the foreground, plus cut-window preview).
  const rbc = (x, y, rx, ry, rot) =>
    `<g transform="translate(${x} ${y}) rotate(${rot})">`
    + `<ellipse rx="${rx}" ry="${ry}" fill="${s.radial([[0, '#f07c72'], [0.5, '#cc3c3a'], [1, '#8c222a']], { cx: 0.36, cy: 0.3, r: 0.78 })}" stroke="#751d25" stroke-width="1.0"/>`
    + `<ellipse rx="${f1(rx * 0.52)}" ry="${f1(ry * 0.44)}" fill="#7f1d26" opacity="0.48"/>`
    + `<path d="M${f1(-rx * 0.65)} ${f1(-ry * 0.2)}Q${f1(-rx * 0.2)} ${f1(-ry * 0.72)} ${f1(rx * 0.4)} ${f1(-ry * 0.5)}" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity="0.45"/>`
    + '</g>';
  // Cutaway window on front wall revealing RBCs flowing down the lumen.
  const winD = `M114 -34H206C216 -20 216 20 206 34H114C122 20 122 -20 114 -34Z`;
  const win = `<path d="${winD}" fill="${s.linear([[0, '#6e1b26'], [0.5, '#992831'], [1, '#631722']], [0, 0, 0, 1])}" stroke="#f2c4b9" stroke-width="2.2"/>`;
  const cells = rbc(142, -8, 16, 10.5, -18) + rbc(178, 12, 16.5, 10.5, 14) + rbc(194, -14, 14, 9, -8) + rbc(66, -12, 15, 10.5, 22) + rbc(54, 14, 15.5, 10.5, -14);

  return art(264, 166, s,
    `<g transform="translate(8 86) rotate(-6)">`
    + `<path d="${wallD}" fill="${wallGrad}" stroke="${darker('#c94c48', 0.52)}" stroke-width="1.45"/>`
    + `${win}${mouth}${cells}`
    + '</g>');
}

/** 7. Cluster of glossy white adipocytes with large golden lipid droplets and flattened peripheral nuclei. */
export function adipocyte() {
  const s = studio('adp');
  const cell = (x, y, r, nucAng) => {
    const outer = `<circle cx="${x}" cy="${y}" r="${r}" fill="${s.dome('#f5dca0', { shine: 0.55, shade: 0.20 })}" stroke="#b08b46" stroke-width="1.4"/>`;
    const drop = `<circle cx="${f1(x - r * 0.04)}" cy="${f1(y - r * 0.04)}" r="${f1(r * 0.84)}" fill="${s.radial([[0, '#fff9db'], [0.42, '#f5d46e'], [0.88, '#dfb040'], [1, '#c8942c']], { cx: 0.34, cy: 0.28, r: 0.78 })}" stroke="#c99b3d" stroke-width="0.9"/>`;
    const hi = `<path d="M${f1(x - r * 0.58)} ${f1(y - r * 0.1)}A${f1(r * 0.56)} ${f1(r * 0.56)} 0 0 1 ${f1(x - r * 0.06)} ${f1(y - r * 0.58)}" fill="none" stroke="#ffffff" stroke-width="${f1(r * 0.14)}" stroke-linecap="round" opacity="0.72"/>`;
    const a = rad(nucAng);
    const nx = x + Math.cos(a) * (r * 0.84); const ny = y + Math.sin(a) * (r * 0.84);
    const nuc = s.ball(nx, ny, r * 0.22, r * 0.10, '#6a5aa8', { rot: nucAng + 90, sw: 0.8, shine: 0.45 });
    return outer + drop + hi + nuc;
  };
  return art(240, 240, s,
    cell(174, 86, 46, -24) + cell(114, 168, 52, 68) + cell(184, 174, 34, 34) + cell(78, 80, 58, 150));
}

/** 8. Cutaway mitochondrion: terracotta outer membrane, folded inner cristae, golden matrix, mtDNA rings. */
export function mitochondrion() {
  const s = studio('mtc');
  const outerD = 'M16 98C16 44 62 24 128 24C194 24 240 44 240 98C240 152 194 172 128 172C62 172 16 152 16 98Z';
  const rimD = 'M25 98C25 52 68 34 128 34C188 34 231 52 231 98C231 144 188 162 128 162C68 162 25 144 25 98Z';
  // Deeply meandering inner membrane cristae enclosing the amber matrix.
  const cristaD = 'M36 98C36 62 66 44 96 44C108 44 108 58 108 78C108 92 118 92 118 78C118 58 118 44 134 44C150 44 150 60 150 82C150 96 160 96 160 82C160 60 160 44 176 46C204 48 220 68 220 98C220 128 202 148 176 150C164 150 164 134 164 114C164 100 154 100 154 114C154 134 154 152 138 152C122 152 122 132 122 110C122 96 112 96 112 110C112 132 112 152 94 152C80 152 80 132 80 116C80 102 70 102 70 116C70 132 70 148 56 144C42 138 36 120 36 98Z';

  const oGrad = s.linear([[0, '#eeab80'], [0.24, '#e08956'], [0.68, '#b95936'], [1, '#923d28']], [0, 0, 0, 1]);
  const imsGrad = s.radial([[0, '#fae5be'], [0.7, '#ebca8e'], [1, '#d3a55f']], { cx: 0.42, cy: 0.36, r: 0.72 });
  const matGrad = s.radial([[0, '#fdeab2'], [0.55, '#f2c86a'], [1, '#d49a3c']], { cx: 0.42, cy: 0.38, r: 0.68 });
  const mtdna = [[60, 82], [188, 96]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="none" stroke="#7060ad" stroke-width="2.1" opacity="0.82"/>`).join('');
  const granules = [[86, 70], [142, 118], [196, 118], [176, 72], [58, 118]].map(([x, y]) => s.ball(x, y, 2.8, 2.8, '#c95c48', { sw: 0.4 })).join('');

  return art(256, 196, s,
    `<g transform="rotate(-8 128 98)">`
    + `<path d="${outerD}" fill="${oGrad}" stroke="${darker('#b95936', 0.52)}" stroke-width="1.6"/>`
    + `<path d="M40 50C72 34 140 30 198 44" fill="none" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" opacity="0.34"/>`
    + `<path d="${rimD}" fill="${imsGrad}" stroke="#a6643a" stroke-width="1.15"/>`
    + `<path d="${cristaD}" fill="${matGrad}" stroke="#b86538" stroke-width="3.2" stroke-linejoin="round"/>`
    + `<path d="${cristaD}" fill="none" stroke="#fbe6be" stroke-width="1.0" stroke-linejoin="round" opacity="0.55"/>`
    + `${mtdna}${granules}`
    + '</g>');
}

/** 9. Damaged mitochondrion: swollen rounded pale outer membrane, sparse fragmented cristae, dilated matrix. */
export function mitochondrionDamaged() {
  const s = studio('mtd');
  // Swollen rounder silhouette compared to healthy mitochondrion.
  const outerD = 'M22 104C22 38 66 18 128 18C190 18 234 38 234 104C234 170 190 190 128 190C66 190 22 170 22 104Z';
  const rimD = 'M33 104C33 48 72 30 128 30C184 30 223 48 223 104C223 160 184 178 128 178C72 178 33 160 33 104Z';
  // Sparse, shortened, blunted cristae showing loss of inner membrane surface area.
  const cristaD = 'M46 104C46 62 78 44 128 44C144 44 144 62 150 62C158 62 156 44 176 46C202 50 212 72 212 104C212 138 196 162 162 164C148 164 148 144 140 144C132 144 132 164 110 164C86 164 88 142 78 142C68 142 66 158 56 146C48 136 46 122 46 104Z';

  const oGrad = s.linear([[0, '#d8c1b0'], [0.28, '#c2a28e'], [0.74, '#9a7a6c'], [1, '#7f625a']], [0, 0, 0, 1]);
  const imsGrad = s.radial([[0, '#f4ede2'], [0.75, '#e2d5c4'], [1, '#cab8a4']], { cx: 0.42, cy: 0.36, r: 0.72 });
  const matGrad = s.radial([[0, '#f7f0dc'], [0.6, '#e6d8b4'], [1, '#ccb992']], { cx: 0.44, cy: 0.40, r: 0.68 });
  // Floating fragmented cristae vesicles & subtle ROS sparks.
  const frags = [[92, 92, 16, 8, -18], [164, 98, 14, 7, 24], [122, 118, 12, 6.5, 8]].map(([x, y, rx, ry, rot]) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})" fill="#efe2cc" stroke="#a67c68" stroke-width="2.2" opacity="0.82"/>`).join('');
  // Outer membrane rupture/bleb notch at top-right.
  const breach = `<path d="M188 26L196 34L204 28L208 38" fill="none" stroke="#8c4242" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;

  return art(256, 208, s,
    `<g transform="rotate(-6 128 104)">`
    + `<path d="${outerD}" fill="${oGrad}" stroke="${darker('#9a7a6c', 0.52)}" stroke-width="1.6"/>`
    + `<path d="${rimD}" fill="${imsGrad}" stroke="#9b8174" stroke-width="1.15"/>`
    + `<path d="${cristaD}" fill="${matGrad}" stroke="#a67d68" stroke-width="2.8" stroke-linejoin="round" stroke-dasharray="18 5"/>`
    + `${frags}${breach}`
    + '</g>');
}

/** 10. Cell nucleus cutaway: nuclear envelope with pore complexes, chromatin strands, and prominent nucleolus. */
export function nucleus() {
  const s = studio('nuc');
  const cx = 120; const cy = 120; const R = 98;
  // Main outer spherical nuclear envelope.
  const outer = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${s.radial([[0, '#d2c8ef'], [0.46, '#9586cc'], [0.84, '#6a5aa6'], [1, '#4f4182']], { cx: 0.34, cy: 0.28, r: 0.78 })}" stroke="#483a78" stroke-width="1.6"/>`;
  // Quarter cutaway opening on upper-right exposing pale nucleoplasm, chromatin wisps, and dense spherical nucleolus.
  const cutD = `M${cx} ${cy - R + 6}A${R - 6} ${R - 6} 0 0 1 ${cx + R - 6} ${cy}L${cx + 8} ${cy + 8}Z`;
  const cutBack = `<path d="${cutD}" fill="${s.radial([[0, '#ece8fa'], [0.65, '#cbc2ea'], [1, '#9d90cf']], { cx: 0.62, cy: 0.42, r: 0.66 })}" stroke="#5b4c92" stroke-width="1.5" stroke-linejoin="round"/>`;
  const chromatin = `<path d="M132 52C146 62 138 78 156 80S186 72 194 90M128 76C140 90 128 102 146 106S174 96 186 112M152 44C166 54 162 66 178 68" fill="none" stroke="#6f5fa8" stroke-width="2.2" stroke-linecap="round" opacity="0.62"/>`;
  const nucleolus = s.ball(152, 88, 22, 21, '#584890', { sw: 1.2, shine: 0.48, shade: 0.32 });

  // Ring-like nuclear pore complexes dotting the intact envelope surface.
  const pores = [[72, 64, -28], [46, 108, -72], [58, 158, -118], [102, 188, 168], [156, 182, 134], [190, 146, 106], [92, 114, -40], [116, 150, 152], [68, 128, -80], [94, 80, -18]].map(([x, y, rot]) =>
    `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="7.5" ry="5.5" fill="#b8aee0" stroke="#4f4082" stroke-width="1.0"/><ellipse rx="3.4" ry="2.4" fill="#3f316d"/></g>`).join('');

  return art(240, 240, s, `${outer}${pores}${cutBack}${chromatin}${nucleolus}`);
}

/** 11. Golgi apparatus: stacked curved cis-to-trans cisternae with bulbous tips and budding vesicles. */
export function golgi() {
  const s = studio('glg');
  const c1 = '#e8ad56'; const c2 = '#de9545';
  const stacks = [
    [[54, 48, 15], [90, 62, 11], [126, 65, 11], [162, 58, 11], [192, 44, 15]],
    [[38, 78, 16], [80, 96, 11.5], [124, 100, 11.5], [168, 92, 11.5], [206, 72, 16]],
    [[30, 112, 17], [76, 132, 12], [124, 136, 12], [172, 128, 12], [212, 108, 17]],
    [[42, 150, 17], [84, 166, 11.5], [126, 170, 11.5], [168, 162, 11.5], [202, 146, 17]],
    [[64, 184, 15], [100, 198, 10.5], [136, 198, 10.5], [176, 184, 15]],
  ];
  const body = stacks.map((pts, i) => tube(pts, 12, i % 2 ? c2 : c1, { layers: 7, shine: 0.56, shade: 0.28, edge: 1.15 })).join('');
  // Incoming cis vesicles at top and secretory trans vesicles budding off bottom & sides.
  const vesicles = [
    [94, 28, 7.5, c1], [138, 34, 6.5, c1], [168, 24, 7.0, c1],
    [22, 142, 8.2, c2], [220, 136, 8.5, c2], [44, 196, 9.0, c2], [106, 220, 9.5, c1], [156, 222, 8.5, c2], [198, 200, 8.0, c1],
  ].map(([x, y, r, col]) => s.ball(x, y, r, r * 0.96, col, { sw: 1.0, shine: 0.62, shade: 0.24 })).join('');

  return art(244, 240, s, `${body}${vesicles}`);
}

export const SOFT_PHYSIOLOGY = {
  heart,
  lungs,
  brain,
  liver,
  pancreas,
  'blood-vessel': bloodVessel,
  adipocyte,
  mitochondrion,
  'mitochondrion-damaged': mitochondrionDamaged,
  nucleus,
  golgi,
};
