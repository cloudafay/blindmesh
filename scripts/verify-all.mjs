#!/usr/bin/env node
// Master BlindMesh verification suite: Rust tests + Clippy + WASM integration + MVP 0.3 --check + Site tests.

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

function run(cmd, args, cwd = ROOT) {
  console.log(`\n==> ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { cwd, stdio: "inherit" });
}

// 1. Rust unit tests + strict Clippy
run("cargo", ["test"], path.join(ROOT, "crates/blindmesh-core"));
run("cargo", ["clippy", "--all-targets", "--", "-D", "warnings"], path.join(ROOT, "crates/blindmesh-core"));

// 2. Compiled WebAssembly integration tests & reusable CLI kit E2E tests
run("node", ["--test", "packages/blindmesh-wasm/wasm.test.mjs"]);
if (existsSync(path.join(ROOT, "packages/blind-careers-kit/tests/kit.test.mjs"))) {
  run("node", ["--test", "packages/blind-careers-kit/tests/kit.test.mjs"]);
}

// 3. Validate every agentified site under sites/
const sitesDir = path.join(ROOT, "sites");
for (const entry of readdirSync(sitesDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const sitePath = path.join(sitesDir, entry.name);
  const manifestPath = path.join(sitePath, "agent-manifest.json");
  if (!existsSync(manifestPath)) continue;

  const hoconFile = readdirSync(sitePath).find((f) => f.endsWith(".hocon"));
  if (hoconFile) {
    run("node", [
      ".agents/skills/agentify-website/scripts/build_network.mjs",
      path.join("sites", entry.name, hoconFile),
      "--manifest",
      path.join("sites", entry.name, "agent-manifest.json"),
      "--check",
    ]);
  }

  const testsDir = path.join(sitePath, "tests");
  if (existsSync(testsDir) && readdirSync(testsDir).some((f) => f.endsWith(".test.mjs"))) {
    run("node", ["--test", path.join("sites", entry.name, "tests", "*.test.mjs")]);
  }
}

console.log("\nALL BLINDMESH CHECKS PASSED!");
