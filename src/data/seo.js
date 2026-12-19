import { SITE_URL, getLocale } from '../i18n/config.js';
import { routeFromPath, breadcrumbsFor } from '../i18n/registry.js';

export { SITE_URL };

// Service schema definitions by page ID, per language.
const serviceDefinitions = {
  'get-a-cash-offer-today': {
    en: { name: 'Cash Home Buying', serviceType: 'Cash Home Buying', description: 'Direct cash offers for homes sold as-is, without repairs, clean-outs, showings, or agent commissions.' },
    es: { name: 'Compra de casas en efectivo', serviceType: 'Compra de casas en efectivo', description: 'Ofertas directas en efectivo por casas vendidas tal como están, sin reparaciones, limpieza, visitas ni comisiones de agente.' },
  },
  'sell-my-house-as-is': {
    en: { name: 'As-Is Home Buying', serviceType: 'As-Is Home Buying', description: 'A direct home sale option for owners who want to sell a property in its current condition without making repairs or completing a clean-out.' },
    es: { name: 'Compra de casas tal como están', serviceType: 'Compra de casas tal como están', description: 'Una opción de venta directa para propietarios que quieren vender una propiedad en su estado actual, sin hacer reparaciones ni limpieza.' },
  },
  'sell-your-house': {
    en: { name: 'Fast Home Sale', serviceType: 'Fast Home Sale', description: 'A direct home buying option for Arkansas homeowners who need a simpler or faster sale with a flexible closing timeline.' },
    es: { name: 'Venta rápida de casas', serviceType: 'Venta rápida de casas', description: 'Una opción de compra directa para propietarios de Arkansas que necesitan una venta más sencilla o más rápida, con una fecha de cierre flexible.' },
  },
  'avoid-foreclosure': {
    en: { name: 'Foreclosure Property Solutions', serviceType: 'Foreclosure Property Solutions', description: 'Help for homeowners facing foreclosure who want to understand their property-sale options, including a direct as-is sale when appropriate.' },
    es: { name: 'Soluciones de propiedad ante una ejecución hipotecaria', serviceType: 'Soluciones de propiedad ante una ejecución hipotecaria', description: 'Ayuda para propietarios que enfrentan una ejecución hipotecaria (foreclosure) y quieren conocer sus opciones de venta, incluida una venta directa tal como está cuando sea apropiado.' },
  },
  'probate-help': {
    en: { name: 'Probate & Inherited Property Help', serviceType: 'Probate and Inherited Property Home Sale Help', description: 'Help for families and property owners handling probate or inherited real estate who are considering an as-is property sale.' },
    es: { name: 'Ayuda con sucesión (probate) y propiedades heredadas', serviceType: 'Ayuda para vender una propiedad heredada o en sucesión (probate)', description: 'Ayuda para familias y propietarios que manejan una sucesión (probate) o bienes raíces heredados y están considerando vender la propiedad tal como está.' },
  },
  'senior-living-transition': {
    en: { name: 'Senior Living Transition Home Sale Help', serviceType: 'Senior Living Transition Home Sale Help', description: 'Home sale help for older adults and families navigating a move to senior living or another housing transition.' },
    es: { name: 'Ayuda para vender la casa en la transición a vivienda para mayores', serviceType: 'Ayuda para vender la casa en la transición a vivienda para mayores', description: 'Ayuda para vender la casa dirigida a adultos mayores y familias que se mudan a una vivienda para mayores o atraviesan otro cambio de vivienda.' },
  },
};

export function normalizePath(pathname = '/') {
  const clean = pathname.split('?')[0].split('#')[0] || '/';
  if (clean === '/') return '/';
  return clean.replace(/\/+$/, '');
}

function titleCaseSlug(slug) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function cleanPageTitle(title = '') {
  return title
    .replace(/\s*\|\s*Arkansas Property Buyers\s*$/i, '')
    .replace(/\s*—\s*Arkansas Property Buyers\s*$/i, '')
    .trim();
}

// Breadcrumb trail for a page, built from the page registry (parent chain + localized labels).
export function getBreadcrumbs(pathname, currentLabel = '') {
  const hit = routeFromPath(pathname);
  if (!hit) return [];
  // Blog posts and authors pass their own title as the label of the current page.
  const label = hit.route.type === 'blog-post' || hit.route.type === 'author' ? currentLabel : '';
  return breadcrumbsFor(pathname, label);
}

export function getServiceDefinition(pathname) {
  const hit = routeFromPath(pathname);
  return hit ? serviceDefinitions[hit.route.id]?.[hit.locale] ?? null : null;
}

export function getPageType(pathname) {
  return routeFromPath(pathname)?.route.pageType ?? 'WebPage';
}
