import { mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const spanishDist = join(dist, 'es');
const audit = join(root, 'spanish-audit');

const skipped = new Set(['head', 'script', 'style', 'svg', 'noscript', 'template']);
const blocks = new Set([
  'address', 'article', 'aside', 'blockquote', 'button', 'caption', 'dd', 'details',
  'dialog', 'div', 'dl', 'dt', 'fieldset', 'figcaption', 'figure', 'form', 'h1', 'h2',
  'h3', 'h4', 'h5', 'h6', 'header', 'hgroup', 'footer', 'label', 'legend', 'li', 'main',
  'menu', 'nav', 'ol', 'optgroup', 'option', 'p', 'pre', 'section', 'select', 'summary',
  'table', 'td', 'th', 'tr', 'ul',
]);
const proseBlocks = new Set([
  'address', 'button', 'caption', 'dd', 'dt', 'figcaption', 'h1', 'h2', 'h3', 'h4',
  'h5', 'h6', 'label', 'legend', 'li', 'p', 'pre', 'summary', 'td', 'th',
]);
const legalPath = /^\/es\/(?:privacidad|politica-de-privacidad|terminos-y-condiciones|sms|privacy|terms-and-conditions)(?:\/|$)/u;

const wholeWord = (pattern, flags) => new RegExp(
  `(?<![\\p{L}\\p{M}\\p{N}_])(?:${pattern})(?![\\p{L}\\p{M}\\p{N}_])`, flags,
);
const lintRules = [
  ['Informal address', wholeWord('tú|tu|tus|ti|contigo|tienes|puedes|quieres|necesitas|sabes|estás|eres|llámanos|contáctanos|envíanos|escríbenos|visítanos|obtén|recibe', 'giu')],
  ['Possible Spain usage', wholeWord('vosotros|vuestro|vuestra|coche|piso|ordenador|móvil|aparcamiento|zumo|grifo|vale|chulo', 'giu')],
  ['Possible AI cliché', /en el panorama actual|brindarle|no dude en|cabe destacar|sumérgete|en resumen|hoy en día|a lo largo y ancho/giu],
];
const smsContext = /mensajes? de texto|text messages?|\bSMS\b/iu;
const reply = wholeWord('respond(?:a|er|iendo|e)|contest(?:e|ar|ando|a)|reply(?:ing)?|enví(?:e|a)|envi(?:ar|ando)|escrib(?:a|e|ir|iendo)|mand(?:e|ar|ando|a)', 'iu');
const optOut = /cancel|dejar de recibir|dar(?:se)? de baja|baja de|detener|opt[ -]?out|unsubscribe/iu;
const support = wholeWord('ayuda|asistencia|soporte|help|support', 'iu');
const smsKeywords = ['STOP', 'HELP'].map((keyword) => [
  keyword, wholeWord(keyword, 'u'), wholeWord(keyword, 'iu'),
]);

const normalize = (value = '') => value.normalize('NFC').replace(/\s+/gu, ' ').trim();
const wordCount = (value) => value.match(/\S*[\p{L}\p{N}]\S*/gu)?.length ?? 0;
const idFor = (index) => `S${String(index + 1).padStart(4, '0')}`;
const batchName = (index) => `batch-${String(index + 1).padStart(2, '0')}.txt`;

async function htmlFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(path));
    else if (entry.isFile() && entry.name.endsWith('.html')) files.push(path);
  }
  return files;
}

function routeFor(file) {
  const path = `/${relative(dist, file).split(sep).join('/')}`.replace(/\/index\.html$/u, '/');
  const slug = path.replace(/\.html$|\/$/gu, '');
  let type = 'core';
  if (/^\/es\/(?:blog|author|autor|autores)(?:\/|$)/u.test(slug)) type = 'blog';
  if (legalPath.test(slug)) type = 'legal/SMS';
  return { path, type };
}

