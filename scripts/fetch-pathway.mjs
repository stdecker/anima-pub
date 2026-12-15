#!/usr/bin/env node
// scripts/fetch-pathway.mjs
// Find a WikiPathways pathway and keep its diagram as a reference to trace from: SVG to look at, GPML for the exact nodes
// and links. Files go to tracing/pathways/<WP ID>/, which git ignores. Redraw in the library's style; don't paste the SVG.
//
// Usage:
//   node scripts/fetch-pathway.mjs glycolysis                        # Search names, descriptions and node names
//   node scripts/fetch-pathway.mjs glycolysis --species "Homo sapiens"
//   node scripts/fetch-pathway.mjs WP534                             # Download one: SVG, GPML and a note with its licence
//   node scripts/fetch-pathway.mjs --list                            # What has been downloaded
//
// The search runs on this computer over WikiPathways' published list (www.wikipathways.org/json/findPathwaysByText.json,
// about 2 MB, saved for a week in assets/.wikipathways-index.json). Downloading sends only the WP ID.
// WikiPathways content is CC0; the licence each pathway page states is checked and saved with the files.

import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readJson, writeJson } from './icon-lib/sources.mjs';
import { getJson, getText } from './icon-lib/net.mjs';

const args = process.argv.slice(2);
const stop = (m) => { console.error(m); process.exit(1); };
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1] ?? stop(`${name} needs a value.`); };
const SITE = 'https://www.wikipathways.org';
const INDEX = path.join(ROOT, 'assets', '.wikipathways-index.json');
const OUT = path.join(ROOT, 'tracing', 'pathways');
const WEEK = 7 * 24 * 60 * 60 * 1000;

async function index(refresh = false) {
  const fresh = fs.existsSync(INDEX) && Date.now() - fs.statSync(INDEX).mtimeMs < WEEK;
  if (fresh && !refresh) return readJson(INDEX);
  try {
    const list = (await getJson(`${SITE}/json/findPathwaysByText.json`, { timeout: 120000 }))?.pathwayInfo;
    if (!Array.isArray(list)) throw new Error('unexpected answer');
    const slim = list.map((p) => ({ id: p.id, name: p.name, species: p.species, revision: p.revision, description: (p.description ?? '').slice(0, 300), nodes: p.datanodes ?? '' }));
    writeJson(INDEX, slim); return slim;
  } catch (e) {
    if (fs.existsSync(INDEX)) { console.warn(`Using the saved WikiPathways list (${e.message}).`); return readJson(INDEX); }
    throw e;
  }
}

const words = (t) => t.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
/** Name matches first, then descriptions, then node names (genes, metabolites). */
function score(q, p) {
  const w = words(q); if (!w.length) return 0; const name = words(p.name); const has = (list) => w.every((t) => list.some((x) => x === t || x.startsWith(t)));
  if (p.name.toLowerCase() === q.toLowerCase()) return 10;
  if (has(name)) return 6 - Math.min(3, (name.length - w.length) * 0.3);
  if (has(words(p.description))) return 2;
  if (has(words(p.nodes))) return 1;
  return 0;
}

