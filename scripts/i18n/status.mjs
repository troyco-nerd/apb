// Translation coverage / consistency report.
//   node scripts/i18n/status.mjs            report; exit 1 if any required translation is missing or invalid
//   node scripts/i18n/status.mjs --update   record the current English hashes as "translated" (run after translating/reviewing)
//   node scripts/i18n/status.mjs --strict   also fail on stale translations (English changed since translation)
// Writes docs/bilingual/translation-status.json and docs/bilingual/translation-manifest.json (with --update).
import fs from 'node:fs';
import { PAGES_DIR, BLOG_EN, BLOG_ES, copyNames, flatten, readJson, writeJson, sha, parseMd, postSourceHash, listMd } from './lib.mjs';

const update = process.argv.includes('--update');
const strict = process.argv.includes('--strict');
const MANIFEST = 'docs/bilingual/translation-manifest.json';
const manifest = fs.existsSync(MANIFEST) ? readJson(MANIFEST) : { pages: {} };
const nextManifest = { pages: {} };

const problems = [], stale = [], warnings = [];
const placeholders = (s) => (s.match(/\{\d+\}/g) || []).sort().join(',');
const tags = (s) => (s.match(/<\/?[a-z][a-z0-9]*/gi) || []).map((t) => t.toLowerCase()).sort().join(',');
const hrefs = (s) => (s.match(/href='[^']*'/g) || []).length;
const classes = (s) => (s.match(/class='[^']*'/g) || []).join('|');
// Strings that may legitimately be identical in both languages (names, numbers, brand).
const SAME_OK = /^[^A-Za-z]*$|^(Arkansas Property Buyers|Facebook|Blog|Little Rock|Randy Thomason|Anthony Thomason|Bobby Holts|Laighton Piepenbrok)\b/;

const pageStats = [];
for (const name of copyNames()) {
  const en = flatten(readJson(`${PAGES_DIR}/${name}.en.json`));
  const esFile = `${PAGES_DIR}/${name}.es.json`;
  const stat = { name, keys: Object.keys(en).length, translated: 0, missing: 0, stale: 0, identical: 0 };
  if (!fs.existsSync(esFile)) { stat.missing = stat.keys; problems.push(`${name}: no Spanish file`); pageStats.push(stat); continue; }
  const es = flatten(readJson(esFile));
  const rec = manifest.pages[name] ?? {};
  nextManifest.pages[name] = {};
  for (const [k, v] of Object.entries(en)) {
    if (!(k in es) || !es[k].trim()) { stat.missing++; problems.push(`${name}.${k}: missing Spanish`); continue; }
    const e = es[k];
    if (placeholders(v) !== placeholders(e)) problems.push(`${name}.${k}: placeholder mismatch`);
    if (tags(v) !== tags(e)) problems.push(`${name}.${k}: HTML tags differ`);
    if (classes(v) !== classes(e)) problems.push(`${name}.${k}: class attributes differ`);
    if (hrefs(v) !== hrefs(e)) problems.push(`${name}.${k}: link count differs`);
    if (v === e && !/(^|\.)(name|location|testimonialName|testimonialLocation)$|\.(name|location)$/.test(k) && !k.endsWith(".href") && !v.startsWith("/") && !SAME_OK.test(v) && v.length > 2) { stat.identical++; warnings.push(`${name}.${k}: identical to English ("${v.slice(0, 40)}")`); }
    stat.translated++;
    const h = sha(v);
    nextManifest.pages[name][k] = update ? h : rec[k] ?? h;
    if (!update && rec[k] && rec[k] !== h) { stat.stale++; stale.push(`${name}.${k}`); }
  }
  for (const k of Object.keys(es)) if (!(k in en)) problems.push(`${name}.${k}: extra key not in English`);
  pageStats.push(stat);
}

// Blog posts
const blog = { en: 0, es: 0, missing: [], stale: [], orphan: [], review: { draft: 0, reviewed: 0, 'legal-review-required': 0 } };
const esByEn = new Map();
for (const f of listMd(BLOG_ES)) {
  const { fm } = parseMd(`${BLOG_ES}/${f}`);
  if (esByEn.has(fm.translationOf)) problems.push(`blog-es/${f}: duplicate translationOf ${fm.translationOf}`);
  esByEn.set(fm.translationOf, { f, fm });
  blog.review[fm.reviewStatus || 'draft']++;
}
for (const f of listMd(BLOG_EN)) {
  const slug = f.replace(/\.md$/, '');
  const { fm } = parseMd(`${BLOG_EN}/${f}`);
  if (fm.draft === 'true') continue;
  blog.en++;
  const es = esByEn.get(slug);
  if (!es) { blog.missing.push(slug); continue; }
  blog.es++;
  if (es.fm.sourceHash !== postSourceHash(`${BLOG_EN}/${f}`)) blog.stale.push(slug);
  esByEn.delete(slug);
}
for (const [k, v] of esByEn) { blog.orphan.push(v.f); problems.push(`blog-es/${v.f}: translationOf "${k}" has no English post`); }
if (blog.missing.length) problems.push(`blog: ${blog.missing.length} English posts without a Spanish translation`);
for (const s of blog.stale) stale.push(`blog/${s}`);

if (update) { writeJson(MANIFEST, nextManifest); }
const totals = pageStats.reduce((a, s) => ({ keys: a.keys + s.keys, translated: a.translated + s.translated }), { keys: 0, translated: 0 });
const report = { generated: new Date().toISOString().slice(0, 10), pages: pageStats, totals, blog: { ...blog, missingCount: blog.missing.length, staleCount: blog.stale.length }, stale, problemCount: problems.length, identicalToEnglish: warnings };
writeJson('docs/bilingual/translation-status.json', report);

console.log(`Page copy: ${totals.translated}/${totals.keys} strings translated across ${pageStats.length} dictionaries`);
console.log(`Blog: ${blog.es}/${blog.en} posts translated, ${blog.missing.length} missing, ${blog.stale.length} stale; review status ${JSON.stringify(blog.review)}`);
if (stale.length) console.log(`Stale (English changed since translation): ${stale.length}`, stale.slice(0, 10).join(', '));
if (problems.length) { console.log(`\n${problems.length} problem(s):`); console.log(problems.slice(0, 60).join('\n')); }
if (warnings.length) console.log(`\n${warnings.length} string(s) identical to English (names, places, brand — review manually): see docs/bilingual/translation-status.json`);
process.exit(problems.length || (strict && stale.length) ? 1 : 0);
