# Arkansas Property Buyers: Bilingual (English/Spanish) Rebuild Plan

**Status:** Audit and architecture done (2026-12-18). Implementation **not started**.
**Branch:** `claude/exciting-cori-cf9ccq` · **Baseline commit:** `25b4285`
**Progress tracker:** `docs/bilingual/PROGRESS.md` (update it after each phase, and read it before this file)
**Baseline inventory (machine-readable):** `docs/bilingual/baseline-inventory.json` (made by `scripts/seo-inventory.mjs`)

> **For the session doing the implementation:** read §0 and §12 first. Don't audit the repo again: the facts in §1 were checked against the code and the live site. Read only the files a phase touches.

---

## 0. Ground rules (summary of the brief)

- Keep every English URL. Spanish pages live under `/es/` with localized ASCII slugs and a trailing slash, on the apex host `https://arkansaspropertybuyers.com`.
- One app, shared templates. Copy is kept apart from markup. No translation widgets, no translation at runtime, and no fallback to English on Spanish pages.
- No redirects based on IP or browser language. The language switcher uses plain `<a>` links.
- Don't make up reviews, credentials, locations, Spanish-language phone service or keyword volumes.
- Don't change production GoHighLevel (GHL), DNS, Cloudflare settings or the `main` branch without explicit authorization. Use mocks for every integration test.
- Flag legal, probate, foreclosure, tax, privacy and SMS-consent translations for human review (§9).

---

## 1. Audit findings (baseline)

### 1.1 Stack and hosting
| Item | Finding |
|---|---|
| Framework | **Astro 6.3.1**, static output (`build.format` directory), Tailwind 4 via Vite, `@tailwindcss/typography` |
| Package manager | npm (`package-lock.json`), Node >= 22.12 (container: 22.23) |
| Hosting | **Cloudflare Pages**: static `dist/` plus Pages Functions (`functions/`). Response headers show `server: cloudflare`. No `wrangler.toml`, `_redirects` or `_headers` in the repo. |
| Hostname | Apex is canonical. `www` → 301 to apex, `http` → 301 to https. A URL without a trailing slash → 308 to the slash version (Cloudflare default). |
| Legacy redirects | Old Carrot URLs (`www…/blog/x/`) 301 to the new URLs. These are set in Cloudflare (not in the repo). **Don't touch them.** |
| Sitemap | `@astrojs/sitemap` 3.7.3 → `sitemap-index.xml` + `sitemap-0.xml` (90 URLs). The filter excludes `/preview-homepage-x9k2/`, `/review/` and `/thank-you/`. No `lastmod`. The production sitemap matches the build (90 URLs). |
| robots.txt | `Allow: /` + sitemap index. Fine. |
| CMS | TinaCMS is installed, but `tina/config.ts` points at a placeholder `content/posts/hello-world.md`, **not** the blog. In practice it's unused. Leave it alone. |
| Tests / CI | **None.** The only workflow is `.github/workflows/migrate-blog.yml` (manual, pinned to an old branch). |
| README | Astro starter boilerplate. |
| Analytics / search data | No Search Console or GA4 access in this session. PageSpeed Insights API quota was used up (shared key). DataForSEO isn't configured. The GoHighLevel connector needs OAuth. **No traffic or keyword data was used. None was made up.** |

### 1.2 Page inventory (from the built site; full details in `baseline-inventory.json`)
| Type | Count | Indexable | Notes |
|---|---|---|---|
| Homepage `/` | 1 | yes | Also targets Little Rock (the footer links "Little Rock" to `/`) |
| Core/service/company pages | 15 | yes | avoid-foreclosure, compare, contact-us, faq, get-a-cash-offer-today, how-we-buy-houses, making-the-transition-easier, media, our-company, probate-help, resource-page, sell-my-house-as-is, sell-your-house, senior-living-transition, testimonials |
| City pages `/sell-my-house-fast-{city}-ar/` | 12 | yes | One template + `src/data/cities.js` (unique copy for each city) |
| Blog index `/blog/` | 1 | yes | No category or archive pages exist |
| Blog posts `/blog/{slug}/` | 58 | yes | `src/content/blog/*.md`, about 84k words (median 1,474 per post), all by Randy Thomason, no drafts |
| Author `/author/randy-thomason/` | 1 | yes | `src/data/authors.js` |
| Legal | 2 | yes | privacy, terms-and-conditions |
| Thank-you `/thank-you/*/` | 7 | **noindex,nofollow** | Shared `ThankYouPage.astro` |
| Utility | 3 | noindex | `404.html`, `/review/` (Google review request), `/preview-homepage-x9k2/` (internal) |
| **Total** | **100 HTML** | **90** | 90 in the sitemap. Indexable but missing from the sitemap: 0 |

**Pages that need a Spanish version: 99** (everything except the internal `/preview-homepage-x9k2/`). Of these, 90 are indexable pairs and 9 are noindex (7 thank-you pages, 404, review).

