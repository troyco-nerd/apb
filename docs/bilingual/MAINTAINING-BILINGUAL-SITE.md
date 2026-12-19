# Maintaining the bilingual site

## How it fits together
- **One registry** (`src/i18n/registry.js`) lists every page by a stable **ID** with its English and Spanish URL. Static pages live in `src/i18n/routes.js`, cities in `src/data/cities.js` (+ `cities.es.js`), authors in `src/data/authors.js`, blog posts come from front matter (`translationOf` links a Spanish post to the English slug).
- **hreflang, canonicals, breadcrumbs, the language switcher and the sitemaps are generated from the registry.** Never hand-write them.
- **One template per page type** (`src/templates/*.astro`) is used for both languages. Text lives in dictionaries: `src/i18n/pages/<name>.en.json` and `<name>.es.json` (same keys), shared UI strings (nav, footer, forms, SMS consent) in `src/i18n/ui.js`. Internal links in Spanish dictionaries are written as English paths and auto-converted to Spanish by `localizePath`.
- Glossary: `src/i18n/glossary.md`. Use it for every Spanish term.

## Daily commands
| Task | Command |
|---|---|
| Translation status (missing / stale / placeholder mismatches) | `npm run i18n:status` |
| Same, and refresh the machine-readable manifest | `npm run i18n:update` |
| Everything (build + strict status + whole-site validation + tests) | `npm run check` |
| Whole-site validator only (after `npx astro build`) | `npm run validate` |
| Regenerate the English→Spanish URL map | `node scripts/i18n/url-map.mjs` |

CI (`.github/workflows/ci.yml`) runs the same checks on every pull request. The build **fails** if a Spanish translation is missing, and the validator fails on any missing pair, bad hreflang/canonical, sitemap mismatch, broken internal link, English link on a Spanish page, etc.

## Publish a new blog post (both languages)
1. Write the English post in `src/content/blog/<slug>.md` (follow existing front matter; `metaTitle` ≤ 60 characters).
2. Create `src/content/blog-es/<spanish-slug>.md` with `title`, `description`, `translationOf: <english-slug>`, `featuredImageAlt`, optional `metaTitle` (≤ 70), and the translated body. Use the glossary. Do not leave English text.
3. Run `node scripts/i18n/post-stamp.mjs <spanish-slug>.md`. It copies dates/author/image from the English post, sets `sourceHash`, and marks sensitive topics (probate, foreclosure, divorce, tax, tenant…) `legal-review-required`.
4. `npm run check`. Both URLs, sitemaps entries, hreflang and switcher appear automatically.

**When an English post changes:** `npm run i18n:status` lists it as *stale* (the stored `sourceHash` no longer matches). Update the Spanish post, then re-run `post-stamp.mjs`.

## Publish a new static page
1. Add a route in `src/i18n/routes.js` (ID, `en`, `es` slug, type, parent, labels, `indexable`).
2. Create the English page and a template, put text in `src/i18n/pages/<name>.en.json`, and create `<name>.es.json` with the same keys.
3. Register the template in `src/i18n/page-map.js`.
4. `npm run check`. Missing Spanish keys or an unmapped route fail the build.
Thank-you/utility pages: set `indexable: false` (they stay `noindex` in both languages and out of sitemaps/hreflang).

## Add a city
Add to `src/data/cities.js` and `src/data/cities.es.js`. Only add real service-area cities with something useful to say; do not create doorway pages.

## Rules to keep
- Never put English text on a Spanish page; never link a Spanish page to an English URL (the switcher is the only exception).
- Don't promise Spanish-speaking staff or Spanish phone service until the owner confirms (DECISIONS.md).
- Keep existing English URLs unchanged; if one must move, add a 301 redirect in `functions/_middleware.ts` (production uses Cloudflare Pages Functions).
- Update `docs/bilingual/HUMAN-REVIEW.md` review log when a professional reviews Spanish text, and set the post's `reviewStatus: reviewed`.

## Image rules
Keep files < 500 KB where possible; the build adds `width`/`height` and lazy-loading (`scripts/image-hints.mjs`). Re-compress in place rather than renaming (old URLs may be linked).
