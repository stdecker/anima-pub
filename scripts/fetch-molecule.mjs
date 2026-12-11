#!/usr/bin/env node
// scripts/fetch-molecule.mjs
// Add a small molecule from PubChem. Its 2D structure is drawn in the library's skeletal style and joins the icon library,
// so icon('caffeine') works like the built-in molecules.
//
// Usage:
//   node scripts/fetch-molecule.mjs caffeine                  # Look up by name and add it as "caffeine"
//   node scripts/fetch-molecule.mjs 2519 --as caffeine        # Or by PubChem CID
//   node scripts/fetch-molecule.mjs --search "caffe"          # Suggest names
//   node scripts/fetch-molecule.mjs caffeine --svg my-folder  # Also write light and dark SVG files there
//   node scripts/fetch-molecule.mjs --list                    # What has been added
//   node scripts/fetch-molecule.mjs --remove caffeine
//
// Options:
//   --as name          Name in the library (lowercase letters, numbers and hyphens)
//   --title "Text"     Title shown with the icon (default: PubChem's name)
//   --max-atoms 60     Refuse larger molecules, which no longer read as an icon
//
// Each molecule is kept as assets/molecules/<name>.json (CID, names, formula, source and licence note) and drawn from
// kit/pubchem-molecules.mjs, which this script rebuilds. Built-in molecules are never replaced.
// Only the compound name or CID is sent, to pubchem.ncbi.nlm.nih.gov.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { ROOT, readJson } from './icon-lib/sources.mjs';
import { getJson } from './icon-lib/net.mjs';

const args = process.argv.slice(2);
const FLAGS = new Set(['--list', '--help']);
const VALUES = new Set(['--as', '--title', '--search', '--remove', '--svg', '--max-atoms']);
const stop = (m) => { console.error(m); process.exit(1); };
const opt = {}; const free = [];
for (let i = 0; i < args.length; i++) {
  if (FLAGS.has(args[i])) opt[args[i].slice(2)] = true;
  else if (VALUES.has(args[i])) { if (args[i + 1] === undefined) stop(`${args[i]} needs a value.`); opt[args[i].slice(2)] = args[++i]; } else if (args[i].startsWith('--')) stop(`Unknown option ${args[i]}. Run with --help to see them all.`);
  else free.push(args[i]);
}

const DIR = path.join(ROOT, 'assets', 'molecules');
const MODULE = path.join(ROOT, 'kit', 'pubchem-molecules.mjs');
const API = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug';
const LICENCE = 'Structure and 2D layout computed by PubChem (NCBI). NCBI places no restrictions on use or distribution of PubChem data; acknowledge PubChem and cite the CID. https://www.ncbi.nlm.nih.gov/home/about/policies/';
const SYMBOL = ',H,He,Li,Be,B,C,N,O,F,Ne,Na,Mg,Al,Si,P,S,Cl,Ar,K,Ca,Sc,Ti,V,Cr,Mn,Fe,Co,Ni,Cu,Zn,Ga,Ge,As,Se,Br,Kr,Rb,Sr,Y,Zr,Nb,Mo,Tc,Ru,Rh,Pd,Ag,Cd,In,Sn,Sb,Te,I,Xe,Cs,Ba'.split(',');
const slug = (t) => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
/** Two-space JSON with short arrays (atoms, coordinates, bonds) kept on one line each. */
const writeRecord = (file, data) => { fs.writeFileSync(`${file}.tmp`, `${JSON.stringify(data, null, 2).replace(/\[\s+([^\[\]{}]*?)\s+\]/g, (m, inner) => `[${inner.replace(/\s*\n\s*/g, ' ')}]`)}\n`, 'utf8'); fs.renameSync(`${file}.tmp`, file); };
const records = () => (fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort().map((f) => readJson(path.join(DIR, f))) : []);

