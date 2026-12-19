// The production hostname. Any other host (e.g. *.pages.dev preview deployments) is kept out of search engines.
const PRODUCTION_HOST = 'arkansaspropertybuyers.com';

export const onRequest = async (context: any) => {
  const url = new URL(context.request.url);
  let response = await context.next();

  // Unknown /es/ URLs get the Spanish 404 page (still a real 404 status). Cloudflare Pages only knows the
  // single root 404.html, so the localized page is fetched from the static assets here.
  if (response.status === 404 && url.pathname.startsWith('/es/') && context.env?.ASSETS) {
    const es404 = await context.env.ASSETS.fetch(new URL('/es/404/', url));
    if (es404.ok) {
      response = new Response(es404.body, { status: 404, headers: es404.headers });
    }
  }

  // Preview/staging deployments must never be indexed. Host-based, so it can never apply to production.
  if (url.hostname !== PRODUCTION_HOST && url.hostname !== `www.${PRODUCTION_HOST}`) {
    response = new Response(response.body, response);
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  // Probate is intentionally excluded from this rollout.
  // KNOWN ISSUE (documented in docs/bilingual/KNOWN-ISSUES.md, not changed here): the probate form posts to a
  // placeholder webhook. The Spanish probate page is skipped for the same reason, so both behave identically.
  const pathname = url.pathname;
  if (
    pathname === '/probate-help' || pathname === '/probate-help/' ||
    pathname === '/es/vender-casa-heredada-sucesion' || pathname === '/es/vender-casa-heredada-sucesion/'
  ) {
    return response;
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) {
    return response;
  }

  // Rewrite APB lead forms at the edge so the browser never receives the
  // legacy GoHighLevel webhook URL from the static HTML.
  return new HTMLRewriter()
    .on('form#lead-capture-form', {
      element(element: any) {
        element.setAttribute('action', '/api/lead');
        element.setAttribute('method', 'POST');
      },
    })
    .transform(response);
};
