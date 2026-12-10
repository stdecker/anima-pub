#!/usr/bin/env node
/**
 * scripts/find-icon.mjs
 * Search the saved Bioicons index without going online (Reactome is not included; use fetch-icon.mjs for both).
 *
 * Usage:
 *   node scripts/find-icon.mjs <keyword>                # Search icons
 *   node scripts/find-icon.mjs <keyword> --import <as>  # Download the closest name match into assets/icons/<as>.svg
 */
import { search, importIcon } from './icon-lib/sources.mjs';
import { loadPrefs } from './icon-lib/taste.mjs';

const args = process.argv.slice(2);
const query = args[0];
if (!query || query.startsWith('--')) { console.log('Usage: node scripts/find-icon.mjs <keyword> [--import <category/name>]'); process.exit(1); }
const { rejected } = loadPrefs();
const found = (await search(query, { online: false })).filter((c) => !rejected.includes(c.id)).sort((a, b) => b.relevance - a.relevance);
if (!found.length) { console.log(`No Bioicons name matches "${query}".`); process.exit(0); }
const i = args.indexOf('--import');
if (i >= 0) {
  if (!args[i + 1]) { console.error('Give a name after --import, like organs/kidney'); process.exit(1); }
  if (found[0].relevance < 2) { console.error(`Nothing is clearly named "${query}". Closest: ${found.slice(0, 5).map((c) => c.id).join(', ')}`); process.exit(1); }
  await importIcon(found[0], args[i + 1]);
  console.log(`Imported ${found[0].id} -> assets/icons/${args[i + 1]}.svg (${found[0].author}, ${found[0].license})`);
} else {
  console.log(`Found ${found.length} matches (showing up to 15):`);
  for (const c of found.slice(0, 15)) console.log(`  ${c.id}`);
}
