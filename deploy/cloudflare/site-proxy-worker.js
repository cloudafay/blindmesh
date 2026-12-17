/**
 * BlindMesh Independent-Origin Edge Worker
 *
 * Deployed as 4 separate Cloudflare Workers (one per origin) so every BlindMesh site
 * runs on its own HTTPS origin with strict cookie/storage isolation and Open Agentic Web
 * MVP Profile 0.3 CORS, WASM, bridge framing, and sandbox CSP headers:
 *   - blindmesh-hub     (SITE_DIR = "hub")
 *   - blindmesh-aurora  (SITE_DIR = "employer-aurora")
 *   - blindmesh-helio   (SITE_DIR = "employer-helio")
 *   - blindmesh-mirage  (SITE_DIR = "employer-mirage")
 */

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};

const PUBLIC_CORS_EXACT = new Set([
  "/agent-manifest.json",
  "/links.json",
  "/agent-mcp.json",
  "/roles.json",
]);

function isPublicCorsPath(pathname) {
  if (PUBLIC_CORS_EXACT.has(pathname)) return true;
  if (pathname.endsWith(".network.json")) return true;
  if (pathname.startsWith("/.well-known/")) return true;
  if (pathname.startsWith("/bridge/")) return true;
  if (pathname.startsWith("/wasm/") && pathname.endsWith(".wasm")) return true;
  return false;
}

function contentTypeFor(pathname) {
  const dot = pathname.lastIndexOf(".");
  if (dot === -1) return "application/octet-stream";
  const ext = pathname.slice(dot).toLowerCase();
  return CONTENT_TYPES[ext] || "application/octet-stream";
}

function sanitizePath(rawPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch {
    return null;
  }
  if (decoded.includes("\\") || decoded.includes("\0")) {
    return null;
  }
  const normalized = decoded.endsWith("/") ? `${decoded}index.html` : decoded;
  const segments = normalized.split("/").filter(Boolean);
  for (const seg of segments) {
    if (seg === "." || seg === "..") return null;
    // Block internal test suites and metadata files from being served publicly.
    if (seg === "tests" || seg === "_headers") return null;
  }
  return `/${segments.join("/")}`;
}

export default {
  async fetch(request, env) {
    const method = request.method.toUpperCase();
    const url = new URL(request.url);
    const pathname = sanitizePath(url.pathname);

    if (!pathname) {
      return new Response("Not Found", { status: 404 });
    }

    if (method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "600",
        },
      });
    }

    if (method !== "GET" && method !== "HEAD") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { Allow: "GET, HEAD, OPTIONS" },
      });
    }

    const siteDir = String(env.SITE_DIR || "hub").replace(/[^a-z0-9-]/gi, "");
    const upstreamBase = String(
      env.UPSTREAM_BASE || "https://cloudafay.github.io/blindmesh/sites",
    ).replace(/\/$/, "");
    const upstreamUrl = `${upstreamBase}/${siteDir}${pathname}`;

    const upstreamResp = await fetch(upstreamUrl, {
      method,
      redirect: "follow",
      cf: {
        cacheEverything: true,
        cacheTtl: 60,
      },
    });

    if (!upstreamResp.ok) {
      return new Response(upstreamResp.status === 404 ? "Not Found" : "Upstream Error", {
        status: upstreamResp.status,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    const headers = new Headers();
    headers.set("Content-Type", contentTypeFor(pathname));
    headers.set("Cache-Control", "public, max-age=60");
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "no-referrer");

    if (isPublicCorsPath(pathname)) {
      headers.set("Access-Control-Allow-Origin", "*");
      headers.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    }

    // Strict CSP required by Open Agentic Web MVP 0.3 for the coded-tool sandbox worker.
    if (pathname === "/runtime/sandbox-worker.js") {
      headers.set(
        "Content-Security-Policy",
        "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'",
      );
    }

    // Never send X-Frame-Options or restrictive frame-ancestors on /bridge/* so
    // cross-origin calling agents can mount the hidden action bridge iframe.
    headers.delete("X-Frame-Options");

    return new Response(method === "HEAD" ? null : upstreamResp.body, {
      status: 200,
      headers,
    });
  },
};
