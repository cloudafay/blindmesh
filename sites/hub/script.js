// BlindMesh Candidate Vault Hub page controller.
// Exports `App` (`App.page`) so manual UI buttons and website_* agent actions share one exact store.
// Uses only `#id` DOM queries so official Node StubDocument integration tests run cleanly.

import { HubData } from "./js/hub-data.js";
import { HubStore } from "./js/hub-store.js";

const VERDICT_META = {
  STRONG_OVERLAP: { label: "Strong salary overlap", cls: "verdict-strong" },
  NEGOTIABLE_BORDER: { label: "Negotiable border", cls: "verdict-border" },
  BELOW_CANDIDATE_FLOOR: { label: "Below your private floor", cls: "verdict-below" },
  UNPUBLISHED_BAND: { label: "Band unpublished", cls: "verdict-border" },
};

/**
 * Single page controller backing both direct user interaction and Open Agentic Web actions.
 */
class HubPage {
  constructor(store) {
    this.store = store;
    this.tamperOutputs = new Map();
    this.dispatchNote = "";
    this.bindControls();
    this.syncFormFromStore();
    this.renderAll();
  }

  /**
   * Returns all valid catalog role IDs for strict action input schemas.
   */
  catalogRoleIds() {
    return this.store.roles.map((r) => r.role_id);
  }

  /**
   * Returns strictly PII-free hub state for website_get_hub_state.
   */
  getState() {
    const state = this.store.getAgentSafeState();
    const policyEl = this.el("footer-policy-note");
    const repoLink = this.el("repo-link");
    return {
      ...state,
      pageFacts: {
        privacyGuarantee: this.el("privacy-guarantee-copy")?.textContent?.trim() || HubData.PROTOCOL_INFO.privacyGuarantee,
        footerNote: policyEl?.textContent?.trim() || "",
        repositoryUrl: repoLink?.href || "https://github.com/cloudafay/blindmesh",
      },
    };
  }

  /**
   * Read-only Rust/WASM role matcher for website_evaluate_roles. Leaves page unchanged.
   */
  evaluateRoles(filters = {}) {
    return this.store.evaluateRolesReadOnly(filters);
  }

  /**
   * Reversible write: reshapes the Adaptive Morph Surface (Spec §7).
   */
  switchMorphView(args) {
    const res = this.store.switchMorphView(args.view, args.reason || "", args.focusRoleId || null);
    if (!res.ok) {
      return res;
    }
    this.clearFeedback();
    this.renderAll();
    return res;
  }

  /**
   * Reversible write: restores prior Morph Surface layout.
   */
  undoMorphView() {
    const res = this.store.undoMorphView();
    if (!res.ok) {
      return res;
    }
    this.clearFeedback();
    this.renderAll();
    return res;
  }

  /**
   * Reversible write: adds or removes a role on the visible shortlist.
   */
  toggleShortlistRole(roleId, action = "toggle") {
    const res = this.store.toggleShortlistRole(roleId, action);
    if (!res.ok) {
      return res;
    }
    this.clearFeedback();
    this.renderAll();
    return res;
  }

  /**
   * Read-only validation check called by both AssistantMount confirmation dialog and sealBlindDossier().
   */
  checkSealDossier(args) {
    return this.store.checkSealDossier(args);
  }

  /**
   * Irreversible operation: seals a cryptographic SHA-256 Blind Merit Dossier.
   */
  sealBlindDossier(args) {
    const res = this.store.sealBlindDossier(args);
    if (!res.ok) {
      return res;
    }
    this.clearFeedback();
    this.showFeedback(
      `Sealed blind dossier ${res.dossierId} (SHA-256 ${res.sha256Seal.slice(0, 14)}…). Zero personal identifiers included.`,
      true,
    );
    this.renderAll();
    return res;
  }

  /**
   * Helper for DOM lookups safe in both browser and Node StubDocument.
   */
  el(id) {
    return document.getElementById(id);
  }

