// One-time helper: moves a literal array/object const from a template's frontmatter into its English copy dictionary.
// Usage: node scripts/i18n/lift-array.mjs <Template> <copyName> <constName> [<constName>...]
// The const is replaced by `const NAME = t.NAME;` (after `t` is defined) and the value is stored under copy[NAME].
import fs from 'node:fs';
const [, , tpl, copy, ...names] = process.argv;
const tf = `src/templates/${tpl}.astro`, cf = `src/i18n/pages/${copy}.en.json`;
let src = fs.readFileSync(tf, 'utf8');
const dict = JSON.parse(fs.readFileSync(cf, 'utf8'));
for (const name of names) {
  const start = src.indexOf(`const ${name} = `);
  if (start < 0) throw new Error(`const ${name} not found`);
  let i = src.indexOf('=', start) + 1; while (/\s/.test(src[i])) i++;
  const open = src[i], close = open === '[' ? ']' : '}';
  let depth = 0, q = null, j = i;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') j++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === open) depth++; else if (c === close) { depth--; if (!depth) { j++; break; } }
  }
  const literal = src.slice(i, j);
  dict[name] = new Function(`return ${literal}`)();
  let end = j; if (src[end] === ';') end++;
  src = src.slice(0, start) + src.slice(end).replace(/^\n/, '');
  src = src.replace(/(const t = loadCopy\([^\n]*\);)/, `$1\nconst ${name} = t.${name};`);
}
fs.writeFileSync(tf, src);
fs.writeFileSync(cf, JSON.stringify(dict, null, 1) + '\n');
console.log('lifted', names.join(', '), 'from', tpl);