/** Hill order, with charge written the way the built-in molecules write it (C4H4O4--). */
function hill(count, charge) {
  const keys = Object.keys(count).filter((k) => count[k]);
  const order = count.C ? ['C', 'H', ...keys.filter((k) => k !== 'C' && k !== 'H').sort()] : keys.sort();
  return order.filter((k) => count[k]).map((k) => k + (count[k] > 1 ? count[k] : '')).join('') + (charge < 0 ? '-'.repeat(-charge) : '+'.repeat(charge));
}
/** 'C4H4O4-2' -> { count: { C: 4, H: 4, O: 4 }, charge: -2 } */
function readFormula(f) {
  const count = {}; for (const [, el, n] of f.matchAll(/([A-Z][a-z]?)(\d*)/g)) count[el] = (count[el] ?? 0) + Number(n || 1);
  const q = f.match(/([+-])(\d*)$/); return { count, charge: q ? (q[1] === '-' ? -1 : 1) * Number(q[2] || 1) : 0 };
}
const same = (a, b) => Object.keys({ ...a.count, ...b.count }).every((k) => (a.count[k] ?? 0) === (b.count[k] ?? 0)) && a.charge === b.charge;

function rebuild() {
  const all = records(); const head = fs.readFileSync(MODULE, 'utf8').split('export const')[0];
  const body = all.map((r) => `  ${JSON.stringify(r.name)}: ${JSON.stringify({ title: r.title, formula: r.formula, cid: r.cid, synonyms: r.synonyms, atoms: r.atoms, h: r.h, ...(Object.keys(r.charges).length ? { charges: r.charges } : {}), xy: r.xy, bonds: r.bonds })},\n`).join('');
  fs.writeFileSync(`${MODULE}.tmp`, `${head}export const PUBCHEM_MOLECULES = {\n${body}};\n`); fs.renameSync(`${MODULE}.tmp`, MODULE);
}

/** Heavy atoms, hydrogens per atom, bonds and 2D positions from a PubChem record. */
function structureOf(rec) {
  const c = rec.PC_Compounds?.[0]; if (!c?.coords?.[0]?.conformers?.[0]) throw new Error('PubChem has no 2D structure for this compound.');
  const aid = c.atoms.aid; const el = c.atoms.element.map((z) => SYMBOL[z] ?? null);
  if (el.some((e) => !e)) throw new Error('This compound has an element the drawing does not know.');
  const conf = c.coords[0].conformers[0]; const where = new Map(c.coords[0].aid.map((a, i) => [a, [conf.x[i], conf.y[i]]]));
  const heavy = aid.filter((a, i) => el[i] !== 'H' || !c.bonds?.aid1?.some((x, k) => x === a || c.bonds.aid2[k] === a));
  const index = new Map(heavy.map((a, i) => [a, i])); const elOf = new Map(aid.map((a, i) => [a, el[i]]));
  const h = heavy.map(() => 0); const bonds = []; const notes = [];
  const b = c.bonds ?? { aid1: [], aid2: [], order: [] };
  b.aid1.forEach((a1, k) => {
    const a2 = b.aid2[k]; let o = b.order[k];
    if (elOf.get(a1) === 'H' && index.has(a2)) { h[index.get(a2)]++; return; }
    if (elOf.get(a2) === 'H' && index.has(a1)) { h[index.get(a1)]++; return; }
    if (!(o >= 1 && o <= 3)) { notes.push('a bond PubChem marks as dative, ionic or unknown is drawn as a single line'); o = 1; }
    bonds.push([index.get(a1), index.get(a2), o]);
  });
  const charges = {}; for (const q of c.atoms.charge ?? []) if (index.has(q.aid) && q.value) charges[index.get(q.aid)] = q.value;
  const xy = heavy.map((a) => where.get(a).map((v) => Math.round(v * 1000) / 1000));
  const count = {}; heavy.forEach((a, i) => { count[elOf.get(a)] = (count[elOf.get(a)] ?? 0) + 1; }); count.H = (count.H ?? 0) + h.reduce((s, n) => s + n, 0);
  const charge = Object.values(charges).reduce((s, q) => s + q, 0);
  if ((c.stereo ?? []).length || (conf.style?.annotation ?? []).some((t) => t === 5 || t === 6)) notes.push('stereo bonds (wedges and hashes) are not drawn');
  return { atoms: heavy.map((a) => elOf.get(a)), h, charges, xy, bonds, count, charge, notes: [...new Set(notes)] };
}

