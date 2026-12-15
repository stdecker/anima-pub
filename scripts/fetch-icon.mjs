#!/usr/bin/env node
// scripts/fetch-icon.mjs
// Multi-source icon fetcher ranked by name match and the style learned in scripts/pick-icons.mjs.
// Searched live: Bioicons and Health Icons (their published index files, cached a week), Reactome and Servier Medical Art.
// Other names count too ("PMN" finds neutrophil), from a built-in list and EBI's ontologies (scripts/icon-lib/synonyms.mjs).
// NIH BioArt has no search or download API: download the file from its page, then import it with --file and --url.
//
// Usage:
//   node scripts/fetch-icon.mjs <query> --list                 # Top 12, numbered, with a visual preview page (--no-open: don't open it)
//   node scripts/fetch-icon.mjs <query> --pick <N> --as <category/name>   # Download number N from that list and learn from the choice
//   node scripts/fetch-icon.mjs <query> --as <category/name>   # Download & compile the best match
//   node scripts/fetch-icon.mjs --id <icon-id> --as <category/name>   # Download exactly this one
//   node scripts/fetch-icon.mjs --like <concept> <icon-id>     # Lock a favorite for one concept
//   node scripts/fetch-icon.mjs --dislike <icon-id>            # Never offer this one icon again (its author is not affected)
//   node scripts/fetch-icon.mjs --taste                        # What has been learned so far
//   node scripts/fetch-icon.mjs --file <downloaded.svg> --url <its page> --as <category/name>
//        A NIH BioArt page (https://bioart.niaid.nih.gov/bioart/NNN) fills in title, creator and licence. For any other
//        page add --license <cc-0|cc-by-4.0|public-domain|...> --author "Name" [--title "Text"].
//
// Your search words go to reactome.org, smart.servier.com and ebi.ac.uk (OLS); the Bioicons and Health Icons lists are
// downloaded whole and searched on this computer. CC BY icons need a credit: see assets/icon-credits.json.

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT, readJson, writeJson, bioicons, reactome, healthicons, servierFromId, prepare, search, fetchSvg, importIcon, importFile } from './icon-lib/sources.mjs';
import { styleOf } from './icon-lib/svg.mjs';
import { loadPrefs, savePrefs, fit, rank, record, explain, addRound } from './icon-lib/taste.mjs';

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1] ?? null; };
const prefs = loadPrefs();
const LAST_LIST = path.join(ROOT, 'assets', '.icon-last-list.json');
const PREVIEW = path.join(ROOT, 'exports', 'icon-preview.html');
const die = (m) => { console.error(m); process.exit(1); };
const done = (c, as) => console.log(`Imported ${c.id} -> assets/icons/${as}.svg (${c.author}, ${c.license})${/^cc-by/.test(c.license) ? `\nCredit required: ${c.credit ?? `${c.name} by ${c.author} (${c.source}), ${c.license.toUpperCase().replace(/^CC-BY-/, 'CC BY ')}`}` : ''}${c.raster ? '\nThis is a PNG inside an SVG, so it will not stay sharp when enlarged.' : ''}`);

