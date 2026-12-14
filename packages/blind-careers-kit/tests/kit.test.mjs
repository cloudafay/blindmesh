// Verifies that @blindmesh/blind-careers-kit scaffolds a valid MVP Profile 0.3
// employer site that compiles cleanly with build_network.mjs --check, enforces
// BlindMesh's zero-PII contract, and evaluates cleanly in Rust/WASM.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { scaffoldBlindCareers } from "../bin/create-blind-careers.mjs";
import { BlindMeshWasm } from "../../blindmesh-wasm/index.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const BUILD_SCRIPT = path.join(REPO_ROOT, ".agents/skills/agentify-website/scripts/build_network.mjs");
const RUNTIME_DIR = path.join(REPO_ROOT, ".agents/skills/agentify-website/runtime");

test("CLI scaffolds a valid MVP 0.3 blind careers site passing build_network.mjs --check and Rust/WASM evaluation", async () => {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "blind-careers-kit-"));
  try {
    const result = scaffoldBlindCareers({
      name: "Nimbus Robotics",
      slug: "nimbus",
      origin: "https://careers.nimbus.example",
      hubOrigin: "https://blindmesh-hub.kaosbey21.workers.dev",
      runtime: RUNTIME_DIR,
      out: tmpDir,
    });
    assert.equal(result.networkName, "nimbus_careers");
    assert.equal(result.frontAgent, "nimbus_careers_assistant");

    // 1. Compile and verify with official build_network.mjs --check (must exit 0).
    const hoconPath = path.join(tmpDir, "nimbus_careers.hocon");
    const manifestPath = path.join(tmpDir, "agent-manifest.json");
    execFileSync("node", [BUILD_SCRIPT, hoconPath, "--manifest", manifestPath], { stdio: "pipe" });
    execFileSync("node", [BUILD_SCRIPT, hoconPath, "--manifest", manifestPath, "--check"], { stdio: "pipe" });

    // 2. Verify roles.json matches EmployerRole contract & works with Rust/WASM.
    const rolesFeed = JSON.parse(readFileSync(path.join(tmpDir, "roles.json"), "utf8"));
    assert.equal(rolesFeed.employer, "Nimbus Robotics");
    assert.equal(rolesFeed.roles.length, 2);
    const wasm = await BlindMeshWasm.load();
    const evalRes = wasm.evaluateBatch(
      {
        secrets: { full_name: "Test Engineer", city: "Ankara" },
        min_salary_usd: 115000,
        years_experience: 4,
        work_mode_preference: "remote",
        skills: ["Rust", "Distributed Systems", "TypeScript", "HTML/CSS"],
        evidence_summary: "Test Engineer built distributed Rust pipelines in Ankara.",
      },
      rolesFeed.roles,
    );
    assert.equal(evalRes.ok, true);
    assert.equal(evalRes.results.length, 2);
    assert.equal(evalRes.results[0].salary_verdict, "STRONG_OVERLAP");
    assert.equal(evalRes.results[0].employer_security_alerts.length, 0);

    // 3. Verify generated bridge enforces exact Hub callers and zero PII.
    const bridgeMod = await import(pathToFileURL(path.join(tmpDir, "bridge/bridge-actions.js")).href);
    const defs = new Map();
    bridgeMod.registerActions({ register: (d) => defs.set(d.name, d) });
    assert.deepEqual(defs.get("get_open_roles").callerOrigins, ["*"]);
    const write = defs.get("submit_blind_application");
    assert.equal(write.confirmsInWindow, true);
    assert.equal(write.callerOrigins.includes("*"), false);
    assert.ok(write.callerOrigins.includes("https://blindmesh-hub.kaosbey21.workers.dev"));
    for (const pii of ["name", "email", "phone", "university", "city", "min_salary_usd"]) {
      assert.equal(Object.hasOwn(write.inputSchema.properties, pii), false);
    }

    // 4. Verify _headers exposes /roles.json with CORS and no X-Frame-Options.
    const headers = readFileSync(path.join(tmpDir, "_headers"), "utf8");
    assert.ok(headers.includes("/roles.json"));
    assert.ok(headers.includes("/nimbus_careers.network.json"));
    assert.equal(headers.includes("X-Frame-Options"), false);
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});
