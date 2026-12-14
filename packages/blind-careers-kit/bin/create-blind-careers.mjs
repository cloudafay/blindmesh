#!/usr/bin/env node
// Zero-dependency CLI that scaffolds an Open Agentic Web (MVP Profile 0.3)
// zero-PII blind careers site conforming to BlindMesh docs/CONTRACTS.md.
//
// Usage:
//   node packages/blind-careers-kit/bin/create-blind-careers.mjs \
//     --name "Acme Systems" --slug acme --origin "https://careers.acme.example" --out ./acme-careers

import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KIT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function parseArgs(argv) {
  const opts = {
    name: "",
    slug: "",
    origin: "",
    hubOrigin: "https://blindmesh-hub.kaosbey21.workers.dev",
    primaryColor: "#0d5c63",
    runtime: "",
    out: "",
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === "--name") { opts.name = next; i += 1; }
    else if (arg === "--slug") { opts.slug = next; i += 1; }
    else if (arg === "--origin") { opts.origin = next; i += 1; }
    else if (arg === "--hub-origin") { opts.hubOrigin = next; i += 1; }
    else if (arg === "--primary") { opts.primaryColor = next; i += 1; }
    else if (arg === "--runtime") { opts.runtime = next; i += 1; }
    else if (arg === "--out") { opts.out = next; i += 1; }
    else if (arg === "--help" || arg === "-h") { opts.help = true; }
    else { throw new Error(`Unknown argument: ${arg}`); }
  }
  return opts;
}

export function renderTemplate(content, vars) {
  let out = content;
  for (const [key, value] of Object.entries(vars)) {
    out = out.replaceAll(`{{${key}}}`, value);
  }
  return out;
}

export function scaffoldBlindCareers(options) {
  const companyName = String(options.name || "").trim();
  if (!companyName) {
    throw new Error("--name is required (e.g. --name \"Acme Systems\").");
  }
  const cleanSlug = String(options.slug || companyName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (!cleanSlug) {
    throw new Error("--slug must contain letters or digits.");
  }
  const originUrl = new URL(String(options.origin || "").trim());
  if (originUrl.protocol !== "https:" && originUrl.protocol !== "http:") {
    throw new Error("--origin must be a valid http(s) origin URL.");
  }
  const hubUrl = new URL(String(options.hubOrigin || "").trim());
  const outDir = path.resolve(String(options.out || "").trim() || `./${cleanSlug}-careers`);

  const networkName = `${cleanSlug}_careers`;
  const frontAgent = `${cleanSlug}_careers_assistant`;
  const rolePrefix = cleanSlug.replace(/_/g, "-");
  const refPrefix = cleanSlug.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase() || "BLND";

  const vars = {
    COMPANY_NAME: companyName,
    NETWORK_NAME: networkName,
    FRONT_AGENT: frontAgent,
    ORIGIN: originUrl.origin,
    HUB_ORIGIN: hubUrl.origin,
    PRIMARY_COLOR: String(options.primaryColor || "#0d5c63"),
    ROLE_PREFIX: rolePrefix,
    REF_PREFIX: refPrefix,
  };

  mkdirSync(path.join(outDir, "bridge"), { recursive: true });

  const mappings = [
    ["roles.template.json", "roles.json"],
    ["agent-manifest.template.json", "agent-manifest.json"],
    ["blind-careers.hocon", `${networkName}.hocon`],
    ["templates/site-actions.template.js", "site-actions.js"],
    ["templates/bridge-actions.template.js", "bridge/bridge-actions.js"],
    ["templates/write-window.template.js", "bridge/write-window.js"],
    ["templates/headers.template", "_headers"],
  ];

  const written = [];
  for (const [srcRel, dstRel] of mappings) {
    const raw = readFileSync(path.join(KIT_ROOT, srcRel), "utf8");
    const rendered = renderTemplate(raw, vars);
    const dstPath = path.join(outDir, dstRel);
    writeFileSync(dstPath, rendered, "utf8");
    written.push(dstPath);
  }

  const linksPath = path.join(outDir, "links.json");
  writeFileSync(
    linksPath,
    `${JSON.stringify({ version: 1, networks: { [networkName]: {} } }, null, 2)}\n`,
    "utf8",
  );
  written.push(linksPath);

  if (options.runtime) {
    cpSync(path.resolve(options.runtime), path.join(outDir, "runtime"), { recursive: true });
  }

  return {
    outDir,
    networkName,
    frontAgent,
    written,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.help || !opts.name) {
      console.log(
        "Usage: node create-blind-careers.mjs --name \"Company Name\" --slug company --origin https://careers.company.example [--hub-origin https://...] [--runtime path/to/runtime] [--out ./dir]",
      );
      process.exit(opts.help ? 0 : 2);
    }
    const result = scaffoldBlindCareers(opts);
    console.log(`Scaffolded ${result.networkName} into ${result.outDir} (${result.written.length} files).`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
}
