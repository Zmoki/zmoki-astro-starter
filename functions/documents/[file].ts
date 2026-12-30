// Cloudflare Pages Function: serves /documents/{id}.pdf from the store, since
// Cloudflare's _redirects can't proxy another host. Other hosts never run it. Pages
// applies no _headers to a Function's response, so its headers are set here.
import documents from "./_documents.json";

interface Context {
  request: Request;
  params: { file?: string | string[] };
  env: { ASSETS: { fetch: (input: Request | URL | string) => Promise<Response> } };
}

const map: Record<string, string> = documents;

// Type, size, caching and byte ranges (PDF viewers).
const PASS = [
  "content-type",
  "content-length",
  "content-range",
  "accept-ranges",
  "etag",
  "last-modified",
];
const FORWARD = ["range", "if-none-match", "if-modified-since"];

async function notFound(context: Context): Promise<Response> {
  const page = await context.env.ASSETS.fetch(new URL("/404.html", context.request.url));
  return new Response(page.body, { status: 404, headers: page.headers });
}

export async function onRequest(context: Context): Promise<Response> {
  const { request, params } = context;
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
  }
  const name = String(params.file ?? "");
  const url = name.endsWith(".pdf") ? map[name.slice(0, -".pdf".length)] : undefined;
  if (!url) return notFound(context);

  const headers = new Headers();
  for (const key of FORWARD) {
    const value = request.headers.get(key);
    if (value) headers.set(key, value);
  }
  let upstream: Response;
  try {
    upstream = await fetch(url, { method: request.method, headers });
  } catch {
    return new Response("Document unavailable", { status: 502 });
  }
  if (upstream.status === 404 || upstream.status === 403) return notFound(context);
  if (!upstream.ok && upstream.status !== 304) {
    return new Response("Document unavailable", { status: 502 });
  }

  const out = new Headers({
    "cache-control": "public, max-age=3600",
    "content-disposition": `inline; filename="${name}"`,
    "x-content-type-options": "nosniff",
  });
  // Cloudflare marks *.pages.dev (previews, the production alias) noindex, but not a
  // Function's response, so a document there would be an indexable duplicate.
  if (new URL(request.url).hostname.endsWith(".pages.dev")) out.set("x-robots-tag", "noindex");
  for (const key of PASS) {
    const value = upstream.headers.get(key);
    if (value) out.set(key, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers: out });
}