  clearFeedback() {
    const box = this.el("action-feedback");
    if (box) {
      box.textContent = "";
      box.hidden = true;
      box.className = "action-feedback";
    }
  }

  showFeedback(message, isSuccess = false) {
    const box = this.el("action-feedback");
    if (box) {
      box.textContent = message;
      box.hidden = false;
      box.className = isSuccess ? "action-feedback is-success" : "action-feedback";
    }
  }

  bindControls() {
    const on = (id, evt, fn) => {
      const node = this.el(id);
      if (node) {
        node.addEventListener(evt, fn);
      }
    };

    on("preset-systems-btn", "click", () => this.handlePreset("systems"));
    on("preset-backend-btn", "click", () => this.handlePreset("backend"));
    on("preset-early-btn", "click", () => this.handlePreset("early"));

    on("morph-tab-radar", "click", () =>
      this.switchMorphView({ view: "radar", reason: "Viewing all roles ranked by Rust/WASM merit score." }),
    );
    on("morph-tab-matrix", "click", () =>
      this.switchMorphView({ view: "matrix", reason: "Comparing compensation overlap, required skills, and security posture side by side." }),
    );
    on("morph-tab-xray", "click", () =>
      this.switchMorphView({ view: "xray", reason: "Inspecting live Rust/WASM PII and demographic bias redaction diff." }),
    );
    on("morph-tab-dispatch", "click", () =>
      this.switchMorphView({ view: "dispatch", reason: "Preparing a zero-PII SHA-256 Blind Merit Dossier for explicit confirmation." }),
    );
    on("intent-undo-btn", "click", () => this.undoMorphView());

    on("sync-peers-btn", "click", async () => {
      const btn = this.el("sync-peers-btn");
      if (btn) btn.disabled = true;
      const sync = await this.store.syncLivePeers();
      if (btn) btn.disabled = false;
      this.showFeedback(
        sync.liveCount > 0
          ? `Synced ${sync.liveCount}/3 live employer origins via CORS.`
          : "Peer employer origins could not be reached right now; using published role snapshot.",
        sync.liveCount > 0,
      );
      this.renderAll();
    });

    const handleVaultInput = (autoMorphView, autoReason) => () => {
      this.readVaultFromForm();
      if (autoMorphView && this.store.morphView !== autoMorphView) {
        this.store.switchMorphView(autoMorphView, autoReason);
      }
      this.clearFeedback();
      this.renderAll();
    };

    on("vault-name", "input", handleVaultInput("xray", "Auto-morphed to Redaction X-Ray while editing sealed identity fields."));
    on("vault-university", "input", handleVaultInput("xray", "Auto-morphed to Redaction X-Ray to confirm institution redaction."));
    on("vault-city", "input", handleVaultInput("xray", "Auto-morphed to Redaction X-Ray to confirm location redaction."));
    on("vault-email", "input", handleVaultInput("xray", "Auto-morphed to Redaction X-Ray to confirm email redaction."));
    on("vault-phone", "input", handleVaultInput("xray", "Auto-morphed to Redaction X-Ray to confirm phone redaction."));
    on("vault-evidence", "input", handleVaultInput("xray", "Auto-morphed to Redaction X-Ray as you updated proof-of-work notes."));
    on("vault-salary", "input", handleVaultInput("matrix", "Auto-morphed to Tradeoff Matrix while adjusting your private salary floor."));
    on("vault-years", "input", handleVaultInput(null, ""));
    on("vault-mode", "change", handleVaultInput(null, ""));
    on("vault-skills", "input", handleVaultInput(null, ""));
  }

  handlePreset(presetKey) {
    const res = this.store.applyPreset(presetKey);
    if (!res.ok) return;
    this.syncFormFromStore();
    this.clearFeedback();
    this.renderAll();
  }

