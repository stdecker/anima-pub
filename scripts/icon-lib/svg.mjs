/**
 * scripts/icon-lib/svg.mjs
 * Cleans a downloaded SVG so it can sit in a figure beside other icons, and measures its drawing style.
 *   cleanSvg(raw)  -> { viewBox: [x, y, w, h], inner, mono, warnings }
 *     ids are written as {{id}}-name and filled in by icon(), so two icons never share a gradient or clip path;
 *     <style> rules are moved onto the elements they apply to; presentation set on the outer <svg> is kept.
 *   styleOf(raw)   -> plain numbers describing how it is drawn
 */
const TOKEN = /<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[^\s=/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)|</g;
const ATTR = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

export function parse(raw) {
  const entities = {};
  for (const m of raw.matchAll(/<!ENTITY\s+(\S+)\s+(?:"([^"]*)"|'([^']*)')\s*>/g)) entities[m[1]] = m[2] ?? m[3];
  const src = raw.replace(/^﻿/, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<!DOCTYPE[^>[]*(\[[\s\S]*?\])?\s*>/gi, '').replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/&([\w.-]+);/g, (all, name) => entities[name] ?? all);
  const root = { tag: '#root', attrs: {}, kids: [] };
  const stack = [root];
  for (const m of src.matchAll(TOKEN)) {
    const top = stack[stack.length - 1];
    if (m[1] != null) top.kids.push(m[1]);
    else if (m[6] != null) { if (m[6].trim() || ['text', 'tspan', 'style'].includes(top.tag)) top.kids.push(m[6]); }
    else if (m[3] && m[2]) { if (stack.length > 1) stack.pop(); }
    else if (m[3]) {
      const el = { tag: m[3].replace(/^svg:/, ''), attrs: {}, kids: [] };
      for (const a of m[4].matchAll(ATTR)) el.attrs[a[1]] = a[2] ?? a[3].replace(/"/g, '&quot;');
      top.kids.push(el);
      if (!m[5]) stack.push(el);
    }
  }
  const find = (n) => (n.tag === 'svg' ? n : n.kids?.map?.((k) => (typeof k === 'object' ? find(k) : null)).find(Boolean) ?? null);
  return find(root);
}

const walk = (n, fn, up = []) => { for (const k of n.kids) if (typeof k === 'object') { fn(k, up); walk(k, fn, [...up, k]); } };
const decls = (s = '') => Object.fromEntries(s.split(/;(?![^(]*\))/).map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]).filter(([k, v]) => k && v));
const toStyle = (o) => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(';');
const DROP = new Set(['metadata', 'script', 'foreignObject', 'title', 'desc', 'switch-ignore', 'animate', 'set']);

