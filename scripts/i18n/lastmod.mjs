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
fs.writeFileSync('src/i18n/lastmod.json', JSON.stringify(out, null, 1) + '\n');
console.log(Object.keys(out).length, 'dates written');