### 1.3 Architecture to reuse
- `src/layouts/Layout.astro`: one `<head>` for the whole site, with the canonical (from `Astro.url.pathname`), OG/Twitter tags, the JSON-LD `@graph` (LocalBusiness+Organization `#business`, WebSite `#website`, WebPage/AboutPage/ContactPage/CollectionPage/ProfilePage, BreadcrumbList, Service, BlogPosting, Person, FAQPage), GA4 `G-S2PVGKQCYR`, the GHL chat widget and external tracking, the phone-click event, and the **shared Turnstile + honeypot + fetch submit handler** for every `form#lead-capture-form`.
- `src/components/Header.astro` (desktop menu, "How We Help" dropdown, mobile menu, breadcrumbs) and `Footer.astro`. `Header` is imported by each page, not by the layout.
- `src/data/seo.js`: `getBreadcrumbs`, `getServiceDefinition` and `getPageType`, all keyed on **English paths** (to be re-keyed to page IDs).
- `LeadForm.astro` (2-step form, used on 10 pages + the city template) and `SmsConsent.astro` (A2P consent text). There are inline forms on compare, contact-us, faq, making-the-transition-easier and testimonials.
- `functions/api/lead.ts`: checks the honeypot, verifies Turnstile server-side (hostname must be `arkansaspropertybuyers.com`, action `lead_form`), maps `source` to a webhook key, and **passes all other form fields through** to a GHL inbound webhook URL from the `GHL_WEBHOOKS` env JSON. `functions/_middleware.ts` uses HTMLRewriter to point form actions at `/api/lead` (and skips `/probate-help`).
- Blog: `blog/[slug].astro` + `blogClusters.js` (related posts and cluster CTAs) + `faq.js` (pulls FAQPage data out of the markdown) + `authors.js`.
- `src/pages/llms.txt.js` generates `/llms.txt`.
- The copy for the 15 core pages is **written inline in large `.astro` files** (about 150–520 lines each, roughly 47k words including markup). This is the main refactoring cost.

### 1.4 Tracking and integrations (preserve all of these)
- GA4 `G-S2PVGKQCYR`: page views and `phone_call_click` (Layout); `google_review_click` (review page). **There is no explicit form or lead event.** Lead conversions are probably set up in GA4/Ads as views of `/thank-you/*` pages (**unverified**: confirm in GA4 Admin → Key events).
- GHL: chat widget `6a568ff682c5a91e7f78480e` and external tracking `tk_0185…`, both loaded **synchronously** at the end of `<body>`.
- Cloudflare Turnstile (explicit render, `interaction-only`), honeypot `company_website`, and server-side checks of the token, hostname and action.
- Lead fields sent today: `source`, `lead_source="Organic Website"` (hard-coded, even for paid traffic), `lead_type`, `pipeline_category`, `address1`, `city`, `postalCode`, `additional_info` (situation is folded in), `firstName`, `phone`, `email`, `sms_transactional_consent`, `sms_marketing_consent`, plus `city_market` on city pages. **No UTM, click ID, landing page or language fields.**

### 1.5 Problems that already exist (found during the audit, before any bilingual work)
| # | Severity | Issue | Evidence |
|---|---|---|---|
| P1 | **Critical (lead loss)** | The probate form posts to the placeholder `action="YOUR_GHL_WEBHOOK_URL"`. Layout's shared handler and the middleware both skip probate, so the legacy handler does a `no-cors` fetch to a URL that doesn't exist and then redirects to the thank-you page. **Probate leads are probably being lost.** `lead.ts` has no `probate-help` mapping. | `src/pages/probate-help.astro:457`, `Layout.astro isSkippedForm`, `_middleware.ts:6` |
| P2 | High | The senior-care thank-you page offers `/downloads/senior-care-guide.pdf`, and that file **doesn't exist** (404). | `thank-you/senior-care-help.astro` |
| P3 | Medium | 16 indexable titles are over 60 characters (`/sell-my-house-as-is/` 80, `/probate-help/` 76, `/senior-living-transition/` 73, all city pages 61–72, `/` 66). 28 meta descriptions are over 160 characters (`/` 198, `/media/` 249, author page 349). | inventory |
| P4 | Medium (Core Web Vitals) | The homepage's main image is `apbteam.png` at **2.2 MB**, with no width/height or srcset. 26 images are over 500 KB and `public/images` is 52 MB. Blog images are served at full size, and `public/` images aren't optimized. | `du`, `dist/index.html` |
| P5 | Medium (INP) | The GHL chat loader and external-tracking scripts load synchronously on every page. Four Google Font families load from fonts.googleapis.com (preload/onload trick, which causes FOUT and some layout-shift risk). | Layout |
| P6 | Low | One post has 2 `<h1>`s: `/blog/how-can-i-sell-my-house-online-for-free-in-arkansas/`. | inventory |
| P7 | Low | The `404.html` canonical points to `/404/`. It should have no canonical. | inventory |
| P8 | Low (a11y) | The mobile menu toggle has no `aria-expanded` or `aria-controls`. The dropdown button has no `aria-expanded`. Footer headings are `h4` with no h2/h3 above them. | Header/Footer |
| P9 | Low | `/preview-homepage-x9k2/` is publicly reachable (noindex, not in the sitemap). Recommend deleting it or putting it behind Cloudflare Access. | |
| P10 | Info | No UTM or click-ID capture. `lead_source` is the same for every channel. | LeadForm |

P1 and P2 will be fixed in this project (§6.4) **once the owner decides** (§11). The bilingual work must not copy either defect into Spanish.

---

## 2. Target architecture

### 2.1 Decisions
1. **Turn on Astro's built-in i18n** (`i18n: { locales: ['en','es'], defaultLocale: 'en', routing: { prefixDefaultLocale: false, redirectToDefaultLocale: false } }`, **with no `fallback`**) so we get `Astro.currentLocale`, and Astro never serves English in place of a missing Spanish page. Astro's helpers assume the same slug in both languages, so **links are built from our own route registry**, not from `getRelativeLocaleUrl`.
2. **The route registry is the single source of truth** for page ID → `{ en, es }` paths. hreflang, canonicals, the switcher, breadcrumbs, sitemap `lastmod`, validators and link localization all read from it.
3. **Templates are shared, and copy lives in dictionaries.** Each page's markup moves to `src/templates/<Name>.astro` and takes a `locale` prop. Each route file becomes a thin wrapper (2–5 lines). The English routes keep their current file names, so the English URLs can't change.
4. **Spanish blog posts are a separate content collection** (`blogEs`) that points to the English post through a stable ID. English markdown stays exactly where it is.
5. **No new runtime dependencies.** Validators use `cheerio` (already installed) and Node built-ins. Browser tests use the `playwright` package that's already installed, with `node:test`. If image optimization uses `sharp`, it comes bundled with Astro.
6. **hreflang lives in the HTML only.** We don't use `@astrojs/sitemap`'s `i18n` option (it assumes identical slugs). The sitemap is split with the plugin's `chunks` option.

