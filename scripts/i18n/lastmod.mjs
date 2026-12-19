// Writes src/i18n/lastmod.json: last meaningful change date (YYYY-MM-DD) per static page ID, from git history of the
// ORIGINAL English source file at a given ref (default: the pre-bilingual baseline commit).
// Dates are edited by hand afterwards when a page's content genuinely changes. They are never the build date.
// Usage: node scripts/i18n/lastmod.mjs [ref]
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { staticRoutes } from '../../src/i18n/routes.js';
const ref = process.argv[2] || '25b4285';
const out = {};
for (const r of staticRoutes) {
  if (!r.indexable || !r.src) continue;
  out[r.id] = execSync(`git log -1 --format=%cs ${ref} -- "${r.src}"`).toString().trim();
}
out['_cities'] = execSync(`git log -1 --format=%cs ${ref} -- src/data/cities.js`).toString().trim();
out['_author'] = execSync(`git log -1 --format=%cs ${ref} -- src/data/authors.js`).toString().trim();
// Spanish pages: date of the last commit that touched the Spanish dictionary (meaningful translation change, not the build date).
const map = fs.readFileSync('src/i18n/page-map.js', 'utf8');
for (const m of map.matchAll(/(?:'([\w-]+)'|\b([\w]+)):\s*\[\w+,\s*'([\w-]+)'\]/g)) {
  const id = m[1] || m[2]; const file = `src/i18n/pages/${m[3]}.es.json`;
  const d = execSync(`git log -1 --format=%cs -- "${file}"`).toString().trim();
  if (d) out[`es:${id}`] = d;
}
out['es:_cities'] = execSync('git log -1 --format=%cs -- src/data/cities.es.js src/i18n/pages/city.es.json').toString().trim();
out['es:_author'] = execSync('git log -1 --format=%cs -- src/i18n/pages/author.es.json').toString().trim();
// Meaningful post-baseline edits in PR 67. Keep these overrides when regenerating the baseline snapshot.
out['making-the-transition-easier'] = '2026-12-19';
out._author = '2026-12-19';
out.privacy = '2026-12-19';
out['blog/how-can-i-sell-my-house-online-for-free-in-arkansas'] = '2026-12-19';
fs.writeFileSync('src/i18n/lastmod.json', JSON.stringify(out, null, 1) + '\n');
console.log(Object.keys(out).length, 'dates written');
