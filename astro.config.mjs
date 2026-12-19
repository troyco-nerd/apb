// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { allRoutes, routeFromPath } from './src/i18n/registry.js';
import { SITE_URL } from './src/i18n/config.js';

// Sitemap URLs: only indexable canonical pages; lastmod comes from the page registry (real content dates, never the build date).
const sitemapRoute = (url) => routeFromPath(new URL(url).pathname);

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
  vite: {
    plugins: [tailwindcss()]
  },
  build: {
    inlineStylesheets: 'always'
  }
});
