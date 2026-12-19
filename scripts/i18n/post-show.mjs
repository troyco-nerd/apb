// Prints an English post for translation: front-matter fields that need translating, then the body without the share links
// (those are regenerated for Spanish by post-stamp.mjs). Usage: node scripts/i18n/post-show.mjs <en-slug> [...]
import fs from 'node:fs';
import { parseMd, BLOG_EN } from './lib.mjs';
for (const slug of process.argv.slice(2)) {
  const { fm, body } = parseMd(`${BLOG_EN}/${slug}.md`);
  const text = body.split('\n').filter((l) => !/^-\s+\[\*\*Share\*\*\]/.test(l)).join('\n').trim();
  console.log(`######## ${slug}\ntitle: ${fm.title}\nmetaTitle: ${fm.metaTitle ?? ''}\ndescription: ${fm.description}\n\n${text}\n`);
}
