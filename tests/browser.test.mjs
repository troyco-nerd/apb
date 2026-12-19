// Browser tests against the built site (run `npm run build` first).  Run: node --test tests/*.test.mjs
// External services are never contacted: /api/lead, Turnstile, GA and the GHL widget are intercepted.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { allRoutes } from '../src/i18n/registry.js';
const R = allRoutes();
const es = (enPath) => R.find((r) => r.en === enPath).es;
const byId = (id) => R.find((r) => r.id === id);

const DIST = path.resolve('dist');
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.xml': 'application/xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain', '.ico': 'image/x-icon' };
let server, base, browser;

before(async () => {
  server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let f = path.join(DIST, p);
    if (p.endsWith('/')) f = path.join(f, 'index.html');
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404, { 'content-type': 'text/html' }); return res.end(fs.readFileSync(path.join(DIST, p.startsWith('/es/') ? 'es/404/index.html' : '404.html'))); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] } : {});
});
after(async () => { await browser?.close(); server?.close(); });

// Block third parties; stub Turnstile so the form can be submitted; record /api/lead and gtag events.
async function newPage(ctxOpts = {}) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const leads = [];
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => {
    const u = route.request().url();
    if (u.includes('challenges.cloudflare.com/turnstile')) return route.fulfill({ contentType: 'text/javascript', body: 'window.turnstile={render:function(c,o){window.widgetLanguage=o.language;var i=document.createElement("input");i.type="hidden";i.name="cf-turnstile-response";i.value="tok";c.appendChild(i);o&&o.callback&&o.callback("tok");return "w1"},reset:function(){}};setTimeout(function(){window.apbTurnstileReady&&window.apbTurnstileReady()},0);' });
    if (u.includes('googletagmanager.com/gtag/js')) return route.fulfill({ contentType: 'text/javascript', body: '' });
    return route.abort();
  });
  await page.route('**/api/lead', async (route) => {
    leads.push(route.request().postData() || '');
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  return { ctx, page, leads };
}

test('language switcher works in both directions with JavaScript DISABLED, on every page type', async () => {
  const pairs = ['/', '/sell-your-house/', '/sell-my-house-fast-conway-ar/', '/faq/', '/blog/', '/contact-us/', '/privacy/', '/review/', '/thank-you/contact/', R.find((r) => r.type === 'blog-post').en, R.find((r) => r.type === 'author').en].map((e) => [e, es(e)]);
  const { ctx, page } = await newPage({ javaScriptEnabled: false });
  for (const [en, es] of pairs) {
    await page.goto(base + en);
    await page.locator('a[data-lang-switch][hreflang="es-US"]:visible').first().click();
    assert.equal(new URL(page.url()).pathname, es, `EN→ES from ${en}`);
    assert.equal(await page.locator('html').getAttribute('lang'), 'es-US');
    await page.locator('a[data-lang-switch][hreflang="en-US"]:visible').first().click();
    assert.equal(new URL(page.url()).pathname, en, `ES→EN from ${es}`);
  }
  await ctx.close();
});

test('switcher is keyboard reachable, labelled, and marks the active language', async () => {
  const { ctx, page } = await newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(base + '/es/');
  const nav = page.locator('nav[data-language-switcher]:visible').first();
  assert.ok(await nav.getAttribute('aria-label'));
  assert.equal(await nav.locator('a[aria-current]').getAttribute('lang'), 'es');
  assert.equal((await nav.locator('a').allInnerTexts()).map((s) => s.trim().toLowerCase()).join('|'), 'english|español');
  await nav.locator('a').first().focus();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('hreflang')), 'en-US');
  await ctx.close();
});

test('campaign parameters survive a language switch', async () => {
  const { ctx, page } = await newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(base + '/sell-your-house/?utm_source=google&utm_campaign=test&gclid=abc&fbclid=f&msclkid=m&utm_id=123&private=x');
  await page.locator('a[data-lang-switch][hreflang="es-US"]:visible').first().click();
  await page.waitForLoadState();
  const q = new URL(page.url()).searchParams;
  assert.equal(q.get('utm_source'), 'google'); assert.equal(q.get('gclid'), 'abc');
  assert.equal(q.get('fbclid'), 'f');
  assert.equal(q.get('msclkid'), 'm');
  assert.equal(q.get('utm_id'), '123');
  assert.equal(q.has('private'), false);
  await ctx.close();
});

