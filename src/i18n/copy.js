// Loads page copy dictionaries: src/i18n/pages/<name>.<locale>.json
const files = import.meta.glob('./pages/*.json', { eager: true, import: 'default' });

export function loadCopy(name, locale) {
  const copy = files[`./pages/${name}.${locale}.json`];
  if (!copy) throw new Error(`[i18n] missing ${locale} copy for "${name}" (expected src/i18n/pages/${name}.${locale}.json)`);
  return copy;
}

/** Fill {0}, {1}… placeholders in a copy string. */
export const fmt = (str, args = []) => str.replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)] ?? ''));