### 2.2 Files

```
src/i18n/
  config.js            # LOCALES, DEFAULT_LOCALE, HREFLANG {en:'en-US', es:'es-US'}, OG_LOCALE {en:'en_US', es:'es_US'}
  routes.js            # STATIC page registry (plain JS, so Node scripts can import it; see 2.3)
  registry.js          # buildRegistry(): static + cities + blog (from frontmatter) → maps by id and by path
  ui.js                # shared UI strings { en: {...}, es: {...} } (nav, footer, form, buttons, a11y labels, errors, dates)
  glossary.md          # Spanish terminology glossary (seeded in §5.3)
  pages/<pageId>.js    # page copy: export default { en: {...}, es: { _meta:{...}, ... } }
src/templates/         # shared page templates (Home, SellYourHouse, City, BlogPost, BlogIndex, ThankYou, Legal…)
src/components/LanguageSwitcher.astro
src/content/blog-es/<spanish-slug>.md   # Spanish posts (collection `blogEs`)
src/pages/es/...       # thin Spanish route wrappers (paths in §3)
src/pages/es/404.astro # Cloudflare Pages serves the nearest 404.html going up the directory tree
src/integrations/i18n-seo.mjs  # local Astro integration: astro:config:setup writes the route map; astro:build:done runs the dist validator
scripts/i18n/status.mjs        # translation coverage and stale-translation report → docs/bilingual/translation-status.json
scripts/i18n/hash.mjs          # source-hash helper (sha256 of normalized English content, first 12 hex chars)
scripts/i18n/localize-links.mjs # rewrites English internal hrefs in Spanish files to their Spanish equivalents (fixer)
scripts/validate-site.mjs      # full crawl of dist/ (checks in §8.1)
scripts/seo-inventory.mjs      # already exists: baseline/after inventory
tests/e2e/*.test.mjs           # node:test + playwright (critical flows, §8.2)
tests/unit/lead.test.mjs       # functions/api/lead.ts with fetch mocked
docs/bilingual/                # inventory, status JSON, URL map, reports, maintenance guide
```

### 2.3 Registry data model

```js
// src/i18n/routes.js  (static pages; cities and blog posts are added by registry.js)
export const staticRoutes = [
  { id: 'home', type: 'home', en: '/', es: '/es/', indexable: true,
    label: { en: 'Home', es: 'Inicio' }, lastmod: '2026-12-01' },
  { id: 'sell-your-house', type: 'service', parent: 'home',
    en: '/sell-your-house/', es: '/es/vender-mi-casa-rapido/', indexable: true,
    label: { en: 'Sell Your House', es: 'Vender su casa' },
    pageType: 'WebPage', service: true, lastmod: '…' },
  { id: 'thank-you/contact', type: 'thank-you', en: '/thank-you/contact/', es: '/es/gracias/contacto/', indexable: false },
  // …one entry for each page in §3. `internal: true` marks pages left out on purpose (preview).
];
```
- City IDs: `city/<slug>`. EN `/sell-my-house-fast-<slug>-ar/`, ES `/es/vender-mi-casa-rapido-<slug>-ar/`, parent `sell-your-house`. Built from `cities.js`, which gets an `es: { heroSupport, localIntro, localClosing, metaTitle, metaDescription }` object for each city.
- Blog IDs: `blog/<english-slug>`. The ES path comes from the `blogEs` file name. Parent `blog`. `lastmod` = `updatedDate ?? pubDate` (for ES: `updatedDate ?? translatedDate`).
- Author ID: `author/randy-thomason` → `/es/autor/randy-thomason/`.
- `registry.js` exports `getRouteByPath(pathname)` → `{ id, locale, route, alternates: {en, es} | null }`, plus `path(id, locale)` (throws on an unknown ID, so a mistyped link breaks the build) and `allRoutes()`.
- **Synchronous by design:** the local integration's `astro:config:setup` scans the frontmatter of `src/content/blog/*.md` and `src/content/blog-es/*.md` and writes `src/i18n/generated/route-map.json` (gitignored). `registry.js` imports that JSON, so `Layout`, `Header` and the middleware never need `getCollection`. This works with any build command (`npm run build` or `astro build`), which matters because the Cloudflare Pages build command isn't visible from here.

### 2.4 Dictionary conventions
- `src/i18n/pages/<id>.js` exports `{ en, es }` with **the same key structure** (the validator compares the shapes).
- Strings may contain a small set of inline HTML (`<a>`, `<strong>`, `<em>`, `<br>`), rendered with `set:html`. Internal links inside strings **must** use `path('<id>', locale)`. Never hard-code an href.
- `es._meta = { sourceHashes: { <topLevelKey>: '<hash of en[key]>' }, review: 'draft'|'reviewed'|'legal-review-required', reviewedBy?, reviewedDate? }`. `status.mjs` re-hashes `en` and lists the stale sections.
- Repeated items (FAQs, steps, testimonials) are arrays of objects, so the schema data (FAQPage) and the visible text come from the same source.