/** Move simple stylesheet rules (.class, #id, tag) into style attributes. Returns the selectors it could not place. */
function inlineStyles(svg) {
  const rules = []; const left = [];
  walk(svg, (el) => {
    if (el.tag !== 'style') return;
    const css = el.kids.join('').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@(import|charset|namespace)[^;]*;/g, '').replace(/@[\w-]+[^{}]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) for (const s of m[1].split(',').map((v) => v.trim()).filter(Boolean)) {
      const q = s.match(/^([A-Za-z][\w-]*)?((?:\.[\w-]+)*)(#[\w-]+)?$/);
      if (!q || !s) left.push(s);
      else rules.push({ tag: q[1], cls: q[2].split('.').filter(Boolean), id: q[3]?.slice(1), set: decls(m[2]), rank: (q[3] ? 100 : 0) + q[2].split('.').length * 10 + (q[1] ? 1 : 0), n: rules.length });
    }
  });
  rules.sort((a, b) => a.rank - b.rank || a.n - b.n);
  const apply = (el) => {
    const cls = (el.attrs.class ?? '').split(/\s+/);
    const hit = rules.filter((r) => (!r.tag || r.tag === el.tag) && (!r.id || r.id === el.attrs.id) && r.cls.every((c) => cls.includes(c)));
    if (hit.length) el.attrs.style = toStyle(Object.assign({}, ...hit.map((r) => r.set), decls(el.attrs.style)));
    delete el.attrs.class;
  };
  apply(svg); walk(svg, apply);
  return left;
}

const px = (v) => { const m = String(v ?? '').match(/^\s*([\d.]+)\s*(px|mm|cm|in|pt|pc)?\s*$/); return m ? Number(m[1]) * ({ mm: 96 / 25.4, cm: 96 / 2.54, in: 96, pt: 96 / 72, pc: 16 }[m[2]] ?? 1) : null; };
function boxOf(svg) {
  const v = (svg.attrs.viewBox ?? '').trim().split(/[\s,]+/).map(Number);
  if (v.length === 4 && v.every(Number.isFinite) && v[2] > 0 && v[3] > 0) return v;
  return [0, 0, px(svg.attrs.width) || 100, px(svg.attrs.height) || 100];
}

/** Many Servier files clip the art to a rectangle of the right size that is shifted off the viewBox, which cuts an edge off. Use the rectangle. */
function trueFrame(svg, box) {
  const rects = [];
  walk(svg, (el, up) => {
    if (el.tag !== 'path' || up[up.length - 1]?.tag !== 'clipPath' || el.attrs.transform) return;
    const N = '(-?(?:\\d+\\.?\\d*|\\.\\d+))';
    const m = (el.attrs.d ?? '').match(new RegExp(`^\\s*M\\s*${N}[\\s,]*${N}\\s*([hH])\\s*${N}\\s*v\\s*${N}\\s*H\\s*${N}\\s*z\\s*$`));
    if (m) rects.push([+m[1], +m[2], m[3] === 'h' ? +m[4] : +m[4] - +m[1], +m[5]]);
  });
  let moved = false; walk(svg, (el) => { if (['g', 'svg'].includes(el.tag) && el.attrs.transform) moved = true; });
  const r = rects[0];
  if (moved || !r || rects.some((q) => q.some((v, i) => Math.abs(v - r[i]) > 1))) return box;
  const near = (a, b) => Math.abs(a - b) < 0.03 * b;
  return near(r[2], box[2]) && near(r[3], box[3]) ? r : box;
}

const NAMED = { black: '#000000', white: '#ffffff', red: '#ff0000', blue: '#0000ff', green: '#008000', gray: '#808080', grey: '#808080', yellow: '#ffff00', orange: '#ffa500', purple: '#800080', brown: '#a52a2a', pink: '#ffc0cb', silver: '#c0c0c0' };
export function rgb(v) {
  if (!v) return null;
  let s = String(v).trim().toLowerCase(); s = NAMED[s] ?? s;
  let m = s.match(/^#([0-9a-f]{3})$/); if (m) return [...m[1]].map((c) => parseInt(c + c, 16));
  m = s.match(/^#([0-9a-f]{6})/); if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  m = s.match(/^rgba?\(([^)]+)\)/); if (m) return m[1].split(/[\s,/]+/).slice(0, 3).map((c) => (c.endsWith('%') ? Number(c.slice(0, -1)) * 2.55 : Number(c)));
  return null;
}
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const SHAPES = new Set(['path', 'circle', 'ellipse', 'rect', 'polygon', 'polyline', 'line', 'text', 'use']);
const INSIDE = new Set(['defs', 'clipPath', 'mask', 'pattern', 'marker', 'symbol']);

function paints(svg) {
  const out = { shapes: [], stops: [], images: 0, gradients: 0 };
  const own = (el, k) => decls(el.attrs.style)[k] ?? el.attrs[k];
  walk(svg, (el, up) => {
    if (el.tag === 'stop') { const c = rgb(own(el, 'stop-color') ?? 'black'); if (c) out.stops.push(c); }
    if (/Gradient$/.test(el.tag)) out.gradients += 1;
    if (el.tag === 'image') out.images += 1;
    if (!SHAPES.has(el.tag) || up.some((u) => INSIDE.has(u.tag))) return;
    const get = (k, d) => { for (const n of [el, ...[...up].reverse(), svg]) { const v = own(n, k); if (v && v !== 'inherit') return v; } return d; };
    out.shapes.push({ el, fill: get('fill', 'black'), stroke: get('stroke', 'none'), sw: parseFloat(get('stroke-width', '1')) });
  });
  return out;
}

export function cleanSvg(raw) {
  const svg = parse(raw);
  if (!svg) return null;
  const warnings = [];
  const prune = (n) => { n.kids = n.kids.filter((k) => typeof k === 'string' || !(DROP.has(k.tag) || k.tag.includes(':'))); n.kids.forEach((k) => typeof k === 'object' && prune(k)); };
  prune(svg);
  const unplaced = inlineStyles(svg);
  if (unplaced.length) warnings.push(`style rules not applied: ${[...new Set(unplaced)].slice(0, 4).join(', ')}`);
  svg.kids = svg.kids.filter((k) => k.tag !== 'style'); walk(svg, (el) => { el.kids = el.kids.filter((k) => k.tag !== 'style'); });
  const ids = new Set(); walk(svg, (el) => { if (el.attrs.id) ids.add(el.attrs.id); });
  const used = new Set();
  const ref = (v) => v.replace(/url\(\s*(?:&quot;|["'])?#([^)"'&]+)(?:&quot;|["'])?\s*\)/g, (all, id) => { used.add(id); return ids.has(id) ? `url(#{{id}}-${id})` : 'none'; });
  const fix = (el) => {
    const out = {};
    for (let [k, v] of Object.entries(el.attrs)) {
      if (k === 'xlink:href') k = 'href';
      if (/^on/i.test(k) || k.startsWith('xmlns') || (k.includes(':') && k !== 'xml:space') || k.startsWith('data-')) continue;
      if (k === 'href') {
        if (v.startsWith('#')) { used.add(v.slice(1)); v = `#{{id}}-${v.slice(1)}`; }
        else if (!/^data:image\//.test(v)) { warnings.push('dropped a link to an outside file'); continue; }
      } else if (k !== 'id') v = ref(v);
      if (k === 'style') v = toStyle(Object.fromEntries(Object.entries(decls(v)).filter(([p]) => !p.startsWith('-') && p !== 'enable-background')));
      if (k !== 'style' || v) out[k] = v;
    }
    el.attrs = out;
  };
  fix(svg); walk(svg, fix);
  walk(svg, (el) => { if (el.attrs.id) { if (used.has(el.attrs.id)) el.attrs.id = `{{id}}-${el.attrs.id}`; else delete el.attrs.id; } });

  const p = paints(svg);
  if (p.images) warnings.push('contains an embedded photo, so it will not stay sharp when enlarged');
  const solid = p.shapes.flatMap((s) => [s.fill, s.stroke]).filter((v) => v !== 'none' && v !== 'transparent');
  const mono = solid.length > 0 && !p.images && solid.every((v) => { const c = rgb(v); return c && Math.max(...c) < 70; });
  if (mono) {
    const ink = (el) => {
      for (const k of ['fill', 'stroke']) if (rgb(el.attrs[k])) el.attrs[k] = '{{ink}}';
      if (el.attrs.style) { const d = decls(el.attrs.style); for (const k of ['fill', 'stroke']) if (rgb(d[k])) d[k] = '{{ink}}'; el.attrs.style = toStyle(d); }
    };
    ink(svg); walk(svg, ink);
    if (!svg.attrs.fill && !decls(svg.attrs.style).fill) svg.attrs.fill = '{{ink}}';
  }
  const keep = Object.entries(svg.attrs).filter(([k]) => /^(fill|stroke|font|color|opacity|style|clip-rule|text-anchor|letter-spacing|shape-rendering)/.test(k));
  const write = (n) => (typeof n === 'string' ? n : `<${n.tag}${Object.entries(n.attrs).map(([k, v]) => ` ${k}="${v}"`).join('')}${n.kids.length ? `>${n.kids.map(write).join('')}</${n.tag}>` : '/>'}`);
  const body = svg.kids.map(write).join('').trim();
  return { viewBox: trueFrame(svg, boxOf(svg)), inner: keep.length ? `<g${keep.map(([k, v]) => ` ${k}="${v}"`).join('')}>${body}</g>` : body, mono, warnings: [...new Set(warnings)] };
}

/** Fill the placeholders to get a complete, standalone SVG file. */
export function standaloneSvg(clean, { id = 'icon', ink = '#1f2428', title = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${clean.viewBox.join(' ')}">${title ? `<title>${title.replace(/[<&]/g, ' ')}</title>` : ''}${clean.inner.replaceAll('{{id}}', id).replaceAll('{{ink}}', ink)}</svg>`;
}

export function styleOf(raw) {
  const svg = parse(raw);
  if (!svg) return null;
  inlineStyles(svg);
  const p = paints(svg);
  const fills = p.shapes.map((s) => rgb(s.fill)).filter(Boolean);
  const colors = [...fills, ...p.stops];
  const hsl = colors.map(([r, g, b]) => { const M = Math.max(r, g, b); const m = Math.min(r, g, b); const d = M - m; const h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: h * 60, s: M ? d / M : 0, l: (M + m) / 510 }; });
  const distinct = new Set(colors.map((c) => c.map((v) => Math.round(v / 8)).join()));
  const hues = new Set(hsl.filter((c) => c.s > 0.15).map((c) => Math.round(c.h / 40) % 9));
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const outlined = p.shapes.filter((s) => { const c = rgb(s.stroke); return c && lum(c) < 90 && s.sw > 0; }).length;
  const n = Math.max(1, p.shapes.length);
  const r = (v) => Number(v.toFixed(3));
  return {
    shapes: p.shapes.length, colors: distinct.size, hues: hues.size, gradients: p.gradients, outline: r(outlined / n),
    saturation: r(mean(hsl.map((c) => c.s))), lightness: r(mean(hsl.map((c) => c.l))),
    mono: distinct.size <= 1 && !p.images ? 1 : 0, photo: p.images ? 1 : 0,
  };
}
