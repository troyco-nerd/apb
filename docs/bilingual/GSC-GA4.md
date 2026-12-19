# Search Console and GA4: configuration for the Spanish site

No live account was accessed or changed. Steps for the owner.

## Google Search Console
1. The existing **Domain** property (or `https://arkansaspropertybuyers.com/` URL-prefix property) already covers `/es/`.
2. **Add a URL-prefix property** `https://arkansaspropertybuyers.com/es/`. Reports (performance, indexing, Core Web Vitals) are then split for Spanish pages only.
3. Submit **`https://arkansaspropertybuyers.com/sitemap-index.xml`** in the domain or root property. Both child maps are at the root, outside the `/es/` URL-prefix property. Use that property for reporting.
4. After launch, use URL Inspection on `/es/` and a few Spanish pages. Confirm "User-declared canonical" = itself and that hreflang alternates are detected.
5. Note: Search Console no longer has an International Targeting report; hreflang is verified by the HTML tags (checked by `scripts/validate-site.mjs`).
6. **Indexing data:** none was available in this project. Every number in REPORT.md about indexing says *eligible for indexing*, never *indexed*. Check the Pages report 2–4 weeks after launch.

## GA4 (property measurement ID `G-S2PVGKQCYR`, unchanged)
- Each page sends `site_language` (`en` / `es`) with the page config. `phone_call_click` sets it explicitly. `google_review_click` relies on the page config.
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

### Before release and at launch
1. Inventory GA4 created events, GTM triggers, Google Ads conversion actions and GHL page rules. The site emits no `generate_lead`. An English-only URL condition misses Spanish visits. Keep existing event and conversion names.
2. For GA4 `page_view` rules on `page_location`, match either canonical URL in the relevant row, allowing query strings and optional trailing slashes. For GTM Page Path, a combined lead rule can use `^/(thank-you/(sell-my-house-fast|contact|avoid-foreclosure|sell-as-is|senior-living-transition|senior-care-help)|es/gracias/(vender-mi-casa|contacto|ejecucion-hipotecaria|como-esta|vivienda-para-mayores|guia-cuidado-de-mayores))/?$`. Preserve narrower per-form rules. Exclude probate in both languages until its webhook works.
3. For Ads importing a GA4 key event, keep the existing import. For direct Ads URL rules or GTM tags, add the corresponding Spanish path as an OR condition to the same action. Avoid double-counting a direct tag and an import. Follow GHL-SETUP.md for workflow filters.
4. Publish the updated rules with the site. With permission, check both locales in Tag Assistant, GA4 DebugView, Ads diagnostics and GHL workflow history. Expect one conversion per successful test and none on validation failure. A page-view rule alone can count reloads, direct visits or language switches. Verify deduplication before relying on totals.

- Report Spanish conversions: Explore → Free form → rows *Page path*, filter `starts with /es/`, values *Key events*; or compare using the *Site language* dimension.
- Preserved and unchanged: GA4 tag (loaded once per page, verified by the browser test), phone-click event, review-click event, GHL widget, and existing ad integrations. Language switch links keep `utm_*`/click-ID query parameters.