### 2.5 Layout, Header and Footer changes
- `Layout.astro` gets the route from the registry using `Astro.url.pathname` and sets:
  - `<html lang="en-US|es-US">`, plus `og:locale` and `og:locale:alternate`.
  - Canonical = the absolute URL of **this** language's page (Spanish pages canonicalize to themselves). Remove the canonical on 404 pages.
  - hreflang `en-US`, `es-US` and `x-default` (→ EN), **only when both versions are indexable**. Every hreflang includes a link to the page itself, all URLs are absolute, and noindex pages get none.
  - `robots` noindex,nofollow stays exactly as it is for thank-you, review and 404 pages in both languages.
  - JSON-LD: keep **the same `@id`** (`…/#business`, `…/#website`) in both languages. `WebSite.inLanguage: ['en-US','es-US']`. `WebPage`/`BlogPosting`/`FAQPage` `inLanguage` follows the page. Localized `name`/`description`/breadcrumb names. Breadcrumb `item` URLs come from the registry. `contactPoint.availableLanguage` **stays `English`** unless the owner confirms Spanish service (§11).
  - Page type, Service definition and breadcrumbs are looked up **by page ID** (move the path-keyed maps in `seo.js` into the registry and dictionaries, and keep the `seo.js` exports as thin wrappers).
  - Client-side form messages ("Sending…", errors, verification) come from `ui.js` through an inline `define:vars` object. Turnstile `render` gets `language: locale`.
  - The thank-you redirect reads the form's `data-thank-you` attribute (which the template sets from `path('thank-you/<x>', locale)`). The hard-coded English `getThankYouUrl` map is removed and becomes a locale-aware fallback.
- `Header.astro`: every nav label and link comes from `ui.js` and `path()`. `LanguageSwitcher` goes in the desktop bar (before the phone number) and at the top of the mobile menu. Fix P8 at the same time.
- `Footer.astro`: localized labels and links, city list from the registry, `h4` → proper heading levels.

### 2.6 Language switcher spec
- Markup: `<nav aria-label="Language / Idioma"><ul><li><a href="{en path}" hreflang="en" lang="en" aria-current="true|undefined">English</a></li><li><a href="{es path}" hreflang="es" lang="es">Español</a></li></ul></nav>`. The active language is shown visually (bold or underline, not color alone) **and** with `aria-current`.
- The target always comes from `alternates`. If a page has no counterpart (only possible for the internal preview), the link goes to the other language's **closest parent page** in the registry, never silently to the homepage, and the validator reports it.
- Progressive enhancement (an optional script of about 15 lines): copy only the allowlisted query parameters (`utm_*`, `gclid`, `gbraid`, `wbraid`, `fbclid`, `msclkid`) onto the switcher hrefs. Without JavaScript the plain link still works.
- Fit at 1024, 1280 and 375 px with the longer Spanish nav labels. If the `lg` desktop bar overflows, hide the Facebook icon at `lg` and show it again at `xl` (tested in §8.2).

---

## 3. URL map (proposed Spanish slugs)

All slugs are ASCII (no accents or ñ), lowercase, with hyphens and a trailing slash. **These are provisional:** Phase 2 research can change a slug only **before** the Spanish pages first go live. After launch, Spanish slugs are frozen like the English ones.

| ID | English (unchanged) | Spanish |
|---|---|---|
| home | `/` | `/es/` |
| sell-your-house | `/sell-your-house/` | `/es/vender-mi-casa-rapido/` |
| get-a-cash-offer-today | `/get-a-cash-offer-today/` | `/es/oferta-en-efectivo-por-su-casa/` |
| sell-my-house-as-is | `/sell-my-house-as-is/` | `/es/vender-mi-casa-como-esta/` |
| avoid-foreclosure | `/avoid-foreclosure/` | `/es/evitar-ejecucion-hipotecaria/` |
| probate-help | `/probate-help/` | `/es/vender-casa-heredada-sucesion/` |
| senior-living-transition | `/senior-living-transition/` | `/es/transicion-a-vivienda-para-mayores/` |
| how-we-buy-houses | `/how-we-buy-houses/` | `/es/como-compramos-casas/` |
| compare | `/compare/` | `/es/comparar-opciones-de-venta/` |
| faq | `/faq/` | `/es/preguntas-frecuentes/` |
| our-company | `/our-company/` | `/es/nuestra-empresa/` |
| contact-us | `/contact-us/` | `/es/contacto/` |
| testimonials | `/testimonials/` | `/es/testimonios/` |
| making-the-transition-easier | `/making-the-transition-easier/` | `/es/recursos-cuidado-de-mayores/` |
| media | `/media/` | `/es/prensa/` |
| resource-page | `/resource-page/` | `/es/recursos/` |
| privacy | `/privacy/` | `/es/privacidad/` |
| terms-and-conditions | `/terms-and-conditions/` | `/es/terminos-y-condiciones/` |
| blog | `/blog/` | `/es/blog/` |
| blog/{slug} ×58 | `/blog/{slug}/` | `/es/blog/{spanish-slug}/` (set per post during translation; ≤ 75 characters, keep "arkansas"/city names) |
| author/randy-thomason | `/author/randy-thomason/` | `/es/autor/randy-thomason/` |
| city/{slug} ×12 | `/sell-my-house-fast-{slug}-ar/` | `/es/vender-mi-casa-rapido-{slug}-ar/` |
| thank-you/sell-my-house-fast | `/thank-you/sell-my-house-fast/` | `/es/gracias/vender-mi-casa/` (noindex) |
| thank-you/contact | `/thank-you/contact/` | `/es/gracias/contacto/` (noindex) |
| thank-you/avoid-foreclosure | … | `/es/gracias/ejecucion-hipotecaria/` (noindex) |
| thank-you/probate-help | … | `/es/gracias/sucesion/` (noindex) |
| thank-you/sell-as-is | … | `/es/gracias/como-esta/` (noindex) |
| thank-you/senior-living-transition | … | `/es/gracias/vivienda-para-mayores/` (noindex) |
| thank-you/senior-care-help | … | `/es/gracias/guia-cuidado-de-mayores/` (noindex) |
| review | `/review/` | `/es/resena/` (noindex) |
| 404 | `/404.html` | `/es/404.html` (noindex) |
| preview-homepage-x9k2 | internal | **excluded** (`internal: true`) |

