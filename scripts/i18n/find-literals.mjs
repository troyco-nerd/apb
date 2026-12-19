// Lists hard-coded English left in templates/components (text nodes and translatable attributes) so nothing is missed.
// Usage: node scripts/i18n/find-literals.mjs [files...]   (default: src/templates/*.astro)
import fs from 'node:fs';
const files = process.argv.length > 2 ? process.argv.slice(2) : fs.readdirSync('src/templates').map((f) => `src/templates/${f}`);
const attrRe = /\b(alt|placeholder|aria-label|title|heading|subheading|submitLabel|callPrompt|eyebrow|lead|label)="([^"]*[A-Za-z]{3}[^"]*)"/g;
let total = 0;
for (const f of files) {
  let s = fs.readFileSync(f, 'utf8').replace(/^---[\s\S]*?\n---\n/, '');
  s = s.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<Fragment[^>]*\/>/g, '');
  const hits = [];
  for (const m of s.matchAll(/>([^<>{}]*[A-Za-z]{3}[^<>{}]*)</g)) { const t = m[1].replace(/\s+/g, ' ').trim(); if (t && !/^[-\w\s.:/]*$/.test(t) || /\s/.test(t)) hits.push('TEXT  ' + t.slice(0, 90)); }
  for (const m of s.matchAll(attrRe)) hits.push(`ATTR  ${m[1]}="${m[2].slice(0, 70)}"`);
  // text inside JS expressions: quoted strings with spaces and letters
  for (const m of s.matchAll(/\{[^{}]*?(['"`])([A-Z][^'"`{}]{12,})\1[^{}]*\}/g)) hits.push('EXPR  ' + m[2].slice(0, 90));
  if (hits.length) { console.log(`== ${f} (${hits.length})`); console.log(hits.slice(0, 40).join('\n')); total += hits.length; }
}
console.log(`total ${total}`);
