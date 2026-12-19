// Unit tests for the lead endpoint (functions/api/lead.ts). Everything external is mocked:
// no Turnstile call, no GoHighLevel call, no real lead is ever created.   Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost } from '../functions/api/lead.ts';

const ENV = {
  GHL_LEAD_CONTEXT: 'true',
  TURNSTILE_SECRET_KEY: 'test-secret',
  GHL_WEBHOOKS: JSON.stringify({ general: 'https://services.leadconnectorhq.com/hooks/general', contact: 'https://services.leadconnectorhq.com/hooks/contact', foreclosure: 'https://services.leadconnectorhq.com/hooks/fc' }),
};

function post(fields, { env = ENV, turnstile = { success: true, hostname: 'arkansaspropertybuyers.com', action: 'lead_form' }, ghlOk = true } = {}) {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), body: init?.body });
    if (String(url).includes('challenges.cloudflare.com')) return new Response(JSON.stringify(turnstile));
    return new Response('{}', { status: ghlOk ? 200 : 500 });
  };
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  const request = new Request('https://arkansaspropertybuyers.com/api/lead', { method: 'POST', body: fd });
  return onRequestPost({ request, env }).then(async (res) => ({ status: res.status, body: await res.json(), calls })).finally(() => { globalThis.fetch = realFetch; });
}
const ghlCall = (r) => r.calls.find((c) => c.url.startsWith('https://services.leadconnectorhq.com/'));
const base = { source: 'sell-your-house', 'cf-turnstile-response': 'tok', firstName: 'Test', phone: '5015550100', email: 'test@example.com' };

test('server config missing → 500', async () => { assert.equal((await post(base, { env: {} })).status, 500); });
test('honeypot filled → silent success, nothing forwarded, Turnstile never called', async () => {
  const r = await post({ ...base, company_website: 'spam.example' });
  assert.equal(r.status, 200); assert.equal(r.calls.length, 0);
});
test('missing Turnstile token → 400', async () => { assert.equal((await post({ source: 'sell-your-house' })).status, 400); });
test('failed Turnstile → 403', async () => { assert.equal((await post(base, { turnstile: { success: false } })).status, 403); });
test('wrong Turnstile hostname → 403', async () => { assert.equal((await post(base, { turnstile: { success: true, hostname: 'evil.example' } })).status, 403); });
test('wrong Turnstile action → 403', async () => { assert.equal((await post(base, { turnstile: { success: true, hostname: 'arkansaspropertybuyers.com', action: 'other' } })).status, 403); });
test('unknown source → 400', async () => { assert.equal((await post({ ...base, source: 'nope' })).status, 400); });

test('Spanish city-page source routes to the general webhook with language fields; anti-spam fields stripped', async () => {
  const r = await post({ ...base, source: 'sell-my-house-fast-conway-ar', preferred_language: 'Spanish', website_locale: 'es-US', landing_page: '/es/vender-mi-casa-rapido-conway-ar/', utm_source: 'google', company_website: '' });
  assert.equal(r.status, 200);
  const c = ghlCall(r); assert.equal(c.url, 'https://services.leadconnectorhq.com/hooks/general');
  assert.equal(c.body.get('preferred_language'), 'Spanish'); assert.equal(c.body.get('website_locale'), 'es-US');
  assert.equal(c.body.get('landing_page'), '/es/vender-mi-casa-rapido-conway-ar/'); assert.equal(c.body.get('utm_source'), 'google');
  assert.equal(c.body.has('cf-turnstile-response'), false); assert.equal(c.body.has('company_website'), false);
});
test('avoid-foreclosure source keeps its dedicated webhook in Spanish too', async () => {
  const r = await post({ ...base, source: 'avoid-foreclosure', preferred_language: 'Spanish', website_locale: 'es-US' });
  assert.equal(ghlCall(r).url, 'https://services.leadconnectorhq.com/hooks/fc');
});
test('language fields are normalised to known values; long attribution is capped', async () => {
  const r = await post({ ...base, preferred_language: '<script>', website_locale: 'xx', gclid: 'g'.repeat(900) });
  const b = ghlCall(r).body;
  assert.equal(b.get('preferred_language'), 'English'); assert.equal(b.get('website_locale'), 'en-US'); assert.equal(b.get('gclid').length, 500);
});
test('English leads are unchanged (no language fields invented)', async () => {
  const b = ghlCall(await post(base)).body;
  assert.equal(b.has('preferred_language'), false); assert.equal(b.get('firstName'), 'Test');
});
test('GoHighLevel failure → 502', async () => { assert.equal((await post(base, { ghlOk: false })).status, 502); });

test('unconfigured CRM gets exactly one legacy payload including consent', async () => {
  const r = await post({ ...base, preferred_language: 'Spanish', website_locale: 'es-US', utm_source: 'google',
    landing_page: '/', conversion_page: '/es/', gclid: 'x', sms_marketing_consent: 'false' },
    { env: { ...ENV, GHL_LEAD_CONTEXT: undefined } });
  assert.equal(r.status, 200);
  assert.equal(r.calls.length, 2);
  const { 'cf-turnstile-response': token, ...legacy } = base;
  assert.deepEqual(Object.fromEntries(ghlCall(r).body), { ...legacy, sms_marketing_consent: 'false' });
});

test('server rejects incomplete leads in Spanish before webhook delivery', async () => {
  for (const fields of [{ email: 'bad' }, { phone: ' ' }, { firstName: '' }, { source: 'contact' }]) {
    const r = await post({ ...base, ...fields, website_locale: 'es-US' });
    assert.equal(r.status, 422);
    assert.match(r.body.error, /Revise/);
    assert.equal(ghlCall(r), undefined);
  }
});