Once the registry is built, the full map is written to `docs/bilingual/url-map.json` (and a `.csv`).

---

## 4. Lead capture, GoHighLevel, analytics

### 4.1 Lead form localization
- `LeadForm.astro`, `SmsConsent.astro` and the 5 inline forms take `locale`. Every label, placeholder, option, step text, button, consent line, privacy/terms link and status message comes from `ui.js`.
- **Situation `<option value>` stays in English** (it goes into `additional_info` for the GHL team). Only the visible text is translated. The same applies to `lead_type` and `pipeline_category`: unchanged.
- Keep `source` values unchanged (they choose the webhook route in `lead.ts`). Language travels in separate fields, so **no new webhook keys or pipelines are needed**.

### 4.2 New hidden fields (sent with every lead, both languages)
| Field | Value |
|---|---|
| `preferred_language` | `English` / `Spanish` (taken from the page locale) |
| `website_locale` | `en-US` / `es-US` |
| `landing_page` | First page URL of the session (`sessionStorage`, first party; no PII) |
| `conversion_page` | `location.pathname` when the form is submitted |
| `referrer` | `document.referrer` from the first page of the session |
| `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `gclid`, `gbraid`, `wbraid`, `fbclid`, `msclkid` | First-touch values from the URL, saved in `sessionStorage` |

- These are filled in by the shared Layout handler (one place). `lead.ts` already passes extra fields through unchanged. Add **server-side hygiene only**: cut each attribution field to 500 characters, and accept only `English|Spanish` and `en-US|es-US` for the language fields (anything else is dropped, not rejected). No change to the Turnstile, honeypot or hostname checks.
- **Deduplication:** GHL inbound webhooks match on email/phone in the workflow's "Create/Update Contact" step. New fields don't create contacts. **We will not create or change GHL fields, workflows or pipelines.**

### 4.3 GHL setup the owner must do (documented in `docs/bilingual/GHL-SETUP.md`; not done by us)
1. Add a custom contact field **Preferred Language** (dropdown: English, Spanish) and, if wanted, text fields for landing page, conversion page and UTMs. Check for existing fields with similar names first, so there are no duplicates.
2. In each inbound-webhook workflow (`foreclosure`, `sell_as_is`, `senior_living`, `senior_care`, `contact`, `compare`, `faq`, `general`), map the new webhook keys to those fields.
3. Optional: add a workflow branch so `preferred_language = Spanish` leads go to someone who speaks Spanish, or send a Spanish auto-reply. **Only if the business can actually support Spanish.**
4. SMS: the A2P 10DLC campaign was registered with English sample messages. Ask the carrier/GHL whether Spanish opt-in text needs a campaign update. Keep the keywords `STOP`/`HELP` in Spanish text (see §5.3).

### 4.4 Analytics
- Keep the GA4 ID and the existing events exactly as they are. Add `site_language: 'en'|'es'` as a parameter on the `gtag('config')` call. It applies to every event, sends no PII, and doesn't create a duplicate event. The owner registers it as an event-scoped custom dimension.
- Spanish traffic can always be segmented by the `/es/` path prefix.
- **Conversion risk:** if GA4 key events or Google Ads conversions are defined as `page_location contains /thank-you/`, the Spanish `/es/gracias/` pages **won't count** until the rule is updated. The pre-launch checklist must include either (a) adding `/es/gracias/` to those rules or (b) the decision in §11 Q3. Don't add a `generate_lead` event until the owner confirms GA4 doesn't already create one from page views (to avoid double counting).
- `phone_call_click` gets `site_language` automatically through the config parameter.
- Write `docs/bilingual/GSC-GA4.md`: set up a GSC URL-prefix property for `https://arkansaspropertybuyers.com/es/`, submit `sitemap-es-0.xml`, track coverage and international targeting, build a GA4 exploration filtered by `site_language`/page path, and update the key-event rules.

### 4.5 Middleware and preview safety
- `_middleware.ts`: skip forms by a `data-apb-legacy` attribute instead of the `/probate-help` path, so the Spanish probate page behaves the same way. Ideally the attribute becomes unnecessary once P1 is fixed.
- **Preview noindex:** in the middleware, if the request hostname is **not** `arkansaspropertybuyers.com`, add `X-Robots-Tag: noindex, nofollow` to every response. This is host-based, so it can't reach production. Validation: requests to `*.pages.dev` get the header, and the production host doesn't.
- Note: Turnstile verification requires the production hostname, so live form submissions fail on preview builds. That's intentional. Test forms with mocks.

---

## 5. Spanish localization and SEO

### 5.1 Translation workflow (for each batch)
1. Read the English source once. 2. Write the Spanish dictionary or `blogEs` file, including `_meta.sourceHashes` or `sourceHash`, using the glossary (§5.3) and the formal **usted** register, in neutral Latin American Spanish as used in the US. 3. Run `node scripts/i18n/localize-links.mjs` on the new files. 4. Run `npm run i18n:status` and the build. 5. Commit each batch (`i18n(es): translate <ids>`).
- Keep facts, numbers, offers, policies and testimonials exactly as they are. Testimonials are shown in Spanish with a note: *"Testimonio traducido del inglés."* (Translated from English.)
- External resources and press links that go to English pages get the label **"(en inglés)"** ("in English").
- Don't add Spanish phone or service claims (no *"Hablamos español"* / "We speak Spanish") unless the owner confirms (§11 Q1).
- Each Spanish page gets its own `title` (≤ 60 characters) and `description` (120–155 characters), written for its search intent rather than translated word for word.
- `reviewStatus` is set to `legal-review-required` for anything about privacy, terms, SMS consent, foreclosure, probate/inheritance/trusts, divorce, eviction or landlord law, taxes or liens. Everything else is `draft` until a human reviews it.

