// Shared helpers for the i18n scripts.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const PAGES_DIR = 'src/i18n/pages';
export const BLOG_EN = 'src/content/blog';
export const BLOG_ES = 'src/content/blog-es';

export const sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 12);
export const stable = (v) => JSON.stringify(v);
export const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

/** Page copy names that have an English dictionary. */
export const copyNames = () => fs.readdirSync(PAGES_DIR).filter((f) => f.endsWith('.en.json')).map((f) => f.replace('.en.json', '')).sort();

/** Flatten a dictionary to { 'path.to.key': stringValue }. */
export function flatten(obj, prefix = '', out = {}) {
  if (typeof obj === 'string') { out[prefix] = obj; return out; }
  if (Array.isArray(obj)) obj.forEach((v, i) => flatten(v, `${prefix}[${i}]`, out));
  else if (obj && typeof obj === 'object') for (const [k, v] of Object.entries(obj)) flatten(v, prefix ? `${prefix}.${k}` : k, out);
  return out;
}

/** Split a markdown/astro file into { fm: {k:v}, body }. */
export function parseMd(file) {
  const text = fs.readFileSync(file, 'utf8');
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const fm = {};
  for (const line of (m?.[1] ?? '').split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z]\w*):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^".*"$/.test(v)) v = v.slice(1, -1).replace(/\\"/g, '"');
    fm[kv[1]] = v;
  }
  return { fm, body: m?.[2] ?? '', raw: text };
}

/** Hash of the English content that a Spanish post is a translation of (title, meta, description, body). */
export function postSourceHash(file) {
  const { fm, body } = parseMd(file);
  return sha([fm.title, fm.metaTitle ?? '', fm.description ?? '', body.trim()].join('\u0001'));
}

export const listMd = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort() : []);
export const writeJson = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n'); };
