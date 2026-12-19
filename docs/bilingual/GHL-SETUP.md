# GoHighLevel (GHL): what the website now sends and what to configure

**No GHL account, workflow, pipeline or field was changed, and no live lead was created.** All testing used a mocked `fetch` (`tests/lead-api.test.mjs`).

## What changed on the website side
Every form using the shared handler (all except probate) now adds these fields at submit time (`src/layouts/Layout.astro` → `appendLeadContext`). `functions/api/lead.ts` validates/normalises them (language values whitelisted, attribution values capped at 500 characters) and forwards them to the **same webhook as before** only when the Pages Functions environment variable `GHL_LEAD_CONTEXT` equals the literal string `true`. Turnstile and honeypot checks remain in force. Existing fields are unchanged.

| Field | Values | Purpose |
|---|---|---|
| `preferred_language` | `English` / `Spanish` | Segment/route Spanish leads |
| `website_locale` | `en-US` / `es-US` | Technical locale of the page |
| `conversion_page` | path of the form page, e.g. `/es/contacto/` | Original page of the conversion |
| `landing_page`, `referrer` | first-touch values from sessionStorage | Attribution |
| `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content` | first-touch | Campaign attribution |
| `gclid`, `gbraid`, `wbraid`, `fbclid`, `msclkid` | first-touch | Ad click IDs |

`source` stays the **English** value (e.g. `contact`, `avoid-foreclosure`) so the existing webhook routing and pipelines keep working for Spanish leads. `lead_source` is still the existing hard-coded value (it says "Organic Website" even for paid traffic; see "Recommended" below).

## Required CRM configuration (owner / GHL admin)
1. **Create contact custom fields** (type: single-line text) with these unique keys: `preferred_language`, `website_locale`, `conversion_page`, `landing_page`, `referrer`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `gclid`, `gbraid`, `wbraid`, `fbclid`, `msclkid`. Before creating, check whether equivalents already exist. **Do not create duplicates.** I could not inspect the account, so this is unverified. If the webhook is an *inbound webhook trigger* workflow, map the new payload keys in the workflow's "Create/Update Contact" step.
2. **Before mapping**, leave `GHL_LEAD_CONTEXT` unset. The handler strips all 15 optional keys before the single webhook POST. Leads still use existing fields and consent values. No language routing or attribution is available in this mode. **After mapping** all eight webhook destinations, enable the variable in Preview first and rebuild. With owner approval, verify a tagged test contact, pipeline, consent and language in each workflow. Enable it in Production for the launch build only after confirmation. To disable, unset it and rebuild. Webhook failure gives HTTP 502 without a success redirect or automatic replay. A 2xx alone cannot prove CRM contact creation.
3. **Optional workflow rule:** if `preferred_language = Spanish` then add tag `spanish-lead` and notify the owner. **Do not** auto-send Spanish text/SMS templates unless Spanish messaging is approved (see DECISIONS.md #1).
4. **SMS consent:** unchanged checkboxes. Spanish consent wording needs legal review before launch (HUMAN-REVIEW.md).

## Recommended (separate tasks, not done)
- Stop hard-coding `lead_source = Organic Website`; derive it from `utm_*`/`gclid`.
- Fix the probate form pipeline (KNOWN-ISSUES.md #1).

## Conversion workflows at launch
Inventory URL filters in Page Visited triggers and workflow branches before release. Add the matching Spanish path from GSC-GA4.md as an OR alternative in the same workflow. Keep source-based webhook triggers unchanged. Exclude both probate success paths until delivery is repaired. Check workflow history for duplicate entries from page refreshes and language switches. Prefer the accepted webhook as the single lead trigger if that already drives the workflow.

## Optional Spanish chat widget

The English GoHighLevel chat widget loads only on English pages. Spanish visitors can use the Spanish forms and contact page. The separate GHL tracking script remains active in both languages.

To enable Spanish chat later, create a separate widget in GoHighLevel and localize the greeting, buttons, prompts and offline messages. Confirm how the team will handle Spanish inquiries. Copy the widget's embed snippet and add it to the Spanish branch of the locale check in `src/layouts/Layout.astro`. In preview, verify that each language loads only its own widget before publishing.
