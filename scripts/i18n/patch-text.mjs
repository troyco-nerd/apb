// Helper: replace a literal English text node in a template with a dictionary key.
// Usage: node scripts/i18n/patch-text.mjs <Template> <copyName> "<English text>"   (repeatable pairs via multiple args after copyName)
import fs from 'node:fs';
const [, , tpl, copy, ...texts] = process.argv;
const tf = `src/templates/${tpl}.astro`, cf = `src/i18n/pages/${copy}.en.json`;
let src = fs.readFileSync(tf, 'utf8');
const dict = JSON.parse(fs.readFileSync(cf, 'utf8'));
let n = Math.max(0, ...Object.keys(dict).filter((k) => /^t\d+$/.test(k)).map((k) => Number(k.slice(1))));
for (const text of texts) {
  const marker = `>${text}<`;
  const count = src.split(marker).length - 1;
  if (count !== 1) { console.log(`SKIP (${count} matches): ${text}`); continue; }
  const k = 't' + String(++n).padStart(3, '0');
  dict[k] = text;
  src = src.replace(marker, `><Fragment set:html={t.${k}} /><`);
}
fs.writeFileSync(tf, src);
fs.writeFileSync(cf, JSON.stringify(dict, null, 1) + '\n');
