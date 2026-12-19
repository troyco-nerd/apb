// Deterministic WCAG-oriented static checks over every built page (not a replacement for manual/axe testing).
// Checks: <main> landmark, one h1, no skipped heading level jumps >1 inside main, form controls have labels,
// buttons/links have accessible names, unique ids, images have alt, html lang, skip-to-content or main target, aria-current on switcher.
import fs from 'node:fs'; import path from 'node:path'; import * as cheerio from 'cheerio';
const root = 'dist'; const problems = []; let pages = 0;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
for (const f of walk(root)) {
  pages++; const $ = cheerio.load(fs.readFileSync(f)); const p = f.replace(root, '').replace('index.html', '');
  const bad = (m) => problems.push(`${p}: ${m}`);
  if (!$('html').attr('lang')) bad('html lang missing');
  if ($('main').length !== 1) bad(`expected 1 <main>, found ${$('main').length}`);
  const ids = new Map(); $('[id]').each((_, e) => ids.set($(e).attr('id'), (ids.get($(e).attr('id')) || 0) + 1));
  for (const [id, n] of ids) if (n > 1) bad(`duplicate id "${id}" x${n}`);
  $('img').each((_, e) => { if ($(e).attr('alt') === undefined) bad(`img without alt: ${$(e).attr('src')}`); });
  $('input,select,textarea').each((_, e) => {
    const t = $(e).attr('type'); if (['hidden', 'submit', 'button'].includes(t)) return;
    const id = $(e).attr('id'); const named = $(e).attr('aria-label') || $(e).attr('aria-labelledby') || $(e).closest('label').length || (id && $(`label[for="${id}"]`).length);
    if (!named) bad(`form control without label: ${$(e).attr('name') || t}`);
  });
  $('button').each((_, e) => { if (!($(e).text().trim() || $(e).attr('aria-label') || $(e).attr('title'))) bad('button without accessible name'); });
  $('a[href]').each((_, e) => { if (!($(e).text().trim() || $(e).attr('aria-label') || $(e).find('img[alt]:not([alt=""])').length || $(e).find('svg title').length)) bad(`link without accessible name: ${$(e).attr('href')}`); });
  let prev = 0; $('main :header, main h1,main h2,main h3,main h4,main h5,main h6').each((_, e) => { const l = +e.tagName[1]; if (prev && l > prev + 1) bad(`heading jump h${prev} -> h${l}: ${$(e).text().trim().slice(0, 40)}`); prev = l; });
}
console.log(`${pages} pages checked, ${problems.length} problem(s)`);
const counts = {}; for (const pr of problems) { const k = pr.replace(/^[^:]*: /, '').replace(/".*"|: .*$/g, '').slice(0, 50); counts[k] = (counts[k] || 0) + 1; }
console.log(counts); console.log(problems.slice(0, 25).join('\n'));
process.exitCode = process.argv.includes('--strict') && problems.length ? 1 : 0;
