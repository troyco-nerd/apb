// Core i18n constants shared by the site, build scripts and tests (plain JS so Node can import it).
export const SITE_URL = 'https://arkansaspropertybuyers.com';
export const LOCALES = ['en', 'es'];
export const DEFAULT_LOCALE = 'en';
// HTML lang / hreflang values (language + region).
export const HREFLANG = { en: 'en-US', es: 'es-US' };
export const OG_LOCALE = { en: 'en_US', es: 'es_US' };
export const LANGUAGE_NAME = { en: 'English', es: 'Español' };
// Query parameters that carry campaign attribution and are kept when switching language.
export const ATTRIBUTION_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid'];

export function getLocale(pathname = '/') {
  return pathname === '/es' || pathname.startsWith('/es/') ? 'es' : 'en';
}
export function otherLocale(locale) {
  return locale === 'es' ? 'en' : 'es';
}
