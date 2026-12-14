// Tests Aurora Systems' cross-origin action bridge (get_open_roles + submit_blind_application),
// privacy law enforcement, WriteWindow confirmation/cancellation flow, and end-to-end
// compatibility with BlindMesh's Rust/WASM engine (packages/blindmesh-wasm).
import assert from "node:assert/strict";
import test from "node:test";
import { registerActions } from "../bridge/bridge-actions.js";
import { WriteWindow } from "../bridge/write-window.js";
import { BlindMeshWasm } from "../../../packages/blindmesh-wasm/index.js";
import { StubDocument } from "./stub_document.mjs";
import { StubElement } from "./stub_element.mjs";

const SEAL = "abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789";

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
  const doc = new StubDocument(null, new Set(), "http://localhost:8081/bridge/action-bridge.html");
  doc.head = new StubElement("head");
  doc.title = "";
  const origCreate = doc.createElement.bind(doc);
  doc.createElement = (tag) => {
    const el = origCreate(tag);
    if (tag === "form") {
      // Automatically index named inputs into form.elements when appended via fieldset/field.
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
  assert.deepEqual(read.inputSchema, {
    type: "object",
    properties: {},
    additionalProperties: false,
  });

  const write = defs.get("submit_blind_application");
  assert.equal(write.effect, "irreversible");
  assert.equal(write.availability, "bridge");
  assert.equal(write.confirmsInWindow, true);
  assert.ok(Array.isArray(write.callerOrigins) && write.callerOrigins.length >= 1);
  assert.ok(write.callerOrigins.includes("http://127.0.0.1:8080"));
  assert.equal(write.callerOrigins.includes("*"), false);

  // Privacy law: schema MUST only accept the 4 blind fields and forbid all PII fields.
  assert.deepEqual(
    Object.keys(write.inputSchema.properties).sort(),
    ["blind_merit_seal", "merit_score", "role_id", "salary_verdict"],
  );
  assert.equal(write.inputSchema.additionalProperties, false);
  for (const forbidden of ["name", "email", "phone", "university", "city", "min_salary_usd"]) {
    assert.equal(Object.hasOwn(write.inputSchema.properties, forbidden), false);
  }
});

test("bridge get_open_roles returns 3 roles compatible with Rust/WASM BlindMeshWasm.evaluateBatch", async () => {
  const defs = collectBridgeDefinitions();
  const feed = defs.get("get_open_roles").execute();
  assert.equal(feed.employer, "Aurora Systems");
  assert.equal(feed.roles.length, 3);

  const wasm = await BlindMeshWasm.load();
  const evalResult = wasm.evaluateBatch(
    {
      secrets: {
        full_name: "Mert Bozkurt",
        email: "mert@example.com",
        phone: "+905559998877",
        university: "METU",
        city: "Ankara",
        github_handle: "bozkurtmert",
      },
      min_salary_usd: 120000,
      years_experience: 4,
      work_mode_preference: "remote",
      skills: ["Rust", "WebAssembly", "Go", "TypeScript"],
      evidence_summary: "Mert Bozkurt built deterministic Rust WebAssembly sandboxes in Ankara.",
    },
    feed.roles,
  );
  assert.equal(evalResult.ok, true);
  assert.equal(evalResult.results.length, 3);
  const rustRole = evalResult.results.find((r) => r.role_id === "aurora-rust-01");
  assert.ok(rustRole);
  assert.equal(rustRole.salary_verdict, "STRONG_OVERLAP");
  assert.equal(rustRole.employer_security_alerts.length, 0);
  assert.match(rustRole.blind_merit_seal, /^[0-9a-f]{64}$/);
  assert.equal(JSON.stringify(evalResult).includes("120000"), false);
  assert.equal(JSON.stringify(evalResult).includes("Mert"), false);
});

test("WriteWindow rejects PII or invalid arguments before opening a form", () => {
  const piiAttempt = WriteWindow.start({
    role_id: "aurora-rust-01",
    merit_score: 90,
    salary_verdict: "STRONG_OVERLAP",
    blind_merit_seal: SEAL,
    email: "secret@example.com",
  });
  assert.equal(piiAttempt.ok, false);
  assert.match(piiAttempt.reason, /does not accept personal identifier/);

  const badSeal = WriteWindow.start({
    role_id: "aurora-rust-01",
    merit_score: 90,
    salary_verdict: "STRONG_OVERLAP",
    blind_merit_seal: "not-a-sha256",
  });
  assert.equal(badSeal.ok, false);
  assert.match(badSeal.reason, /64-character/);
});

test("WriteWindow confirm returns PII-free receipt and never leaks optional blind inbox alias", async () => {
  globalThis.document = makeWindowDocument();
  const pending = WriteWindow.start(
    {
      role_id: "aurora-rust-01",
      merit_score: 96,
      salary_verdict: "STRONG_OVERLAP",
      blind_merit_seal: SEAL,
    },
    { callerOrigin: "http://127.0.0.1:8080" },
  );

  const form = document.body.querySelector("form");
  assert.ok(form, "WriteWindow did not render a form");

  // First try entering an email address in the optional blind alias — must be refused.
  form.elements.blind_inbox_token.value = "mert@example.com";
  form.dispatch("submit");
  const errLine = form.querySelectorAll("p").find((p) => p.id === "write-blind_inbox_token-error");
  assert.equal(errLine.hidden, false);
  assert.match(errLine.textContent, /email address/);

  // Now enter a valid pseudonymous blind alias and submit.
  form.elements.blind_inbox_token.value = "relay-blind-009";
  form.dispatch("submit");
  const receipt = await pending;
  assert.equal(receipt.ok, true);
  assert.match(receipt.reference, /^AUR-RUST01-ABCDEF-001$/);
  assert.ok(receipt.summary.includes("Systems Engineer (Rust / WASM)"));
  assert.ok(receipt.note.length > 0);
  // Privacy invariant: optional alias stays in Aurora's window and NEVER returns to caller.
  assert.equal(JSON.stringify(receipt).includes("relay-blind-009"), false);
  assert.equal(JSON.stringify(receipt).includes("mert@example.com"), false);
});

test("WriteWindow cancel resolves ok: false with no submission", async () => {
  globalThis.document = makeWindowDocument();
  const pending = WriteWindow.start(
    {
      role_id: "aurora-runtime-02",
      merit_score: 82,
      salary_verdict: "NEGOTIABLE_BORDER",
      blind_merit_seal: SEAL,
    },
    { callerOrigin: "http://127.0.0.1:8080" },
  );

  const buttons = document.body.querySelectorAll("button");
  const cancelBtn = buttons.find((b) => b.textContent === "Don't submit");
  assert.ok(cancelBtn, "WriteWindow missing decline button");
  cancelBtn.dispatch("click");
  const receipt = await pending;
  assert.equal(receipt.ok, false);
  assert.match(receipt.reason, /cancelled/i);
});
