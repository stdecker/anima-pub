/**
 * scripts/pdb-lib/uniprot.mjs
 * Proteins by UniProt accession or gene name: the entry's names, membrane-crossing regions and known PDB structures from
 * UniProt, and the predicted structure from the AlphaFold Protein Structure Database when no experimental one is wanted.
 * A predicted model is placed in the membrane from UniProt's transmembrane regions, since OPM only covers PDB entries.
 * Downloads are kept in assets/.pdb-cache/, which git ignores. Only the accession, gene and organism are sent.
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../icon-lib/sources.mjs';
import { getJson, getText } from '../icon-lib/net.mjs';

const CACHE = path.join(ROOT, 'assets', '.pdb-cache');
const UNIPROT = 'https://rest.uniprot.org/uniprotkb';
export const ALPHAFOLD_CITATION = 'Jumper et al. 2021, https://doi.org/10.1038/s41586-021-03819-2; AlphaFold DB: Varadi et al. 2024, https://doi.org/10.1093/nar/gkad1011';

/** 'P41181', 'uniprot:P41181' and uniprot.org links all become 'P41181'. */
export function readAccession(text) {
  const m = String(text ?? '').trim().match(/^(?:https?:\/\/(?:www|rest)\.uniprot\.org\/uniprot(?:kb)?\/)?(?:uniprot:)?([OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})(?:\/entry|\.\w+)?\/?$/i);
  return m ? m[1].toUpperCase() : null;
}

const span = (f) => [f.location?.start?.value, f.location?.end?.value];
/** Names, organism, membrane topology and PDB structures of one UniProt entry. */
export async function uniprotEntry(acc) {
  const e = await getJson(`${UNIPROT}/${acc}.json?fields=accession,protein_name,gene_names,organism_name,organism_id,length,ft_transmem,ft_intramem,ft_topo_dom,xref_pdb,reviewed`);
  if (!e?.primaryAccession) return null;
  const features = (e.features ?? []).map((f) => ({ type: f.type, start: span(f)[0], end: span(f)[1], note: f.description ?? '' })).filter((f) => Number.isFinite(f.start) && Number.isFinite(f.end));
  const pdb = (e.uniProtKBCrossReferences ?? []).filter((x) => x.database === 'PDB').map((x) => { const p = Object.fromEntries((x.properties ?? []).map((q) => [q.key, q.value])); return { id: x.id, method: p.Method ?? '', resolution: p.Resolution ?? '', chains: p.Chains ?? '' }; });
  return {
    accession: e.primaryAccession, reviewed: /reviewed/i.test(e.entryType ?? '') && !/unreviewed/i.test(e.entryType ?? ''),
    name: e.proteinDescription?.recommendedName?.fullName?.value ?? e.proteinDescription?.submissionNames?.[0]?.fullName?.value ?? acc,
    gene: e.genes?.[0]?.geneName?.value ?? null, organism: e.organism?.scientificName ?? '', taxon: e.organism?.taxonId ?? null,
    transmembrane: features.filter((f) => f.type === 'Transmembrane'), intramembrane: features.filter((f) => f.type === 'Intramembrane'), topology: features.filter((f) => f.type === 'Topological domain'), pdb,
  };
}

/** Accessions for a gene in an organism (scientific or common name, or NCBI taxon number), reviewed entries first. */
export async function findUniprot(gene, organism) {
  if (!/^[\w.-]{1,30}$/.test(gene)) throw new Error('A gene name has letters, numbers, dots and hyphens only, such as AQP2.');
  const org = organism ? (/^\d+$/.test(organism) ? ` AND organism_id:${organism}` : ` AND organism_name:"${organism.replace(/"/g, '')}"`) : '';
  const ask = async (extra) => (await getJson(`${UNIPROT}/search?query=${encodeURIComponent(`gene_exact:${gene}${org}${extra}`)}&fields=accession,gene_names,organism_name,protein_name,reviewed&size=10&format=json`))?.results ?? [];
  let hits = await ask(' AND reviewed:true'); if (!hits.length) hits = await ask('');
  return hits.map((r) => ({ accession: r.primaryAccession, name: r.proteinDescription?.recommendedName?.fullName?.value ?? r.proteinDescription?.submissionNames?.[0]?.fullName?.value ?? '', gene: r.genes?.[0]?.geneName?.value ?? gene, organism: r.organism?.scientificName ?? '', reviewed: !/unreviewed/i.test(r.entryType ?? '') }));
}

/** The AlphaFold DB entry for an accession: model file, version and mean confidence (pLDDT, 0 to 100). */
export async function alphafold(acc) {
  const list = await getJson(`https://alphafold.ebi.ac.uk/api/prediction/${acc}`);
  const m = (list ?? []).find((x) => x.uniprotAccession === acc && /-F1$/.test(x.entryId ?? x.modelEntityId ?? '')) ?? list?.[0];
  if (!m?.cifUrl) return null;
  return { id: m.entryId ?? m.modelEntityId, cifUrl: m.cifUrl, version: m.latestVersion ?? null, plddt: m.globalMetricValue ?? null, start: m.uniprotStart ?? m.sequenceStart ?? 1, end: m.uniprotEnd ?? m.sequenceEnd ?? null, organism: m.organismScientificName ?? '', created: (m.modelCreatedDate ?? '').slice(0, 10) };
}

