/**
 * Cloudflare Pages Middleware:
 * Prevent accidental search indexing of staging/preview *.pages.dev URLs
 * without affecting canonical production domain traffic on randompokemongenerator.info.
 */
interface PagesFunctionContext {
  request: Request;
  next: () => Promise<Response>;
}

export async function onRequest(context: PagesFunctionContext): Promise<Response> {
  const response = await context.next();
  const host = new URL(context.request.url).hostname.toLowerCase();

  if (host.endsWith(".pages.dev") || host.startsWith("preview.")) {
    const patched = new Response(response.body, response);
    patched.headers.set("X-Robots-Tag", "noindex, nofollow");
    return patched;
  }

  return response;
}
