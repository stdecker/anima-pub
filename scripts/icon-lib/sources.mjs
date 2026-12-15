/**
 * scripts/icon-lib/sources.mjs
 * Where icons come from, how a search is matched, and where files and credits are kept.
 *   Bioicons       published index (bioicons.com/icons/icons.json), cached a week; SVG; licence per icon (mostly CC0 or CC BY)
 *   Reactome       live search (ContentService); SVG; CC BY 4.0
 *   Health Icons   published index in their GitHub repo (public/icons/meta-data.json), cached a week; SVG; CC0
 *   Servier        live search (smart.servier.com/wp-json/wp/v2/search); PNG, kept inside an SVG; CC BY 4.0, credit required
 *   NIH BioArt     no public search or download API: import a file you downloaded, with its entry page (importFile)
 * A search also tries other names for the same thing (./synonyms.mjs).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { get, getJson, getText, getBytes } from './net.mjs';
import { expand } from './synonyms.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const at = (...p) => path.join(ROOT, ...p);
const INDEX_URL = 'https://bioicons.com/icons/icons.json';
const INDEX_CACHE = at('assets', '.bioicons-index.json');
export const ICONS_DIR = at('assets', 'icons');
export const CREDITS_PATH = at('assets', 'icon-credits.json');
const WEEK = 7 * 24 * 60 * 60 * 1000;
const HEALTH_URL = 'https://raw.githubusercontent.com/resolvetosavelives/healthicons/main/public/icons/meta-data.json';
const HEALTH_CACHE = at('assets', '.healthicons-index.json');
const HEALTH_RAW = 'https://raw.githubusercontent.com/resolvetosavelives/healthicons/main/public/icons/svg/filled';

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

/** Health Icons (healthicons.org): every icon is CC0. Read from the index file their repository publishes. */
let health;
export async function healthicons({ refresh = false, online = true } = {}) {
  if (health && !refresh) return health;
  let list = null; const fresh = fs.existsSync(HEALTH_CACHE) && Date.now() - fs.statSync(HEALTH_CACHE).mtimeMs < WEEK;
  if (online && (refresh || !fresh)) {
    try { list = await getJson(HEALTH_URL); if (!Array.isArray(list)) throw new Error('unexpected index'); fs.writeFileSync(HEALTH_CACHE, JSON.stringify(list), 'utf8'); } catch (e) { if (fs.existsSync(HEALTH_CACHE)) console.warn(`Using the saved Health Icons index (${e.message}).`); }
  }
  list ??= fs.existsSync(HEALTH_CACHE) ? readJson(HEALTH_CACHE) : [];
  health = list.filter((it) => it.path && it.title).map((it) => ({ id: `healthicons:${it.path}`, source: 'Health Icons', name: it.title, aliases: [it.path.split('/').pop().replace(/[-_]/g, ' ')], tags: (it.tags ?? []).filter((t) => !t.includes(':')), author: 'Health Icons (Resolve to Save Lives)', category: it.category ?? '', license: 'cc-0', url: `${HEALTH_RAW}/${it.path.split('/').map(encodeURIComponent).join('/')}.svg` }));
  return health;
}

