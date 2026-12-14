// Deterministic browser-local state store backed by the compiled Rust/WASM engine
// (`wasm/blindmesh_core.wasm`) with a strict zero-leak sly_data boundary.
// Safe to run in both modern browsers and Node.js integration tests.

import { HubData } from "./hub-data.js";
import { BlindMeshWasm } from "../wasm/blindmesh-wasm.js";

/**
 * Holds candidate vault state, morphing canvas state, shortlist, and sealed blind dossiers.
 * Every page button AND every website_* agent action executes through these exact methods.
 */
export class HubStore {
  constructor(wasmEngine) {
    this.wasm = wasmEngine;
    this.version = 0;
    this.roles = structuredClone(HubData.PUBLISHED_ROLES);
    this.roleSource = "published-snapshot";
    this.candidate = structuredClone(HubData.CANDIDATE_PRESETS.systems);
    this.activePreset = "systems";
    this.morphView = "radar";
    this.morphReason = "Initial overview ranked by Rust/WASM merit score and private salary compatibility.";
    this.morphHistory = [];
    this.focusRoleId = this.roles[0]?.role_id || null;
    this.shortlist = [];
    this.sealedDossiers = [];
    this.lastMatches = [];
    this.lastScrubReport = null;
    this.lastWasmMs = 0;
    this.recomputeMatches();
  }

  /**
   * Loads the compiled Rust/WASM binary and constructs a ready HubStore.
   */
  static async create(wasmUrl = new URL("../wasm/blindmesh_core.wasm", import.meta.url)) {
    const wasm = await BlindMeshWasm.load(wasmUrl);
    return new HubStore(wasm);
  }

  /**
   * Re-runs deterministic Rust/WASM evaluation over the private browser-local vault.
   */
  recomputeMatches() {
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    const batch = this.wasm.evaluateBatch(this.candidate, this.roles);
    const scrub = this.wasm.scrubText(this.candidate.evidence_summary, this.candidate.secrets);
    const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
    this.lastWasmMs = Math.max(0.1, Number((t1 - t0).toFixed(2)));
    this.lastMatches = batch.ok ? batch.results : [];
    this.lastScrubReport = scrub;
    return this.lastMatches;
  }

  /**
   * Returns a strictly PII-free snapshot of hub state safe for agent read tools.
   * NEVER exposes candidate secrets (name, email, phone, university, city, min_salary_usd).
   */
  getAgentSafeState() {
    return {
      protocol: HubData.PROTOCOL_INFO,
      stateVersion: this.version,
      roleSource: this.roleSource,
      wasmEngineReady: Boolean(this.wasm),
      lastWasmEvalMs: this.lastWasmMs,
      activeMorphView: this.morphView,
      morphReason: this.morphReason,
      canUndoMorph: this.morphHistory.length > 0,
      focusRoleId: this.focusRoleId,
      candidatePublicSummary: {
        vaultLockedInBrowser: true,
        skills: [...this.candidate.skills],
        yearsExperience: this.candidate.years_experience,
        workModePreference: this.candidate.work_mode_preference,
        sanitizedEvidencePreview: this.lastScrubReport?.sanitized_text || "",
        redactionsApplied: this.lastScrubReport?.total_redactions || 0,
        redactionCategories: [...(this.lastScrubReport?.categories || [])],
      },
      peers: structuredClone(HubData.PEER_EMPLOYERS),
      roles: this.roles.map((r) => ({
        role_id: r.role_id,
        employer_id: r.employer_id,
        employer_name: r.employer_name,
        employer_origin: r.employer_origin,
        title: r.title,
        salary_range_display: `$${r.salary_min_usd.toLocaleString("en-US")}–$${r.salary_max_usd.toLocaleString("en-US")}`,
        min_years: r.min_years,
        work_mode: r.work_mode,
        required_skills: [...r.required_skills],
        preferred_skills: [...r.preferred_skills],
        careers_url: r.careers_url,
      })),
      shortlist: [...this.shortlist],
      sealedDossiers: this.sealedDossiers.map((d) => ({
        dossierId: d.dossierId,
        roleId: d.roleId,
        employerName: d.employerName,
        title: d.title,
        meritScore: d.meritScore,
        salaryVerdict: d.salaryVerdict,
        redactionsApplied: d.redactionsApplied,
        sealedAt: d.sealedAt,
        sha256Seal: d.sha256Seal,
      })),
    };
  }