async function main() {
  if (opt.help || !args.length) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(2).filter((l, i, a) => a.slice(0, i + 1).every((q) => q.startsWith('//'))).map((l) => l.slice(3)).join('\n')); return; }
  if (opt.list) { const all = records(); console.log(all.length ? all.map((r) => `  ${r.name.padEnd(24)} CID ${String(r.cid).padEnd(10)} ${r.formula.padEnd(14)} ${r.title}`).join('\n') : 'No molecules added yet.'); return; }
  if (opt.remove) {
    const file = path.join(DIR, `${opt.remove}.json`); if (!fs.existsSync(file)) stop(`There is no added molecule called "${opt.remove}". Run with --list to see them.`);
    fs.rmSync(file); rebuild(); console.log(`Removed ${opt.remove}.`); return;
  }
  if (opt.search) {
    const r = await getJson(`https://pubchem.ncbi.nlm.nih.gov/rest/autocomplete/compound/${encodeURIComponent(opt.search)}/json?limit=10`);
    const names = r?.dictionary_terms?.compound ?? []; console.log(names.length ? names.map((n) => `  ${n}`).join('\n') : `PubChem suggests nothing for "${opt.search}".`); return;
  }
  const query = free.join(' ').trim(); if (!query) stop('Give a compound name or PubChem CID, such as: node scripts/fetch-molecule.mjs caffeine');
  const maxAtoms = Number(opt['max-atoms'] ?? 60); if (!Number.isInteger(maxAtoms) || maxAtoms < 1) stop('--max-atoms must be a whole number.');

  // 1. Find the compound
  let cid = /^(?:cid:?)?\d+$/i.test(query) ? Number(query.replace(/\D/g, '')) : null; let others = [];
  if (!cid) {
    const r = await getJson(`${API}/compound/name/${encodeURIComponent(query)}/cids/JSON`); const cids = r?.IdentifierList?.CID ?? [];
    if (!cids.length) stop(`PubChem has no compound named "${query}". Try: --search "${query.slice(0, 5)}"`);
    [cid, ...others] = cids;
  }
  const props = (await getJson(`${API}/compound/cid/${cid}/property/Title,IUPACName,MolecularFormula,Charge,HeavyAtomCount/JSON`))?.PropertyTable?.Properties?.[0];
  if (!props) stop(`PubChem has no compound with CID ${cid}.`);
  if (props.HeavyAtomCount > maxAtoms) stop(`${props.Title} has ${props.HeavyAtomCount} atoms besides hydrogen, too many to read as an icon (limit ${maxAtoms}; change it with --max-atoms).`);

  // 2. Choose a name that cannot replace anything
  const name = opt.as ?? slug(/^\d+$/.test(query) ? props.Title ?? `cid-${cid}` : query);
  if (!/^[a-z0-9][a-z0-9-]{0,48}$/.test(name)) stop('Names use lowercase letters, numbers and hyphens, such as --as caffeine.');
  const { BUILT_IN_MOLECULES } = await import('../kit/icons/molecules.mjs');
  if (BUILT_IN_MOLECULES.has(name)) stop(`"${name}" is a built-in molecule and is kept as it is. To add PubChem's version as well, choose another name, such as --as ${name}-pubchem.`);
  const { ICONS } = await import('../kit/icons/index.mjs'); const own = path.join(DIR, `${name}.json`);
  if (ICONS.some((i) => i.id === name) && !fs.existsSync(own)) stop(`"${name}" is already an icon. Choose another name, such as --as ${name}-molecule.`);
  if (fs.existsSync(own) && readJson(own).cid !== cid) stop(`"${name}" already holds CID ${readJson(own).cid}. Choose another name, or run --remove ${name} first.`);

  // 3. Fetch the 2D structure and check it against PubChem's own formula
  const s = structureOf(await getJson(`${API}/compound/cid/${cid}/record/JSON?record_type=2d`));
  const theirs = readFormula(props.MolecularFormula); const ours = { count: s.count, charge: s.charge };
  if (!same(ours, theirs)) stop(`The structure PubChem returned (${hill(s.count, s.charge)}) does not match its formula ${props.MolecularFormula}, so it was not added.`);
  const syn = (await getJson(`${API}/compound/cid/${cid}/synonyms/JSON`).catch(() => null))?.InformationList?.Information?.[0]?.Synonym ?? [];
  const synonyms = [...new Set(syn.filter((t) => t.length <= 30 && /^[A-Za-z][A-Za-z ,'()-]*$/.test(t) && t !== t.toUpperCase()).map((t) => t.toLowerCase()))].filter((t) => t !== (props.Title ?? '').toLowerCase()).slice(0, 4);
  const record = {
    name, title: opt.title ?? props.Title ?? query, cid, iupacName: props.IUPACName ?? null, synonyms, formula: hill(s.count, s.charge), pubchemFormula: props.MolecularFormula,
    source: 'PubChem', url: `https://pubchem.ncbi.nlm.nih.gov/compound/${cid}`, data: `${API}/compound/cid/${cid}/record/JSON?record_type=2d`, licence: LICENCE,
    retrieved: new Date().toLocaleDateString('en-CA'), notes: s.notes, atoms: s.atoms, h: s.h, charges: s.charges, xy: s.xy, bonds: s.bonds,
  };
  fs.mkdirSync(DIR, { recursive: true }); writeRecord(own, record); rebuild();

  // 4. Check it in a fresh process (this one loaded the old list), and write SVGs if asked
  const out = opt.svg ? path.resolve(opt.svg) : null;
  const code = `import { formulaOf, MOLECULES } from ${JSON.stringify(pathToFileURL(path.join(ROOT, 'kit', 'icons', 'molecules.mjs')).href)}; import { iconSvg } from ${JSON.stringify(pathToFileURL(path.join(ROOT, 'kit', 'icons', 'index.mjs')).href)};
const key = ${JSON.stringify(name)}; if (formulaOf(key) !== MOLECULES[key].formula) { console.error('formula check failed: ' + formulaOf(key)); process.exit(1); }
const svg = iconSvg(key, { theme: 'light' }); if (/NaN|undefined/.test(svg)) { console.error('bad value in the drawing'); process.exit(1); }
${out ? `const fs = await import('node:fs'); fs.mkdirSync(${JSON.stringify(out)}, { recursive: true }); for (const t of ['light', 'dark']) fs.writeFileSync(${JSON.stringify(out)} + '/' + key + '-' + t + '.svg', iconSvg(key, { theme: t }));` : ''}`;
  try { execFileSync(process.execPath, ['--input-type=module', '-e', code], { stdio: ['ignore', 'inherit', 'inherit'] }); } catch { fs.rmSync(own); rebuild(); stop('The drawing check failed, so the molecule was not added.'); }
  console.log(`Added "${name}": ${record.title} (CID ${cid}, ${record.formula})${others.length ? `\n  PubChem also matched CID ${others.slice(0, 5).join(', ')}; give a CID to choose another.` : ''}
  Data:   assets/molecules/${name}.json
  Use:    icon('${name}') or iconSvg('${name}') from kit/icons/index.mjs${out ? `\n  SVG:    ${path.join(out, `${name}-light.svg`)} and -dark.svg` : ''}
  Cite:   PubChem CID ${cid}, ${record.url}${s.notes.length ? `\n  Note:   ${s.notes.join('; ')}.` : ''}`);
}
main().catch((e) => stop(e.message));
