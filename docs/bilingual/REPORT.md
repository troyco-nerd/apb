# Bilingual rebuild: final report

Branch `claude/exciting-cori-cf9ccq`, baseline commit `25b4285` (pre-change production build). **Not merged, not deployed.** All numbers below come from the automated checks in this repository (`npm run check`) on the final build, except where marked *lab*, *unverified* or *not available*.

## 1. Headline counts
| Metric | Result |
|---|---|
| English pages (HTML files) | **100** (99 with a Spanish equivalent + 1 intentional English-only `noindex` preview page) |
| Spanish pages | **99** |
| Valid EN↔ES page pairs | **99** (90 indexable pairs, 9 `noindex` utility/thank-you pairs) |
| Missing translations | **0** (pages 1,449 / 1,449 strings; blog 58 / 58 posts) |
| Stale translations (English changed after translation) | **0** |
| Broken internal links | **0** (14,208 links checked) |
| Invalid canonicals | **0** |
| hreflang errors | **0** (en-US / es-US / x-default, reciprocal, self-referencing, absolute) |
| Sitemap entries | 90 English + 90 Spanish = 180 (exactly the indexable set; 0 duplicates / wrong-language entries) |
| English URL changes | **0** (all 100 original paths preserved) |
| English pages with unintended content/metadata change | **0** of 100 (regression guard; 5 intentional, listed in section 6) |
| Spanish pages containing English-leak or English internal links | 0 flagged |
| Automated tests | 12 lead-API unit tests (mocked Turnstile/GHL) + 8 browser tests (Playwright) = **20/20 pass** |
| Production build | succeeds, 199 pages |
| Spanish words translated | ≈104,000 (58 posts) + ≈25,000 (pages, UI, cities) |

*Indexing:* no Google Search Console data was available. "Indexable" above means **eligible for indexing** (200 status, no `noindex`, self-canonical, in sitemap). **Nothing here is confirmed as indexed by Google.**

## 2. Before / after technical SEO audit
| Item | Before (baseline build) | After |
|---|---|---|
| HTML pages / indexable | 100 / 90 | 199 / 180 |
| hreflang | none | 180 pages, reciprocal en-US/es-US/x-default |
| Canonicals | 90 (self) | 180 (self; Spanish never points to English) |
| Sitemaps | single `sitemap-index.xml` | index → `sitemap-en-0.xml` + `sitemap-es-0.xml`; Spanish `lastmod` = date of last translation change, not build date |
| `<html lang>` | `en` | `en` / `es` (es-US via hreflang) |
| Language switcher | none | on every page (header + mobile menu), plain `<a>` links, `aria-current`, keeps UTM/click-ID params, works without JS |
| JSON-LD | 90 pages | 180 pages; same Organization `@id` in both languages; `inLanguage` per page; localized BreadcrumbList, FAQ only where FAQ content exists |
| Pages with 2 `<h1>` | 1 | 0 |
| `<main>` landmark / skip link | none | all pages (a11y) |
| `<img>` without width/height (CLS risk) | 246 of 363 | 2 of 727 (added at build) |
| Below-the-fold images | not lazy | lazy + async decoding (first three images stay eager) |
| `public/images` weight | 53.6 MB | 29.6 MB (−45%); same filenames/URLs/formats; visually checked (PSNR ≥ 38 dB, side-by-side crops identical) |
| 404 | English only, canonical to `/404/` | English + Spanish (`/es/…` unknown URLs get the Spanish 404, status 404), no canonical, `noindex` |
| Lead data | no language/attribution | + `preferred_language`, `website_locale`, `conversion_page`, UTM/click IDs, landing page, referrer; server normalises and caps values |
| Missing PDF link | broken | removed in both languages (documented) |

**Titles/descriptions.** Spanish titles are naturally longer than English. Titles over 60 characters (indexable static pages): 16 EN (left unchanged to protect existing rankings; the primary term comes first, so only the brand suffix truncates) and 38 ES (35 are ≤ 70 characters; 3 are slightly over 70). Spanish titles/descriptions that were excessively long (up to 93 / 319 characters) were rewritten for intent and clarity. Blog post titles are all ≤ 70. Descriptions over 160 characters: remaining ones are informative and are truncated at worst. This was a judgement call, not a rigid limit.

## 3. Complete English → Spanish URL map
`docs/bilingual/url-map.csv` and `url-map.json` (100 routes, generated from the registry by `node scripts/i18n/url-map.mjs`).

## 4. Translation coverage
`docs/bilingual/translation-status.json` (per page) and `translation-manifest.json` (per string/post hashes). Blog review status: 19 `draft`, **39 `legal-review-required`**, 0 `reviewed`. 27 strings are intentionally identical to English (names, places, brand).

