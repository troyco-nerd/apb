// Loads page copy dictionaries: src/i18n/pages/<name>.<locale>.json
import { alternatePath } from './registry.js';

const files = import.meta.glob('./pages/*.json', { eager: true, import: 'default' });
const cache = new Map();

// Internal links in copy are written once, as the English path (e.g. href='/faq/'). For Spanish pages they are mapped to the
// Spanish equivalent from the page registry, so a translator can never link to the wrong language.
function localizePath(p, locale) {
  if (locale === 'en' || !p.startsWith('/')) return p;
  const [base, ...rest] = p.split(/(?=[?#])/);
  const mapped = alternatePath(base, locale);
  return mapped ? mapped + rest.join('') : p;
}
function localize(value, locale) {
  if (typeof value === 'string') {
    if (locale === 'en') return value;
    if (/^\/[^\s]*$/.test(value)) return localizePath(value, locale);
    return value.replace(/href='([^']+)'/g, (_, h) => `href='${localizePath(h, locale)}'`);
  }
  if (Array.isArray(value)) return value.map((v) => localize(v, locale));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localize(v, locale)]));
  return value;
}
export { localizePath };

export function loadCopy(name, locale) {
  const key = `${name}.${locale}`;
  if (cache.has(key)) return cache.get(key);
  const copy = files[`./pages/${key}.json`];
  if (!copy) throw new Error(`[i18n] missing ${locale} copy for "${name}" (expected src/i18n/pages/${key}.json)`);
  const out = localize(copy, locale);
  cache.set(key, out);
  return out;
}

/** Fill {0}, {1}… placeholders in a copy string. */
export const fmt = (str, args = []) => str.replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)] ?? ''));

/** Does a copy dictionary exist for this page/locale? */
export const copyExists = (name, locale) => Boolean(files[`./pages/${name}.${locale}.json`]);
