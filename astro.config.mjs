// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { allRoutes, routeFromPath, alternatePath } from './src/i18n/registry.js';
import { SITE_URL } from './src/i18n/config.js';
import imageHints from './scripts/image-hints.mjs';

// Sitemap URLs: only indexable canonical pages; lastmod comes from the page registry (real content dates, never the build date).
const sitemapRoute = (url) => routeFromPath(new URL(url).pathname);

// Spanish blog posts are written with English-path links; map them to the Spanish equivalents at build time and mark
// external (English-language) sources. Only files under src/content/blog-es are touched.
function rehypeLocalizeSpanishLinks() {
  const walk = (node, fn) => { fn(node); (node.children || []).forEach((ch) => walk(ch, fn)); };
  return (tree, file) => {
    if (!String(file.path || '').includes('/blog-es/')) return;
    walk(tree, (node) => {
      if (node.type !== 'element' || node.tagName !== 'a' || typeof node.properties?.href !== 'string') return;
      let href = node.properties.href.replace(/^https:\/\/(www\.)?arkansaspropertybuyers\.com(?=\/)/, '');
      if (href.startsWith('/')) {
        const [base, ...rest] = href.split(/(?=[?#])/);
        const mapped = alternatePath(base, 'es');
        if (mapped) node.properties.href = mapped + rest.join('');
        return;
      }
      if (/^https?:\/\//.test(href) && !/(facebook\.com\/sharer|twitter\.com\/intent|x\.com\/intent)/.test(href)) {
        node.properties.hreflang = 'en';
        node.properties.rel = ['noopener'];
        node.children.push({ type: 'text', value: ' (en inglés)' });
      }
    });
  };
}

export default defineConfig({
  site: SITE_URL,
  // Native i18n routing: English at the root (unchanged URLs), Spanish under /es/. No fallback: a Spanish page is never
  // silently served as English. Links are built from the page registry (Spanish slugs differ from English).
  i18n: {
    locales: ['en', 'es'],
    defaultLocale: 'en',
    routing: { prefixDefaultLocale: false, redirectToDefaultLocale: false },
  },
  integrations: [
    imageHints(),
    sitemap({
      filter: (page) => {
        const hit = sitemapRoute(page);
        return Boolean(hit && hit.route.indexable && !hit.route.internal);
      },
      serialize(item) {
        const hit = sitemapRoute(item.url);
        const lastmod = hit?.route.lastmod?.[hit.locale];
        if (lastmod) item.lastmod = lastmod;
        return item;
      },
      // Separate English and Spanish sitemaps referenced from sitemap-index.xml (hreflang stays in the page HTML).
      chunks: {
        en: (item) => (sitemapRoute(item.url)?.locale === 'en' ? item : undefined),
        es: (item) => (sitemapRoute(item.url)?.locale === 'es' ? item : undefined),
      },
    }),
  ],
  markdown: { rehypePlugins: [rehypeLocalizeSpanishLinks] },
  vite: {
    plugins: [tailwindcss()]
  },
  build: {
    inlineStylesheets: 'always'
  }
});
