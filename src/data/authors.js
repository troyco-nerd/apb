// Blog authors. Posts match an author by the `author` field in their frontmatter.
// Each author gets a page at /author/{slug}/ and Person structured data.

export const authors = [
  {
    slug: 'randy-thomason',
    name: 'Randy Thomason',
    headline: 'Real Estate Investor, Educator & Entrepreneur',
    jobTitle: 'CEO, Arkansas Property Buyers',
    image: '/images/randy-thomason.jpg',
    shortBio:
      'Randy Thomason is the CEO of Arkansas Property Buyers and the Arkansas Real Estate Investors Association (ArkREIA). With more than 30 years of experience in real estate investing, he has purchased, sold, and managed more than $85 million in real estate and helps Arkansas homeowners facing probate, foreclosure, divorce, and senior care transitions.',
    bio: [
      'Randy Thomason is the CEO of Arkansas Property Buyers and the Arkansas Real Estate Investors Association (ArkREIA). With more than 30 years of experience in real estate investing, Randy has developed a unique set of skills and strategies that have enabled him to successfully purchase, sell, and manage more than $85 million in real estate.',
      'Randy is also a two-time Past President of the Arkansas Landlord Association, adding years of leadership and industry experience to his extensive background in real estate.',
      'At the heart of Randy’s business philosophy is a simple mission: helping people.',
      'Through Arkansas Property Buyers, Randy specializes in creating creative real estate solutions for homeowners facing challenging circumstances. His experience includes working with sellers dealing with probate, foreclosure, divorce, and transitions into senior care communities, including situations involving Medicaid qualification.',
      'In 2015, Randy expanded his mission of helping others by founding ArkREIA, a statewide real estate investment education organization. Through teaching and mentoring, he shares the knowledge, strategies, and real-world experience he has gained over decades in the industry—helping other investors build their skills, create financial opportunities, and change their financial futures.',
      'Outside of real estate, Randy is a devoted father and grandfather. He has six children and three grandchildren and enjoys spending time with his family and traveling internationally to experience different cultures and ways of life.',
      'His philosophy is simple: create win-win solutions, help people through difficult situations, and teach others how to build a better financial future through real estate.',
    ],
    highlights: [
      '30+ years in real estate investing',
      '$85M+ in real estate purchased, sold, and managed',
      'CEO of Arkansas Property Buyers and ArkREIA',
      'Two-time Past President, Arkansas Landlord Association',
    ],
    knowsAbout: [
      'Real estate investing',
      'Selling a house fast in Arkansas',
      'Probate and inherited property',
      'Foreclosure',
      'Divorce and the marital home',
      'Senior care transitions and Medicaid qualification',
      'Landlord and rental property',
    ],
    memberOf: [
      'Arkansas Real Estate Investors Association (ArkREIA)',
      'Arkansas Landlord Association',
    ],
  },
];

// Posts without a matching author fall back to this author.
export const defaultAuthorSlug = 'randy-thomason';

export function getAuthor(nameOrSlug) {
  return (
    authors.find((a) => a.name === nameOrSlug || a.slug === nameOrSlug) ??
    authors.find((a) => a.slug === defaultAuthorSlug)
  );
}

export const authorPath = (author) => `/author/${author.slug}/`;

