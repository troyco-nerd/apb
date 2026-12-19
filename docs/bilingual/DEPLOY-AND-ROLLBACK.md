# Deployment and rollback

**Do not deploy until independent review and the HUMAN-REVIEW.md sign-offs are complete.** Nothing here was run against production, DNS, Cloudflare, GA4, Google Ads or GoHighLevel.

## Before merging
1. CI green (`npm run check` locally also works; browser tests need Chromium, `CHROMIUM_PATH=/path/to/chrome`).
2. Review `docs/bilingual/HUMAN-REVIEW.md` and decide what blocks launch (recommended: legal pages, SMS consent, the 39 flagged posts).
3. Open the Cloudflare Pages **preview deployment** of the PR branch. It is automatically `noindex, nofollow` (host-based rule in `functions/_middleware.ts`, only for non-production hostnames, so it cannot leak into production). Click through `/es/`, switch languages on several pages, submit **one** test lead only if the owner approves (the English and Spanish forms create real GHL contacts).
4. Decide the open items in KNOWN-ISSUES.md (probate form, PDF, privacy policy).

5. Stage conversion rules and CRM mappings per GSC-GA4.md and GHL-SETUP.md. Keep `GHL_LEAD_CONTEXT` unset until mappings are tested.

## Deploy
Merge to the production branch; Cloudflare Pages builds `astro build` (Node 22). Then:
1. Check `https://arkansaspropertybuyers.com/es/`, `/sitemap-index.xml`, `/robots.txt`, `/es/pagina-inexistente/` (Spanish 404 with status 404).
2. Submit `sitemap-index.xml` in Search Console; add the `/es/` URL-prefix property (GSC-GA4.md).
3. Update GA4/Ads/GHL conversion rules for `/es/gracias/…` and verify CRM delivery (GSC-GA4.md, GHL-SETUP.md).
4. Watch Search Console (Pages, Performance filtered to `/es/`) and GA4 (`site_language`) for 2–4 weeks.

## Rollback
- **Fast (≈ minutes):** Cloudflare Pages → Deployments → choose the last good (pre-merge) deployment → *Rollback to this deployment*. This restores the English-only site, and `/es/` URLs return 404 again.
- **Git:** `git revert -m 1 <merge-commit>` and push (or redeploy the baseline commit `25b4285`).
- **Partial rollback (keep English improvements, hide Spanish):** remove `src/pages/es/` and the `blogEs` collection, or unlist the Spanish URLs by setting `indexable:false`. Do not leave pages that hreflang points to returning 404: remove `<link rel=alternate hreflang=es-US>` by removing the Spanish routes from the registry at the same time.
- English URLs never changed, so no English redirects need reversing. If Spanish pages were already indexed, a rollback leaves 404s that Google drops over time; submit a removal in Search Console only if needed.
- Data: the only server-side change is `functions/api/lead.ts` (additional normalised fields). Reverting the commit removes it; GHL custom fields created in the CRM are harmless if left in place.