### 5.2 Spanish keyword and intent research (Phase 2)
- DataForSEO isn't configured. **Don't buy or enable paid APIs without the owner's approval.** Research uses a small number of web searches of Spanish search results (what kinds of pages rank, "People also ask" questions, which wording people use) for queries such as *vender mi casa rápido*, *compramos casas en efectivo*, *vender casa heredada*, *vender casa en mal estado / como está*, *evitar foreclosure / ejecución hipotecaria*, *probate en Arkansas*, *vender casa sin agente/realtor*, *vender casa en Little Rock*.
- Output: `docs/bilingual/spanish-keyword-research.md`, a table for each page of *primary intent, target terms, supporting terms, source*. Every row is marked **UNVERIFIED (search-results observation)** unless it comes from measured data. Spanish speakers in the US often search with English terms (foreclosure, probate, cash, realtor), so pages use both naturally: Spanish term + "(foreclosure)" on first mention.
- Idea to discuss (not part of the scope): census data suggests many of Arkansas's largest Spanish-speaking communities are in Northwest Arkansas and De Queen, which are **outside** the stated service area (about 2 hours from Little Rock). Don't create pages for those areas unless the business actually serves them.

### 5.3 Starting glossary (copy into `src/i18n/glossary.md` and extend it)
| English | Spanish (use) | Notes |
|---|---|---|
| Arkansas Property Buyers | Arkansas Property Buyers | Don't translate the brand |
| sell my house fast | vender mi casa rápido | |
| cash offer | oferta en efectivo | |
| we buy houses | compramos casas | |
| as-is | tal como está / en su estado actual | |
| foreclosure | ejecución hipotecaria (foreclosure) | English term in parentheses on first mention |
| probate | proceso de sucesión (probate) | same |
| inherited property / heir / will / estate | propiedad heredada / heredero / testamento / patrimonio (herencia) | |
| trust / revocable trust | fideicomiso / fideicomiso revocable | |
| real estate agent / realtor | agente de bienes raíces | |
| closing / closing costs | cierre / costos de cierre | |
| title company | compañía de títulos | |
| lien / deed / quitclaim deed | gravamen (lien) / escritura / escritura de renuncia (quitclaim deed) | |
| mortgage / lender | hipoteca / prestamista | |
| landlord / tenant / eviction | propietario (arrendador) / inquilino / desalojo | |
| senior living | vivienda para personas mayores | |
| homeowner | propietario de vivienda | |
| capital gains / property tax | ganancias de capital / impuesto sobre la propiedad | |
| no obligation | sin compromiso | |
| SMS consent keywords | "Responda **STOP** para cancelar o **HELP** para obtener ayuda." | Keep the English keywords. **Legal review** |

