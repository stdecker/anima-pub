#!/usr/bin/env node
/**
 * scripts/pick-icons.mjs
 * A run-through for choosing icons. Opens a page on this computer that shows several versions of one thing at a time;
 * each choice is saved to assets/icon-prefs.json and refits the style model that ranks scripts/fetch-icon.mjs.
 * Candidates are read from Bioicons and Reactome to show them. Files are only saved by "Add to kit" at the end.
 *   node scripts/pick-icons.mjs [--port 4178] [--no-open]
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT, bioicons, search, fetchSvg, importIcon, build } from './icon-lib/sources.mjs';
import { cleanSvg, styleOf } from './icon-lib/svg.mjs';
import { loadPrefs, savePrefs, addRound, addBlock, fit, record, explain } from './icon-lib/taste.mjs';
import { CONCEPTS } from './icon-lib/concepts.mjs';
import { ICONS, iconSvg } from '../kit/icons/index.mjs';

const args = process.argv.slice(2);
const port = args.includes('--port') ? Number(args[args.indexOf('--port') + 1]) : 4178;
const PAGE = path.join(ROOT, 'scripts', 'icon-lib', 'picker.html');
const MAX = 9;
const drawn = new Set(ICONS.map((i) => i.id));
const COLOUR = /[-_ ]?(light|dark|bright|faint)?(blue|red|green|yellow|orange|purple|pink|gr[ae]y|brown|white|cyan|translucent|black)+(bright|light|dark)?/g;
const family = (c) => `${c.author}:${c.name.toLowerCase().replace(COLOUR, '').replace(/[-_ ]*\d+$/, '')}`;
const hash = (s) => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);

const rounds = new Map();
async function load(c) {
  const raw = c.source === 'Anima' ? iconSvg(c.name, { size: 120 }) : await fetchSvg(c);
  const clean = cleanSvg(raw);
  if (!clean) throw new Error('unreadable');
  return { ...c, style: styleOf(raw), art: { viewBox: clean.viewBox, inner: clean.inner } };
}
/** Up to nine candidates: the closest names, spread over authors and colour variants, always including the drawn version. */
function round(i) {
  if (rounds.has(i)) return rounds.get(i);
  const job = (async () => {
    const [as, , queries, skip, own] = CONCEPTS[i];
    const prefs = loadPrefs();
    const found = new Map();
    for (const list of await Promise.all(queries.map((q) => search(q)))) {
      for (const c of list) {
        if (c.relevance >= 2 && !skip?.test(c.name.toLowerCase()) && !prefs.rejected.includes(c.id) && (found.get(c.id)?.relevance ?? 0) < c.relevance) found.set(c.id, c);
      }
    }
    const past = prefs.rounds.find((r) => r.concept === as);
    const chosen = []; const perFamily = {}; const perAuthor = {};
    const take = (c) => { chosen.push(c); perFamily[family(c)] = (perFamily[family(c)] ?? 0) + 1; perAuthor[c.author] = (perAuthor[c.author] ?? 0) + 1; };
    const mine = own && drawn.has(own) && !prefs.rejected.includes(`anima:${own}`) ? { id: `anima:${own}`, source: 'Anima', name: own, author: 'Anima', license: 'own work', relevance: 4 } : null;
    const room = MAX - (mine ? 1 : 0);
    const pool = [...found.values()].sort((a, b) => (b.id === past?.picked) - (a.id === past?.picked) || b.relevance - a.relevance || hash(a.id) - hash(b.id));
    for (const [fam, aut] of [[1, 3], [2, 5], [9, 9]]) {
      for (const c of pool) if (chosen.length < room && !chosen.includes(c) && (perFamily[family(c)] ?? 0) < fam && (perAuthor[c.author] ?? 0) < aut) take(c);
    }
    if (mine) chosen.push(mine);
    const ready = (await Promise.allSettled(chosen.map(load))).filter((r) => r.status === 'fulfilled').map((r) => r.value);
    return ready.sort((a, b) => hash(as + a.id) - hash(as + b.id));
  })();
  rounds.set(i, job);
  job.catch(() => rounds.delete(i));
  return job;
}

function state() {
  const prefs = loadPrefs();
  const by = new Map(prefs.rounds.map((r) => [r.concept, r]));
  const withDrawn = prefs.rounds.filter((r) => r.shown.some((c) => c.source === 'Anima'));
  return {
    concepts: CONCEPTS.map(([as, label]) => ({ as, label, done: by.has(as), picked: by.get(as)?.picked ?? null })),
    record: record(prefs.rounds), explain: explain(fit(prefs.rounds, prefs.blocks), prefs.rounds),
    drawnKept: withDrawn.filter((r) => r.picked?.startsWith('anima:')).length,
    drawnPassed: withDrawn.filter((r) => !r.picked?.startsWith('anima:')).length,
  };
}