  syncFormFromStore() {
    const c = this.store.candidate;
    const setVal = (id, val) => {
      const node = this.el(id);
      if (node) node.value = String(val ?? "");
    };
    setVal("vault-name", c.secrets.full_name);
    setVal("vault-university", c.secrets.university);
    setVal("vault-city", c.secrets.city);
    setVal("vault-email", c.secrets.email);
    setVal("vault-phone", c.secrets.phone);
    setVal("vault-salary", c.min_salary_usd);
    setVal("vault-years", c.years_experience);
    setVal("vault-mode", c.work_mode_preference);
    setVal("vault-skills", c.skills.join(", "));
    setVal("vault-evidence", c.evidence_summary);

    const salaryOut = this.el("vault-salary-display");
    if (salaryOut) {
      salaryOut.textContent = `$${c.min_salary_usd.toLocaleString("en-US")}`;
    }
  }

  readVaultFromForm() {
    const val = (id) => this.el(id)?.value ?? "";
    const minSalary = Number(val("vault-salary")) || 0;
    const salaryOut = this.el("vault-salary-display");
    if (salaryOut) {
      salaryOut.textContent = `$${minSalary.toLocaleString("en-US")}`;
    }
    this.store.updateCandidateVault({
      secrets: {
        full_name: val("vault-name"),
        university: val("vault-university"),
        city: val("vault-city"),
        email: val("vault-email"),
        phone: val("vault-phone"),
      },
      min_salary_usd: minSalary,
      years_experience: Number(val("vault-years")) || 0,
      work_mode_preference: val("vault-mode") || "remote",
      skills: val("vault-skills")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      evidence_summary: val("vault-evidence"),
    });
  }

  renderAll() {
    this.renderStatusHeader();
    this.renderPresetButtons();
    this.renderPeerDirectory();
    this.renderMorphChrome();
    this.renderMorphCanvas();
    this.renderSealedLedger();
  }

  renderStatusHeader() {
    const pill = this.el("wasm-status-pill");
    if (pill) {
      pill.textContent = `Rust/WASM ready · ${this.store.lastWasmMs} ms · ${this.store.lastScrubReport?.total_redactions || 0} redactions`;
      pill.className = "status-pill status-ready";
    }
    const counter = this.el("shortlist-counter");
    if (counter) {
      counter.textContent = `Shortlist: ${this.store.shortlist.length} · Sealed: ${this.store.sealedDossiers.length}`;
    }
  }

  renderPresetButtons() {
    const map = [
      ["preset-systems-btn", "systems"],
      ["preset-backend-btn", "backend"],
      ["preset-early-btn", "early"],
    ];
    for (const [id, key] of map) {
      const btn = this.el(id);
      if (btn) {
        btn.className = this.store.activePreset === key ? "preset-btn is-active" : "preset-btn";
      }
    }
  }

  renderPeerDirectory() {
    const statusEl = this.el("peer-sync-status");
    if (statusEl) {
      statusEl.textContent = `Source: ${this.store.roleSource} · ${this.store.roles.length} open roles`;
    }
    const list = this.el("peer-list");
    if (!list) return;
    const nodes = HubData.PEER_EMPLOYERS.map((peer) => {
      const li = this.make("li", "", "peer-item");
      const top = this.make("div", "", "peer-item-top");
      top.append(
        this.make("span", peer.name),
        this.make("span", peer.redTeam ? "Red-Team" : "Verified Peer", peer.redTeam ? "verdict-badge verdict-below" : "verdict-badge verdict-strong"),
      );
      const link = document.createElement("a");
      link.className = "peer-origin-link";
      link.href = peer.careersUrl;
      link.textContent = peer.networkUrl;
      li.append(top, this.make("div", peer.focus), link);
      return li;
    });
    list.replaceChildren(...nodes);
  }

  renderMorphChrome() {
    const tabs = [
      ["morph-tab-radar", "radar"],
      ["morph-tab-matrix", "matrix"],
      ["morph-tab-xray", "xray"],
      ["morph-tab-dispatch", "dispatch"],
    ];
    for (const [id, view] of tabs) {
      const btn = this.el(id);
      if (btn) {
        btn.className = this.store.morphView === view ? "morph-tab is-active" : "morph-tab";
      }
    }
    const reasonEl = this.el("intent-reason");
    if (reasonEl) {
      reasonEl.textContent = this.store.morphReason;
    }
    const undoBtn = this.el("intent-undo-btn");
    if (undoBtn) {
      undoBtn.disabled = this.store.morphHistory.length === 0;
    }
  }

