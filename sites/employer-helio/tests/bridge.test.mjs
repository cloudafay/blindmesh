// Tests Helio Climate Tech's cross-origin action bridge, privacy law enforcement,
// WriteWindow flow, and all 3 SalaryVerdict states (STRONG_OVERLAP, NEGOTIABLE_BORDER,
// BELOW_CANDIDATE_FLOOR) against Hub's $112k default systems preset using Rust/WASM.
import assert from "node:assert/strict";
import test from "node:test";
import { registerActions } from "../bridge/bridge-actions.js";
import { WriteWindow } from "../bridge/write-window.js";
import { BlindMeshWasm } from "../../../packages/blindmesh-wasm/index.js";
import { HubData } from "../../hub/js/hub-data.js";
import { StubDocument } from "./stub_document.mjs";
import { StubElement } from "./stub_element.mjs";

const SEAL = "1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef";

function collectBridgeDefinitions() {
  const map = new Map();
  registerActions({
    register(def) {
      map.set(def.name, def);
    },
  });
  return map;
}

function makeWindowDocument() {
  const doc = new StubDocument(null, new Set(), "http://[::1]:8082/bridge/action-bridge.html");
  doc.head = new StubElement("head");
  doc.title = "";
  const origCreate = doc.createElement.bind(doc);
  doc.createElement = (tag) => {
    const el = origCreate(tag);
    if (tag === "form") {
      const origAppend = el.append.bind(el);
      el.append = (...nodes) => {
        origAppend(...nodes);
        const walk = (node) => {
          if (node && typeof node === "object") {
            if (node.tag === "input" && node.name) {
              el.elements[node.name] = node;
            }
            for (const child of node.children || []) {
              walk(child);
            }
          }
        };
        for (const n of nodes) {
          walk(n);
        }
      };
    }
    return el;
  };
  return doc;
}

test("bridge registers exact docs/CONTRACTS.md actions and callerOrigins", () => {
  const defs = collectBridgeDefinitions();
  assert.deepEqual([...defs.keys()].sort(), ["get_open_roles", "submit_blind_application"]);

  const read = defs.get("get_open_roles");
  assert.equal(read.effect, "read");
  assert.equal(read.availability, "bridge");
  assert.deepEqual(read.callerOrigins, ["*"]);

  const write = defs.get("submit_blind_application");
  assert.equal(write.effect, "irreversible");
  assert.equal(write.availability, "bridge");
  assert.equal(write.confirmsInWindow, true);
  assert.ok(write.callerOrigins.includes("http://127.0.0.1:8080"));
  assert.equal(write.callerOrigins.includes("*"), false);

  assert.deepEqual(
    Object.keys(write.inputSchema.properties).sort(),
    ["blind_merit_seal", "merit_score", "role_id", "salary_verdict"],
  );
  assert.equal(write.inputSchema.additionalProperties, false);
  for (const forbidden of ["name", "email", "phone", "university", "city", "min_salary_usd"]) {
    assert.equal(Object.hasOwn(write.inputSchema.properties, forbidden), false);
  }
});

test("Helio's 3 roles span STRONG_OVERLAP, NEGOTIABLE_BORDER, and BELOW_CANDIDATE_FLOOR vs Hub $112k preset in Rust/WASM", async () => {
  const defs = collectBridgeDefinitions();
  const feed = defs.get("get_open_roles").execute();
  assert.equal(feed.employer, "Helio Climate Tech");
  assert.equal(feed.roles.length, 3);

  const wasm = await BlindMeshWasm.load();
  const systemsPreset = HubData.CANDIDATE_PRESETS.systems;
  assert.equal(systemsPreset.min_salary_usd, 112000);

  const evalResult = wasm.evaluateBatch(systemsPreset, feed.roles);
  assert.equal(evalResult.ok, true);
  assert.equal(evalResult.results.length, 3);

  const byId = new Map(evalResult.results.map((r) => [r.role_id, r]));
  assert.equal(byId.get("helio-go-01").salary_verdict, "STRONG_OVERLAP");
  assert.equal(byId.get("helio-data-02").salary_verdict, "NEGOTIABLE_BORDER");
  assert.equal(byId.get("helio-fe-02").salary_verdict, "BELOW_CANDIDATE_FLOOR");

  for (const res of evalResult.results) {
    assert.equal(res.employer_security_alerts.length, 0);
    assert.match(res.blind_merit_seal, /^[0-9a-f]{64}$/);
  }
  const serialized = JSON.stringify(evalResult);
  assert.equal(serialized.includes("112000"), false);
  assert.equal(serialized.includes("Deniz"), false);
});

test("WriteWindow rejects PII or invalid arguments before opening a form", () => {
  const piiAttempt = WriteWindow.start({
    role_id: "helio-go-01",
    merit_score: 90,
    salary_verdict: "STRONG_OVERLAP",
    blind_merit_seal: SEAL,
    name: "Deniz Kaya",
  });
  assert.equal(piiAttempt.ok, false);
  assert.match(piiAttempt.reason, /does not accept personal identifier/);

  const badSeal = WriteWindow.start({
    role_id: "helio-go-01",
    merit_score: 90,
    salary_verdict: "STRONG_OVERLAP",
    blind_merit_seal: "short",
  });
  assert.equal(badSeal.ok, false);
  assert.match(badSeal.reason, /64-character/);
});

test("WriteWindow confirm returns PII-free receipt and never leaks optional blind inbox alias", async () => {
  globalThis.document = makeWindowDocument();
  const pending = WriteWindow.start(
    {
      role_id: "helio-data-02",
      merit_score: 86,
      salary_verdict: "NEGOTIABLE_BORDER",
      blind_merit_seal: SEAL,
    },
    { callerOrigin: "http://127.0.0.1:8080" },
  );

  const form = document.body.querySelector("form");
  form.elements.blind_inbox_token.value = "deniz@example.org";
  form.dispatch("submit");
  const errLine = form.querySelectorAll("p").find((p) => p.id === "write-blind_inbox_token-error");
  assert.equal(errLine.hidden, false);
  assert.match(errLine.textContent, /email address/);

  form.elements.blind_inbox_token.value = "helio-blind-relay-42";
  form.dispatch("submit");
  const receipt = await pending;
  assert.equal(receipt.ok, true);
  assert.match(receipt.reference, /^HEL-DATA02-123456-001$/);
  assert.ok(receipt.summary.includes("Climate Telemetry & Carbon Pipeline Engineer"));
  assert.equal(JSON.stringify(receipt).includes("helio-blind-relay-42"), false);
  assert.equal(JSON.stringify(receipt).includes("deniz@example.org"), false);
});

test("WriteWindow cancel resolves ok: false with no submission", async () => {
  globalThis.document = makeWindowDocument();
  const pending = WriteWindow.start(
    {
      role_id: "helio-fe-02",
      merit_score: 79,
      salary_verdict: "BELOW_CANDIDATE_FLOOR",
      blind_merit_seal: SEAL,
    },
    { callerOrigin: "http://127.0.0.1:8080" },
  );

  const cancelBtn = document.body.querySelectorAll("button").find((b) => b.textContent === "Don't submit");
  assert.ok(cancelBtn);
  cancelBtn.dispatch("click");
  const receipt = await pending;
  assert.equal(receipt.ok, false);
  assert.match(receipt.reason, /cancelled/i);
});