function extract($, route, record) {
  const shared = new Set($([
    'header', 'nav', 'footer', 'form', '[role="navigation"]',
    '[data-shared-legal]', '[data-legal-disclosure]', '[data-sms-consent]',
  ].join(', ')).toArray());
  // APB's two-step lead form has its title and progress indicator outside <form>.
  $('#form-progress').parent().each((_, node) => shared.add(node));

  const smsDetails = new Set($('[id^="sms-"][id$="-details"]').toArray());
  const consentTargets = new Set($('[data-consent-toggle][aria-controls]').map((_, node) =>
    node.attribs['aria-controls']).get());
  $('[id]').each((_, node) => {
    if (consentTargets.has(node.attribs.id)) smsDetails.add(node);
  });
  const smsLabels = new Set($('label[for^="cb-sms-"]').toArray());
  const formAgreements = new Set($('form p').filter((_, node) =>
    $(node).find('a[href]').filter((_, link) => legalPath.test(link.attribs.href)).length >= 2).toArray());

  function emit(value, isShared, context = {}) {
    const text = normalize(value);
    if (!/[\p{L}\p{N}]/u.test(text)) return;
    const { details, smsLabel, legalNotice, inForm } = context;
    const keywords = new Set();
    const mentionsSms = smsContext.test(text);
    const hasReply = reply.test(text);
    const hasKeyword = smsKeywords.some(([, , insensitive]) => insensitive.test(text));
    const hasOptOut = optOut.test(text);
    const hasInstructions = hasReply || hasKeyword || hasOptOut;
    const formNotice = (inForm || legalNotice) && mentionsSms && hasInstructions;
    if (details || formNotice) {
      keywords.add('STOP');
      keywords.add('HELP');
    } else if (route.type === 'legal/SMS' && hasInstructions) {
      // The Terms page gives opt-out and help instructions in separate list items.
      if (hasOptOut && (mentionsSms || hasReply || hasKeyword)) keywords.add('STOP');
      if (support.test(text) && (hasReply || hasKeyword)) keywords.add('HELP');
    }
    const isLegal = details || smsLabel || legalNotice || keywords.size > 0 || (inForm && mentionsSms);
    record(text, isShared, isLegal ? 'legal/SMS' : route.type, keywords);
  }

  emit($('head > title').first().text(), false);
  $('head meta[name]').each((_, node) => {
    if (node.attribs.name.toLowerCase() === 'description') emit(node.attribs.content, false);
  });

  // Flush at block boundaries so a nested list or label is extracted once,
  // while inline links and emphasis stay in the sentence they belong to.
  function walk(node, buffer, context) {
    if (node.type === 'text') {
      buffer.chunks.push(node.data);
      return;
    }
    if (!node.name || skipped.has(node.name)) return;

    const attrs = node.attribs;
    const details = smsDetails.has(node);
    if (node.name === 'input' && attrs.type?.toLowerCase() === 'hidden') return;
    if ('hidden' in attrs && !details && attrs.hidden.toLowerCase() !== 'until-found') return;
    if (/\bdisplay\s*:\s*none\b|\bvisibility\s*:\s*hidden\b/iu.test(attrs.style ?? '') && !details) return;
    if (attrs['aria-hidden'] === 'true' && !/[\p{L}\p{N}]/u.test($(node).text())) return;
    if (node.name === 'br') {
      buffer.chunks.push(' ');
      return;
    }

    const standaloneLink = node.name === 'a' && !context.prose;
    const legalNotice = context.legalNotice || formAgreements.has(node) ||
      (standaloneLink && context.shared && legalPath.test(attrs.href ?? '')) ||
      'data-legal-disclosure' in attrs || 'data-shared-legal' in attrs || 'data-sms-consent' in attrs;
    const next = {
      shared: context.shared || shared.has(node) || details,
      inForm: context.inForm || node.name === 'form',
      details: context.details || details,
      smsLabel: context.smsLabel || smsLabels.has(node),
      legalNotice,
      prose: blocks.has(node.name) ? proseBlocks.has(node.name) : context.prose,
    };
    if (['input', 'textarea'].includes(node.name)) {
      emit(attrs.placeholder, next.shared, next);
      // The value of a button input is its visible caption.
      if (['button', 'submit', 'reset'].includes(attrs.type?.toLowerCase())) emit(attrs.value, next.shared, next);
      return;
    }

    if (blocks.has(node.name) || shared.has(node) || details || standaloneLink) {
      flush(buffer, context);
      const own = { chunks: [] };
      for (const child of node.children ?? []) walk(child, own, next);
      flush(own, next);
    } else {
      for (const child of node.children ?? []) walk(child, buffer, next);
    }
  }

  function flush(buffer, context) {
    emit(buffer.chunks.join(''), context.shared, context);
    buffer.chunks.length = 0;
  }

  const context = { shared: false, inForm: false, details: false, smsLabel: false, legalNotice: false, prose: false };
  const buffer = { chunks: [] };
  walk($('body')[0], buffer, context);
  flush(buffer, context);
}