const decode = (t) => t.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/<[^>]+>/g, '');
/** Servier Medical Art: live search through the site's public WordPress search endpoint (robots.txt allows it; the HTML search pages are disallowed). */
export async function servier(query) {
  try {
    const hits = await getJson(`https://smart.servier.com/wp-json/wp/v2/search?search=${encodeURIComponent(query)}&per_page=20&_fields=title,url,subtype`, { timeout: 20000 });
    return (hits ?? []).filter((h) => h.subtype === 'smart_image' && /^https:\/\/smart\.servier\.com\/smart_image\/[\w-]+\/?$/.test(h.url)).map((h) => ({ id: `servier:${h.url.split('/').filter(Boolean).pop()}`, source: 'Servier Medical Art', name: decode(h.title), author: 'Servier Medical Art', category: 'Servier', license: 'cc-by-4.0', page: h.url, url: null, raster: true }));
  } catch { return []; }
}
export const servierFromId = (id) => { const slug = id.replace(/^servier:/, ''); return /^[\w-]+$/.test(slug) ? { id, source: 'Servier Medical Art', name: slug.replace(/-/g, ' '), author: 'Servier Medical Art', category: 'Servier', license: 'cc-by-4.0', page: `https://smart.servier.com/smart_image/${slug}/`, url: null, raster: true } : null; };
/** Read a Servier image page: the file behind "Download the image", and the licence the page states. */
export async function prepare(c) {
  if (!c.raster || c.url) return c;
  const html = await getText(c.page); if (!html) throw new Error(`${c.id}: page not found`);
  const file = html.match(/<a href="(https:\/\/smart\.servier\.com\/wp-content\/uploads\/[^"]+\.(?:png|jpe?g|svg))"[^>]*\bdownload\b/i)?.[1] ?? html.match(/property="og:image" content="([^"]+)"/)?.[1];
  if (!file) throw new Error(`${c.id}: no image file on the page`);
  if (!/licensed under CC BY 4\.0/i.test(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '))) throw new Error(`${c.id}: the page no longer says CC BY 4.0, so it was not used. Check ${c.page}`);
  c.name = decode(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? c.name).trim(); c.url = file; c.credit = 'Servier Medical Art (smart.servier.com), licensed under CC BY 4.0';
  return c;
}
/** A PNG or JPEG inside an SVG, so it can sit with the other icons (it will not stay sharp when enlarged). */
export function wrapRaster(data, type) {
  const png = data[0] === 0x89 && data[1] === 0x50; let w = 0; let h = 0;
  if (png) { w = data.readUInt32BE(16); h = data.readUInt32BE(20); } else for (let i = 2; i < data.length - 9;) { if (data[i] !== 0xff) break; const m = data[i + 1]; const len = data.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) { h = data.readUInt16BE(i + 5); w = data.readUInt16BE(i + 7); break; } i += 2 + len; }
  if (!w || !h) throw new Error('could not read the image size');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><image width="${w}" height="${h}" href="data:${png ? 'image/png' : 'image/jpeg'};base64,${data.toString('base64')}"/></svg>`;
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
/**
 * Name matches from every source. Other names for the query (./synonyms.mjs) count when they match a whole word or more.
 * servier: also ask Servier Medical Art (live, PNG only). ontology: ask EBI OLS for synonyms the cache does not have yet.
 * fetch-icon.mjs turns both on; the bulk picker leaves them off, so it never sends a burst of requests.
 */
export async function search(query, { refresh = false, online = true, servier: withServier = false, ontology = false } = {}) {
  const terms = await expand(query, { online: online && ontology }); const others = terms.filter((t) => t !== query.toLowerCase().trim()).slice(0, 12);
  const live = online ? [query, ...(ontology ? others.slice(0, 2) : [])] : []; // live services get the query and at most two other names
  const [a, h, ...rest] = await Promise.all([bioicons(refresh), healthicons({ refresh, online }), ...live.map((t) => reactome(t)), ...(withServier ? live.map((t) => servier(t)) : [])]);
  // a word in an icon's tags (Health Icons has them) counts as "all words present" at most, below a matching name
  const tagged = (t, c) => Math.min(2, Math.max(0, ...(c.tags ?? []).map((n) => relevance(t, n))));
  const score = (c) => {
    let best = Math.max(tagged(query, c), ...[c.name, ...(c.aliases ?? [])].map((n) => relevance(query, n))); let via = null;
    for (const t of others) { const r = Math.max(...[c.name, ...(c.aliases ?? [])].map((n) => relevance(t, n))); if (r >= 2 && r > best) { best = r; via = t; } }
    return { relevance: best, via };
  };
  const seen = new Set();
  return [...a, ...h, ...rest.flat()].map((c) => ({ ...c, ...score(c) })).filter((c) => c.relevance > 0 && !seen.has(c.id) && seen.add(c.id));
}

const memory = new Map();
export async function fetchSvg(c) {
  if (memory.has(c.id)) return memory.get(c.id);
  if (c.raster) {
    await prepare(c); const got = await getBytes(c.url, { maxMb: 20 }); if (!got) throw new Error(`${c.id}: HTTP 404`);
    const text = /svg/.test(got.type) ? got.data.toString('utf8') : wrapRaster(got.data, got.type);
    memory.set(c.id, text); return text;
  }
  const res = await get(c.url);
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
  credits[as] = { title: c.name, author: c.author, license: c.license, source: c.source, url: c.page ?? c.url, id: c.id, added: new Date().toLocaleDateString('en-CA'), ...(c.page ? { file: c.url } : {}), ...(c.credit ? { credit: c.credit } : {}), ...(frame ? { frame } : {}) };
  writeJson(CREDITS_PATH, Object.fromEntries(Object.entries(credits).sort(([x], [y]) => (x < y ? -1 : 1))));
  if (rebuild) build();
  return dest;
}

/**
 * Import an SVG (or PNG/JPEG) file you downloaded yourself, for sources without a download API, such as NIH BioArt.
 * page: the entry's web page. For bioart.niaid.nih.gov the title, creator and licence are read from that page;
 * for any other page, give license and author yourself.
 */
export async function importFile(file, as, { page = null, license = null, author = null, title = null, rebuild = true } = {}) {
  if (!fs.existsSync(file)) throw new Error(`no file at ${file}`);
  const raw = fs.readFileSync(file); const svg = /<svg[\s>]/i.test(raw.subarray(0, 4096).toString('utf8')) ? raw.toString('utf8') : wrapRaster(raw);
  let c = { id: null, source: 'Local file', name: title ?? path.basename(file).replace(/\.\w+$/, ''), author, license, page, url: page };
  if (page && /^https:\/\/bioart\.niaid\.nih\.gov\/bioart\/\d+\/?$/.test(page)) c = { ...c, ...(await bioartEntry(page)), ...(title ? { name: title } : {}) };
  else if (page && !/^https?:\/\//.test(page)) throw new Error('--url must be a web address');
  if (!c.license || !c.author) throw new Error('Say where the file comes from: --license (for example cc-by-4.0 or public-domain) and --author, plus --url for its page. A BioArt page (https://bioart.niaid.nih.gov/bioart/NNN) fills these in.');
  c.id ??= `file:${page ?? path.basename(file)}`;
  memory.set(c.id, svg); const saved = { ...c, page: undefined }; saved.url = page ?? null;
  return importIcon(saved, as, { rebuild });
}
/** Title, creator, licence and credit line of an NIH BioArt entry, read from its page (the site has no public API). */
export async function bioartEntry(page) {
  const html = await getText(page); if (!html) throw new Error(`${page}: not found`);
  const id = page.match(/(\d+)\/?$/)[1];
  // the page is rendered as HTML; read its visible lines (and the React payload as a fallback)
  const lines = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '\n').split('\n').map((l) => decode(l).trim()).filter(Boolean);
  const after = (label) => { const i = lines.findIndex((l) => l.replace(/:$/, '') === label || l === `${label}: `.trim()); return i >= 0 ? lines[i + 1] : undefined; };
  const t = html.replace(/\\"/g, '"');
  const code = lines.find((l) => /^BIOART-\d+$/.test(l)) ?? t.match(/"children":"(BIOART-\d+)"/)?.[1];
  const title = decode(html.match(/<h4[^>]*>([^<]+)<\/h4>/)?.[1] ?? t.match(/"variant":"h4","color":"heading","children":"([^"]+)"/)?.[1] ?? '').trim();
  const license = after('Licensing') ?? t.match(/"Licensing: ",\["\$","\$L\w+",null,\{[^{}]*(?:\{[^{}]*\}[^{}]*)*"children":"([^"]+)"/)?.[1];
  const creator = after('Creator') ?? t.match(/"children":"Creator"\}\],\["\$","\$L\w+",null,\{[^{}]*"children":"([^"]+)"/)?.[1];
  const credit = after('Credit');
  // the page must describe this entry (BIOART-000041 is /bioart/41); anything else is not trusted
  if (!code || Number(code.slice(7)) !== Number(id)) throw new Error(`${page} did not show entry ${id}. Try again later, or give --title, --license and --author yourself.`);
  if (!title || !license) throw new Error(`Could not read the title and licence from ${page}. Give --title, --license and --author yourself.`);
  const lic = /public domain/i.test(license) ? 'public-domain' : license.toLowerCase().replace(/\s+/g, '-');
  return { id: `bioart:${id}`, source: 'NIH BioArt', name: title, author: creator ? `${creator}, NIAID` : 'NIAID', license: lic, bioart: code, credit: `Illustration from NIAID NIH BioArt Source (bioart.niaid.nih.gov/bioart/${id})${credit && !/^illustration from/i.test(credit) ? `; ${credit}` : ''}` };
}
