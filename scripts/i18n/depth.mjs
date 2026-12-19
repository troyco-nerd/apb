// Run after the build. Word ratios are review signals, not a reason to pad a translation.
import fs from 'node:fs';
import { load } from 'cheerio';
import { allRoutes } from '../../src/i18n/registry.js';
import { SITE_URL } from '../../src/i18n/config.js';

function measure(path) {
  const $ = load(fs.readFileSync('dist' + (path === '/404/' ? '/404.html' : path + 'index.html')));
  const title = $('title').text();
  const description = $('meta[name=description]').attr('content') || '';
  const fields = $('form [name]').map((_, el) => {
    const { name, type, value } = el.attribs;
    return type === 'hidden' ? name + '=' + value : name;
  }).get();
  const schema = $('script[type="application/ld+json"]').map((_, el) => {
    const keys = [];
    JSON.parse($(el).text(), (key, value) => {
      if (key === '@id') keys.push(/#(business|website|person)$/.test(value)
        ? value : value.replace(SITE_URL + path + '#', '#'));
      return value;
    });
    return keys;
  }).get().sort();
  $('script,style,noscript,header,footer,nav,.skip-link').remove();
  // Keep adjacent elements from joining two words when Astro minifies markup.
  $('body').find('*').contents().filter((_, node) => node.type === 'text').each((_, node) => { node.data = ' ' + node.data + ' '; });
  return {
    title: title.length, description: description.length,
    words: $('body').text().match(/[\p{L}\d]+/gu)?.length || 0,
    h2: $('h2').length, h3: $('h3').length, li: $('li').length,
    faq: $('summary,[itemtype$=Question]').length,
    internal: $('a[href^="/"],a[href^="#"],a[href^="' + SITE_URL + '"]').length,
    phones: $('a[href^="tel:"]').length, fields, schema,
  };
}

let pairs = 0, flagged = 0, mismatches = 0, titles = 0, descriptions = 0;
for (const route of allRoutes().filter(r => r.es)) {
  const en = measure(route.en), es = measure(route.es);
  pairs++;
  const ratio = es.words / en.words;
  if (ratio < 1.05 || ratio > 1.40) {
    flagged++;
    console.log('Review', route.en, en.words, es.words, ratio.toFixed(5));
  }
  for (const key of ['h2','h3','li','faq','internal','phones','fields','schema']) {
    if (JSON.stringify(en[key]) !== JSON.stringify(es[key])) {
      mismatches++;
      console.error(route.es, key, en[key], es[key]);
    }
  }
  if (es.title > 65) titles++;
  if (es.description > 160) descriptions++;
  if (es.title > 65 || es.description > 160) console.log('Metadata', route.es, es.title, es.description);
}
console.log({ pairs, flagged, mismatches, titles, descriptions });
if (mismatches) process.exitCode = 1;
