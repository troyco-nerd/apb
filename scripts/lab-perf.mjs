// LAB measurement only (not field data): loads built pages from dist/ in headless Chromium with a mobile viewport and
// 4x CPU slowdown, third-party hosts blocked (GA, GHL widget, Turnstile, Google Fonts), and records LCP and CLS.
// Network is local and unthrottled, so absolute LCP is optimistic. Use it to compare before/after and catch regressions.
// Usage: CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/lab-perf.mjs [--json out.json]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
import { getRoute, path as pagePath } from '../src/i18n/registry.js';
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURI(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join('dist', p); if (fs.existsSync(f) && fs.statSync(f).isFile()) { r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); } else { r.statusCode = 404; r.end('nf'); } });
await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
const ids = ['home', 'sell-your-house', 'probate-help', 'contact-us', 'blog'];
const urls = [];
for (const id of ids) for (const l of ['en', 'es']) urls.push([id + ' ' + l, pagePath(id, l)]);
urls.push(['city conway en', '/sell-my-house-fast-conway-ar/'], ['city conway es', '/es/vender-mi-casa-rapido-conway-ar/']);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] });
const out = [];
for (const [name, u] of urls) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  const pg = await ctx.newPage(); const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (r) => r.abort());
  await pg.addInitScript(() => { window.__lcp = 0; window.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
  await pg.goto(`http://localhost:${port}${u}`, { waitUntil: 'load' }); await pg.waitForTimeout(1500);
  await pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await pg.waitForTimeout(800);
  const m = await pg.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: +window.__cls.toFixed(4), imgs: document.images.length }));
  out.push({ page: name, url: u, ...m }); await ctx.close();
}
await b.close(); srv.close();
console.table(out);
const i = process.argv.indexOf('--json'); if (i > 0) fs.writeFileSync(process.argv[i + 1], JSON.stringify({ kind: 'LAB (headless Chromium, mobile viewport, 4x CPU throttle, local unthrottled network, third parties blocked)', results: out }, null, 1));