function batchEntries(entries) {
  const min = 2_500;
  const max = 3_000;
  const batches = [];
  let batch = { words: 0, items: [] };
  for (const entry of entries) {
    if (batch.items.length && batch.words + entry.words > max) {
      batches.push(batch);
      batch = { words: 0, items: [] };
    }
    batch.items.push(entry);
    batch.words += entry.words;
  }
  if (batch.items.length) batches.push(batch);

  // Redistribute whole lines to reduce a short last batch without changing order.
  for (let i = batches.length - 1; i > 0; i--) {
    const current = batches[i];
    const previous = batches[i - 1];
    while (current.words < min && previous.items.length > 1) {
      const item = previous.items.at(-1);
      if (current.words + item.words > max) break;
      current.items.unshift(previous.items.pop());
      current.words += item.words;
      previous.words -= item.words;
    }
  }
  return batches;
}

function lint(entries) {
  const lines = [];
  for (const entry of entries) {
    for (const [label, pattern] of lintRules) {
      const hits = new Set(Array.from(entry.text.matchAll(pattern), ([match]) => match.toLowerCase()));
      if (hits.size) lines.push(`${entry.id} | Review candidate (${label}) | ${[...hits].join(', ')} | ${entry.text}`);
    }
    for (const [keyword, exact, insensitive] of smsKeywords) {
      if (!entry.keywords.has(keyword) || exact.test(entry.text)) continue;
      const problem = insensitive.test(entry.text) ? 'changed casing' : 'missing or altered';
      lines.push(`${entry.id} | SMS ${keyword} ${problem} | ${entry.text}`);
    }
  }
  return lines;
}

const asLines = (lines) => lines.length ? `${lines.join('\n')}\n` : '';
const itemLine = ({ id, text }) => `${id} | ${text}`;

async function main() {
  const built = await stat(spanishDist, { throwIfNoEntry: false });
  const files = built?.isDirectory() ? (await htmlFiles(spanishDist)).sort() : [];
  if (!files.length) {
    console.error('No built Spanish HTML found under dist/es/. Run `npm run build` first, then rerun this script.');
    process.exitCode = 1;
    return;
  }

  const { load } = await import('cheerio');
  const byText = new Map();
  let rawWords = 0;
  for (const file of files) {
    const route = routeFor(file);
    extract(load(await readFile(file)), route, (text, shared, type, keywords) => {
      let entry = byText.get(text);
      if (!entry) {
        entry = { id: idFor(byText.size), text, words: wordCount(text), shared, paths: new Map(), keywords: new Set() };
        byText.set(text, entry);
      }
      rawWords += entry.words;
      entry.shared ||= shared;
      const pathTypes = entry.paths.get(route.path) ?? new Set();
      pathTypes.add(route.type);
      pathTypes.add(type);
      entry.paths.set(route.path, pathTypes);
      for (const keyword of keywords) entry.keywords.add(keyword);
    });
  }

  const entries = [...byText.values()];
  const shared = entries.filter((entry) => entry.shared);
  const batches = batchEntries(entries.filter((entry) => !entry.shared));
  const map = Object.fromEntries(entries.map((entry) => [entry.id, {
    text: entry.text,
    shared: entry.shared,
    urls: [...entry.paths].map(([path, types]) => ({ path, types: [...types] })),
  }]));

  const batchesDir = join(audit, 'batches');
  await mkdir(batchesDir, { recursive: true });
  await writeFile(join(audit, 'map.json'), `${JSON.stringify(map, null, 2)}\n`);
  await writeFile(join(audit, 'shared-ui.txt'), asLines(shared.map(itemLine)));
  await writeFile(join(audit, 'linter-hits.txt'), asLines(lint(entries)));
  const names = new Set();
  for (const [index, batch] of batches.entries()) {
    const name = batchName(index);
    names.add(name);
    await writeFile(join(batchesDir, name), asLines(batch.items.map(itemLine)));
  }
  for (const name of await readdir(batchesDir)) {
    if (/^batch-\d{2,}\.txt$/u.test(name) && !names.has(name)) await unlink(join(batchesDir, name));
  }

  const sumWords = (items) => items.reduce((total, item) => total + item.words, 0);
  const uniqueWords = sumWords(entries);
  console.log(`Scanned ${files.length} Spanish HTML pages.`);
  console.log(`Raw Spanish words: ${rawWords.toLocaleString('en-US')}`);
  console.log(`Deduplicated words (including shared UI): ${uniqueWords.toLocaleString('en-US')}`);
  console.log(`Shared UI words: ${sumWords(shared).toLocaleString('en-US')}`);
  console.log(`Batches: ${batches.length}`);
  console.log(`Estimated audit tokens (deduplicated words × 1.4): ~${Math.round(uniqueWords * 1.4).toLocaleString('en-US')}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
