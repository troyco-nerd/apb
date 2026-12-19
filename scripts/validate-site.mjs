// Whole-site validation of the built `dist/` (run `npm run build` first).
//   node scripts/validate-site.mjs [--json report.json]
// Exits 1 on any failure. Everything is derived from src/i18n/registry.js (the single source of truth).
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { allRoutes as getAllRoutes } from '../src/i18n/registry.js';
import { SITE_URL } from '../src/i18n/config.js';

import { cities } from '../src/data/cities.js';
import { ui } from '../src/i18n/ui.js';

const allRoutes = getAllRoutes();
const DIST = path.resolve('dist');
const errors = [];
const err = (check, page, msg) => errors.push({ check, page, msg });
const stats = { en: 0, es: 0, pairs: 0, indexablePairs: 0 };

const fileFor = (p) => (p === '/404/' ? path.join(DIST, '404.html') : path.join(DIST, p.replace(/^\//, ''), p.endsWith('/') ? 'index.html' : ''));
const exists = (p) => fs.existsSync(fileFor(p));
const abs = (p) => SITE_URL + p;
const cache = new Map();
const load = (p) => { if (!cache.has(p)) cache.set(p, fs.existsSync(fileFor(p)) ? cheerio.load(fs.readFileSync(fileFor(p), 'utf8')) : null); return cache.get(p); };

// Words that identify English prose. Used to detect untranslated copy on Spanish pages.
const EN_WORDS = new Set('the and you your with for that this are have will from our we is of to in on be can not what how when why who which they their them but or if at by it its an get more about help need free yes all any'.split(' '));
const ES_WORDS = new Set('el la los las de del y que en un una con para por su sus es son no se al lo como más pero o si le les usted ustedes nuestro nuestra nuestros nuestras hay sin sobre'.split(' '));
const englishRatio = (text) => {
  const w = text.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-záéíóúñü' ]+/g, ' ').split(/\s+/).filter(Boolean);
  if (w.length < 6) return 0;
  const en = w.filter((x) => EN_WORDS.has(x)).length, es = w.filter((x) => ES_WORDS.has(x)).length;
  return en / w.length > 0.2 && en > es * 1.5 ? en / w.length : 0;
};

// Proper names, quoted signs and carrier commands are intentional. Schema identifiers are not prose.
const allowed = [
  'Arkansas Property Buyers', "Mom’s House", "Mom's House", 'Arkansas Real Estate Investors Association',
  'Arkansas Landlord Association', 'GoHighLevel', 'Little Rock', ...cities.flatMap(c => [c.name, c.county]),
  'Randy Thomason', 'Anthony Thomason', 'Bobby Holts', 'Laighton Piepenbrok',
  '123 Main St', '2024 Arkansas Valley Dr., Ste 407', 'LLC', 'FHA', 'HUD', 'STOP', 'HELP',
  '“House for Sale”', '“HOUSE FOR SALE”', '“For Sale”', '“SOLD”',
  '“FOR SALE”', '«For Sale by Owner»', '«for sale by owner»', '(For Sale By Owner)',
];
const checkCopy = (page, field, value) => {
  if (typeof value !== 'string' || !value) return;
  const copy = allowed.reduce((s, name) => s.replaceAll(name, ' '), value).replace(/\s+/g, ' ').trim();
  if (englishRatio(copy) || /\b(?:your|our|you|please|submit|click|enter|invalid|required|sending|message|address|phone|name|learn more|read more|call us|sell my|we buy|get a|cash offer|for sale|thank you|try again)\b/i.test(copy)) {
    err('english-leak', page, field + ': ' + value.slice(0, 100));
  }
};
for (const [key, message] of Object.entries(ui.es.form)) checkCopy('ui.es.form', key, message);

// ---- 1. every route: both files exist, head metadata is correct --------------------------------------
const indexableUrls = { en: new Set(), es: new Set() };
const englishOnly = [];
for (const r of allRoutes) {
  if (!r.es) { // intentionally English-only utility page: must exist and must stay noindex
    englishOnly.push(r.id); stats.en++;
    const $ = load(r.en);
    if (!$) err('pair', r.id, `missing English file for ${r.en}`);
    else if (r.indexable || !/noindex/i.test($('meta[name="robots"]').attr('content') || '')) err('robots', r.en, 'English-only page must be non-indexable with noindex');
    continue;
  }
  const enOk = exists(r.en), esOk = exists(r.es);
  if (!enOk) err('pair', r.id, `missing English file for ${r.en}`);
  if (!esOk) err('pair', r.id, `missing Spanish file for ${r.es}`);
  if (enOk) stats.en++;
  if (esOk) stats.es++;
  if (!enOk || !esOk) continue;
  stats.pairs++;
  if (r.indexable) { stats.indexablePairs++; indexableUrls.en.add(abs(r.en)); indexableUrls.es.add(abs(r.es)); }

  for (const [loc, p, other] of [['en', r.en, r.es], ['es', r.es, r.en]]) {
    const $ = load(p);
    const where = p;
    const lang = $('html').attr('lang');
    const wantLang = loc === 'en' ? 'en-US' : 'es-US';
    if (lang !== wantLang) err('html-lang', where, `lang="${lang}" expected ${wantLang}`);
    const title = $('title').text().trim(), desc = $('meta[name="description"]').attr('content')?.trim();
    if (!title) err('metadata', where, 'missing <title>');
    if (!desc) err('metadata', where, 'missing meta description');
    const h1s = $('h1').length;
    if (h1s !== 1) err('headings', where, `${h1s} <h1> elements (expected 1)`);
    const robots = $('meta[name="robots"]').attr('content') || '';
    const canon = $('link[rel="canonical"]').attr('href');
    const alts = Object.fromEntries($('link[rel="alternate"][hreflang]').toArray().map((e) => [$(e).attr('hreflang'), $(e).attr('href')]));
    if (r.indexable) {
      if (/noindex/i.test(robots)) err('robots', where, 'indexable page has noindex');
      if (canon !== abs(p)) err('canonical', where, `canonical ${canon} expected ${abs(p)}`);
      if (alts['en-US'] !== abs(r.en)) err('hreflang', where, `en-US → ${alts['en-US']} expected ${abs(r.en)}`);
      if (alts['es-US'] !== abs(r.es)) err('hreflang', where, `es-US → ${alts['es-US']} expected ${abs(r.es)}`);
      if (alts['x-default'] !== abs(r.en)) err('hreflang', where, `x-default → ${alts['x-default']} expected ${abs(r.en)}`);
      if (Object.keys(alts).length !== 3) err('hreflang', where, `expected 3 alternates, found ${Object.keys(alts).length}`);
    } else {
      if (!/noindex/i.test(robots)) err('robots', where, 'non-indexable page lacks noindex');
      if (Object.keys(alts).length) err('hreflang', where, 'non-indexable page must not declare hreflang');
    }
    // switcher: crawlable link to the other language, targeting the equivalent page
    const sw = $('a[data-lang-switch]');
    if (r.id === '404') { /* a 404 has no equivalent page: its switcher points at each language's homepage */ continue; }
    const swTargets = new Set(sw.map((_, e) => $(e).attr('href')).get());
    if (!swTargets.has(r.en) || !swTargets.has(r.es)) err('switcher', where, `switcher links ${[...swTargets].join(', ')} expected ${r.en} and ${r.es}`);
    if (!sw.filter((_, e) => $(e).attr('href') === other && $(e).attr('hreflang')).length) err('switcher', where, `no switcher link to ${other}`);
    if (sw.filter('[aria-current]').length === 0) err('switcher', where, 'active language not marked (aria-current)');
    // a Spanish page must never be an exact copy of its English twin
    if (loc === 'es' && title && title === load(r.en).root().find('title').text().trim()) err('metadata', where, 'Spanish title identical to English title');
  }
}

// ---- 2. Spanish 404 + noindex ------------------------------------------------------------------------
{
  const f = path.join(DIST, 'es/404/index.html');
  if (!fs.existsSync(f)) err('404', '/es/404/', 'missing Spanish 404');
  else { const $ = cheerio.load(fs.readFileSync(f, 'utf8')); if ($('html').attr('lang') !== 'es-US') err('404', '/es/404/', 'wrong lang'); if (!/noindex/i.test($('meta[name=robots]').attr('content') || '')) err('404', '/es/404/', 'no noindex'); }
}

// ---- 3. sitemaps ---------------------------------------------------------------------------------------
const readLocs = (f) => [...fs.readFileSync(path.join(DIST, f), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const idx = readLocs('sitemap-index.xml').map((u) => u.replace(SITE_URL + '/', ''));
const dates = new Map(allRoutes.filter(r => r.indexable).flatMap(r => ['en', 'es'].map(l => [abs(r[l]), r.lastmod[l]])));
for (const f of idx) {
  const xml = cheerio.load(fs.readFileSync(path.join(DIST, f), 'utf8'), { xml: true });
  xml('url').each((_, el) => {
    const url = xml(el).find('loc').text();
    const date = xml(el).find('lastmod').text().slice(0, 10);
    if (!date || date !== dates.get(url)) err('lastmod', url, 'expected ' + dates.get(url) + ', found ' + date);
  });
}
const sm = { en: new Set(), es: new Set() };
for (const f of idx) for (const u of readLocs(f)) {
  const loc = u.startsWith(SITE_URL + '/es/') ? 'es' : 'en';
  if (!f.includes(`-${loc}-`)) err('sitemap', f, `${u} listed in the wrong-language sitemap`);
  if (sm[loc].has(u)) err('sitemap', f, `duplicate ${u}`);
  sm[loc].add(u);
}
for (const loc of ['en', 'es']) {
  for (const u of indexableUrls[loc]) if (!sm[loc].has(u)) err('sitemap', loc, `indexable page missing from sitemap: ${u}`);
  for (const u of sm[loc]) if (!indexableUrls[loc].has(u)) err('sitemap', loc, `sitemap lists a non-indexable/unknown URL: ${u}`);
}
if (!/Sitemap: .*sitemap-index\.xml/.test(fs.readFileSync(path.join(DIST, 'robots.txt'), 'utf8'))) err('robots.txt', 'robots.txt', 'does not reference sitemap-index.xml');

// ---- 4. every built page: links, JSON-LD, English leakage on Spanish pages ---------------------------------
const enPaths = new Set(allRoutes.map((r) => r.en));
const esForEn = new Map(allRoutes.map((r) => [r.en, r.es]));
const allHtml = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) allHtml.push(p); } })(DIST);
const orgIds = { en: new Set(), es: new Set() };
let linkCount = 0;
for (const file of allHtml) {
  const rel = '/' + path.relative(DIST, file).replace(/index\.html$/, '').replace(/\\/g, '/');
  const isEs = rel.startsWith('/es/');
  const $ = cheerio.load(fs.readFileSync(file, 'utf8'));
  // internal links must resolve
  $('a[href]').each((_, a) => {
    let href = $(a).attr('href');
    if (!href || /^(mailto:|tel:|sms:|#|javascript:)/.test(href)) return;
    if (href.startsWith(SITE_URL)) href = href.slice(SITE_URL.length) || '/';
    if (!href.startsWith('/')) return;
    linkCount++;
    const clean = decodeURI(href.split('#')[0].split('?')[0]);
    if (!clean) return;
    const target = clean.endsWith('/') ? path.join(DIST, clean, 'index.html') : path.join(DIST, clean);
    if (!fs.existsSync(target) && !fs.existsSync(target + '/index.html')) err('broken-link', rel, `${href}`);
    if (clean.length > 1 && !clean.endsWith('/') && !/\.[a-z0-9]+$/i.test(clean)) err('trailing-slash', rel, `${href} lacks trailing slash`);
    // Spanish pages must stay in Spanish (the language switcher is the only allowed exit)
    if (isEs && !clean.startsWith('/es/') && enPaths.has(clean) && !$(a).is('[data-lang-switch]') && esForEn.get(clean)) err('lang-leak-link', rel, `links to English page ${href} (Spanish: ${esForEn.get(clean)})`);
  });
  // JSON-LD must parse; collect organization ids
  $('script[type="application/ld+json"]').each((_, s) => {
    try {
      const j = JSON.parse($(s).text(), (key, value) => {
        if (isEs && typeof value === 'string' && !key.startsWith('@') && !value.startsWith('http') &&
            !['availableLanguage', 'contactType', 'inLanguage'].includes(key)) checkCopy(rel, 'JSON-LD ' + key, value);
        return value;
      });
      const nodes = Array.isArray(j) ? j : j['@graph'] ? j['@graph'] : [j];
      for (const n of nodes) {
        if (!n['@type']) err('json-ld', rel, 'node without @type');
        const types = [].concat(n['@type']);
        if (types.some((t) => /Organization|LocalBusiness|RealEstateAgent/.test(t)) && n['@id']) orgIds[isEs ? 'es' : 'en'].add(n['@id']);
        if (n.inLanguage && isEs && types.some((t) => /WebPage|Article|BlogPosting|ProfilePage|CollectionPage|AboutPage|ContactPage|FAQPage/.test(t)) && !/^es/.test([].concat(n.inLanguage)[0])) err('json-ld', rel, `inLanguage ${n.inLanguage} on Spanish page`);
        if (n.url && typeof n.url === 'string' && !n.url.startsWith('http')) err('json-ld', rel, `relative url ${n.url}`);
      }
    } catch (e) { err('json-ld', rel, 'invalid JSON-LD: ' + e.message); }
  });
  if (isEs) {
    checkCopy(rel, 'title', $('title').text());
    checkCopy(rel, 'description', $('meta[name="description"]').attr('content'));
    $('[alt], [aria-label], [placeholder]').each((_, el) => {
      for (const attr of ['alt', 'aria-label', 'placeholder']) checkCopy(rel, attr, $(el).attr(attr));
    });
    // untranslated English prose: block-level text with English-dominant vocabulary
    $('p, li, h1, h2, h3, h4, button, label, td, th, figcaption, summary').each((_, el) => {
      if ($(el).closest('[lang="en"], [translate="no"], script, style, noscript, svg').length) return;
      if ($(el).find('p, li, h2, h3, div').length) return; // only leaf blocks
      const t = $(el).text().replace(/\s+/g, ' ').trim();
      checkCopy(rel, el.tagName, t);
    });
    $('img').each((_, i) => { if (!$(i).attr('alt') && $(i).attr('alt') !== '') err('img-alt', rel, `missing alt on ${$(i).attr('src')}`); });
    // lead forms: the shared submit handler (Layout.astro) adds preferred_language/website_locale/landing_page at send time,
    // so the page must ship that handler in Spanish mode, and any explicit thank-you redirect must be Spanish.
    $('form#lead-capture-form').each((_, f) => {
      if (!$(f).is('[novalidate]')) err('form', rel, 'native validation enabled');
      const html = $.html();
      if (!/preferred_language/.test(html) || !/website_locale/.test(html)) err('form', rel, 'lead handler with language fields missing');
      if (!/var locale\s*=\s*"es"|locale\s*=\s*"es"/.test(html)) err('form', rel, 'lead handler not in Spanish mode');
      if ($(f).find('#cb-sms-transactional').length) {
        for (const selector of ['#sms-transactional-details', '#sms-marketing-details']) {
          const text = $(f).find(selector).text();
          if (!text.includes('STOP') || !text.includes('HELP')) err('sms', rel, 'carrier commands missing');
        }
        if (!$(f).text().includes('pueden llegar en inglés')) err('sms', rel, 'follow-up language missing');
      }
      const ty = $(f).attr('data-thank-you');
      if (ty && !ty.startsWith('/es/')) err('form', rel, `thank-you redirect ${ty} is not Spanish`);
      if (!$(f).find('input[name="source"]').length) err('form', rel, 'lead form without source field');
    });
  }
}
const o = [...orgIds.en], s = [...orgIds.es];
if (o.length !== 1 || s.length !== 1 || o[0] !== s[0]) err('json-ld', 'site', `Organization @id differs between languages: en=${o.join('|')} es=${s.join('|')}`);

// ---- report --------------------------------------------------------------------------------------------
const byCheck = {};
for (const e of errors) (byCheck[e.check] ??= []).push(e);
const summary = {
  englishPages: stats.en, englishOnlyNoindexPages: englishOnly, spanishPages: stats.es, validPagePairs: stats.pairs - new Set(errors.filter((e) => ['pair'].includes(e.check)).map((e) => e.page)).size,
  indexablePairs: stats.indexablePairs, htmlFilesChecked: allHtml.length, internalLinksChecked: linkCount,
  sitemapUrls: { en: sm.en.size, es: sm.es.size },
  failures: Object.fromEntries(Object.entries(byCheck).map(([k, v]) => [k, v.length])), totalFailures: errors.length,
};
console.log(JSON.stringify(summary, null, 2));
for (const [k, v] of Object.entries(byCheck)) { console.log(`\n✗ ${k} (${v.length})`); for (const e of v.slice(0, 15)) console.log(`   ${e.page}  ${e.msg}`); if (v.length > 15) console.log(`   … ${v.length - 15} more`); }
const j = process.argv.indexOf('--json'); if (j > -1) fs.writeFileSync(process.argv[j + 1], JSON.stringify({ summary, errors }, null, 2));
process.exit(errors.length ? 1 : 0);