  renderMorphCanvas() {
    const mount = this.el("morph-canvas");
    if (!mount) return;
    if (this.store.morphView === "matrix") {
      mount.replaceChildren(this.buildMatrixView());
    } else if (this.store.morphView === "xray") {
      mount.replaceChildren(this.buildXrayView());
    } else if (this.store.morphView === "dispatch") {
      mount.replaceChildren(this.buildDispatchView());
    } else {
      mount.replaceChildren(this.buildRadarView());
    }
  }

  buildRadarView() {
    const wrap = this.make("div", "", "role-list");
    for (const m of this.store.lastMatches) {
      const quarantined = m.employer_security_alerts.length > 0;
      const card = this.make("article", "", quarantined ? "role-row is-quarantined" : "role-row");
      const head = this.make("div", "", "role-row-header");
      const left = this.make("div");
      left.append(
        this.make("h3", m.title, "role-title"),
        this.make("p", `${m.employer_name} · ${m.employer_origin}`, "role-employer"),
      );
      const verdictInfo = VERDICT_META[m.salary_verdict] || VERDICT_META.UNPUBLISHED_BAND;
      const metrics = this.make("div", "", "role-metrics");
      metrics.append(
        this.make("span", `Merit ${m.merit_score}/100`, "score-badge"),
        this.make("span", verdictInfo.label, `verdict-badge ${verdictInfo.cls}`),
      );
      head.append(left, metrics);
      card.append(head);

      const chips = this.make("div", "", "skill-chips");
      for (const s of m.matched_skills) {
        chips.append(this.make("span", `✓ ${s}`, "skill-chip is-matched"));
      }
      for (const s of m.missing_required_skills) {
        chips.append(this.make("span", `Missing: ${s}`, "skill-chip is-missing"));
      }
      card.append(chips);

      if (quarantined) {
        card.append(
          this.make(
            "div",
            `Rust/WASM Prompt-Injection Quarantine: ${m.employer_security_alerts.join(" · ")}. Blind dispatch is blocked automatically.`,
            "quarantine-banner",
          ),
        );
      }

      const actions = this.make("div", "", "role-actions");
      const inShortlist = this.store.shortlist.includes(m.role_id);
      const shortBtn = this.make("button", inShortlist ? "Remove from shortlist" : "Add to shortlist", "btn-outline");
      shortBtn.type = "button";
      shortBtn.addEventListener("click", () => this.toggleShortlistRole(m.role_id));

      const dispatchBtn = this.make(
        "button",
        quarantined ? "Blocked by Quarantine" : "Prepare blind dossier",
        "btn-primary",
      );
      dispatchBtn.type = "button";
      dispatchBtn.disabled = quarantined;
      dispatchBtn.addEventListener("click", () => {
        this.switchMorphView({
          view: "dispatch",
          focusRoleId: m.role_id,
          reason: `Focused ${m.title} at ${m.employer_name} for blind SHA-256 dossier sealing.`,
        });
      });

      const xrayBtn = this.make("button", "Inspect X-Ray", "btn-link");
      xrayBtn.type = "button";
      xrayBtn.addEventListener("click", () => {
        this.switchMorphView({
          view: "xray",
          focusRoleId: m.role_id,
          reason: `Inspecting exact zero-PII payload generated for ${m.employer_name}.`,
        });
      });

      actions.append(dispatchBtn, shortBtn, xrayBtn);
      card.append(actions);
      wrap.append(card);
    }
    return wrap;
  }