if (args[0] === '--like') {
  if (!args[1] || !args[2]) die('Usage: --like <concept> <icon-id>');
  prefs.favorites[args[1].toLowerCase()] = args[2];
  prefs.rejected = prefs.rejected.filter((r) => r !== args[2]);
  savePrefs(prefs);
  console.log(`Saved favorite for "${args[1]}": ${args[2]}`);
} else if (args[0] === '--dislike') {
  if (!args[1]) die('Usage: --dislike <icon-id>');
  if (!prefs.rejected.includes(args[1])) prefs.rejected.push(args[1]);
  for (const k in prefs.favorites) if (prefs.favorites[k] === args[1]) delete prefs.favorites[k];
  savePrefs(prefs);
  console.log(`Blocked "${args[1]}".`);
} else if (args[0] === '--taste') {
  const r = record(prefs.rounds);
  console.log(`${r.rounds} rounds. The model's guess was right ${r.right} of ${r.guessed} times (random guessing: about ${r.chance.toFixed(1)}).`);
  const why = explain(fit(prefs.rounds, prefs.blocks), prefs.rounds);
  console.log(why.length ? `You lean toward: ${why.map((w) => w.text).join('; ')}.` : 'No clear style yet (it is described once the guesses clearly beat chance). Run: node scripts/pick-icons.mjs');
} else if (args[0] === '--id') {
  const as = opt('--as'); if (!args[1] || !as) die('Usage: --id <icon-id> --as <category/name>');
  let c = (await bioicons()).find((i) => i.id === args[1]) ?? (await healthicons()).find((i) => i.id === args[1]);
  if (!c && /^reactome:R-ICO-\d+$/.test(args[1])) c = (await reactome(args[1].slice(9))).find((i) => i.id === args[1]);
  if (!c && args[1].startsWith('servier:')) c = servierFromId(args[1]);
  if (!c) die(`No icon with id ${args[1]}`);
  await importIcon(c, as);
  done(c, as);
} else if (args[0] === '--file') {
  const as = opt('--as'); if (!args[1] || !as) die('Usage: --file <downloaded.svg> --url <its page> --as <category/name> [--license id --author "Name" --title "Text"]');
  const page = opt('--url'); const c = { license: opt('--license'), author: opt('--author'), title: opt('--title') };
  if (!page && !(c.license && c.author)) die('Say where the file comes from: --url <its page>, and for pages other than NIH BioArt also --license and --author.');
  await importFile(path.resolve(args[1]), as, { page, ...c });
  const k = readJson(path.join(ROOT, 'assets', 'icon-credits.json'), {})[as];
  console.log(`Imported ${args[1]} -> assets/icons/${as}.svg (${k.title}; ${k.author}, ${k.license})${k.credit ? `\nCredit line: ${k.credit}` : ''}`);
} else {
  const query = args[0];
  if (!query || query.startsWith('--')) die('Usage: node scripts/fetch-icon.mjs <query> [--as <category/name> | --list]');
  const as = opt('--as');
  if (args.includes('--pick')) {
    // numbers always refer to the list that was last shown for this search
    const last = readJson(LAST_LIST, {});
    if (last.query !== query.toLowerCase()) die(`Run this first, so the numbers match what you saw: node scripts/fetch-icon.mjs "${query}" --list`);
    const n = Number(opt('--pick')); const chosen = last.shown[n - 1];
    if (!Number.isInteger(n) || !chosen) die(`Choose a number from 1 to ${last.shown.length}.`);
    if (!as) die('Say where to keep it, for example: --as organs/kidney');
    await importIcon(chosen, as); done(chosen, as);
    addRound(prefs, { concept: query.toLowerCase(), shown: last.shown.filter((c) => c.relevance >= Math.min(3, chosen.relevance)), picked: chosen.id }); // a liver fluke losing to a liver says nothing about style
    savePrefs(prefs);
    console.log(`Learned from this choice among ${last.shown.length}.`);
    process.exit(0);
  }
  let found = (await search(query, { refresh: args.includes('--refresh'), servier: true, ontology: true })).sort((a, b) => b.relevance - a.relevance);
  if (!found.length) { console.log(`No icon in Bioicons, Health Icons, Reactome or Servier has "${query}" (or another name for it) in its name.`); process.exit(0); }
  const weights = fit(prefs.rounds, prefs.blocks);
  {
    // style can only be judged by looking at the file, so read the closest name matches (nothing is saved)
    found = found.slice(0, 24);
    await Promise.all(found.map(async (c) => { try { c.style = c.raster ? null : styleOf(await fetchSvg(c)); } catch { c.style = null; } }));
  }
  let ranked = rank(found, { query, prefs, weights });
  // Servier pages are read only for what will be shown: the image file and the licence the page states
  const shown = new Set(ranked.slice(0, 12).filter((c) => c.raster).slice(0, 6).map((c) => c.id));
  for (const c of ranked) if (shown.has(c.id)) await prepare(c).catch(() => { c.failed = true; });
  ranked = ranked.filter((c) => !c.raster || (shown.has(c.id) && !c.failed));
  ranked.sort((x, y) => (y.score - (y.raster ? 0.75 : 0)) - (x.score - (x.raster ? 0.75 : 0))); // at the same fit, vector before PNG
  if (as && !args.includes('--list')) {
    if (!ranked.length) die('Every match is blocked.');
    if (ranked[0].relevance < 2) die(`Nothing is clearly named "${query}". Closest: ${ranked.slice(0, 5).map((c) => c.id).join(', ')}\nPick one with --id <icon-id> --as ${as}`);
    await importIcon(ranked[0], as);
    done(ranked[0], as);
  } else {
    console.log(`Top matches for "${query}"${prefs.rounds.length ? ` (style learned from ${prefs.rounds.length} rounds)` : ' (by name only; no picks to learn from yet)'}:`);
    const top = ranked.slice(0, 12);
    top.forEach((c, i) => console.log(`  ${String(i + 1).padStart(2)}. [${c.score.toFixed(1)}] ${c.id}${c.via ? `  (as "${c.via}")` : ''}${c.raster ? '  (PNG)' : ''}`));
    writeJson(LAST_LIST, { query: query.toLowerCase(), shown: top });
    const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
    fs.mkdirSync(path.dirname(PREVIEW), { recursive: true });
    fs.writeFileSync(PREVIEW, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Pick: ${esc(query)}</title><style>
body{font-family:Arial,sans-serif;margin:24px;background:#f7fafc;color:#1f2428}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:16px}
.card{background:#fff;border:1px solid #cbd5e0;border-radius:8px;padding:12px;text-align:center;position:relative}.num{position:absolute;top:8px;left:10px;font-weight:700;color:#2b6cb0}
img{width:140px;height:140px;object-fit:contain;margin:14px 0 8px}.name{font-size:13px;font-weight:700;overflow-wrap:anywhere}.meta{font-size:12px;color:#4a5568;margin-top:4px}</style></head><body>
<h2>Candidates for "${esc(query)}"</h2><p>Run: <code>node scripts/fetch-icon.mjs "${esc(query)}" --pick N --as category/name</code></p><div class="grid">
${top.map((c, i) => `<div class="card"><div class="num">${i + 1}</div><img src="${esc(c.url)}" alt="${esc(c.name)}"><div class="name">${esc(c.name)}</div><div class="meta">${esc(c.author)} · ${esc(c.license)}</div></div>`).join('\n')}</div></body></html>`, 'utf8');
    console.log('Preview: exports/icon-preview.html');
    if (process.platform === 'win32' && process.stdout.isTTY && !args.includes('--no-open')) spawn('cmd', ['/c', 'start', '""', `"${PREVIEW}"`], { windowsVerbatimArguments: true, detached: true, stdio: 'ignore' }).unref();
  }
}
