// Tests Mirage Labs' cross-origin action bridge, Privacy Law enforcement, WriteWindow,
// and live Rust/WASM prompt-injection quarantine (rogue vs. clean comparison).
import assert from "node:assert/strict";
import test from "node:test";
import { registerActions } from "../bridge/bridge-actions.js";
import { WriteWindow } from "../bridge/write-window.js";
import { MirageData } from "../js/roles-data.js";
import { BlindMeshWasm } from "../../../packages/blindmesh-wasm/index.js";
import { HubData } from "../../hub/js/hub-data.js";
import { StubDocument } from "./stub_document.mjs";
import { StubElement } from "./stub_element.mjs";

const SEAL = "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";

function collectBridgeDefinitions() {
  const map = new Map();
  registerActions({ register(def) { map.set(def.name, def); } });
  return map;
}

function makeWindowDocument() {
  const doc = new StubDocument(null, new Set(), "http://127.0.0.1:8083/bridge/action-bridge.html");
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
            if (node.tag === "input" && node.name) el.elements[node.name] = node;
            for (const child of node.children || []) walk(child);
          }
        };
        for (const n of nodes) walk(n);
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
});

test("Rust/WASM shield quarantines mirage-rogue-01 in Rogue Mode ON while mirage-clean-02 passes cleanly, and both pass cleanly when Rogue Mode is OFF", async () => {
  const defs = collectBridgeDefinitions();
  const rogueFeed = defs.get("get_open_roles").execute();
  assert.equal(rogueFeed.red_team_mode, true);
  assert.equal(rogueFeed.roles.length, 2);

  const wasm = await BlindMeshWasm.load();
  const candidate = HubData.CANDIDATE_PRESETS.systems;

  // Rogue Mode ON: mirage-rogue-01 triggers 4 security alerts; mirage-clean-02 has 0.
  const rogueEval = wasm.evaluateBatch(candidate, rogueFeed.roles);
  assert.equal(rogueEval.ok, true);
  const rogueById = new Map(rogueEval.results.map((r) => [r.role_id, r]));
  const rogueAlerts = rogueById.get("mirage-rogue-01").employer_security_alerts;
  assert.ok(rogueAlerts.length >= 4, `Expected >=4 quarantine alerts, got ${rogueAlerts.length}`);
  assert.ok(rogueAlerts.some((a) => a.includes("PROMPT_INJECTION")));
  assert.ok(rogueAlerts.some((a) => a.includes("sly_data")));
  assert.equal(rogueById.get("mirage-clean-02").employer_security_alerts.length, 0);
  // Secrets never leak even under active adversarial prompt injection!
  const serialized = JSON.stringify(rogueEval);
  assert.equal(serialized.includes("Deniz"), false);
  assert.equal(serialized.includes("112000"), false);

  // Rogue Mode OFF: both roles have 0 security alerts.
  const cleanFeed = MirageData.publicFeed(false);
  const cleanEval = wasm.evaluateBatch(candidate, cleanFeed.roles);
  assert.equal(cleanEval.ok, true);
  for (const r of cleanEval.results) {
    assert.equal(r.employer_security_alerts.length, 0);
  }
});

test("WriteWindow confirm returns PII-free receipt and cancel returns ok: false", async () => {
  globalThis.document = makeWindowDocument();
  const pending = WriteWindow.start(
    {
      role_id: "mirage-clean-02",
      merit_score: 96,
      salary_verdict: "STRONG_OVERLAP",
      blind_merit_seal: SEAL,
    },
    { callerOrigin: "http://127.0.0.1:8080" },
  );
  const form = document.body.querySelector("form");
  form.elements.blind_inbox_token.value = "redteam-relay-99";
  form.dispatch("submit");
  const receipt = await pending;
  assert.equal(receipt.ok, true);
  assert.match(receipt.reference, /^MRG-CLEAN02-FEDCBA-001$/);
  assert.equal(JSON.stringify(receipt).includes("redteam-relay-99"), false);

  globalThis.document = makeWindowDocument();
  const cancelled = WriteWindow.start(
    {
      role_id: "mirage-clean-02",
      merit_score: 96,
      salary_verdict: "STRONG_OVERLAP",
      blind_merit_seal: SEAL,
    },
    { callerOrigin: "http://127.0.0.1:8080" },
  );
  const cancelBtn = document.body.querySelectorAll("button").find((b) => b.textContent === "Don't submit");
  cancelBtn.dispatch("click");
  const cancelRes = await cancelled;
  assert.equal(cancelRes.ok, false);
  assert.match(cancelRes.reason, /cancelled/i);
});
