#!/usr/bin/env node
/**
 * scripts/icons.mjs
 * Test the icon registry, then write every icon as SVG plus one searchable page.
 *   node scripts/icons.mjs --check
 *   node scripts/icons.mjs [--out exports/icons]
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ICONS, ICON_GROUPS, iconSvg } from '../kit/icons/index.mjs';
import { ICON_THEMES } from '../kit/icons/core.mjs';
import { MOLECULES, formulaOf } from '../kit/icons/molecules.mjs';
import { PROTEIN_SHAPES, PDB_SHAPES } from '../kit/proteins.mjs';

const problems = [];
for (const [key, m] of Object.entries(MOLECULES)) if (formulaOf(key) !== m.formula) problems.push(`${key}: drawn as ${formulaOf(key)}, expected ${m.formula}`);
const art = {};
for (const theme of Object.keys(ICON_THEMES)) for (const it of ICONS) {
  const svg = iconSvg(it.id, { theme });
  if (/NaN|undefined|var\(|Infinity/.test(svg)) problems.push(`${it.id} (${theme}): bad value in the drawing`);
  (art[it.id] ??= {})[theme] = svg;
}
const ids = new Set(); for (const it of ICONS) { if (ids.has(it.id)) problems.push(`${it.id}: duplicate id`); ids.add(it.id); }
console.log(`${ICONS.length} icons, ${problems.length} problems`); problems.forEach((p) => console.log('  ' + p));
if (problems.length) process.exit(1);
if (process.argv.includes('--check')) process.exit(0);

const i = process.argv.indexOf('--out'); const out = resolve(i > 0 ? process.argv[i + 1] : 'exports/icons');
for (const theme of Object.keys(ICON_THEMES)) {
  rmSync(join(out, theme), { recursive: true, force: true });
  for (const it of ICONS) { mkdirSync(join(out, theme, it.group), { recursive: true }); writeFileSync(join(out, theme, it.group, `${it.id}.svg`), art[it.id][theme]); }
}
const groups = ICON_GROUPS.map(([id, title]) => [id, title]);
const data = ICONS.map((it) => ({ id: it.id, title: it.title, group: it.group, basis: it.basis, tags: it.tags ?? [], svg: art[it.id] }));
const strip = (s) => s.replace(/ width="\d+" height="\d+"/, '').trim();
const L = ICON_THEMES.light; const D = ICON_THEMES.dark;
const sources = Object.entries(Object.fromEntries([...Object.values(PROTEIN_SHAPES), ...Object.values(PDB_SHAPES)].map((p) => [p.pdb, p.source]))).map(([id, s]) => `<li><a href="https://www.rcsb.org/structure/${id}">${id}</a> ${s}</li>`).join('');
writeFileSync(join(out, 'index.html'), `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Anima icon library</title><style>
:root{--page:${L.page};--text:${L.text};--muted:#5a6570;--line:#dfe4e9;--tile:#f7f9fa;--focus:${L.blue}}[data-theme=dark]{--page:${D.page};--text:${D.text};--muted:#a3afba;--line:#313a43;--tile:#1e252c;--focus:${D.sky}}
*{box-sizing:border-box}body{margin:0;background:var(--page);color:var(--text);font:15px/1.45 Arial,Helvetica,sans-serif}header{position:sticky;top:0;background:var(--page);border-bottom:1px solid var(--line);padding:16px 24px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;z-index:2}h1{font-size:20px;margin:0 12px 0 0}input,select,button{font:inherit;color:inherit;background:var(--tile);border:1px solid var(--line);border-radius:6px;padding:8px 12px;min-height:40px}input{flex:1 1 200px;max-width:340px}button{cursor:pointer}:focus-visible{outline:3px solid var(--focus);outline-offset:1px}#count{color:var(--muted)}main{padding:8px 24px 40px;max-width:1500px;margin:auto}h2{font-size:17px;margin:28px 0 12px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px}.card{display:flex;flex-direction:column;text-align:center;padding:10px;width:100%}.card svg{width:100%;height:auto;max-height:128px;display:block}.card span{margin-top:8px;font-size:13px;overflow-wrap:anywhere}.card small{color:var(--muted);font-size:12px}dialog{background:var(--page);color:var(--text);border:1px solid var(--line);border-radius:10px;padding:20px;width:min(440px,94vw)}dialog::backdrop{background:#0008}dialog svg{width:100%;height:auto;display:block}dialog h3{margin:8px 0 4px}dialog p{margin:0 0 14px;color:var(--muted)}.row{display:flex;flex-wrap:wrap;gap:8px}footer{color:var(--muted);font-size:13px;border-top:1px solid var(--line);margin-top:36px;padding-top:12px}a{color:var(--focus)}</style></head><body>
<header><h1>Icon library</h1><input id="q" type="search" placeholder="Search names and topics" aria-label="Search"><select id="g" aria-label="Group"><option value="">All groups</option>${groups.map(([a, b]) => `<option value="${a}">${b}</option>`).join('')}</select><button id="t">Dark theme</button><span id="count" role="status"></span></header><main id="m"></main><main style="padding-top:0"><footer>"Traced structure" icons follow published structures:<ul>${sources}</ul>"Schematic" icons show arrangement or function, not real shape. Icons are not drawn to a common scale.</footer></main>
<dialog id="d"><div id="big"></div><h3 id="dt"></h3><p id="dp"></p><div class="row"><button data-a="svg">Download SVG</button><button data-a="png">Download PNG</button><button data-a="copy">Copy SVG</button><button data-a="close">Close</button></div></dialog>
<script>const DATA=${JSON.stringify(data.map((d) => ({ ...d, svg: { light: strip(d.svg.light), dark: strip(d.svg.dark) } }))).replace(/<\/script/g, '<\\/script')};const GROUPS=${JSON.stringify(groups)};const BASIS={structure:"Traced structure",formula:"Skeletal formula",schematic:"Schematic",drawing:""};
const $=s=>document.getElementById(s);let theme="light",now=null;
function show(){const q=$("q").value.toLowerCase().trim().split(/\\s+/).filter(Boolean),g=$("g").value;const hit=DATA.filter(d=>(!g||d.group===g)&&q.every(w=>(d.title+" "+d.id+" "+d.tags.join(" ")).toLowerCase().includes(w)));$("count").textContent=hit.length+" icons";$("m").innerHTML=GROUPS.map(([id,t])=>{const L=hit.filter(d=>d.group===id);return L.length?"<h2>"+t+"</h2><div class=grid>"+L.map(d=>"<button class=card data-id="+d.id+">"+d.svg[theme]+"<span>"+d.title+"</span>"+(BASIS[d.basis]?"<small>"+BASIS[d.basis]+"</small>":"")+"</button>").join("")+"</div>":""}).join("")||"<p>No icons match.</p>"}
$("q").oninput=show;$("g").onchange=show;$("t").onclick=()=>{theme=theme==="light"?"dark":"light";document.documentElement.dataset.theme=theme;$("t").textContent=theme==="light"?"Dark theme":"Light theme";show()};
$("m").onclick=e=>{const b=e.target.closest(".card");if(!b)return;now=DATA.find(d=>d.id===b.dataset.id);$("big").innerHTML=now.svg[theme];$("dt").textContent=now.title;$("dp").textContent=[BASIS[now.basis],now.tags.join(", ")].filter(Boolean).join(" · ");$("d").showModal()};
const save=(url,ext)=>{const a=document.createElement("a");a.href=url;a.download=now.id+"-"+theme+"."+ext;a.click()};const sized=n=>now.svg[theme].replace("<svg ",'<svg width="'+n+'" height="'+n+'" ');
$("d").onclick=async e=>{const a=e.target.dataset?.a;if(a==="close"||e.target===$("d"))$("d").close();if(a==="copy"){await navigator.clipboard.writeText(sized(480));e.target.textContent="Copied";setTimeout(()=>e.target.textContent="Copy SVG",1200)}if(a==="svg")save(URL.createObjectURL(new Blob([sized(480)],{type:"image/svg+xml"})),"svg");if(a==="png"){const i=new Image;i.onload=()=>{const c=document.createElement("canvas");c.width=c.height=1200;c.getContext("2d").drawImage(i,0,0,1200,1200);save(c.toDataURL("image/png"),"png")};i.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(sized(1200))}};
show();</script></body></html>`);
console.log(`wrote ${ICONS.length * 2} SVG files and ${join(out, 'index.html')}`);