async function download(id) {
  const meta = (await index()).find((p) => p.id === id);
  const page = await getText(`${SITE}/pathways/${id}.html`); if (!page) stop(`WikiPathways has no pathway ${id}.`);
  const ld = (() => { try { const m = page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/); const j = JSON.parse(m[1]); return Array.isArray(j) ? j[0] : j; } catch { return {}; } })();
  const licence = ld.license ?? null;
  const dir = path.join(OUT, id); fs.mkdirSync(dir, { recursive: true });
  const files = {};
  for (const ext of ['svg', 'gpml']) {
    const url = `${SITE}/wikipathways-assets/pathways/${id}/${id}.${ext}`; const text = await getText(url, { timeout: 120000 });
    if (!text) { console.warn(`  no ${ext.toUpperCase()} file for ${id}`); continue; }
    fs.writeFileSync(path.join(dir, `${id}.${ext}`), text, 'utf8'); files[ext] = url;
  }
  if (!files.svg && !files.gpml) { fs.rmSync(dir, { recursive: true, force: true }); stop(`Could not download ${id}.`); }
  const gpml = files.gpml ? fs.readFileSync(path.join(dir, `${id}.gpml`), 'utf8') : '';
  const title = ld.name ?? meta?.name ?? gpml.match(/<Pathway[^>]*\sName="([^"]+)"/)?.[1] ?? id;
  const note = {
    id, title, species: meta?.species ?? gpml.match(/Organism="([^"]+)"/)?.[1] ?? null, revision: meta?.revision ?? null, version: gpml.match(/Version="([^"]+)"/)?.[1] ?? null,
    licence: licence ?? 'not stated on the page; WikiPathways publishes its content under CC0', licenceChecked: Boolean(licence), url: `${SITE}/pathways/${id}.html`, files,
    cite: `WikiPathways ${id}: ${title}. ${SITE}/pathways/${id}.html. Agrawal et al. 2024, Nucleic Acids Res, https://doi.org/10.1093/nar/gkad960`,
    use: 'Reference for tracing. Redraw the parts you need in the figure style and cite the pathway; check facts against the primary literature.',
    downloaded: new Date().toLocaleDateString('en-CA'),
  };
  writeJson(path.join(dir, `${id}.json`), note);
  console.log(`${id}: ${title}${note.species ? ` (${note.species})` : ''}
  Saved:   tracing/pathways/${id}/${Object.keys(files).map((e) => `${id}.${e}`).join(', ')} and ${id}.json
  Licence: ${licence ?? 'not stated on the page (WikiPathways content is CC0)'}${licence && licence !== 'CC0' ? '  <- not CC0: check before reuse' : ''}
  Cite:    ${note.cite}`);
}

async function main() {
  if (!args.length || args.includes('--help')) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(2).filter((l, i, a) => a.slice(0, i + 1).every((q) => q.startsWith('//'))).map((l) => l.slice(3)).join('\n')); return; }
  if (args.includes('--list')) {
    const ids = fs.existsSync(OUT) ? fs.readdirSync(OUT).filter((d) => fs.existsSync(path.join(OUT, d, `${d}.json`))) : [];
    console.log(ids.length ? ids.map((d) => { const n = readJson(path.join(OUT, d, `${d}.json`)); return `  ${d.padEnd(8)} ${n.title}${n.species ? ` (${n.species})` : ''}, ${n.licence}`; }).join('\n') : 'No pathways downloaded yet.'); return;
  }
  const free = args.filter((a, i) => !a.startsWith('--') && !['--species'].includes(args[i - 1]));
  const id = free[0]?.match(/^(?:https?:\/\/(?:www\.)?wikipathways\.org\/(?:pathways|instance)\/)?(WP\d+)(?:\.html)?\/?$/i)?.[1]?.toUpperCase();
  if (id && free.length === 1) return download(id);
  const q = free.join(' ').trim(); if (!q) stop('Give search words or a WP ID, such as: node scripts/fetch-pathway.mjs glycolysis');
  const species = opt('--species')?.toLowerCase();
  const hits = (await index(args.includes('--refresh'))).filter((p) => !species || p.species?.toLowerCase() === species).map((p) => ({ p, s: score(q, p) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s || (a.p.species === 'Homo sapiens' ? -1 : 0) - (b.p.species === 'Homo sapiens' ? -1 : 0) || a.p.id.localeCompare(b.p.id, 'en', { numeric: true }));
  if (!hits.length) { console.log(`No pathway matches "${q}"${species ? ` in ${opt('--species')}` : ''}.`); return; }
  console.log(`${hits.length} pathways match "${q}"${species ? ` in ${opt('--species')}` : ''} (showing up to 15):`);
  for (const { p, s } of hits.slice(0, 15)) console.log(`  ${p.id.padEnd(8)} ${p.name}  (${p.species})${s < 3 ? s >= 2 ? '  [in description]' : '  [has a matching node]' : ''}`);
  console.log(`\nNext: node scripts/fetch-pathway.mjs ${hits[0].p.id}`);
}
main().catch((e) => stop(e.message));
