// Writes docs/bilingual/url-map.json and url-map.csv (English → Spanish) from the page registry.
import fs from 'node:fs';
import { allRoutes } from '../../src/i18n/registry.js';
import { SITE_URL } from '../../src/i18n/config.js';
const rows = allRoutes().map((r) => ({
  id: r.id, type: r.type, en: r.en, es: r.es ?? null,
  indexable: r.indexable !== false,
  enUrl: SITE_URL + r.en, esUrl: r.es ? SITE_URL + r.es : null,
}));
fs.writeFileSync('docs/bilingual/url-map.json', JSON.stringify(rows, null, 1) + '\n');
fs.writeFileSync('docs/bilingual/url-map.csv', ['id,type,indexable,english_url,spanish_url', ...rows.map((r) => [r.id, r.type, r.indexable, r.enUrl, r.esUrl ?? ''].join(','))].join('\n') + '\n');
console.log(rows.length, 'routes');