## 5. Test results (final build)
- `scripts/validate-site.mjs` over all 199 files: **0 failures** (existence of every pair, lang, title/description/h1, canonical, hreflang reciprocity, noindex consistency, switcher targets both directions, sitemap contents, robots.txt, broken links, Spanish→English link leaks, JSON-LD parse + `@id` consistency, English-leak heuristic, alt text, lead-form wiring).
- `scripts/i18n/compare-en.mjs` vs baseline: 100 English pages, 0 unintended differences.
- `scripts/a11y-lint.mjs`: 199 pages, **4 findings**, all heading-level jumps (h1→h3, h2→h4) inherited from the English source in 2 templates (mirrored in Spanish). Not changed to protect English markup.
- `tests/lead-api.test.mjs` (12): honeypot, Turnstile missing/failed/wrong host/wrong action, unknown source, Spanish routing + fields forwarded + anti-spam fields stripped, foreclosure webhook, normalisation/caps, GHL failure → 502. **No real Turnstile or GHL call.**
- `tests/browser.test.mjs` (8): switcher EN↔ES with JavaScript disabled across 11 page types, keyboard/aria, campaign params preserved, no English links on Spanish pages, Spanish form submit (one POST, Spanish thank-you), GA4 configured once per page with `site_language`, no horizontal overflow at 7 widths (375–1536 px), English and Spanish 404.
- Existing security protections (Turnstile, honeypot, server-side validation, SMS consent checkboxes) unchanged; analytics IDs unchanged.
- CI: `.github/workflows/ci.yml` runs the same checks on every PR.

## 6. Intentional English changes (the other 95 pages: identical title, description, canonical, robots, headings, visible text, links and form fields)
1. `404.html`: removed the canonical that pointed to `/404/` (an error page should have none).
2. `author/randy-thomason`: meta description shortened (it was 349 characters).
3. `thank-you/senior-care-help` and `making-the-transition-easier`: broken PDF download promise/link removed and replaced with a "we'll follow up" message (KNOWN-ISSUES.md #2).
4. Blog post `how-can-i-sell-my-house-online-for-free-in-arkansas`: stray second H1 removed.
5. Not visible to the text comparison (header/footer excluded from it, so listed separately): language switcher in the header and mobile menu, header spacing tweaks to fit it, skip link, `<main>` landmark, image width/height and lazy loading, optimized image files.

## 7. Performance and accessibility
- **Lab data only** (headless Chromium, mobile viewport, 4× CPU throttle, local unthrottled network, third parties blocked; `docs/bilingual/lab-perf.json`, `scripts/lab-perf.mjs`): LCP 132–212 ms and CLS 0 on 12 representative pages (home, service, probate, contact, blog index, city; EN and ES). These are optimistic because there is no real network or third-party load. **They do not show that real-user (field) Core Web Vitals are met.** PageSpeed Insights API quota was exhausted in this environment. Check the Core Web Vitals report in Search Console after launch.
- Not changed (needs owner OK): deferring the GoHighLevel chat/tracking script and Google Fonts (could affect page-view tracking); this is the largest remaining INP/LCP lever in the field.
- Layout: found and fixed header overflow (82 px at 375 px; up to 241 px at 1280 px with Spanish labels) with responsive breakpoints; verified 0 horizontal overflow at 375/414/768/1024/1280/1366/1536 px.
- WCAG 2.2 AA is a goal, not certified: automated checks + keyboard/aria tests only. A manual screen-reader and contrast audit is recommended.

## 8. Unresolved issues and required human review
See `KNOWN-ISSUES.md` (probate form not delivering leads, missing PDF, privacy policy vs. tracking mismatch) and `HUMAN-REVIEW.md` (legal pages, SMS consent, 39 flagged posts, testimonials). `SOURCE-ISSUES.md` lists 25+ English-content inconsistencies found while translating (conflicting legal timelines and thresholds, unsourced statistics). **Spanish should not go to production until the HUMAN-REVIEW items are signed off.**
Other open items: Spanish phone/staff service not advertised (needs owner confirmation); GA4/Google Ads/GHL thank-you rules for `/es/gracias/…` (GSC-GA4.md); GHL custom fields (GHL-SETUP.md); EN descriptions/titles over limits left as is; no preview URL (no Cloudflare access in this environment).

## 9. Deployment, rollback, Search Console / GA4
`DEPLOY-AND-ROLLBACK.md`, `GSC-GA4.md`, `GHL-SETUP.md`. Maintenance: `MAINTAINING-BILINGUAL-SITE.md`. Keyword research (unverified): `KEYWORD-RESEARCH.md`.
