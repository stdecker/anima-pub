/**
 * scripts/icon-lib/sources.mjs
 * Where icons come from (Bioicons, Reactome), how a search is matched, and where files and credits are kept.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const at = (...p) => path.join(ROOT, ...p);
const INDEX_URL = 'https://bioicons.com/icons/icons.json';
const INDEX_CACHE = at('assets', '.bioicons-index.json');
export const ICONS_DIR = at('assets', 'icons');
export const CREDITS_PATH = at('assets', 'icon-credits.json');
const WEEK = 7 * 24 * 60 * 60 * 1000;

export const readJson = (file, fallback) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback);
export const writeJson = (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(`${file}.tmp`, `${JSON.stringify(data, null, 2)}\n`, 'utf8'); fs.renameSync(`${file}.tmp`, file); };

let index;
export async function bioicons(refresh = false) {
  if (index && !refresh) return index;
  let list;
  if (!refresh && fs.existsSync(INDEX_CACHE) && Date.now() - fs.statSync(INDEX_CACHE).mtimeMs < WEEK) list = readJson(INDEX_CACHE);
  else {
    try {
      const res = await fetch(INDEX_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      list = await res.json();
      fs.writeFileSync(INDEX_CACHE, JSON.stringify(list), 'utf8');
    } catch (e) {
      if (!fs.existsSync(INDEX_CACHE)) throw new Error(`could not load the Bioicons index (${e.message})`);
      console.warn(`Using the saved Bioicons index (${e.message}).`);
      list = readJson(INDEX_CACHE);
    }
  }
  index = list.map((it) => { const rel = `${it.license}/${it.category}/${it.author}/${it.name}.svg`; return { id: `bioicons:${rel}`, source: 'Bioicons', name: it.name, author: it.author, category: it.category, license: it.license, url: `https://bioicons.com/icons/${rel.replace(/ /g, '_').split('/').map(encodeURIComponent).join('/')}` }; });
  return index;
}
export async function reactome(query) {
  try {
    const res = await fetch(`https://reactome.org/ContentService/search/query?query=${encodeURIComponent(query)}&types=Icon&cluster=true`, { headers: { Accept: 'application/json' } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results ?? []).flatMap((g) => g.entries ?? []).filter((e) => /^R-ICO-/.test(e.stId ?? '')).map((e) => ({ id: `reactome:${e.stId}`, source: 'Reactome', name: (e.name ?? e.stId).replace(/<[^>]+>/g, ''), author: 'Reactome', category: e.iconCategories?.[0] ?? 'Pathway', license: 'cc-by-4.0', url: `https://reactome.org/icon/${encodeURIComponent(e.stId)}.svg` }));
  } catch { return []; }
}

const words = (s) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
/** 4 same name, 3 same name plus a variant number or view, 2 all words present, 1 all words appear inside words, 0 not in the name. */
export function relevance(query, name) {
  const q = words(query); const n = words(name);
  if (!q.length) return 0;
  const same = (w, t) => w === t || w === `${t}s` || `${w}s` === t;
  if (q.length === n.length && q.every((t, i) => same(n[i], t))) return 4;
  if (q.every((t) => n.some((w) => same(w, t)))) return n.filter((w) => !q.some((t) => same(w, t))).every((w) => /^(\d+|[23]d|front|back|normal|healthy|full|small|medium|large|closeup)$/.test(w)) ? 3 : 2;
  return q.every((t) => name.toLowerCase().includes(t)) ? 1 : 0;
}
export async function search(query, { refresh = false, online = true } = {}) {
  const [a, b] = await Promise.all([bioicons(refresh), online ? reactome(query) : []]);
  const seen = new Set();
  return [...a, ...b].map((c) => ({ ...c, relevance: relevance(query, c.name) })).filter((c) => c.relevance > 0 && !seen.has(c.id) && seen.add(c.id));
}

const memory = new Map();
export async function fetchSvg(c) {
  if (memory.has(c.id)) return memory.get(c.id);
  const res = await fetch(c.url);
  if (!res.ok) throw new Error(`${c.id}: HTTP ${res.status}`);
  const text = await res.text();
  if (!/<svg[\s>]/i.test(text)) throw new Error(`${c.id}: not an SVG`);
  memory.set(c.id, text);
  return text;
}
export const build = () => execFileSync(process.execPath, [at('scripts', 'build-icons.mjs')], { stdio: 'inherit' });

/** Save an icon under assets/icons/<as>.svg with its author and license. */
export async function importIcon(c, as, { rebuild = true, frame = null } = {}) {
  if (!/^[a-z0-9][a-z0-9-]*(\/[a-z0-9][a-z0-9-]*)+$/.test(as)) throw new Error(`use a name like organs/kidney, not "${as}"`);
  const svg = await fetchSvg(c);
  const dest = path.join(ICONS_DIR, `${as}.svg`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, svg, 'utf8');
  const credits = readJson(CREDITS_PATH, {});
  credits[as] = { title: c.name, author: c.author, license: c.license, source: c.source, url: c.url, id: c.id, added: new Date().toLocaleDateString('en-CA'), ...(frame ? { frame } : {}) };
  writeJson(CREDITS_PATH, Object.fromEntries(Object.entries(credits).sort(([x], [y]) => (x < y ? -1 : 1))));
  if (rebuild) build();
  return dest;
}
