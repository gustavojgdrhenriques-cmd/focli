// Same-origin path only. A pathname like "//evil.com/" must not become a protocol-relative Location.
export function trailingSlashRedirect(request: Request): Response | null {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const { pathname, search } = new URL(request.url);
  if (pathname === "/" || !pathname.endsWith("/") || pathname.startsWith("/api/")) return null;
  const next = pathname.slice(0, -1);
  if (next.startsWith("//")) return null;
  return new Response(null, { status: 301, headers: { Location: next + search } });
}