### 5.4 SEO improvements in both languages (Phase 6)
- Fix P3 (titles ≤ 60 and descriptions ≤ 160 characters) page by page. Keep the primary English term at the front, and don't stuff keywords. **Change English titles only where they're truncated or don't match the intent.** Record before and after in `docs/bilingual/seo-changes.md`.
- Fix P6 and P7. The featured image alt text becomes descriptive (currently it's the post title) in both languages.
- Internal links: every Spanish page links only to Spanish pages (the validator enforces this). Spanish city pages link to the Spanish service pages and to nearby Spanish city pages, using the same structure as the English pages.
- Keep all existing English content. Don't add new city pages.

---

## 6. Phases (do them in order, and commit after each step)

| Phase | Scope | Done when |
|---|---|---|
| **0. Safety net** | Save a normalized snapshot of every English page from today's build (`dist` → `docs/bilingual/snapshots/en-text.json`: visible text, title, description, canonical, links and form fields for each path), using an extended `seo-inventory.mjs`. | Snapshot committed |
| **1. i18n foundation** | Astro i18n config. `src/i18n/{config,routes,registry,ui}.js`. Local integration plus generated route map. Layout (lang, canonical, hreflang, OG locale, JSON-LD), Header with switcher, Footer, breadcrumbs by ID. Sitemap `chunks` (EN `sitemap-0.xml` kept + `sitemap-es-0.xml`) and `serialize` → `lastmod` from the registry. Middleware preview noindex. **No Spanish pages yet.** | Build passes. The English diff against the snapshot shows **only** the intended additions (hreflang is left out while there's no counterpart, switcher markup, `lang="en-US"`). |
| **2. Research + glossary** | §5.2 research, glossary, final slugs in `routes.js`. | Research doc committed. Slugs frozen. |
| **3. Shared templates + Spanish core pages** | Batches of 3–4 pages: move markup to `src/templates/`, copy to `src/i18n/pages/<id>.js` (EN copied word for word, ES translated), thin route files in both languages. Order: home → sell-your-house, get-a-cash-offer-today, sell-my-house-as-is → avoid-foreclosure, probate-help, senior-living-transition → how-we-buy-houses, compare, faq → our-company, contact-us, testimonials → making-the-transition-easier, media, resource-page → privacy, terms (legal review) → thank-you ×7, 404, review → city template + 12 cities → author. | Each batch: English diff against the snapshot is empty (apart from Phase 1 additions), the Spanish pages build, the validator is green for those IDs |
| **4. Lead pipeline** | §4.1–4.2 localization, attribution fields, localized client messages and Turnstile language, `data-thank-you` routing, middleware attribute, `lead.ts` hygiene. Fix **P1/P2 according to the owner's decision**. Unit and e2e tests with mocks. | Tests in §8.2 pass in both languages |
| **5. Blog** | `blogEs` collection and schema (`translationOf`, `sourceHash`, `translatedDate`, `reviewStatus`, `featuredImageAlt`). Shared `BlogPost`/`BlogIndex` templates. Localized clusters, related posts and FAQ extraction (the FAQ heading regex gets *preguntas frecuentes*). `/es/blog/` and `/es/blog/[slug]/`. Then **58 translations in 12 batches of about 5 posts, cluster by cluster**, so related links resolve together. | 58/58 translated, 0 stale, 0 English links in Spanish posts |
| **6. SEO polish** | §5.4 in both languages, llms.txt "Español" section (list of Spanish URLs). | Inventory: 0 titles > 60, 0 descriptions > 160, 1 h1 per page |
| **7. Performance + a11y** | P4: convert the homepage main image, team, author and blog featured images to WebP/AVIF with width/height and `srcset` (move them to `src/assets` and use `astro:assets` `<Image>`, or run a one-time sharp script that writes variants to `public/`. Keep the original URLs working, because they may have backlinks or be in image search). `fetchpriority="high"` on the main image, `loading="lazy"` below the fold. P5: load the GHL chat after interaction or idle (`requestIdleCallback`), add `defer` to external tracking (**check with the owner that GHL tracking still records page views**), self-host the fonts with `font-display: swap` + size-adjust, or cut the number of font weights. P8 a11y fixes. Check Spanish text wrapping. | Lab (Lighthouse, mobile) numbers for 6 representative pages × 2 languages recorded **as lab data**. LCP ≤ 2.5 s and CLS ≤ 0.1 in lab. INP can only be confirmed with field data later. |
| **8. Validation + CI** | `scripts/validate-site.mjs` (§8.1), connected to `astro:build:done` (errors fail the build; stale translations are warnings). `.github/workflows/ci.yml` on pull requests: `npm ci`, build, validators, unit and e2e tests (Chromium via `npx playwright install chromium` in CI). | CI green |
| **9. Docs + PR** | `docs/bilingual/`: url-map, before/after audit, coverage stats, test results, performance and a11y findings, human-review list, GHL setup, GSC/GA4 guide, maintenance guide (`MAINTAINING-BILINGUAL-SITE.md`), rollback. Rewrite the README. Open the PR (no merge). | PR open with the §10 report |

### 6.4 Fixes for existing problems in Phase 4 (pending the owner's decision, §11 Q2)
- P1 (recommended): send probate through `/api/lead` like every other form. In `lead.ts` add `if (source === 'probate-help') return 'probate'`, falling back to `'general'` if `GHL_WEBHOOKS` has no `probate` key (so leads arrive, at worst in the general pipeline). Remove the placeholder action, the `isSkippedForm` exception and the middleware path exception. **The owner has to add a `probate` webhook URL to the Cloudflare env, or accept the general route.**
- P2: get the PDF from the owner (and a Spanish version, or label it "(en inglés)"), or change the thank-you page text so it doesn't promise a download.

---

## 7. Maintenance system (Phase 1, then used everywhere)

- **Stable IDs** in the registry. **Shared UI** text in `ui.js`. **Page copy** in `i18n/pages/<id>.js`. **Spanish posts** in `content/blog-es/` with `translationOf`.
- **Missing translation:** an English route or post with no Spanish equivalent **fails the build** (except IDs listed in `routes.js` as `internal`).
- **Stale translation:** `sourceHash` or `sourceHashes` doesn't match the current English → warning in the build, listed in `docs/bilingual/translation-status.json` (`npm run i18n:status`). CI can use `--strict` before a release.
- **Invalid mappings:** duplicate paths, Spanish paths not starting with `/es/`, an unknown `translationOf`, or an unknown ID in `path()` → build error.
- **Missing localized metadata:** a Spanish page without its own title or description, or one identical to the English → error.
- **lastmod discipline:** the status script warns when an English source hash changed but `lastmod`/`updatedDate` didn't.
- npm scripts: `i18n:status`, `i18n:links` (fixer), `validate` (dist crawl), `test` (unit + e2e), `check` (build + validate + test).
- Guide `docs/bilingual/MAINTAINING-BILINGUAL-SITE.md`: "Publish a new blog post in both languages", "Add a page", "Edit English copy → update the Spanish", "Add a city", "Review workflow", plus a copy-and-paste frontmatter template.

---

## 8. Testing and acceptance

### 8.1 `scripts/validate-site.mjs` (crawls **every** HTML file in dist)
Each failure is reported as `{ check, path, detail }`, along with the summary counts needed for §10.
1. Every registry route exists in `dist` in both languages, and no `dist` HTML page is missing from the registry.
2. English paths are **identical** to `baseline-inventory.json` (all 100 preserved).
3. `<html lang>` matches the locale.
4. Canonical is absolute, points to the page itself, uses https and the apex host. Spanish pages never canonicalize to English.
5. hreflang: present on every indexable pair, links to itself, reciprocal, absolute, `en-US`/`es-US`/`x-default`=EN, targets are indexable and canonical. None on noindex pages.
6. robots meta: noindex exactly on thank-you, review and 404 in both languages, and nowhere else.
7. Sitemap: the EN and ES chunks together contain exactly the set of indexable canonical pages. No noindex, redirecting or missing URLs. Production host. `lastmod` present. `robots.txt` points to the index.
8. Internal links: every `href="/…"` resolves to a file in `dist`, with a trailing slash. **Spanish pages link only to `/es/` pages** (the allowlist covers the English link in the switcher, assets, `tel:` and external links). Same rule the other way for English pages.
9. Switcher: on every page, the EN/ES links equal the registry alternates, and `aria-current` is on the active one.
10. English leak check on Spanish pages: no string from `ui.en` appears. An English stop-word ratio of the visible text above a threshold (for example "the", "and", "your", "with" > 3%) fails. Proper nouns, the brand, street names and quotes marked `lang="en"` are skipped.
11. Title and description present, unique within each language, and not identical to the other language. Length warnings above 60 and 160 characters.
12. JSON-LD parses. `@id`s are consistent across languages. `inLanguage` matches. Required properties are there for each type (BreadcrumbList items match the visible breadcrumbs; BlogPosting has headline, dates and author). No `aggregateRating` or `review` that isn't backed by content.
13. Exactly one `<h1>` per page, and every `<img>` has `alt`.
14. Forms: every page with a lead form has the hidden fields `source`, `preferred_language`, `website_locale` and `data-thank-you` resolving to the same-language thank-you page.

### 8.2 Browser and unit tests (node:test + the installed playwright; no new packages)
- Switching EN→ES→EN on the homepage, a service page, a city page and a blog post lands on the equivalent page, with JavaScript on and off. Query parameters are kept when JavaScript is on.
- Lead form (`page.route('/api/lead')` mocked, Turnstile stubbed): both steps in each language. The payload includes all the original fields plus the language and attribution fields, and the consent values mirror the checkboxes. Redirect to the same-language thank-you page. Error message in the page's language. **Exactly one** `/api/lead` request and **no duplicate** gtag events (spy on `dataLayer`).
- `lead.ts` unit tests (fetch mocked): honeypot, missing/failed token, wrong hostname/action, unknown source, routing for each source (including probate after the fix), attribution field cut to length, the language field allowlist, Turnstile fields removed before the webhook call.
- Layouts at 375, 768, 1024 and 1440 px in each language: no horizontal overflow, the header nav doesn't wrap at 1024 px, form buttons don't overflow. Save screenshots of 5 representative pages per language to `docs/bilingual/screenshots/`.
- Keyboard: the switcher, the dropdown and the mobile menu can be reached, show visible focus, and `aria-expanded` toggles.

### 8.3 Completion gate (don't claim the work is done unless all of these hold)
99 English public pages ↔ 99 Spanish pages (90 indexable pairs). 0 missing translations, 0 broken internal links, 0 invalid canonicals, 0 hreflang errors, 0 sitemap mismatches, 0 English leaks, all tests green, production build passing, English regression diff clean. Human-review items listed (§9).

---

## 9. Human review required before production (also listed in `docs/bilingual/HUMAN-REVIEW.md`)
1. **Legal:** Spanish privacy policy, terms, SMS consent text (A2P), the "By submitting…" agreement line, and whether to add "if the versions differ, the English version governs" (legal decision).
2. **Topics where mistakes can hurt (YMYL), in blog posts and service pages:** foreclosure, probate, intestacy, trusts, heirs, divorce, eviction and landlord law, capital gains and property tax, liens. 39 of 58 posts, going by their slugs.
3. **Business claims** in Spanish: years in business, $85M+, credentials, the "Moms House" badge, press mentions. These need to be checked against the English, not reworded.
4. **Service language** (§11 Q1): any wording that suggests the business can serve customers in Spanish.
5. **A native Spanish speaker** reads the homepage, the top 3 service pages and the forms for tone (US Latin American Spanish, formal *usted*).

---

## 10. Final report format (PR description + `docs/bilingual/REPORT.md`)
Counts from the validator output (never typed by hand): English pages, Spanish pages, valid pairs, missing translations, stale translations, broken links, invalid canonicals, hreflang errors, sitemap URLs (EN/ES), JSON-LD errors, English leaks. Before/after inventory comparison (`baseline-inventory.json` vs `after-inventory.json`). Lab performance table (labelled lab, not field). Test results. Open issues. Human-review list. Preview URL if Cloudflare creates one for the branch. Deployment and rollback.

**Deployment (needs explicit approval):** merge the PR into `main` → Cloudflare Pages builds production. Then submit `sitemap-index.xml` in GSC, add the `/es/` URL-prefix property, update the GA4 and Ads conversion rules, and make the GHL field mappings.
**Rollback:** the Spanish pages are additive, and the English URLs are unchanged. (a) In the Cloudflare Pages dashboard → Deployments, click "Rollback" on the previous production deployment (immediate, no rebuild), or (b) `git revert` the merge commit and push to `main`. If the Spanish pages were removed after being indexed, either make `/es/*` return 410/404 or keep them noindex until they're fixed. Don't redirect `/es/*` to English pages.

---

## 11. Decisions needed from the owner (implementation can start before these are answered; recommended defaults in **bold**)
| # | Question | Default if no answer |
|---|---|---|
| Q1 | Can the team actually handle calls, texts and follow-up in Spanish? | **No Spanish-service claims. `availableLanguage` stays English.** The form and pages are Spanish. |
| Q2 | Fix the broken probate form (P1) by routing it through `/api/lead`? Is there a probate webhook URL? | **Route through `/api/lead` with the `probate` key and `general` as fallback.** Needs an env update in Cloudflare by the owner |
| Q3 | GA4/Ads conversions: are they based on `/thank-you/` page views? Which Spanish thank-you URLs? | **`/es/gracias/...`** + a pre-launch step to update the conversion rules |
| Q4 | Senior-care guide PDF (P2): provide the file (and a Spanish version)? | **Remove the download promise** until a file is supplied |
| Q5 | Publish Spanish YMYL posts before human review? | **No: deploy to production only after the §9 reviews.** Build everything on the branch |
| Q6 | Approve paid keyword data (DataForSEO)? | **No. Use free search-results research, labelled unverified.** |

---

## 12. Working efficiently (for the implementation sessions)
- Start each session with `docs/bilingual/PROGRESS.md`. Read only the files the current phase touches. The audit is done.
- Templates: move markup **as is** (same classes and structure), and only replace text with dictionary lookups. The regression diff proves nothing in English changed.
- Translate in batches (3–4 pages or about 5 posts per batch). Build and validate once per batch, not per file.
- Use scripts for anything repetitive (link localization, hashing, inventories, checks). Don't use subagents or install packages.
- Commit after each batch with clear messages. Update `PROGRESS.md` (a one-line entry per batch) and push to `claude/exciting-cori-cf9ccq`.
- Write down blockers in `PROGRESS.md` → "Blocked" and keep going with independent work.
