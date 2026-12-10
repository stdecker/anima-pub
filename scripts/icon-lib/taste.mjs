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
export const loadPrefs = () => { const p = readJson(PREFS_PATH, {}); return { version: 2, rounds: p.rounds ?? [], favorites: p.favorites ?? {}, rejected: p.rejected ?? [], blocks: p.blocks ?? [] }; };
export const savePrefs = (p) => writeJson(PREFS_PATH, p);

const brief = ({ id, author, source, name, license, url, style }) => ({ id, author, source, name, license, url, style: style ?? null });
/** "Never show": block the icon, and remember which ones were left standing, so the model learns what was disliked. */
export function addBlock(prefs, { concept, shown, id }) {
  if (prefs.rejected.includes(id)) return;
  prefs.rejected.push(id);
  prefs.blocks.push({ concept, id, shown: shown.map(brief) });
  const lost = prefs.rounds.filter((r) => r.picked === id).map((r) => r.concept);
  prefs.rounds = prefs.rounds.filter((r) => r.picked !== id); // a blocked icon cannot stay the answer
  for (const k of lost) delete prefs.favorites[k];
}

/** Keep one round: what was shown, what won (null for "none of these"), and what the model would have guessed. A repeat replaces the earlier answer. */
export function addRound(prefs, { concept, shown, picked }) {
  const key = concept.toLowerCase();
  const rounds = prefs.rounds.filter((r) => r.concept !== key);
  const slim = shown.map(brief);
  // the guess is made from other topics only, over everything that was on the page, including what was then struck off
  const seen = new Map([...(prefs.blocks.find((b) => b.concept === key)?.shown ?? []), ...slim].map((c) => [c.id, c]));
  const blocks = prefs.blocks.filter((b) => b.concept !== key);
  const w = fit(rounds, blocks);
  const guess = rounds.length + blocks.length ? [...seen.values()].sort((a, b) => utility(w, b) - utility(w, a))[0]?.id : null;
  prefs.rounds = [...rounds, { concept: key, at: new Date().toLocaleDateString('en-CA'), shown: slim, picked, guess, of: seen.size }];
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

export function fit(rounds, blocks = [], { l2 = 1, steps = 400, rate = 0.25 } = {}) {
  const data = rounds.map((r) => ({ v: r.shown.map(vector), pick: r.shown.findIndex((c) => c.id === r.picked) })).filter((r) => r.v.length > 1);
  // being struck off is a choice of the worst one; half weight, since some are struck off for showing the wrong thing
  const worst = blocks.map((r) => ({ v: r.shown.map(vector), pick: r.shown.findIndex((c) => c.id === r.id) })).filter((r) => r.v.length > 1 && r.pick >= 0);
  const w = { none: 0 };
  if (!data.length && !worst.length) return w;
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
    for (const { v, pick } of worst) {
      const u = v.map((x) => -dot(w, x)); const m = Math.max(...u); const e = u.map((x) => Math.exp(x - m)); const z = e.reduce((a, b) => a + b, 0);
      v.forEach((x, j) => { const d = -0.5 * ((j === pick ? 1 : 0) - e[j] / z); for (const k in x) g[k] = (g[k] ?? 0) + d * x[k]; });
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
  return { rounds: rounds.length, guessed: done.length, right: done.filter((r) => r.guess === r.picked).length, chance: done.reduce((s, r) => s + 1 / (r.of ?? r.shown.length), 0) };
}
/** Strongest learned habits in words. Silent until the guesses beat chance clearly, so random clicking is not described as a style. */
export function explain(w, rounds) {
  const done = rounds.filter((r) => r.picked && r.guess);
  const chance = done.map((r) => 1 / (r.of ?? r.shown.length));
  const luck = chance.reduce((a, b) => a + b, 0); const spread = Math.sqrt(chance.reduce((a, p) => a + p * (1 - p), 0));
  if (done.length < 8 || done.filter((r) => r.guess === r.picked).length < luck + 1.65 * spread) return [];
  const seen = (by) => rounds.filter((r) => r.shown.some((c) => c.author === by) && r.shown.some((c) => c.author !== by)).length;
  // a yes/no trait is only a habit if it was actually chosen several times
  const chosen = (k) => rounds.filter((r) => r.shown.find((c) => c.id === r.picked)?.style?.[k]).length;
  const style = STYLE.filter(([k]) => !['mono', 'photo'].includes(k) || (w[k] ?? 0) < 0 || chosen(k) >= 5).map(([k, , more, less]) => ({ text: (w[k] ?? 0) > 0 ? more : less, size: Math.abs(w[k] ?? 0) }));
  const name = (by) => (by === 'Anima' ? "Claude's drawings" : `icons by ${by}`);
  const authors = Object.entries(w).filter(([k]) => k.startsWith('by:') && seen(k.slice(3)) >= 5).map(([k, v]) => ({ text: `${v > 0 ? '' : 'fewer '}${name(k.slice(3))}`, size: Math.abs(v) * 0.7 }));
  return [...style, ...authors].filter((e) => e.size > 0.3).sort((a, b) => b.size - a.size).slice(0, 5);
}
