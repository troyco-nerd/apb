# Arkansas Property Buyers website

Static bilingual (English / Spanish) site built with [Astro](https://astro.build) 6 + Tailwind 4, hosted on Cloudflare Pages (Pages Functions for the lead API and middleware). Node 22.

```sh
npm ci
npm run dev        # local dev server
npm run build      # production build -> dist/
npm run check      # build + translation status + whole-site validation + a11y lint + tests
```

Browser tests need Chromium (`CHROMIUM_PATH=/path/to/chrome npm test` if the Playwright version does not match the installed browser).

## Structure
- `src/pages/` English pages; `src/pages/es/` Spanish routes (generated from the registry). `src/templates/` shared templates used by both languages.
- `src/i18n/` page registry (single source for URLs, hreflang, breadcrumbs, sitemaps, language switcher), UI strings (`ui.js`), page dictionaries (`pages/*.en|es.json`), glossary.
- `src/content/blog/` English posts, `src/content/blog-es/` Spanish posts (linked with `translationOf`).
- `functions/` Cloudflare Pages Functions: `api/lead.ts` (Turnstile + validation + GoHighLevel), `_middleware.ts` (preview noindex, Spanish 404).
- `scripts/` validators, translation tooling. `tests/` unit and browser tests.

## Bilingual documentation (`docs/bilingual/`)
| File | Purpose |
|---|---|
| `REPORT.md` | Final results and counts, before/after audit |
| `MAINTAINING-BILINGUAL-SITE.md` | How to publish and maintain pages and posts in both languages |
| `DEPLOY-AND-ROLLBACK.md` | Deployment and rollback |
| `HUMAN-REVIEW.md`, `KNOWN-ISSUES.md`, `SOURCE-ISSUES.md`, `DECISIONS.md` | Review items, open issues, owner decisions |
| `GSC-GA4.md`, `GHL-SETUP.md`, `KEYWORD-RESEARCH.md` | Search Console / GA4 / GoHighLevel configuration; keyword ideas (unverified) |
| `url-map.csv` / `.json`, `translation-status.json`, `translation-manifest.json`, `baseline-inventory.json`, `lab-perf.json` | Machine-readable data |
| `PROGRESS.md`, `/BILINGUAL-IMPLEMENTATION-PLAN.md` | Project plan and progress log |
