/**
 * scripts/icon-lib/taste.mjs
 * Learns which drawing style is preferred from choices among icons of the same thing.
 * Model: multinomial logit. Each round is one set of icons and the one picked (or "none"); the score of an icon is a
 * weighted sum of its style numbers plus a small author term, and the weights are refitted from all rounds every time.
 * Both are pulled toward zero, so a few picks move the ranking a little and a consistent habit moves it a lot.
 */
import path from 'node:path';
import { ROOT, readJson, writeJson } from './sources.mjs';

export const PREFS_PATH = path.join(ROOT, 'assets', 'icon-prefs.json');
export const loadPrefs = () => { const p = readJson(PREFS_PATH, {}); return { version: 2, rounds: p.rounds ?? [], favorites: p.favorites ?? {}, rejected: p.rejected ?? [] }; };
export const savePrefs = (p) => writeJson(PREFS_PATH, p);

/** Keep one round: what was shown, what won (null for "none of these"), and what the model would have guessed. A repeat replaces the earlier answer. */
export function addRound(prefs, { concept, shown, picked }) {
  const key = concept.toLowerCase();
  const rounds = prefs.rounds.filter((r) => r.concept !== key);
  const slim = shown.map(({ id, author, source, name, license, url, style }) => ({ id, author, source, name, license, url, style: style ?? null }));
  const w = fit(rounds);
  const guess = rounds.length ? [...slim].sort((a, b) => utility(w, b) - utility(w, a))[0]?.id : null;
  prefs.rounds = [...rounds, { concept: key, at: new Date().toISOString().slice(0, 10), shown: slim, picked, guess }];
  if (picked) prefs.favorites[key] = picked; else delete prefs.favorites[key];
}

const lg = (v) => Math.log10(1 + v);
/** [key, value, words for more, words for less] */
const STYLE = [
  ['detail', (s) => (lg(s.shapes) - 1.4) / 0.6, 'detailed drawings', 'simple drawings'],
  ['shading', (s) => (lg(s.colors) - 0.9) / 0.4, 'many tones of shading', 'flat colour'],
  ['gradients', (s) => (lg(s.gradients) - 0.3) / 0.6, 'smooth colour blends', 'no colour blends'],
  ['outline', (s) => (s.outline - 0.3) / 0.35, 'dark outlines', 'no dark outlines'],
  ['saturation', (s) => (s.saturation - 0.4) / 0.2, 'strong colours', 'muted colours'],
  ['lightness', (s) => (s.lightness - 0.6) / 0.2, 'light colours', 'deep colours'],
  ['mono', (s) => s.mono, 'black silhouettes', 'colour rather than silhouettes'],
  ['photo', (s) => s.photo, 'embedded photos', 'no embedded photos'],
];
const clamp = (v) => Math.max(-2.5, Math.min(2.5, v));
export const vector = (c) => ({ ...Object.fromEntries(STYLE.map(([k, f]) => [k, c.style ? clamp(f(c.style)) : 0])), [`by:${c.author}`]: 0.7 });
const dot = (w, v) => Object.entries(v).reduce((s, [k, x]) => s + (w[k] ?? 0) * x, 0);

export function fit(rounds, { l2 = 0.35, steps = 400, rate = 0.25 } = {}) {
  const data = rounds.map((r) => ({ v: r.shown.map(vector), pick: r.shown.findIndex((c) => c.id === r.picked) })).filter((r) => r.v.length > 1);
  const w = { none: 0 };
  if (!data.length) return w;
  const sq = {};
  for (let i = 0; i < steps; i += 1) {
    const g = {};
    for (const { v, pick } of data) {
      const u = [...v.map((x) => dot(w, x)), w.none];
      const m = Math.max(...u); const e = u.map((x) => Math.exp(x - m)); const z = e.reduce((a, b) => a + b, 0);
      const won = pick < 0 ? v.length : pick;
      v.forEach((x, j) => { const d = (j === won ? 1 : 0) - e[j] / z; for (const k in x) g[k] = (g[k] ?? 0) + d * x[k]; });
      g.none = (g.none ?? 0) + (won === v.length ? 1 : 0) - e[v.length] / z;
    }
    for (const k in g) { const d = g[k] - l2 * (w[k] ?? 0) * (k === 'none' ? 0.3 : 1); sq[k] = (sq[k] ?? 0) + d * d; w[k] = (w[k] ?? 0) + (rate * d) / Math.sqrt(sq[k] + 1e-9); }
  }
  return w;
}
export const utility = (w, c) => dot(w, vector(c));

/** Best first. A locked favourite leads, then how well the name fits, then learned style. */
export function rank(cands, { query = '', prefs, weights }) {
  const q = query.toLowerCase();
  const fav = prefs.favorites[q] ?? Object.entries(prefs.favorites).find(([k]) => k.split('/').pop().replace(/-/g, ' ') === q)?.[1];
  return cands.filter((c) => !prefs.rejected.includes(c.id))
    .map((c) => ({ ...c, taste: utility(weights, c), score: (c.id === fav ? 100 : 0) + (c.relevance ?? 3) * 1.5 + utility(weights, c) }))
    .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));
}

/** How often the model's guess, made before each pick, was right, beside what guessing at random would score. */
export function record(rounds) {
  const done = rounds.filter((r) => r.picked && r.guess);
  return { rounds: rounds.length, guessed: done.length, right: done.filter((r) => r.guess === r.picked).length, chance: done.reduce((s, r) => s + 1 / r.shown.length, 0) };
}
/** Strongest learned habits in words. Silent until there is enough to say anything. */
export function explain(w, rounds) {
  if (rounds.filter((r) => r.picked).length < 5) return [];
  const style = STYLE.map(([k, , more, less]) => ({ text: (w[k] ?? 0) > 0 ? more : less, size: Math.abs(w[k] ?? 0) }));
  const authors = Object.entries(w).filter(([k]) => k.startsWith('by:')).map(([k, v]) => ({ text: `${v > 0 ? 'icons by' : 'fewer icons by'} ${k.slice(3)}`, size: Math.abs(v) * 0.7 }));
  return [...style, ...authors].filter((e) => e.size > 0.25).sort((a, b) => b.size - a.size).slice(0, 6);
}