  /**
   * Read-only filtered evaluation via Rust/WASM. Changes NO page state.
   */
  evaluateRolesReadOnly(filters = {}) {
    const workMode = typeof filters.workMode === "string" ? filters.workMode.trim().toLowerCase() : "";
    const minMeritScore =
      typeof filters.minMeritScore === "number" ? filters.minMeritScore : 0;
    const employerId =
      typeof filters.employerId === "string" ? filters.employerId.trim().toLowerCase() : "";

    const batch = this.wasm.evaluateBatch(this.candidate, this.roles);
    if (!batch.ok) {
      return { ok: false, reason: batch.error || "WASM evaluation failed." };
    }
    const roleMap = new Map(this.roles.map((r) => [r.role_id, r]));
    const filtered = batch.results.filter((m) => {
      const role = roleMap.get(m.role_id);
      if (!role) return false;
      if (workMode && workMode !== "any" && role.work_mode.toLowerCase() !== workMode) {
        return false;
      }
      if (employerId && role.employer_id.toLowerCase() !== employerId) {
        return false;
      }
      return m.merit_score >= minMeritScore;
    });

    return {
      ok: true,
      wasmEngine: "blindmesh_core.wasm (Rust)",
      totalEvaluated: batch.results.length,
      matchingCount: filtered.length,
      results: filtered,
      privacyNote:
        "Computed locally inside browser WASM memory. Candidate name, institution, city, and minimum salary floor were withheld.",
    };
  }

  /**
   * Loads one of the local candidate presets and re-runs WASM matching.
   */
  applyPreset(presetKey) {
    const preset = HubData.CANDIDATE_PRESETS[presetKey];
    if (!preset) {
      return { ok: false, reason: `Unknown candidate preset: ${presetKey}`, field: "preset" };
    }
    this.activePreset = presetKey;
    this.candidate = structuredClone(preset);
    this.version += 1;
    this.recomputeMatches();
    return { ok: true, preset: presetKey, stateVersion: this.version };
  }

  /**
   * Updates browser-local candidate vault fields (never sent to remote sites).
   */
  updateCandidateVault(patch) {
    if (patch.secrets) {
      this.candidate.secrets = {
        ...this.candidate.secrets,
        ...patch.secrets,
      };
    }
    if (typeof patch.min_salary_usd === "number" && Number.isFinite(patch.min_salary_usd)) {
      this.candidate.min_salary_usd = Math.max(0, Math.min(1000000, Math.round(patch.min_salary_usd)));
    }
    if (typeof patch.years_experience === "number" && Number.isFinite(patch.years_experience)) {
      this.candidate.years_experience = Math.max(0, Math.min(50, Math.round(patch.years_experience)));
    }
    if (typeof patch.work_mode_preference === "string") {
      this.candidate.work_mode_preference = patch.work_mode_preference.trim().toLowerCase() || "remote";
    }
    if (Array.isArray(patch.skills)) {
      this.candidate.skills = patch.skills
        .map((s) => String(s).trim())
        .filter(Boolean);
    }
    if (typeof patch.evidence_summary === "string") {
      this.candidate.evidence_summary = patch.evidence_summary;
    }
    this.version += 1;
    this.recomputeMatches();
    return { ok: true, stateVersion: this.version, wasmMs: this.lastWasmMs };
  }

  /**
   * Spec §7 Adaptive UI Morphing: reshapes the workspace layout and records undo history.
   */
  switchMorphView(view, reason = "", focusRoleId = null) {
    if (!HubData.MORPH_VIEWS.includes(view)) {
      return {
        ok: false,
        reason: `Unsupported workspace view "${view}". Choose one of: ${HubData.MORPH_VIEWS.join(", ")}.`,
        field: "view",
      };
    }
    if (focusRoleId) {
      const exists = this.roles.some((r) => r.role_id === focusRoleId);
      if (!exists) {
        return {
          ok: false,
          reason: `Unknown roleId "${focusRoleId}". Read valid role IDs from website_get_hub_state first.`,
          field: "focusRoleId",
        };
      }
    }

    this.morphHistory.push({
      view: this.morphView,
      reason: this.morphReason,
      focusRoleId: this.focusRoleId,
    });
    if (this.morphHistory.length > 20) {
      this.morphHistory.shift();
    }

    this.morphView = view;
    this.morphReason =
      reason.trim() ||
      `Workspace reshaped to "${view}" view to match current candidate focus.`;
    if (focusRoleId) {
      this.focusRoleId = focusRoleId;
    }
    this.version += 1;
    return {
      ok: true,
      activeMorphView: this.morphView,
      morphReason: this.morphReason,
      focusRoleId: this.focusRoleId,
      canUndoMorph: this.morphHistory.length > 0,
      stateVersion: this.version,
    };
  }