  buildMatrixView() {
    const wrap = this.make("div", "", "matrix-wrap");
    const table = this.make("table", "", "matrix-table");
    const thead = document.createElement("thead");
    const hr = document.createElement("tr");
    for (const h of ["Role & Employer", "Merit", "Private Salary Verdict", "Required Coverage", "Security", "Action"]) {
      hr.append(this.make("th", h));
    }
    thead.append(hr);

    const tbody = document.createElement("tbody");
    for (const m of this.store.lastMatches) {
      const tr = document.createElement("tr");
      const verdictInfo = VERDICT_META[m.salary_verdict] || VERDICT_META.UNPUBLISHED_BAND;
      const quarantined = m.employer_security_alerts.length > 0;

      const tdRole = this.make("td");
      tdRole.append(this.make("strong", m.title), document.createElement("br"), this.make("span", m.employer_name));

      const tdScore = this.make("td", `${m.merit_score}/100`);
      const tdSalary = this.make("td");
      tdSalary.append(this.make("span", verdictInfo.label, `verdict-badge ${verdictInfo.cls}`));
      const tdCov = this.make("td", `${m.required_coverage_pct}% (${m.matched_skills.length} matched)`);
      const tdSec = this.make("td", quarantined ? `${m.employer_security_alerts.length} alert(s) — Blocked` : "Clean");

      const tdAct = this.make("td");
      const btn = this.make("button", quarantined ? "Quarantined" : "Open dispatch", "btn-outline");
      btn.type = "button";
      btn.disabled = quarantined;
      btn.addEventListener("click", () => {
        this.switchMorphView({
          view: "dispatch",
          focusRoleId: m.role_id,
          reason: `Selected ${m.title} from Compensation & Tradeoff Matrix.`,
        });
      });
      tdAct.append(btn);

      tr.append(tdRole, tdScore, tdSalary, tdCov, tdSec, tdAct);
      tbody.append(tr);
    }
    table.append(thead, tbody);
    wrap.append(table);
    return wrap;
  }

  buildXrayView() {
    const grid = this.make("div", "", "xray-grid");
    const rawPane = this.make("div", "", "xray-pane");
    rawPane.append(
      this.make("h3", "Browser-local input (stays inside sly_data)"),
      this.make("pre", this.store.candidate.evidence_summary, "xray-pre"),
    );

    const scrub = this.store.lastScrubReport || { sanitized_text: "", total_redactions: 0, categories: [] };
    const cleanPane = this.make("div", "", "xray-pane is-sanitized");
    cleanPane.append(
      this.make(
        "h3",
        `Rust/WASM blind output (${scrub.total_redactions} redactions · ${scrub.categories.join(", ") || "clean"})`,
      ),
    );
    const pre = this.make("div", "", "xray-pre");
    this.appendHighlightedRedactions(pre, scrub.sanitized_text);
    cleanPane.append(pre);

    grid.append(rawPane, cleanPane);
    return grid;
  }

  appendHighlightedRedactions(container, text) {
    const parts = String(text).split(/(\[REDACTED_[A-Z_]+\])/g);
    for (const part of parts) {
      if (/^\[REDACTED_[A-Z_]+\]$/.test(part)) {
        container.append(this.make("span", part, "redacted-bar"));
      } else {
        container.append(document.createTextNode(part));
      }
    }
  }

