// Prints an English dictionary compactly for translation: node scripts/i18n/show.mjs <copyName>
import { PAGES_DIR, readJson, flatten } from './lib.mjs';
const flat = flatten(readJson(`${PAGES_DIR}/${process.argv[2]}.en.json`));
for (const [k, v] of Object.entries(flat)) console.log(`${k} | ${v}`);
