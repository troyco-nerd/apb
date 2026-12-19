// Central page registry. Every URL, hreflang pair, breadcrumb, sitemap entry and language-switcher link
// is derived from here. Plain synchronous JS (no Astro APIs) so build scripts and tests can import it.
//
// Sources: static pages (routes.js) + cities (data/cities.js) + English posts (src/content/blog/*.md)
//          + Spanish posts (src/content/blog-es/*.md, linked to English by `translationOf`).
import fs from 'node:fs';
import path from 'node:path';
import { staticRoutes } from './routes.js';
import { cities } from '../data/cities.js';
import { authors } from '../data/authors.js';
import { SITE_URL, getLocale } from './config.js';
import lastmodData from './lastmod.json' with { type: 'json' };

const ROOT = process.cwd();
const BLOG_EN = path.join(ROOT, 'src/content/blog');
const BLOG_ES = path.join(ROOT, 'src/content/blog-es');

// Minimal frontmatter reader (flat `key: value` pairs only), enough for the fields the registry needs.
export function readFrontmatter(file) {
  const text = fs.readFileSync(file, 'utf8');
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const data = {};
  if (!m) return data;
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z][\w]*):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^".*"$/.test(v)) v = v.slice(1, -1).replace(/\\"/g, '"');
    else if (/^'.*'$/.test(v)) v = v.slice(1, -1).replace(/''/g, "'");
    data[kv[1]] = v;
  }
  return data;
}

const day = (v) => (v ? new Date(v).toISOString().slice(0, 10) : undefined);
const mdFiles = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort() : []);

function build() {
  const routes = [];

  for (const r of staticRoutes) {
    routes.push({
      pageType: 'WebPage',
      ...r,
      lastmod: { en: lastmodData[r.id], es: lastmodData[`es:${r.id}`] ?? lastmodData[r.id] },
    });
  }

  for (const city of cities) {
    routes.push({
      id: `city/${city.slug}`,
      type: 'city',
      parent: 'sell-your-house',
      en: `/sell-my-house-fast-${city.slug}-ar/`,
      es: `/es/vender-mi-casa-rapido-${city.slug}-ar/`,
      indexable: true,
      pageType: 'WebPage',
      label: { en: `Sell My House Fast in ${city.name}, AR`, es: `Vender mi casa rápido en ${city.name}, AR` },
      lastmod: { en: lastmodData._cities, es: lastmodData['es:_cities'] ?? lastmodData._cities },
    });
  }

  for (const a of authors) {
    routes.push({
      id: `author/${a.slug}`,
      type: 'author',
      parent: 'home',
      en: `/author/${a.slug}/`,
      es: `/es/autor/${a.slug}/`,
      indexable: true,
      pageType: 'ProfilePage',
      label: { en: a.name, es: a.name },
      lastmod: { en: lastmodData._author, es: lastmodData['es:_author'] ?? lastmodData._author },
    });
  }

  // Spanish posts, indexed by the English post they translate.
  const esByEn = new Map();
  for (const f of mdFiles(BLOG_ES)) {
    const fm = readFrontmatter(path.join(BLOG_ES, f));
    if (fm.draft === 'true') continue;
    esByEn.set(fm.translationOf, { slug: f.replace(/\.md$/, ''), fm });
  }
  for (const f of mdFiles(BLOG_EN)) {
    const slug = f.replace(/\.md$/, '');
    const fm = readFrontmatter(path.join(BLOG_EN, f));
    if (fm.draft === 'true') continue;
    const es = esByEn.get(slug);
    routes.push({
      id: `blog/${slug}`,
      type: 'blog-post',
      parent: 'blog',
      en: `/blog/${slug}/`,
      es: es ? `/es/blog/${es.slug}/` : null,
      indexable: true,
      pageType: 'WebPage',
      label: { en: fm.title, es: es?.fm.title ?? fm.title },
      lastmod: { en: day(fm.updatedDate || lastmodData['blog/' + slug] || fm.pubDate), es: es ? day(es.fm.updatedDate || es.fm.translatedDate || es.fm.pubDate) : undefined },
    });
  }
  return routes;
}

let cache;
export function allRoutes() {
  return (cache ??= build());
}

const byId = () => (allRoutes()._byId ??= new Map(allRoutes().map((r) => [r.id, r])));
const byPath = () => {
  const list = allRoutes();
  if (!list._byPath) {
    const m = new Map();
    for (const r of list) {
      if (r.en) m.set(r.en, { route: r, locale: 'en' });
      if (r.es) m.set(r.es, { route: r, locale: 'es' });
    }
    list._byPath = m;
  }
  return list._byPath;
};

export function getRoute(id) {
  return byId().get(id);
}

/** URL path for a page ID in a locale. Throws on an unknown ID so a typo fails the build. */
export function path_(id, locale = 'en') {
  const r = byId().get(id);
  if (!r) throw new Error(`[i18n] unknown page id "${id}"`);
  const p = r[locale];
  if (!p) throw new Error(`[i18n] page "${id}" has no ${locale} URL`);
  return p;
}
export { path_ as path };

/** Is there a page with this ID and locale? (for optional links) */
export function hasPath(id, locale) {
  return Boolean(byId().get(id)?.[locale]);
}

const normalize = (p) => {
  let s = p.split('?')[0].split('#')[0] || '/';
  if (s === '/404.html') return '/404/';
  if (s === '/es/404.html') return '/es/404/';
  if (!s.endsWith('/')) s += '/';
  return s;
};

/** Look up a route from a URL pathname. Returns { route, locale } or null. */
export function routeFromPath(pathname) {
  return byPath().get(normalize(pathname)) ?? null;
}

/** Localized path for the same page in `locale`, or null. */
export function alternatePath(pathname, locale) {
  const hit = routeFromPath(pathname);
  return hit?.route[locale] ?? null;
}

/** Breadcrumb trail for a path: [{ name, path }]. Empty for pages without a parent (home, utility, thank-you). */
export function breadcrumbsFor(pathname, currentLabel = '') {
  const hit = routeFromPath(pathname);
  if (!hit) return [];
  const { route, locale } = hit;
  if (!route.parent) return [];
  const trail = [];
  for (let r = route; r; r = r.parent ? getRoute(r.parent) : null) {
    const name = r === route && currentLabel ? currentLabel : r.label?.[locale];
    if (r[locale]) trail.unshift({ name, path: r[locale] });
  }
  return trail;
}

export const absolute = (p) => new URL(p, SITE_URL).href;
export { getLocale };
