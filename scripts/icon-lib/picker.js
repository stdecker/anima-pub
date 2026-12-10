// The page side of scripts/pick-icons.mjs
const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
let state; let cur = null; let busy = false; let at = 0; let turn = 0;

const call = async (url, body) => {
  const r = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  const d = await r.json();
  if (!r.ok) throw new Error(d.error);
  return d;
};
const say = (t) => { $('msg').textContent = t; };

function draw(art, n) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', art.viewBox.join(' '));
  svg.innerHTML = art.inner.replaceAll('{{id}}', `c${turn}-${n}`).replaceAll('{{ink}}', 'currentColor');
  return svg;
}
/** Trim empty page margins so every option is seen at a fair size. Returns the new frame, which is kept if the icon is imported. */
function trim(svg, v) {
  const b = svg.getBBox();
  if (!b.width || !b.height) return null;
  const inside = b.x >= v[0] - 1 && b.y >= v[1] - 1 && b.x + b.width <= v[0] + v[2] + 1 && b.y + b.height <= v[1] + v[3] + 1;
  if (!inside || (b.width * b.height) / (v[2] * v[3]) > 0.7) return null;
  const m = Math.max(b.width, b.height) * 0.03;
  const f = [b.x - m, b.y - m, b.width + 2 * m, b.height + 2 * m].map((x) => Number(x.toFixed(3)));
  svg.setAttribute('viewBox', f.join(' '));
  return f;
}

function panel() {
  const done = state.concepts.filter((c) => c.done).length;
  const r = state.record;
  $('fill').style.width = `${(100 * done) / state.concepts.length}%`;
  $('score').textContent = `${done} of ${state.concepts.length} topics answered.${r.guessed < 3 ? '' : ` Before each pick, the model guesses what you will choose: ${r.right} right of ${r.guessed}. Guessing blindly would get about ${r.chance.toFixed(0)}.`}`;
  $('why').textContent = state.explain.length ? `So far you lean toward: ${state.explain.map((e) => e.text).join('; ')}.` : 'Your style is described here once the guesses clearly beat chance.';
  $('jump').replaceChildren(...state.concepts.map((c, i) => new Option(`${c.done ? '✓ ' : ''}${c.label}`, i, false, i === at)));
}

async function show(i) {
  at = i; turn += 1; cur = null;
  const mine = turn;
  panel();
  $('title').textContent = state.concepts[i].label;
  $('grid').replaceChildren();
  $('row').hidden = false; $('hint').hidden = false; $('back').disabled = i === 0;
  say('Loading…');
  let d;
  try { d = await call(`/api/round?i=${i}`); } catch (e) { if (mine === turn) say(`Could not load this one (${e.message}). Skip it or try again.`); return; }
  if (mine !== turn) return;
  cur = d;
  say(!d.cands.length ? 'Nothing found for this one. Skip it.' : d.answered && !d.picked ? 'You answered: none of these.' : '');
  d.cands.forEach((c, n) => {
    const card = document.createElement('div'); card.className = 'card';
    const b = document.createElement('button'); b.className = 'pick';
    b.setAttribute('aria-label', `Option ${n + 1}`); b.setAttribute('aria-pressed', String(c.id === d.picked));
    const svg = draw(c.art, n); b.append(svg); b.onclick = () => pick(c);
    const key = document.createElement('span'); key.className = 'key'; key.textContent = n + 1;
    const no = document.createElement('button'); no.className = 'no'; no.textContent = 'Never show'; no.setAttribute('aria-label', `Never show option ${n + 1} again`);
    no.onclick = async () => { try { state = await call('/api/block', { i: d.i, id: c.id }); c.gone = true; card.remove(); panel(); say('Removed. It will not be offered again.'); } catch (e) { say(e.message); } };
    card.append(b, key, no); $('grid').append(card);
    c.frame = trim(svg, c.art.viewBox);
  });
}

const next = () => {
  for (let i = at + 1; i < state.concepts.length; i += 1) if (!state.concepts[i].done) return show(i);
  return finish();
};
async function pick(c) {
  if (busy || !cur) return;
  busy = true;
  try {
    const r = await call('/api/pick', { i: cur.i, picked: c?.id ?? null, frame: c?.frame ?? null });
    state = r;
    await next();
    if (r.hit !== null && cur) say(r.hit ? 'The model guessed that one.' : 'Not what the model guessed. Noted.');
  } catch (e) { say(`Not saved: ${e.message}`); } finally { busy = false; }
}

function finish() {
  turn += 1; cur = null; panel(); say('');
  $('title').textContent = 'Your picks'; $('hint').hidden = true; $('row').hidden = true;
  const picks = state.concepts.filter((c) => c.picked);
  const files = picks.filter((c) => !c.picked.startsWith('anima:'));
  const box = document.createElement('div'); box.style.gridColumn = '1 / -1';
  const p = (t) => { const e = document.createElement('p'); e.textContent = t; box.append(e); };
  p(`${picks.length} picked, ${state.concepts.filter((c) => c.done && !c.picked).length} answered "none of these", ${state.concepts.filter((c) => !c.done).length} not answered.`);
  if (state.drawnKept + state.drawnPassed) p(`Claude's own drawings: you chose ${state.drawnKept} and passed over ${state.drawnPassed}.`);
  if (files.length) p(`Adding to the kit downloads ${files.length} ${files.length === 1 ? 'file' : 'files'} into assets/icons with author and license, replacing any icon of the same name.`);
  const row = document.createElement('div'); row.className = 'row';
  const add = document.createElement('button'); add.className = 'b main'; add.textContent = 'Add to kit'; add.disabled = !files.length;
  const out = document.createElement('span'); out.setAttribute('role', 'status');
  add.onclick = async () => {
    add.disabled = true; out.textContent = 'Adding…';
    try { const r = await call('/api/import', {}); out.textContent = `Added ${r.saved.length}.${r.failed.length ? ` Failed: ${r.failed.join('; ')}` : ''}`; } catch (e) { out.textContent = e.message; add.disabled = false; }
  };
  const more = document.createElement('button'); more.className = 'b'; more.textContent = 'Keep picking';
  const open = state.concepts.findIndex((c) => !c.done);
  more.onclick = () => show(open < 0 ? 0 : open);
  row.append(add, more, out); box.append(row);
  $('grid').replaceChildren(box);
}

$('none').onclick = () => pick(null);
$('skip').onclick = () => (at + 1 < state.concepts.length ? show(at + 1) : finish());
$('back').onclick = () => at > 0 && show(at - 1);
$('finish').onclick = finish;
$('jump').onchange = (e) => show(Number(e.target.value));
$('theme').onclick = () => { $('theme').textContent = document.body.classList.toggle('dark') ? 'Light background' : 'Dark background'; };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.tagName === 'SELECT' || !cur) return;
  const n = Number(e.key); const c = cur.cands[n - 1];
  if (n && c && !c.gone) pick(c);
});
(async () => {
  try {
    state = await call('/api/state');
    const i = state.concepts.findIndex((c) => !c.done);
    if (i < 0) finish(); else show(i);
  } catch (e) { say(`The picker is not running (${e.message}).`); }
})();
