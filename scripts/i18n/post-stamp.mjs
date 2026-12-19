// Completes Spanish blog posts. Hand-written fields per file: title, metaTitle?, description, translationOf, featuredImageAlt + body.
// This script (re)writes the front matter in canonical order with: pubDate/updatedDate/author/featuredImage copied from the English
// post, sourceHash (so stale translations are detected), translatedDate (kept if present), reviewStatus (sensitive topics =
// legal-review-required) and re-appends the share links for the Spanish URL. Idempotent.
// Usage: node scripts/i18n/post-stamp.mjs [file.md ...]   (default: every file in src/content/blog-es)
import fs from 'node:fs';
import { parseMd, postSourceHash, listMd, BLOG_EN, BLOG_ES } from './lib.mjs';

export const SENSITIVE = /probate|divorce|foreclos|tax|trust|heir|inherit|death|intestate|capital-gains|evict|landlord|lien|tenant|free-paperwork|closing-costs|assum|will-|without-a-will|beneficiary|marital/;
const q = (s) => JSON.stringify(s);
const today = new Date().toISOString().slice(0, 10);
const files = process.argv.length > 2 ? process.argv.slice(2).map((f) => f.split('/').pop()) : listMd(BLOG_ES);

for (const f of files) {
  const file = `${BLOG_ES}/${f}`;
  const es = parseMd(file);
  const key = es.fm.translationOf;
  const enFile = `${BLOG_EN}/${key}.md`;
  if (!key || !fs.existsSync(enFile)) { console.error(`${f}: translationOf "${key}" not found`); process.exitCode = 1; continue; }
  const en = parseMd(enFile);
  const slug = f.replace(/\.md$/, '');
  const date = (v) => String(v).replace(/T.*$/, '');
  const review = es.fm.reviewStatus === 'reviewed' ? 'reviewed' : SENSITIVE.test(key) ? 'legal-review-required' : (es.fm.reviewStatus || 'draft');
  const lines = [
    `title: ${q(es.fm.title)}`,
    es.fm.metaTitle ? `metaTitle: ${q(es.fm.metaTitle)}` : null,
    `description: ${q(es.fm.description)}`,
    `pubDate: ${date(en.fm.pubDate)}`,
    en.fm.updatedDate ? `updatedDate: ${date(en.fm.updatedDate)}` : null,
    `translatedDate: ${es.fm.translatedDate ? date(es.fm.translatedDate) : today}`,
    `translationOf: ${q(key)}`,
    `sourceHash: ${q(postSourceHash(enFile))}`,
    `reviewStatus: ${review}`,
    en.fm.author ? `author: ${q(en.fm.author)}` : null,
    en.fm.featuredImage ? `featuredImage: ${q(en.fm.featuredImage)}` : null,
    es.fm.featuredImageAlt ? `featuredImageAlt: ${q(es.fm.featuredImageAlt)}` : null,
  ].filter(Boolean);
  let body = es.body.split('\n').filter((l) => !/^-\s+\[\*\*(Share|Compartir)\*\*\]/.test(l)).join('\n').trim();
  if (/\[\*\*Share\*\*\]/.test(en.body)) {
    const url = encodeURIComponent(`https://www.arkansaspropertybuyers.com/es/blog/${slug}/`);
    const text = encodeURIComponent(`${es.fm.title} | Arkansas Property Buyers`);
    body += `\n\n-   [**Compartir**](https://www.facebook.com/sharer/sharer.php?u=${url} "Compartir en Facebook")\n-   [**Compartir**](https://twitter.com/intent/tweet?text=${text}&url=${url} "Compartir en Twitter")`;
  }
  fs.writeFileSync(file, `---\n${lines.join('\n')}\n---\n\n${body}\n`);
}
console.log(`stamped ${files.length} file(s)`);
