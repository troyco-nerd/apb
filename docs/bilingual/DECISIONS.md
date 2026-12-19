# Owner decisions (2026-12-19)

1. **Spanish service.** Spanish-speaking staff and Spanish phone/consultation services are **not advertised** until the owner confirms them. The Spanish site is complete, but contains no such claim. Phone numbers remain the existing English-service numbers.
2. **Probate form.** Not repaired and its submission pipeline not changed. Documented in KNOWN-ISSUES.md #1. The probate page is included in the bilingual rebuild.
3. **Conversion tracking.** Website-side architecture only (see GSC-GA4.md, GHL-SETUP.md). No changes to live GA4, Google Ads or GoHighLevel accounts.
4. **Missing PDF.** Broken download link and the promise removed temporarily. Documented in KNOWN-ISSUES.md #2.
5. **Expert review.** All Spanish posts (including legal/financial) are translated and present in the build. 39 are marked `legal-review-required`; all legal pages and SMS consent text also need review (HUMAN-REVIEW.md) **before production deployment**.
6. **Keyword research.** Free methods only, no paid APIs. Findings are *unverified*, not measured volumes (KEYWORD-RESEARCH.md).
7. **Service area.** Unchanged. No new Northwest Arkansas / De Queen or other markets were added because of Spanish-speaking populations. Spanish city pages exist only for the 12 existing English city pages.
8. **No merge, no deploy.** The branch awaits independent review.