  /**
   * Reverts the last Adaptive Morph layout change in one click.
   */
  undoMorphView() {
    const prev = this.morphHistory.pop();
    if (!prev) {
      return { ok: false, reason: "No earlier workspace layout to restore." };
    }
    this.morphView = prev.view;
    this.morphReason = prev.reason;
    this.focusRoleId = prev.focusRoleId;
    this.version += 1;
    return {
      ok: true,
      activeMorphView: this.morphView,
      morphReason: this.morphReason,
      focusRoleId: this.focusRoleId,
      canUndoMorph: this.morphHistory.length > 0,
      stateVersion: this.version,
    };
  }

  /**
   * Reversible write: adds or removes a valid role on the visible shortlist.
   */
  toggleShortlistRole(roleId, action = "toggle") {
    const role = this.roles.find((r) => r.role_id === roleId);
    if (!role) {
      return {
        ok: false,
        reason: `Role "${roleId}" does not exist. Read role IDs from website_get_hub_state first.`,
        field: "roleId",
      };
    }
    const idx = this.shortlist.indexOf(roleId);
    let added = false;
    if (action === "add") {
      if (idx === -1) {
        this.shortlist.push(roleId);
      }
      added = true;
    } else if (action === "remove") {
      if (idx !== -1) {
        this.shortlist.splice(idx, 1);
      }
      added = false;
    } else if (idx === -1) {
      this.shortlist.push(roleId);
      added = true;
    } else {
      this.shortlist.splice(idx, 1);
      added = false;
    }

    this.version += 1;
    return {
      ok: true,
      roleId,
      title: role.title,
      shortlisted: added,
      shortlist: [...this.shortlist],
      stateVersion: this.version,
    };
  }

  /**
   * Read-only preflight check shared by both the confirmation dialog and sealBlindDossier().
   * Enforces optimistic expectedVersion locking, rogue prompt-injection quarantine, and zero-PII proof.
   */
  checkSealDossier(args) {
    if (!args || typeof args !== "object") {
      return { ok: false, reason: "Missing blind dossier request arguments.", field: "roleId" };
    }
    const roleId = typeof args.roleId === "string" ? args.roleId.trim() : "";
    const role = this.roles.find((r) => r.role_id === roleId);
    if (!role) {
      return {
        ok: false,
        reason: `Role "${roleId}" was not found. Call website_get_hub_state to read valid role IDs.`,
        field: "roleId",
      };
    }
    if (!Number.isInteger(args.expectedVersion) || args.expectedVersion !== this.version) {
      return {
        ok: false,
        reason: `Page state changed (expectedVersion ${args.expectedVersion}, current version ${this.version}). Call website_get_hub_state again in this turn before sealing.`,
        field: "expectedVersion",
      };
    }

    const match = this.lastMatches.find((m) => m.role_id === roleId);
    if (!match) {
      return { ok: false, reason: "No Rust/WASM evaluation exists for this role.", field: "roleId" };
    }

    // Fail-closed quarantine: block sealing to employers containing active prompt-injection payloads!
    if (match.employer_security_alerts.length > 0) {
      return {
        ok: false,
        reason: `Blocked by BlindMesh Rust/WASM Quarantine: ${role.employer_name} triggered ${match.employer_security_alerts.length} security alert(s) (${match.employer_security_alerts.join("; ")}). Blind dossier sealing is refused.`,
        field: "roleId",
      };
    }

    const note = typeof args.candidateNote === "string" ? args.candidateNote.trim() : "";
    const scrubbedNote = note
      ? this.wasm.scrubText(note, this.candidate.secrets)
      : { sanitized_text: "", total_redactions: 0, categories: [] };

    if (scrubbedNote.injection_alerts && scrubbedNote.injection_alerts.length > 0) {
      return {
        ok: false,
        reason: `Candidate note triggered a security rule (${scrubbedNote.injection_alerts.join("; ")}). Remove suspicious directives and retry.`,
        field: "candidateNote",
      };
    }

    const alreadySealed = this.sealedDossiers.some((d) => d.roleId === roleId);
    if (alreadySealed) {
      return {
        ok: false,
        reason: `A sealed blind merit dossier already exists for ${role.title} at ${role.employer_name}.`,
        field: "roleId",
      };
    }

    return {
      ok: true,
      role,
      match,
      sanitizedNote: scrubbedNote.sanitized_text,
      noteRedactions: scrubbedNote.total_redactions,
      totalRedactions: match.redactions_applied + scrubbedNote.total_redactions,
    };
  }