/** Heavy atoms of a model, with residue number, atom name and confidence. */
function readModel(text) {
  const atoms = []; let cols = null;
  for (const line of text.split('\n')) {
    if (line.startsWith('_atom_site.')) { (cols ??= []).push(line.slice(11).trim()); continue; }
    if (!cols?.length || !line.startsWith('ATOM')) { if (cols?.ix && line.startsWith('#')) break; continue; }
    cols.ix ??= Object.fromEntries(cols.map((n, i) => [n, i])); const k = cols.ix; const p = line.trim().split(/\s+/);
    if (p.length !== cols.length || /^[HD]$/.test(p[k.type_symbol])) continue;
    atoms.push({ x: Number(p[k.Cartn_x]), y: Number(p[k.Cartn_y]), z: Number(p[k.Cartn_z]), seq: Number(p[k.label_seq_id]), name: p[k.label_atom_id], chain: p[k.auth_asym_id], plddt: Number(p[k.B_iso_or_equiv]) });
  }
  return atoms;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }; const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const OUTSIDE = /extracellular|lumenal|periplasmic|vacuolar|intravesicular|mitochondrial intermembrane|exoplasmic/i;
const INSIDE = /cytoplasmic|mitochondrial matrix|stromal|nuclear/i;

/**
 * Turn a model so its membrane is flat: normal along z, middle at z = 0, outer side up (as OPM files are).
 * The normal is the mean direction of the transmembrane helices, each pointed from the inner to the outer side using
 * UniProt's topology (or, without it, agreeing with the first helix). Returns null when there are no transmembrane regions.
 */
export function placeInMembrane(atoms, entry) {
  const ca = new Map(atoms.filter((a) => a.name === 'CA').map((a) => [a.seq, [a.x, a.y, a.z]]));
  const near = (n, step) => { for (let i = 0; i < 4; i++) if (ca.has(n + i * step)) return ca.get(n + i * step); return null; };
  const segs = entry.transmembrane.map((f) => ({ f, a: near(f.start, 1), b: near(f.end, -1) })).filter((s) => s.a && s.b);
  if (!segs.length) return null;
  const before = (f) => entry.topology.filter((t) => t.end < f.start).sort((x, y) => y.end - x.end)[0]?.note ?? '';
  let known = 0; const dirs = segs.map((s) => { const v = unit(sub(s.b, s.a)); const side = before(s.f); if (INSIDE.test(side)) { known++; return v; } if (OUTSIDE.test(side)) { known++; return v.map((x) => -x); } return null; });
  const ref = dirs.find(Boolean) ?? unit(sub(segs[0].b, segs[0].a));
  const oriented = segs.map((s, i) => dirs[i] ?? (() => { const v = unit(sub(s.b, s.a)); return dot(v, ref) < 0 ? v.map((x) => -x) : v; })());
  const n = unit(oriented.reduce((acc, v) => [acc[0] + v[0], acc[1] + v[1], acc[2] + v[2]], [0, 0, 0]));
  const inTm = (seq) => entry.transmembrane.some((f) => seq >= f.start && seq <= f.end);
  const core = [...ca].filter(([seq]) => inTm(seq)).map(([, p]) => p);
  const c = core.reduce((acc, p) => [acc[0] + p[0] / core.length, acc[1] + p[1] / core.length, acc[2] + p[2] / core.length], [0, 0, 0]);
  // half the hydrophobic thickness: UniProt's helix ends are too rough to measure it, so the typical 15 angstroms is used
  const half = 15;
  const e1 = unit(cross(Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], n)); const e2 = cross(n, e1);
  for (const a of atoms) { const d = sub([a.x, a.y, a.z], c); [a.x, a.y, a.z] = [dot(d, e1), dot(d, e2), dot(d, n)]; }
  return { half, helices: segs.length, topology: known === segs.length ? 'UniProt topology' : known ? 'partly from UniProt topology' : 'helix directions only (no topology: which side is outside is a guess)' };
}

/** Coordinates of the predicted model, in the form fetch-protein.mjs draws, with low-confidence residues left out. */
export async function modelStructure(model, entry, { minPlddt = 50, membrane = true } = {}) {
  const file = path.join(CACHE, path.basename(new URL(model.cifUrl).pathname));
  let text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (!text) { text = await getText(model.cifUrl, { timeout: 180000 }); if (!text) throw new Error(`AlphaFold DB has no model file for ${model.id}.`); fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(`${file}.tmp`, text); fs.renameSync(`${file}.tmp`, file); }
  const all = readModel(text); if (!all.length) throw new Error(`No atoms in ${model.id}.`);
  // pLDDT is per residue; below 50 the model is usually disordered loops drawn as long strands
  const residues = new Map(); for (const a of all) residues.set(a.seq, a.plddt);
  const kept = new Set([...residues].filter(([, v]) => v >= minPlddt).map(([s]) => s));
  // a few confident residues stranded in a disordered tail or loop would float free, so short islands go too
  for (const run of runs([...kept])) if (run.length < 5 && minPlddt > 0) run.forEach((r) => kept.delete(r));
  const atoms = all.filter((a) => kept.has(a.seq));
  const placed = membrane && entry.transmembrane.length ? placeInMembrane(atoms, entry) : null;
  const xyz = []; const chain = []; const entity = [];
  for (const a of atoms) { xyz.push(a.x, a.y, a.z); chain.push(a.chain || 'A'); entity.push(1); }
  const dropped = [...residues.keys()].filter((s) => !kept.has(s));
  return { xyz, chain, entity, ...(placed ? { half: placed.half } : {}), from: 'AlphaFold DB (predicted)', placed, residues: residues.size, dropped: ranges(dropped) };
}
const runs = (list) => { const out = []; for (const n of list.sort((a, b) => a - b)) { const last = out[out.length - 1]; if (last && n === last[last.length - 1] + 1) last.push(n); else out.push([n]); } return out; };
const ranges = (list) => { const out = []; for (const n of list.sort((a, b) => a - b)) { const last = out[out.length - 1]; if (last && n === last[1] + 1) last[1] = n; else out.push([n, n]); } return out.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)); };
