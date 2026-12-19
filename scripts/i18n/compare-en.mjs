// English regression check: compares a baseline build (pre-bilingual HTML) with the current dist/ for every English page.
// Compares title, description, canonical, robots, headings, visible body text (minus header/footer/scripts),
// internal links in the body, and lead-form fields. Exit 1 on any unexpected difference.
// Usage: node scripts/i18n/compare-en.mjs <baselineDir> [distDir=dist] [--allow=path1,path2]
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const [base, dist = 'dist'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const allow = new Set((process.argv.find((a) => a.startsWith('--allow=')) || '').replace('--allow=', '').split(',').filter(Boolean));
const walk = (d, out = []) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p, out) : f.endsWith('.html') && out.push(p); } return out; };

function summarize(file) {
  const $ = cheerio.load(fs.readFileSync(file, 'utf8'));
  const body = $('body').clone();
  body.find('a.skip-link, script, style, noscript, header, footer, nav[aria-label="Breadcrumb"], nav[aria-label="Ruta de navegación"]').remove();
  const text = body.text().replace(/\s+/g, ' ').trim();
  const links = [...new Set(body.find('a[href]').map((_, e) => $(e).attr('href')).get())].sort();
  const fields = body.find('form input[type=hidden], form input:not([type]), form input[type=text], form input[type=tel], form input[type=email], form textarea, form select').map((_, e) => `${e.tagName}:${$(e).attr('name') || $(e).attr('id') || ''}:${$(e).attr('type') || ''}:${$(e).attr('type') === 'hidden' ? $(e).attr('value') ?? '' : ''}`).get();
  return {
    title: $('title').text(), description: $('meta[name=description]').attr('content') || '',
    canonical: $('link[rel=canonical]').attr('href') || '', robots: $('meta[name=robots]').attr('content') || '',
    h: body.find('h1,h2,h3').map((_, e) => $(e).text().replace(/\s+/g, ' ').trim()).get(),
    text, links, fields,
  };
}

let bad = 0, n = 0;
const rel = (f, root) => path.relative(root, f);
for (const f of walk(base)) {
  const r = rel(f, base);
  if (r.startsWith('admin')) continue;
  const g = path.join(dist, r);
  n++;
  if (!fs.existsSync(g)) { console.log(`MISSING ${r}`); bad++; continue; }
  if (allow.has(r)) continue;
  const a = summarize(f), b = summarize(g);
  const diffs = [];
  for (const k of ['title', 'description', 'canonical', 'robots']) if (a[k] !== b[k]) diffs.push(`${k}: "${a[k]}" -> "${b[k]}"`);
  for (const k of ['h', 'links', 'fields']) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) diffs.push(`${k} differ`);
  if (a.text !== b.text) {
    let i = 0; while (i < a.text.length && a.text[i] === b.text[i]) i++;
    diffs.push(`text differs at ${i}: «${a.text.slice(Math.max(0, i - 40), i + 60)}» vs «${b.text.slice(Math.max(0, i - 40), i + 60)}»`);
  }
  if (diffs.length) { bad++; console.log(`DIFF ${r}\n  ` + diffs.join('\n  ')); }
}
console.log(`${n} English pages compared, ${bad} with differences`);
process.exit(bad ? 1 : 0);