test('Spanish pages never link back into English except through the switcher', async () => {
  const { ctx, page } = await newPage();
  for (const p of ['/es/', es('/sell-your-house/'), es('/blog/'), es('/avoid-foreclosure/'), R.find((r) => r.type === 'blog-post').es]) {
    await page.goto(base + p);
    const bad = await page.$$eval('a[href^="/"]:not([data-lang-switch])', (as) => as.map((a) => a.getAttribute('href')).filter((h) => !h.startsWith('/es/') && !/\.(png|jpe?g|webp|svg|pdf|xml|txt|webmanifest|ico)(\?|$)/i.test(h) && !h.startsWith('/images/') && !h.startsWith('/_astro/')));
    assert.deepEqual([...new Set(bad)], [], `English internal links on ${p}`);
  }
  await ctx.close();
});

test('Spanish lead form: validation text is Spanish, submit sends language + attribution once, redirects to Spanish thank-you', async () => {
  const { ctx, page, leads } = await newPage({ viewport: { width: 1280, height: 900 } });
  await page.addInitScript(() => { window.__events = []; window.dataLayer = window.dataLayer || []; const push = window.dataLayer.push.bind(window.dataLayer); window.dataLayer.push = function () { window.__events.push(Array.from(arguments[0] || [])); return push.apply(null, arguments); }; });
  await page.goto(base + es('/sell-my-house-fast-conway-ar/') + '?utm_source=google&utm_medium=cpc&utm_campaign=spanish-test');
  await page.fill('#f-street', '123 Calle Prueba');
  await page.click('#btn-next');
  await page.click('#lead-capture-form button[type="submit"]');
  assert.equal(await page.locator(':focus').getAttribute('aria-invalid'), 'true');
  assert.match(await page.locator('#lead-error').textContent(), /campo obligatorio/);
  assert.equal(leads.length, 0);
  await page.fill('input[name="firstName"]', 'Prueba Apellido');

  await page.fill('input[name="phone"]', '5015550100');
  await page.fill('input[name="email"]', 'bad');
  await page.click('#lead-capture-form button[type="submit"]');
  assert.match(await page.locator('#lead-error').textContent(), /correo electrónico/);
  await page.fill('input[name="email"]', 'prueba@example.com');
  // Builds without a public site key cannot render the widget. Supply a token only in that case.
  if (await page.locator('[name="cf-turnstile-response"]').count()) {
    assert.equal(await page.evaluate(() => window.widgetLanguage), 'es');
  } else {
    assert.ok(!process.env.PUBLIC_TURNSTILE_SITE_KEY);
    await page.evaluate(() => {
      const input = document.createElement('input');
      Object.assign(input, { type: 'hidden', name: 'cf-turnstile-response', value: 'tok' });
      document.getElementById('lead-capture-form').appendChild(input);
    });
  }
  await page.check('#cb-sms-transactional').catch(() => {});
  await Promise.all([page.waitForURL(/\/es\/gracias\//, { timeout: 15000 }), page.click('#lead-capture-form button[type="submit"]')]);
  assert.equal(leads.length, 1, 'exactly one POST to /api/lead');
  const body = leads[0];
  for (const needle of ['preferred_language', 'Spanish', 'website_locale', 'es-US', 'landing_page', 'utm_source', 'google', 'spanish-test', 'sell-my-house-fast-conway-ar', 'cf-turnstile-response']) assert.ok(body.includes(needle), `lead body missing ${needle}`);
  assert.match(new URL(page.url()).pathname, /^\/es\/gracias\//);
  await ctx.close();
});

test('analytics: gtag is configured once per page and carries the site language', async () => {
  const { ctx, page } = await newPage();
  for (const [p, lang] of [['/es/', 'es'], ['/', 'en']]) {
    await page.goto(base + p);
    const html = await page.content();
    assert.equal((html.match(/gtag\('config', 'G-S2PVGKQCYR'/g) || []).length, 1, `GA4 config once on ${p}`);
    assert.ok(html.includes(`site_language: '${lang}'`) || html.includes(`site_language":"${lang}"`) || html.includes(`site_language: "${lang}"`), `site_language=${lang} on ${p}`);
    assert.equal((html.match(/googletagmanager\.com\/gtag\/js/g) || []).length, 1, `one gtag.js on ${p}`);
  }
  await ctx.close();
});

test('layouts: no horizontal overflow, header + switcher usable at mobile, tablet and desktop widths on long Spanish pages', async () => {
  const pages = ['/es/', es('/sell-your-house/'), es('/sell-my-house-fast-north-little-rock-ar/'), es('/avoid-foreclosure/'), es('/blog/'), es('/blog/foreclosures-in-arkansas-what-homeowners-should-know/'), es('/contact-us/'), es('/faq/'), es('/privacy/'), '/', '/sell-your-house/', '/faq/'];
  for (const width of [375, 390, 414, 768, 1024, 1280, 1366, 1440, 1536]) {
    const { ctx, page } = await newPage({ viewport: { width, height: 900 } });
    for (const p of pages) {
      await page.goto(base + p);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(over <= 1, `${p} overflows horizontally by ${over}px at ${width}px`);
      if (width >= 1280 && ['/es/', '/'].includes(p)) {
        for (const control of [
          page.locator('header a > span').filter({ hasText: /^Arkansas Property Buyers$/ }),
          page.locator('header a[href^="tel:"] span:visible'),
        ]) {
          const bounds = await control.boundingBox();
          assert.ok(bounds && bounds.width >= 80 && bounds.x + bounds.width <= width,
            `Brand and phone must fit on ${p} at ${width}px`);
        }
        if (p === '/es/') assert.equal(await page.locator('header a[href*="facebook.com"]:visible').count(), 1);
        if (width === 1366 && process.env.HEADER_SCREENSHOT_DIR) {
          await page.locator('header').screenshot({
            path: path.join(process.env.HEADER_SCREENSHOT_DIR, p === '/' ? 'header-en.png' : 'header-es.png'),
          });
        }
      }
      const sw = page.locator('nav[data-language-switcher]');
      let visible = false; for (const el of await sw.all()) if (await el.isVisible()) visible = true;
      if (!visible && width < 1024) { // mobile: switcher lives inside the menu; opening the menu must reveal it
        const toggle = page.locator('button[aria-controls], button[aria-expanded]').first();
        if (await toggle.count()) { await toggle.click(); for (const el of await sw.all()) if (await el.isVisible()) visible = true; }
      }
      assert.ok(visible, `language switcher not reachable on ${p} at ${width}px`);
    }
    await ctx.close();
  }
});

test('Spanish 404 is served for unknown /es/ URLs, English 404 for others', async () => {
  const { ctx, page } = await newPage();
  const r1 = await page.goto(base + '/es/no-existe/'); assert.equal(r1.status(), 404); assert.equal(await page.locator('html').getAttribute('lang'), 'es-US');
  const r2 = await page.goto(base + '/does-not-exist/'); assert.equal(r2.status(), 404); assert.equal(await page.locator('html').getAttribute('lang'), 'en-US');
  await ctx.close();
});

test('mobile menu excludes hidden links from Tab and keeps the last link reachable', async () => {
  const { ctx, page } = await newPage({ viewport: { width: 390, height: 667 } });
  for (const path of ['/contact-us/', es('/contact-us/')]) {
    await page.goto(base + path);
    const toggle = page.locator('#mobNavToggle');
    await toggle.click();
    await page.locator('#mobNav a').last().click({ trial: true, timeout: 4000 });
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => !!document.activeElement.closest('#mobNav')), false);
  }
  await ctx.close();
});

test('Only English pages include the English GHL chat widget', async () => {
  const { ctx, page } = await newPage();
  for (const [url, widgetCount] of [['/', 1], ['/es/', 0], [es('/contact-us/'), 0]]) {
    await page.goto(base + url);
    assert.equal(await page.locator('script[src="https://widgets.leadconnectorhq.com/loader.js"]').count(), widgetCount);
    assert.equal(await page.locator('script[src="https://link.msgsndr.com/js/external-tracking.js"]').count(), 1);
  }
  await ctx.close();
});
