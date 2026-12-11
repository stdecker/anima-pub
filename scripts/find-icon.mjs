#!/usr/bin/env node
/**
 * scripts/find-icon.mjs
 * Search without going online: this library's own icons (kit/icons), then the saved Bioicons and Health Icons lists.
 * Other names count too ("PMN" finds neutrophil, "thrombocyte" finds platelets), from the built-in synonym list and the
 * saved ontology answers (scripts/icon-lib/synonyms.mjs). Reactome and Servier are live only: use fetch-icon.mjs for those.
 *
 * Usage:
 *   node scripts/find-icon.mjs <keyword>                # Search icons
 *   node scripts/find-icon.mjs <keyword> --online       # Also ask EBI's ontologies for other names (then saved for next time)
 *   node scripts/find-icon.mjs <keyword> --import <as>  # Download the closest outside match into assets/icons/<as>.svg
 */
import { search, importIcon } from './icon-lib/sources.mjs';
import { loadPrefs } from './icon-lib/taste.mjs';
import { expand } from './icon-lib/synonyms.mjs';
import { ICONS } from '../kit/icons/index.mjs';

const args = process.argv.slice(2);
const query = args[0];
if (!query || query.startsWith('--')) { console.log('Usage: node scripts/find-icon.mjs <keyword> [--online] [--import <category/name>]'); process.exit(1); }
const online = args.includes('--online');
const terms = await expand(query, { online });

// 1. This library: every word of the query, or of another name for it, in an icon's title, id or tags
const has = (it, t) => { const text = ` ${[it.title, it.id.replace(/-/g, ' '), ...(it.tags ?? [])].join(' ').toLowerCase()} `; return t.split(' ').every((w) => [w, w.replace(/s$/, '')].some((v) => v && text.includes(` ${v}`))); };
const own = ICONS.map((it) => ({ it, via: terms.find((t) => has(it, t)) })).filter((x) => x.via);
own.sort((a, b) => (a.via === terms[0] ? 0 : 1) - (b.via === terms[0] ? 0 : 1));
if (own.length) {
  console.log(`In this library (${own.length}):`);
  for (const { it, via } of own.slice(0, 15)) console.log(`  ${it.id.padEnd(28)} ${it.title}${via !== terms[0] ? `  (as "${via}")` : ''}`);
}

// 2. Outside lists saved on this computer
const { rejected } = loadPrefs();
const found = (await search(query, { online: false })).filter((c) => !rejected.includes(c.id)).sort((a, b) => b.relevance - a.relevance);
if (!found.length && !own.length) { console.log(`Nothing here is named "${query}"${terms.length > 1 ? ` or ${terms.slice(1, 4).join(', ')}` : ''}.${online ? '' : ' Try --online, or fetch-icon.mjs for Reactome and Servier.'}`); process.exit(0); }
const i = args.indexOf('--import');
if (i >= 0) {
  if (!args[i + 1]) { console.error('Give a name after --import, like organs/kidney'); process.exit(1); }
  if (!found.length || found[0].relevance < 2) { console.error(`Nothing outside is clearly named "${query}". Closest: ${found.slice(0, 5).map((c) => c.id).join(', ')}`); process.exit(1); }
  await importIcon(found[0], args[i + 1]);
  console.log(`Imported ${found[0].id} -> assets/icons/${args[i + 1]}.svg (${found[0].author}, ${found[0].license})`);
} else if (found.length) {
  console.log(`Saved outside lists: ${found.length} matches (showing up to 15):`);
  for (const c of found.slice(0, 15)) console.log(`  ${c.id}${c.via ? `  (as "${c.via}")` : ''}`);
}
