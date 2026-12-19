# English source-content issues noticed during translation (not changed; for the English content owner)

Translated faithfully so ES mirrors EN. Fix in EN first, then re-run `scripts/i18n/status.mjs --update`; the stale-hash check will flag the ES posts for re-review.

- `how-to-get-tenants-out-of-a-property-in-arkansas`: heading "The 3-Day Notice to Vacate for Nonpayment" but body says a 5-day notice.
- `eviction-notice-rules-in-arkansas-explained`: heading "Nonpayment of Rent and the Three-Day Notice" but body says five days.
- `how-to-ready-your-house-for-sale-in-arkansas` / `what-a-landlord-cannot-do...` / others: missing line breaks where a paragraph runs into the next ("closing.If ..."); ES versions insert the break.
- Several posts state statutory figures (fees, notice periods, tax rates) without a date; flagged for legal/tax review in HUMAN-REVIEW.md.
