# Search Console and GA4: configuration for the Spanish site

No live account was accessed or changed. Steps for the owner.

## Google Search Console
1. The existing **Domain** property (or `https://arkansaspropertybuyers.com/` URL-prefix property) already covers `/es/`.
2. **Add a URL-prefix property** `https://arkansaspropertybuyers.com/es/`. Reports (performance, indexing, Core Web Vitals) are then split for Spanish pages only.
3. In each property, submit **`https://arkansaspropertybuyers.com/sitemap-index.xml`** (it lists `sitemap-en-*.xml` and `sitemap-es-*.xml`, 90 URLs each). Both properties accept it.
4. After launch, use URL Inspection on `/es/` and a few Spanish pages. Confirm "User-declared canonical" = itself and that hreflang alternates are detected.
5. Note: Search Console no longer has an International Targeting report; hreflang is verified by the HTML tags (checked by `scripts/validate-site.mjs`).
6. **Indexing data:** none was available in this project. Every number in REPORT.md about indexing says *eligible for indexing*, never *indexed*. Check the Pages report 2–4 weeks after launch.

## GA4 (property measurement ID `G-S2PVGKQCYR`, unchanged)
- Each page sends `site_language` (`en-US` / `es-US`) with the page config; custom events `phone_call_click` and `google_review_click` also carry `site_language`. No personal data is sent.
- **Register the custom dimension:** Admin → Custom definitions → Create custom dimension: name *Site language*, scope *Event*, parameter `site_language`. (Only data collected after registration is available.)
- **Segment Spanish traffic without waiting:** add a filter/comparison on *Page path + query string* "starts with `/es/`".
- **Conversions:** the site has no GA4 form-submit event of its own; conversions are most likely counted as visits to the thank-you pages (unverified: I had no GA4 access). Spanish thank-you URLs are different (all `noindex`):

| English | Spanish |
|---|---|
| `/thank-you/sell-my-house-fast/` | `/es/gracias/vender-mi-casa/` |
| `/thank-you/contact/` | `/es/gracias/contacto/` |
| `/thank-you/avoid-foreclosure/` | `/es/gracias/ejecucion-hipotecaria/` |
| `/thank-you/probate-help/` | `/es/gracias/sucesion/` |
| `/thank-you/sell-as-is/` | `/es/gracias/como-esta/` |
| `/thank-you/senior-living-transition/` | `/es/gracias/vivienda-para-mayores/` |
| `/thank-you/senior-care-help/` | `/es/gracias/guia-cuidado-de-mayores/` |

  **Action for owner:** wherever a GA4 key event, Google Ads conversion or GHL/Meta rule matches `/thank-you/`, change the match to *contains `thank-you/` OR contains `/gracias/`* (or add the Spanish URLs). Otherwise Spanish leads will not be counted. If conversion is defined on a *GA4 event* instead, no website change is needed.
- Report Spanish conversions: Explore → Free form → rows *Page path*, filter `starts with /es/`, values *Key events*; or compare using the *Site language* dimension.
- Preserved and unchanged: GA4 tag (loaded once per page, verified by the browser test), phone-click event, review-click event, GHL widget, and existing ad integrations. Language switch links keep `utm_*`/click-ID query parameters.
