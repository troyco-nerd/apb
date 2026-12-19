// Static page registry: one entry per page ID with its English and Spanish URL.
// Cities and blog posts are added by registry.js. Spanish slugs are ASCII, lowercase, hyphenated, trailing slash.
//   id        stable identifier used everywhere (links, hreflang, sitemap, translation status)
//   type      home | service | company | legal | blog-index | author | thank-you | utility
//   indexable false => noindex in both languages; excluded from sitemap and hreflang
//   parent    id of the breadcrumb parent
//   label     breadcrumb / link label per language
//   pageType  schema.org WebPage subtype (default WebPage)
//   src       original English source file (used only by scripts/i18n/lastmod.mjs)
//   internal  true => English-only internal page, deliberately not translated
export const staticRoutes = [
  { id: 'home', type: 'home', en: '/', es: '/es/', indexable: true, label: { en: 'Home', es: 'Inicio' }, src: 'src/pages/index.astro' },

  { id: 'sell-your-house', type: 'service', parent: 'home', en: '/sell-your-house/', es: '/es/vender-mi-casa-rapido/', indexable: true, label: { en: 'Sell Your House', es: 'Vender su casa rápido' }, src: 'src/pages/sell-your-house.astro' },
  { id: 'get-a-cash-offer-today', type: 'service', parent: 'home', en: '/get-a-cash-offer-today/', es: '/es/oferta-en-efectivo-por-su-casa/', indexable: true, label: { en: 'Get a Cash Offer', es: 'Oferta en efectivo' }, src: 'src/pages/get-a-cash-offer-today.astro' },
  { id: 'sell-my-house-as-is', type: 'service', parent: 'home', en: '/sell-my-house-as-is/', es: '/es/vender-mi-casa-como-esta/', indexable: true, label: { en: 'Sell a House As-Is', es: 'Vender su casa tal como está' }, src: 'src/pages/sell-my-house-as-is.astro' },
  { id: 'avoid-foreclosure', type: 'service', parent: 'home', en: '/avoid-foreclosure/', es: '/es/evitar-ejecucion-hipotecaria/', indexable: true, label: { en: 'Avoid Foreclosure', es: 'Evitar la ejecución hipotecaria' }, src: 'src/pages/avoid-foreclosure.astro' },
  { id: 'probate-help', type: 'service', parent: 'home', en: '/probate-help/', es: '/es/vender-casa-heredada-sucesion/', indexable: true, label: { en: 'Probate & Inherited Property Help', es: 'Casa heredada y proceso de sucesión' }, src: 'src/pages/probate-help.astro' },
  { id: 'senior-living-transition', type: 'service', parent: 'home', en: '/senior-living-transition/', es: '/es/transicion-a-vivienda-para-mayores/', indexable: true, label: { en: 'Senior Living Transition', es: 'Transición a vivienda para mayores' }, src: 'src/pages/senior-living-transition.astro' },
  { id: 'how-we-buy-houses', type: 'service', parent: 'home', en: '/how-we-buy-houses/', es: '/es/como-compramos-casas/', indexable: true, label: { en: 'How We Buy Houses', es: 'Cómo compramos casas' }, src: 'src/pages/how-we-buy-houses.astro' },
  { id: 'compare', type: 'service', parent: 'home', en: '/compare/', es: '/es/comparar-opciones-de-venta/', indexable: true, label: { en: 'Compare Selling Options', es: 'Comparar opciones de venta' }, src: 'src/pages/compare.astro' },

  { id: 'faq', type: 'company', parent: 'home', en: '/faq/', es: '/es/preguntas-frecuentes/', indexable: true, label: { en: 'Frequently Asked Questions', es: 'Preguntas frecuentes' }, src: 'src/pages/faq.astro' },
  { id: 'our-company', type: 'company', parent: 'home', en: '/our-company/', es: '/es/nuestra-empresa/', indexable: true, pageType: 'AboutPage', label: { en: 'About Arkansas Property Buyers', es: 'Acerca de Arkansas Property Buyers' }, src: 'src/pages/our-company.astro' },
  { id: 'contact-us', type: 'company', parent: 'home', en: '/contact-us/', es: '/es/contacto/', indexable: true, pageType: 'ContactPage', label: { en: 'Contact Us', es: 'Contacto' }, src: 'src/pages/contact-us.astro' },
  { id: 'testimonials', type: 'company', parent: 'home', en: '/testimonials/', es: '/es/testimonios/', indexable: true, label: { en: 'Reviews', es: 'Testimonios' }, src: 'src/pages/testimonials.astro' },
  { id: 'making-the-transition-easier', type: 'company', parent: 'home', en: '/making-the-transition-easier/', es: '/es/recursos-cuidado-de-mayores/', indexable: true, label: { en: 'Senior Care Resources', es: 'Recursos para el cuidado de personas mayores' }, src: 'src/pages/making-the-transition-easier.astro' },
  { id: 'media', type: 'company', parent: 'home', en: '/media/', es: '/es/prensa/', indexable: true, label: { en: 'Press & Media', es: 'Prensa y medios' }, src: 'src/pages/media.astro' },
  { id: 'resource-page', type: 'company', parent: 'home', en: '/resource-page/', es: '/es/recursos/', indexable: true, label: { en: 'Resources', es: 'Recursos' }, src: 'src/pages/resource-page.astro' },

  { id: 'privacy', type: 'legal', parent: 'home', en: '/privacy/', es: '/es/privacidad/', indexable: true, label: { en: 'Privacy Policy', es: 'Política de privacidad' }, src: 'src/pages/privacy.astro' },
  { id: 'terms-and-conditions', type: 'legal', parent: 'home', en: '/terms-and-conditions/', es: '/es/terminos-y-condiciones/', indexable: true, label: { en: 'Terms and Conditions', es: 'Términos y condiciones' }, src: 'src/pages/terms-and-conditions.astro' },

  { id: 'blog', type: 'blog-index', parent: 'home', en: '/blog/', es: '/es/blog/', indexable: true, pageType: 'CollectionPage', label: { en: 'Blog', es: 'Blog' }, src: 'src/pages/blog/index.astro' },

  { id: 'thank-you/sell-my-house-fast', type: 'thank-you', en: '/thank-you/sell-my-house-fast/', es: '/es/gracias/vender-mi-casa/', indexable: false, src: 'src/pages/thank-you/sell-my-house-fast.astro' },
  { id: 'thank-you/contact', type: 'thank-you', en: '/thank-you/contact/', es: '/es/gracias/contacto/', indexable: false, src: 'src/pages/thank-you/contact.astro' },
  { id: 'thank-you/avoid-foreclosure', type: 'thank-you', en: '/thank-you/avoid-foreclosure/', es: '/es/gracias/ejecucion-hipotecaria/', indexable: false, src: 'src/pages/thank-you/avoid-foreclosure.astro' },
  { id: 'thank-you/probate-help', type: 'thank-you', en: '/thank-you/probate-help/', es: '/es/gracias/sucesion/', indexable: false, src: 'src/pages/thank-you/probate-help.astro' },
  { id: 'thank-you/sell-as-is', type: 'thank-you', en: '/thank-you/sell-as-is/', es: '/es/gracias/como-esta/', indexable: false, src: 'src/pages/thank-you/sell-as-is.astro' },
  { id: 'thank-you/senior-living-transition', type: 'thank-you', en: '/thank-you/senior-living-transition/', es: '/es/gracias/vivienda-para-mayores/', indexable: false, src: 'src/pages/thank-you/senior-living-transition.astro' },
  { id: 'thank-you/senior-care-help', type: 'thank-you', en: '/thank-you/senior-care-help/', es: '/es/gracias/guia-cuidado-de-mayores/', indexable: false, src: 'src/pages/thank-you/senior-care-help.astro' },

  { id: 'review', type: 'utility', en: '/review/', es: '/es/resena/', indexable: false, src: 'src/pages/review.astro' },
  { id: '404', type: 'utility', en: '/404/', es: '/es/404/', indexable: false, file404: true, src: 'src/pages/404.astro' },
  { id: 'preview-homepage', type: 'utility', en: '/preview-homepage-x9k2/', es: null, indexable: false, internal: true, src: 'src/pages/preview-homepage-x9k2/index.astro' },
];
