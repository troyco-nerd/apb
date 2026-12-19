# Bilingual Rebuild: Progress

Plan: `/BILINGUAL-IMPLEMENTATION-PLAN.md`. Update after every batch. Branch: `claude/exciting-cori-cf9ccq` (no merge / no deploy without approval).

## Status (2026-12-19)
| Phase | State | Notes |
|---|---|---|
| Audit + plan | ✅ | Baseline commit `25b4285`: 100 HTML pages, 90 indexable (`baseline-inventory.json`) |
| 0 Safety net | ✅ | `scripts/i18n/compare-en.mjs` diffs every English page against the baseline build: 0 unintended differences |
| 1 i18n foundation | ✅ | `src/i18n/*` registry (single source for URLs, hreflang, breadcrumbs, sitemap, switcher) |
| 2 Glossary | ✅ | `src/i18n/glossary.md`. Keyword notes: `KEYWORD-RESEARCH.md` (free methods, UNVERIFIED) |
| 3 Spanish pages | ✅ | 41 non-blog pages + 12 cities + author + blog index + 7 thank-yous + 404; 1449/1449 strings |
| 4 Lead pipeline | ✅ | Shared handler adds `preferred_language`, `website_locale`, `conversion_page`, attribution; server normalises them. GHL setup: `GHL-SETUP.md` |
| 5 Blog | ✅ | 58/58 posts translated; 39 flagged `legal-review-required` |
| 6 SEO polish | ✅ | Titles/H1 fixed; Spanish metadata tightened by intent; llms.txt Spanish section; Spanish lastmod |
| 7 Performance + a11y | ✅ | Images −45% (same URLs), dims + lazy at build, `<main>` + skip link, a11y lint, lab perf (GHL/fonts deferral left to owner) |
| 8 Validation + CI | ✅ | `scripts/validate-site.mjs`, `tests/*.test.mjs`, `.github/workflows/ci.yml` |
| 9 Docs + PR | ✅ | All docs written (REPORT.md has final counts); PR opened, NOT merged |

## Owner decisions (recorded in DECISIONS.md)
All six answered 2026-12-19 (Spanish service not advertised; probate form NOT repaired; conversion tracking: website side only; PDF link removed; legal/financial Spanish posts translated but flagged; free keyword research only). Service area unchanged.

## Run the checks
`npm run check` = build + strict translation status + whole-site validation + unit/browser tests. Browser tests need Chromium (`CHROMIUM_PATH=/path/to/chrome` if the Playwright version does not match the installed browser).

## Blocked / needs owner
- No GSC / GA4 / GHL / Cloudflare access in session. PageSpeed API quota was exhausted; lab numbers were taken locally.
- Human review of Spanish legal/financial text (see HUMAN-REVIEW.md).

## Log
- 2026-12-18 Audit, baseline inventory, plan.
- 2026-12-18/19 Foundation, 24 page dictionaries, 12 cities, templates, middleware, Spanish 404.
- 2026-12-19 Blog 58/58 translated; validator, tests, CI; header overflow fixes (375px and 1024–1366px); lead field hygiene.
- 2026-12-19 Images optimised, Spanish metadata, a11y lint, lab perf, all docs, REPORT, PR.
