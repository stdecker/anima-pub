#!/usr/bin/env node
// scripts/fetch-icon.mjs
// Multi-source icon fetcher (Bioicons + Reactome) ranked by name match and the style learned in scripts/pick-icons.mjs.
//
// Usage:
//   node scripts/fetch-icon.mjs <query> --list                 # Top 12, numbered, with a visual preview page (--no-open: don't open it)
//   node scripts/fetch-icon.mjs <query> --pick <N> --as <category/name>   # Download number N from that list and learn from the choice
//   node scripts/fetch-icon.mjs <query> --as <category/name>   # Download & compile the best match
//   node scripts/fetch-icon.mjs --id <icon-id> --as <category/name>   # Download exactly this one
//   node scripts/fetch-icon.mjs --like <concept> <icon-id>     # Lock a favorite for one concept
//   node scripts/fetch-icon.mjs --dislike <icon-id>            # Never offer this one icon again (its author is not affected)
//   node scripts/fetch-icon.mjs --taste                        # What has been learned so far

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT, readJson, writeJson, bioicons, reactome, search, fetchSvg, importIcon } from './icon-lib/sources.mjs';
import { styleOf } from './icon-lib/svg.mjs';
import { loadPrefs, savePrefs, fit, rank, record, explain, addRound } from './icon-lib/taste.mjs';

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1] ?? null; };
const prefs = loadPrefs();
const LAST_LIST = path.join(ROOT, 'assets', '.icon-last-list.json');
const PREVIEW = path.join(ROOT, 'exports', 'icon-preview.html');
const die = (m) => { console.error(m); process.exit(1); };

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
  let c = (await bioicons()).find((i) => i.id === args[1]);
  if (!c && /^reactome:R-ICO-\d+$/.test(args[1])) c = (await reactome(args[1].slice(9))).find((i) => i.id === args[1]);
  if (!c) die(`No icon with id ${args[1]}`);
  await importIcon(c, as);
  console.log(`Imported ${c.id} -> assets/icons/${as}.svg (${c.author}, ${c.license})`);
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
    await importIcon(chosen, as);
    addRound(prefs, { concept: query.toLowerCase(), shown: last.shown.filter((c) => c.relevance >= Math.min(3, chosen.relevance)), picked: chosen.id }); // a liver fluke losing to a liver says nothing about style
    savePrefs(prefs);
    console.log(`Imported ${chosen.id} -> assets/icons/${as}.svg (${chosen.author}, ${chosen.license})\nLearned from this choice among ${last.shown.length}.`);
    process.exit(0);
  }
  let found = (await search(query, { refresh: args.includes('--refresh') })).sort((a, b) => b.relevance - a.relevance);
  if (!found.length) { console.log(`No icon in Bioicons or Reactome has "${query}" in its name.`); process.exit(0); }
  const weights = fit(prefs.rounds, prefs.blocks);
  {
    // style can only be judged by looking at the file, so read the closest name matches (nothing is saved)
    found = found.slice(0, 24);
    await Promise.all(found.map(async (c) => { try { c.style = styleOf(await fetchSvg(c)); } catch { c.style = null; } }));
  }
  const ranked = rank(found, { query, prefs, weights });
  if (as && !args.includes('--list')) {
    if (!ranked.length) die('Every match is blocked.');
    if (ranked[0].relevance < 2) die(`Nothing is clearly named "${query}". Closest: ${ranked.slice(0, 5).map((c) => c.id).join(', ')}\nPick one with --id <icon-id> --as ${as}`);
    await importIcon(ranked[0], as);
    console.log(`Imported ${ranked[0].id} -> assets/icons/${as}.svg (${ranked[0].author}, ${ranked[0].license})`);
  } else {
    console.log(`Top matches for "${query}"${prefs.rounds.length ? ` (style learned from ${prefs.rounds.length} rounds)` : ' (by name only; no picks to learn from yet)'}:`);
    const top = ranked.slice(0, 12);
    top.forEach((c, i) => console.log(`  ${String(i + 1).padStart(2)}. [${c.score.toFixed(1)}] ${c.id}`));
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