// Spanish text for each author (names, images and slugs are shared). Needs human review (business claims, see docs/bilingual/HUMAN-REVIEW.md).
const authorsEs = {
  'randy-thomason': {
    headline: 'Inversionista de bienes raíces, educador y empresario',
    jobTitle: 'Director ejecutivo (CEO), Arkansas Property Buyers',
    shortBio:
      'Randy Thomason es el CEO de Arkansas Property Buyers y de la Arkansas Real Estate Investors Association (ArkREIA). Con más de 30 años de experiencia en inversión inmobiliaria, ha comprado, vendido y administrado más de $85 millones en bienes raíces, y ayuda a propietarios de Arkansas que enfrentan una sucesión (probate), una ejecución hipotecaria, un divorcio o la transición a una vivienda para el cuidado de mayores.',
    bio: [
      'Randy Thomason es el CEO de Arkansas Property Buyers y de la Arkansas Real Estate Investors Association (ArkREIA). Con más de 30 años de experiencia en inversión inmobiliaria, Randy ha desarrollado un conjunto único de habilidades y estrategias que le han permitido comprar, vender y administrar con éxito más de $85 millones en bienes raíces.',
      'Randy también fue presidente de la Arkansas Landlord Association en dos ocasiones, lo que suma años de liderazgo y experiencia en la industria a su amplia trayectoria en bienes raíces.',
      'En el centro de la filosofía de negocios de Randy hay una misión sencilla: ayudar a las personas.',
      'A través de Arkansas Property Buyers, Randy se especializa en crear soluciones inmobiliarias creativas para propietarios que atraviesan circunstancias difíciles. Su experiencia incluye trabajar con vendedores que enfrentan una sucesión (probate), una ejecución hipotecaria (foreclosure), un divorcio o la transición a comunidades de cuidado para mayores, incluidas situaciones relacionadas con la elegibilidad para Medicaid.',
      'En 2015, Randy amplió su misión de ayudar a otros al fundar ArkREIA, una organización estatal de educación en inversión inmobiliaria. A través de la enseñanza y la mentoría, comparte los conocimientos, las estrategias y la experiencia práctica que ha adquirido durante décadas en la industria, y ayuda a otros inversionistas a desarrollar sus habilidades, crear oportunidades financieras y cambiar su futuro económico.',
      'Fuera del ámbito inmobiliario, Randy es un padre y abuelo dedicado. Tiene seis hijos y tres nietos, y disfruta pasar tiempo con su familia y viajar por el mundo para conocer otras culturas y formas de vida.',
      'Su filosofía es sencilla: crear soluciones en las que todos ganen, ayudar a las personas en situaciones difíciles y enseñar a otros a construir un mejor futuro financiero a través de los bienes raíces.',
    ],
    highlights: [
      'Más de 30 años en inversión inmobiliaria',
      'Más de $85 millones en bienes raíces comprados, vendidos y administrados',
      'CEO de Arkansas Property Buyers y de ArkREIA',
      'Dos veces expresidente de la Arkansas Landlord Association',
    ],
    knowsAbout: [
      'Inversión inmobiliaria',
      'Vender una casa rápido en Arkansas',
      'Propiedades heredadas y sucesión (probate)',
      'Ejecución hipotecaria (foreclosure)',
      'Divorcio y la vivienda familiar',
      'Transiciones de cuidado para mayores y elegibilidad para Medicaid',
      'Propietarios de propiedades de alquiler',
    ],
  },
};

/** Author with Spanish text applied when locale is "es" (falls back to English for fields without a translation). */
export function localizeAuthor(author, locale) {
  return locale === 'es' ? { ...author, ...(authorsEs[author.slug] ?? {}) } : author;
}

// Person structured data (JSON-LD) for an author.
export function authorSchema(author, siteUrl, businessId, locale = 'en') {
  // One Person @id for both languages; only the page URL and descriptive text change.
  const id = `${siteUrl}${authorPath(author)}#person`;
  const url = `${siteUrl}${locale === 'es' ? `/es/autor/${author.slug}/` : authorPath(author)}`;
  author = localizeAuthor(author, locale);
  return {
    '@type': 'Person',
    '@id': id,
    name: author.name,
    url,
    image: `${siteUrl}${author.image}`,
    jobTitle: author.jobTitle,
    description: author.shortBio,
    worksFor: { '@id': businessId },
    knowsAbout: author.knowsAbout,
    memberOf: author.memberOf.map((name) => ({ '@type': 'Organization', name })),
  };
}
