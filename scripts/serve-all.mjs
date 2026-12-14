#!/usr/bin/env node
// Local multi-origin dev server for BlindMesh.
// Serves every built site under sites/ on its distinct loopback origin with full CORS headers
// (matching Cloudflare Pages `_headers`, including /roles.json and *.wasm) while leaving the
// vendored upstream serve_site.mjs unchanged.
//
// Usage: node scripts/serve-all.mjs

import { existsSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

const SITES = [
  { name: "hub", dir: "sites/hub", host: "127.0.0.1", port: 8080, url: "http://127.0.0.1:8080" },
  { name: "employer-aurora", dir: "sites/employer-aurora", host: "127.0.0.1", port: 8081, url: "http://localhost:8081" },
  { name: "employer-helio", dir: "sites/employer-helio", host: "::1", port: 8082, url: "http://[::1]:8082" },
  { name: "employer-mirage", dir: "sites/employer-mirage", host: "127.0.0.1", port: 8083, url: "http://127.0.0.1:8083" },
];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
};

const CORS_ALLOW_RE =
  /^\/(agent-manifest\.json|[^/]+\.network\.json|links\.json|agent-mcp\.json|roles\.json|\.well-known\/[^/]+|wasm\/[^/]+\.wasm)$/;

function startSite(site) {
  const baseDir = path.join(ROOT, site.dir);
  if (!existsSync(path.join(baseDir, "index.html"))) {
    console.log(`[skip] ${site.name} (not built yet in ${site.dir})`);
    return null;
  }

  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent((req.url || "/").split("?")[0]);
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      });
      res.end();
      return;
    }

    const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const resolved = path.resolve(baseDir, rel);
    if (!resolved.startsWith(baseDir) || !existsSync(resolved) || statSync(resolved).isDirectory()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    const headers = {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": "no-store",
    };
    if (CORS_ALLOW_RE.test(pathname)) {
      headers["Access-Control-Allow-Origin"] = "*";
      headers["Access-Control-Allow-Methods"] = "GET, OPTIONS";
    }
    if (pathname === "/runtime/sandbox-worker.js") {
      headers["Content-Security-Policy"] =
        "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'";
    }

    res.writeHead(200, headers);
    res.end(readFileSync(resolved));
  });

  server.listen(site.port, site.host, () => {
    console.log(`[live] ${site.name.padEnd(16)} -> ${site.url}/`);
  });
  return server;
}

const servers = SITES.map(startSite).filter(Boolean);
if (servers.length === 0) {
  console.error("No built sites found under sites/");
  process.exit(1);
}
console.log("\nPress Ctrl+C to stop all local BlindMesh origins.");