const api = {
  'GET /api/state': () => state(),
  'GET /api/round': async (q) => {
    const i = Number(q.get('i'));
    if (!CONCEPTS[i]) throw new Error('no such topic');
    const prefs = loadPrefs();
    const cands = (await round(i)).filter((c) => !prefs.rejected.includes(c.id));
    if (CONCEPTS[i + 1]) round(i + 1).catch(() => {});
    const past = prefs.rounds.find((r) => r.concept === CONCEPTS[i][0]);
    return { i, label: CONCEPTS[i][1], answered: Boolean(past), picked: past?.picked ?? null, cands: cands.map((c) => ({ id: c.id, art: c.art })) };
  },
  'POST /api/pick': async (q, b) => {
    const i = Number(b.i);
    if (!CONCEPTS[i]) throw new Error('no such topic');
    const all = await round(i);
    const prefs = loadPrefs();
    const shown = all.filter((c) => !prefs.rejected.includes(c.id));
    if (b.picked !== null && !shown.some((c) => c.id === b.picked)) throw new Error('that icon was not on the page');
    addRound(prefs, { concept: CONCEPTS[i][0], shown, picked: b.picked });
    const last = prefs.rounds[prefs.rounds.length - 1];
    if (b.picked && Array.isArray(b.frame) && b.frame.length === 4 && b.frame.every(Number.isFinite)) last.frame = b.frame;
    savePrefs(prefs);
    return { ...state(), hit: last.guess && b.picked ? last.guess === b.picked : null };
  },
  'POST /api/block': async (q, b) => {
    if (typeof b.id !== 'string' || !/^(bioicons|reactome|anima):/.test(b.id)) throw new Error('bad id');
    if (!CONCEPTS[Number(b.i)]) throw new Error('no such topic');
    const all = await round(Number(b.i)); const prefs = loadPrefs();
    addBlock(prefs, { concept: CONCEPTS[Number(b.i)][0], id: b.id, shown: all.filter((c) => !prefs.rejected.includes(c.id)) });
    savePrefs(prefs);
    return state();
  },
  'POST /api/import': async () => {
    const prefs = loadPrefs(); const index = await bioicons(); const saved = []; const failed = [];
    for (const r of prefs.rounds) {
      if (!r.picked || r.picked.startsWith('anima:') || !CONCEPTS.some(([as]) => as === r.concept)) continue;
      const c = index.find((x) => x.id === r.picked) ?? r.shown.find((x) => x.id === r.picked && x.source === 'Reactome');
      try { await importIcon(c, r.concept, { rebuild: false, frame: r.frame ?? null }); saved.push(r.concept); } catch (e) { failed.push(`${r.concept}: ${e.message}`); }
    }
    build();
    return { saved, failed };
  },
};

const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src data:; connect-src 'self'";
const server = http.createServer(async (req, res) => {
  const send = (code, type, body) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': CSP }); res.end(body); };
  try {
    // only this computer, and only this page, may talk to the server
    const host = req.headers.host ?? '';
    if (!/^(localhost|127\.0\.0\.1):\d+$/.test(host) || (req.headers.origin && req.headers.origin !== `http://${host}`)) { send(403, 'text/plain', 'forbidden'); return; }
    const url = new URL(req.url, `http://${host}`);
    if (url.pathname === '/') { send(200, 'text/html; charset=utf-8', fs.readFileSync(PAGE)); return; }
    if (url.pathname === '/picker.js') { send(200, 'text/javascript; charset=utf-8', fs.readFileSync(PAGE.replace('.html', '.js'))); return; }
    const fn = api[`${req.method} ${url.pathname}`];
    if (!fn) { send(404, 'text/plain', 'not found'); return; }
    let body = '';
    if (req.method === 'POST') {
      if (!/^application\/json/.test(req.headers['content-type'] ?? '')) { send(415, 'text/plain', 'json only'); return; }
      for await (const chunk of req) { body += chunk; if (body.length > 10000) { send(413, 'text/plain', 'too large'); return; } }
    }
    send(200, 'application/json', JSON.stringify(await fn(url.searchParams, body ? JSON.parse(body) : {})));
  } catch (e) { send(400, 'application/json', JSON.stringify({ error: e.message })); }
});
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. The picker may already be open at http://localhost:${port}, or use --port.` : e.message); process.exit(1); });
server.listen(port, '127.0.0.1', () => {
  const url = `http://localhost:${port}`;
  console.log(`Icon picker: ${url}\nPress Ctrl+C to stop. Choices are saved as you go.`);
  if (process.platform === 'win32' && process.stdout.isTTY && !args.includes('--no-open')) spawn('cmd', ['/c', 'start', '""', url], { windowsVerbatimArguments: true, detached: true, stdio: 'ignore' }).unref();
});
