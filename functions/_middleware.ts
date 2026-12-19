// The production hostname. Any other host (e.g. *.pages.dev preview deployments) is kept out of search engines.
const PRODUCTION_HOST = 'arkansaspropertybuyers.com';

export const onRequest = async (context: any) => {
  const url = new URL(context.request.url);
  let response = await context.next();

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
