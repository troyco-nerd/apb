# GoHighLevel (GHL): what the website now sends and what to configure

**No GHL account, workflow, pipeline or field was changed, and no live lead was created.** All testing used a mocked `fetch` (`tests/lead-api.test.mjs`).

## What changed on the website side
Every Spanish form (and English form) now adds these fields at submit time (`src/layouts/Layout.astro` → `appendLeadContext`). `functions/api/lead.ts` validates/normalises them (language values whitelisted, attribution values capped at 500 characters) and forwards them to the **same webhook as before**, after Turnstile and honeypot checks. Existing fields are unchanged.

| Field | Values | Purpose |
|---|---|---|
| `preferred_language` | `English` / `Spanish` | Segment/route Spanish leads |
| `website_locale` | `en-US` / `es-US` | Technical locale of the page |
| `conversion_page` | path of the form page, e.g. `/es/contacto/` | Original page of the conversion |
| `landing_page`, `referrer` | first-touch values from sessionStorage | Attribution |
| `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content` | first-touch | Campaign attribution |
| `gclid`, `gbraid`, `wbraid`, `fbclid`, `msclkid` | first-touch | Ad click IDs |

`source` stays the **English** value (e.g. `contact-us`, `avoid-foreclosure`) so the existing webhook routing and pipelines keep working for Spanish leads. `lead_source` is still the existing hard-coded value (it says "Organic Website" even for paid traffic; see "Recommended" below).

## Required CRM configuration (owner / GHL admin)
1. **Create contact custom fields** (type: single-line text) with these unique keys: `preferred_language`, `website_locale`, `conversion_page`, `landing_page`, `referrer`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `gclid`, `gbraid`, `wbraid`, `fbclid`, `msclkid`. Before creating, check whether equivalents already exist. **Do not create duplicates.** I could not inspect the account, so this is unverified. If the webhook is an *inbound webhook trigger* workflow, map the new payload keys in the workflow's "Create/Update Contact" step.
2. Until fields exist, GHL will simply ignore or store the extra keys in the webhook payload. Existing lead flow is not affected.
3. **Optional workflow rule:** if `preferred_language = Spanish` then add tag `spanish-lead` and notify the owner. **Do not** auto-send Spanish text/SMS templates unless Spanish messaging is approved (see DECISIONS.md #1).
4. **SMS consent:** unchanged checkboxes. Spanish consent wording needs legal review before launch (HUMAN-REVIEW.md).

## Recommended (separate tasks, not done)
- Stop hard-coding `lead_source = Organic Website`; derive it from `utm_*`/`gclid`.
- Fix the probate form pipeline (KNOWN-ISSUES.md #1).