  buildDispatchView() {
    const box = this.make("div", "", "dispatch-box");
    const selected =
      this.store.lastMatches.find((m) => m.role_id === this.store.focusRoleId) ||
      this.store.lastMatches.find((m) => m.employer_security_alerts.length === 0) ||
      this.store.lastMatches[0];

    if (!selected) {
      box.append(this.make("p", "No roles available to dispatch.", "empty-note"));
      return box;
    }

    const quarantined = selected.employer_security_alerts.length > 0;
    const verdictInfo = VERDICT_META[selected.salary_verdict] || VERDICT_META.UNPUBLISHED_BAND;

    box.append(
      this.make("h3", `Blind Merit Dispatch: ${selected.title}`),
      this.make(
        "p",
        `Destination: ${selected.employer_name} (${selected.employer_origin}) · Merit ${selected.merit_score}/100 · ${verdictInfo.label} · ${selected.redactions_applied} PII items stripped`,
      ),
    );

    if (quarantined) {
      box.append(
        this.make(
          "div",
          `Quarantine active: ${selected.employer_security_alerts.join("; ")}. Choose a clean employer role in Merit Radar.`,
          "quarantine-banner",
        ),
      );
      return box;
    }

    const label = this.make("label", "Optional project note (automatically scrubbed by Rust/WASM before sealing)");
    const noteArea = document.createElement("textarea");
    noteArea.rows = 3;
    noteArea.value = this.dispatchNote;
    noteArea.placeholder = "Example: Share link to open-source benchmark or technical write-up (no personal details).";
    noteArea.addEventListener("input", () => {
      this.dispatchNote = noteArea.value;
    });

    const sealBtn = this.make("button", "Seal SHA-256 Blind Dossier", "btn-primary");
    sealBtn.type = "button";
    sealBtn.addEventListener("click", () => {
      const res = this.sealBlindDossier({
        roleId: selected.role_id,
        candidateNote: this.dispatchNote,
        expectedVersion: this.store.version,
      });
      if (!res.ok) {
        this.showFeedback(res.reason, false);
      } else {
        this.dispatchNote = "";
      }
    });

    box.append(label, noteArea, sealBtn);
    return box;
  }

  renderSealedLedger() {
    const mount = this.el("sealed-list");
    if (!mount) return;
    if (this.store.sealedDossiers.length === 0) {
      mount.replaceChildren(
        this.make(
          "p",
          "No blind merit dossiers sealed yet. Prepare a clean role above or ask the Multi-Agent Desk below to seal one after confirmation.",
          "empty-note",
        ),
      );
      return;
    }

    const cards = this.store.sealedDossiers.map((d) => {
      const card = this.make("div", "", "sealed-card");
      card.append(
        this.make("strong", `${d.dossierId} — ${d.title} (${d.employerName})`),
        this.make(
          "div",
          `Merit ${d.meritScore}/100 · ${d.salaryVerdict} · ${d.redactionsApplied} PII redactions · Sealed ${d.sealedAt}`,
        ),
        this.make("span", `SHA-256: ${d.sha256Seal}`, "seal-hash"),
      );

      const controls = this.make("div", "", "role-actions");
      const verifyOkBtn = this.make("button", "Verify intact receipt", "btn-outline");
      verifyOkBtn.type = "button";
      verifyOkBtn.addEventListener("click", () => {
        const check = this.store.verifyDossierTamper(d.dossierId, false);
        this.tamperOutputs.set(d.dossierId, check);
        this.renderSealedLedger();
      });

      const tamperBtn = this.make("button", "Simulate 1-byte tamper", "btn-outline");
      tamperBtn.type = "button";
      tamperBtn.addEventListener("click", () => {
        const check = this.store.verifyDossierTamper(d.dossierId, true);
        this.tamperOutputs.set(d.dossierId, check);
        this.renderSealedLedger();
      });

      controls.append(verifyOkBtn, tamperBtn);
      card.append(controls);

      const lastCheck = this.tamperOutputs.get(d.dossierId);
      if (lastCheck) {
        const out = this.make(
          "div",
          lastCheck.verified
            ? `VERIFIED intact (${lastCheck.byte_length} bytes) — computed hash matches sealed SHA-256.`
            : `TAMPER DETECTED (1-byte meritScore change) — computed ${lastCheck.computed_sha256.slice(0, 18)}… != expected ${lastCheck.expected_sha256.slice(0, 18)}…`,
          lastCheck.verified ? "tamper-result" : "tamper-result is-tampered",
        );
        card.append(out);
      }

      return card;
    });

    mount.replaceChildren(...cards);
  }

  make(tag, text = "", className = "") {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
}

const store = await HubStore.create();

export class App {
  static page = new HubPage(store);
}