  /**
   * Irreversible operation: seals a cryptographic SHA-256 PII-free Blind Merit Dossier.
   */
  sealBlindDossier(args) {
    const check = this.checkSealDossier(args);
    if (!check.ok) {
      return check;
    }

    const dossierId = `BM-${String(this.sealedDossiers.length + 1).padStart(3, "0")}-${check.role.role_id.toUpperCase()}`;
    const sealedAt = new Date().toISOString();

    const canonicalObject = {
      protocol: "blindmesh-dossier/v1",
      dossierId,
      roleId: check.role.role_id,
      employerName: check.role.employer_name,
      employerOrigin: check.role.employer_origin,
      title: check.role.title,
      meritScore: check.match.merit_score,
      requiredCoveragePct: check.match.required_coverage_pct,
      salaryVerdict: check.match.salary_verdict,
      matchedSkills: check.match.matched_skills,
      sanitizedEvidence: check.match.sanitized_evidence,
      sanitizedNote: check.sanitizedNote,
      redactionsApplied: check.totalRedactions,
      sealedAt,
    };

    const canonicalPayload = JSON.stringify(canonicalObject);
    const sha256Seal = this.wasm.sha256(canonicalPayload);

    const record = {
      ...canonicalObject,
      canonicalPayload,
      sha256Seal,
      tamperVerified: true,
    };

    this.sealedDossiers.unshift(record);
    if (!this.shortlist.includes(check.role.role_id)) {
      this.shortlist.push(check.role.role_id);
    }
    this.focusRoleId = check.role.role_id;
    this.version += 1;

    return {
      ok: true,
      dossierId,
      roleId: record.roleId,
      employerName: record.employerName,
      title: record.title,
      meritScore: record.meritScore,
      salaryVerdict: record.salaryVerdict,
      redactionsApplied: record.redactionsApplied,
      sha256Seal,
      sealedAt,
      stateVersion: this.version,
      // Returned in sly_data so the official runtime keeps receipt seal private to the visitor too
      sly_data: {
        blind_receipt_seal: `${dossierId}:${sha256Seal.slice(0, 16)}`,
      },
    };
  }

  /**
   * Runs live 1-byte tamper verification through Rust/WASM.
   */
  verifyDossierTamper(dossierId, simulateOneByteTamper = false) {
    const record = this.sealedDossiers.find((d) => d.dossierId === dossierId);
    if (!record) {
      return { ok: false, reason: `Dossier "${dossierId}" not found.` };
    }
    const tamperedScore = record.meritScore >= 100 ? 99 : record.meritScore + 1;
    const payload = simulateOneByteTamper
      ? record.canonicalPayload.replace(
          `"meritScore":${record.meritScore}`,
          `"meritScore":${tamperedScore}`,
        )
      : record.canonicalPayload;

    const verification = this.wasm.verifyReceipt(payload, record.sha256Seal);
    return {
      ok: true,
      dossierId,
      simulatedTamper: simulateOneByteTamper,
      ...verification,
    };
  }

  /**
   * Attempts a live CORS refresh of roles.json from reachable peer employer origins.
   * Falls back cleanly to published snapshots if peers are offline.
   */
  async syncLivePeers() {
    if (typeof fetch !== "function") {
      return { ok: false, synced: 0, peers: [] };
    }
    const fetchedRoles = [];
    const peerStatuses = [];

    for (const peer of HubData.PEER_EMPLOYERS) {
      try {
        const res = await fetch(`${peer.origin}/roles.json`, { mode: "cors" });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        const roles = Array.isArray(data.roles) ? data.roles : [];
        for (const r of roles) {
          fetchedRoles.push({ ...r, employer_id: peer.id });
        }
        peerStatuses.push({ id: peer.id, name: peer.name, origin: peer.origin, live: true, count: roles.length });
      } catch {
        const fallback = HubData.PUBLISHED_ROLES.filter((r) => r.employer_id === peer.id);
        fetchedRoles.push(...fallback);
        peerStatuses.push({ id: peer.id, name: peer.name, origin: peer.origin, live: false, count: fallback.length });
      }
    }

    const liveCount = peerStatuses.filter((p) => p.live).length;
    this.roles = fetchedRoles;
    this.roleSource = liveCount > 0 ? `live-cors (${liveCount}/3 origins)` : "published-snapshot";
    this.recomputeMatches();
    return { ok: true, liveCount, roleSource: this.roleSource, peers: peerStatuses };
  }
}
