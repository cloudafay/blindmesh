// Single source of truth for Aurora Systems open roles and blind-application business rules.
// Imported by both script.js (page UI) and bridge/ modules (cross-origin action bridge).
// Must never touch document or window on load, because the bridge frame has no page.

export class AuroraData {
  static EMPLOYER_NAME = "Aurora Systems";

  static EMPLOYER_ORIGIN = "https://blindmesh-aurora.kaosbey21.workers.dev";

  static CAREERS_URL = "https://blindmesh-aurora.kaosbey21.workers.dev/";

  static WORK_MODES = ["all", "remote", "hybrid"];

  static SALARY_VERDICTS = [
    "STRONG_OVERLAP",
    "NEGOTIABLE_BORDER",
    "BELOW_CANDIDATE_FLOOR",
    "UNPUBLISHED_BAND",
  ];

  static FORBIDDEN_PII_FIELDS = [
    "name",
    "full_name",
    "email",
    "phone",
    "university",
    "city",
    "min_salary_usd",
    "github_handle",
  ];

  static SEAL_PATTERN = /^[0-9a-f]{64}$/i;

  static POLICY = {
    blind_hiring: true,
    pii_rejected: ["name", "email", "phone", "university", "city", "min_salary_usd"],
    requires_sha256_merit_seal: true,
    salary_transparency: "Published USD base salary bands on every role.",
    summary: "Aurora Systems evaluates applications strictly on verified engineering merit, published salary-band compatibility, and SHA-256 blind merit seals. Personal identifiers and private salary floors are never requested or accepted.",
  };

  static ROLES = [
    {
      role_id: "aurora-rust-01",
      employer_name: AuroraData.EMPLOYER_NAME,
      employer_origin: AuroraData.EMPLOYER_ORIGIN,
      title: "Systems Engineer (Rust / WASM)",
      salary_min_usd: 115000,
      salary_max_usd: 150000,
      min_years: 3,
      work_mode: "remote",
      required_skills: ["Rust", "WebAssembly"],
      preferred_skills: ["Go", "Distributed Systems"],
      description: "Build open-web WebAssembly security sandboxes, deterministic verifiers, and zero-copy browser execution pipelines.",
      careers_url: AuroraData.CAREERS_URL,
    },
    {
      role_id: "aurora-runtime-02",
      employer_name: AuroraData.EMPLOYER_NAME,
      employer_origin: AuroraData.EMPLOYER_ORIGIN,
      title: "Staff WebAssembly Runtime Architect",
      salary_min_usd: 155000,
      salary_max_usd: 195000,
      min_years: 6,
      work_mode: "remote",
      required_skills: ["Rust", "WebAssembly", "Compilers"],
      preferred_skills: ["LLVM", "Cryptography", "Linux"],
      description: "Design multi-tenant WASM component isolation, capability-based host bindings, and predictable memory budgets for edge runtimes.",
      careers_url: AuroraData.CAREERS_URL,
    },
    {
      role_id: "aurora-sdk-03",
      employer_name: AuroraData.EMPLOYER_NAME,
      employer_origin: AuroraData.EMPLOYER_ORIGIN,
      title: "Browser Security & TypeScript SDK Engineer",
      salary_min_usd: 105000,
      salary_max_usd: 135000,
      min_years: 2,
      work_mode: "hybrid",
      required_skills: ["TypeScript", "WebAssembly"],
      preferred_skills: ["Rust", "CSP", "Browser Security"],
      description: "Build zero-dependency browser SDKs, Trusted Types wrappers, and cross-origin postMessage bridges for local-first verification apps.",
      careers_url: AuroraData.CAREERS_URL,
    },
  ];

  /**
   * Return a deep copy of all open roles matching docs/CONTRACTS.md EmployerRole schema.
   *
   * :return: Array of EmployerRole objects.
   */
  static openRoles() {
    return AuroraData.ROLES.map((role) => ({
      ...role,
      required_skills: [...role.required_skills],
      preferred_skills: [...role.preferred_skills],
    }));
  }

  /**
   * Return every valid role_id for schema enums.
   *
   * :return: Array of role_id strings.
   */
  static roleIds() {
    return AuroraData.ROLES.map((role) => role.role_id);
  }

  /**
   * Look up one role by role_id.
   *
   * :param roleId: The role identifier.
   * :return: A fresh copy of the role, or null when not found.
   */
  static findRole(roleId) {
    const clean = typeof roleId === "string" ? roleId.trim() : "";
    const match = AuroraData.ROLES.find((role) => role.role_id === clean);
    if (!match) {
      return null;
    }
    return {
      ...match,
      required_skills: [...match.required_skills],
      preferred_skills: [...match.preferred_skills],
    };
  }

  /**
   * Format a USD salary band for human display.
   *
   * :param minUsd: Lower bound in USD.
   * :param maxUsd: Upper bound in USD.
   * :return: Formatted salary range string, e.g. "$115,000 - $150,000 USD".
   */
  static formatSalaryBand(minUsd, maxUsd) {
    const fmt = (n) => `$${Number(n).toLocaleString("en-US")}`;
    return `${fmt(minUsd)} - ${fmt(maxUsd)} USD`;
  }

  /**
   * Format a salary verdict enum into readable copy.
   *
   * :param verdict: One of SALARY_VERDICTS.
   * :return: Human-readable label.
   */
  static formatVerdict(verdict) {
    const labels = {
      STRONG_OVERLAP: "Strong band overlap",
      NEGOTIABLE_BORDER: "Negotiable band border",
      BELOW_CANDIDATE_FLOOR: "Below candidate floor",
      UNPUBLISHED_BAND: "Unpublished band",
    };
    return labels[verdict] || String(verdict || "");
  }

  /**
   * Build the standard public roles payload matching docs/CONTRACTS.md.
   *
   * :return: { employer, origin, policy, roles }
   */
  static publicFeed() {
    return {
      employer: AuroraData.EMPLOYER_NAME,
      origin: AuroraData.EMPLOYER_ORIGIN,
      policy: {
        ...AuroraData.POLICY,
        pii_rejected: [...AuroraData.POLICY.pii_rejected],
      },
      roles: AuroraData.openRoles(),
    };
  }
}

/**
 * Pure stateful store for filtering roles and validating/storing blind applications.
 * Shared by the careers page and the cross-origin bridge write window.
 */
export class AuroraStore {
  constructor() {
    this.filter = {
      work_mode: "all",
      skill: "",
    };
    this.applications = [];
    this.sequence = 0;
  }

  /**
   * Return every valid role_id.
   *
   * :return: Array of role_id strings.
   */
  static roleIds() {
    return AuroraData.roleIds();
  }

  /**
   * Validate and normalize role filter criteria without changing state.
   *
   * :param criteria: { work_mode?, skill? }
   * :return: { ok: true, work_mode, skill } or { ok: false, reason, field }
   */
  checkFilter(criteria = {}) {
    const rawMode = criteria.work_mode === undefined || criteria.work_mode === null
      ? "all"
      : String(criteria.work_mode).trim().toLowerCase();
    if (!AuroraData.WORK_MODES.includes(rawMode)) {
      return {
        ok: false,
        field: "work_mode",
        reason: `Work mode must be one of: ${AuroraData.WORK_MODES.join(", ")}.`,
      };
    }
    const rawSkill = criteria.skill === undefined || criteria.skill === null
      ? ""
      : String(criteria.skill).trim();
    if (rawSkill.length > 40) {
      return {
        ok: false,
        field: "skill",
        reason: "Skill filter must be 40 characters or fewer.",
      };
    }
    return {
      ok: true,
      work_mode: rawMode,
      skill: rawSkill,
    };
  }

  /**
   * Apply a validated filter to the store and return matching roles.
   *
   * :param criteria: { work_mode?, skill? }
   * :return: { ok: true, filter, roles } or { ok: false, reason, field }
   */
  setFilter(criteria = {}) {
    const checked = this.checkFilter(criteria);
    if (!checked.ok) {
      return checked;
    }
    this.filter = {
      work_mode: checked.work_mode,
      skill: checked.skill,
    };
    return {
      ok: true,
      filter: { ...this.filter },
      roles: this.filteredRoles(),
    };
  }

  /**
   * Return open roles matching the current filter.
   *
   * :return: Array of EmployerRole objects.
   */
  filteredRoles() {
    const skillNeedle = this.filter.skill.toLowerCase();
    return AuroraData.openRoles().filter((role) => {
      if (this.filter.work_mode !== "all" && role.work_mode !== this.filter.work_mode) {
        return false;
      }
      if (!skillNeedle) {
        return true;
      }
      const allSkills = [...role.required_skills, ...role.preferred_skills];
      return allSkills.some((skill) => skill.toLowerCase().includes(skillNeedle))
        || role.title.toLowerCase().includes(skillNeedle);
    });
  }

  /**
   * Read-only validation of a blind application payload. Changes nothing.
   * Enforces BlindMesh's privacy law: rejects PII fields and verifies schema rules.
   *
   * :param args: { role_id, merit_score, salary_verdict, blind_merit_seal }
   * :return: { ok: true, normalized, role } or { ok: false, reason, field, errors }
   */
  checkApplication(args) {
    if (!args || typeof args !== "object") {
      return {
        ok: false,
        field: "role_id",
        reason: "Application details are required.",
        errors: { role_id: "Application details are required." },
      };
    }
    for (const forbidden of AuroraData.FORBIDDEN_PII_FIELDS) {
      if (Object.hasOwn(args, forbidden) && args[forbidden] !== undefined && args[forbidden] !== "") {
        const reason = `Aurora Systems does not accept personal identifier field "${forbidden}". Submit only merit score, salary verdict, and SHA-256 blind merit seal.`;
        return {
          ok: false,
          field: "request",
          reason: reason,
          errors: { request: reason },
        };
      }
    }

    const errors = {};
    const roleId = typeof args.role_id === "string" ? args.role_id.trim() : "";
    const role = AuroraData.findRole(roleId);
    if (!role) {
      errors.role_id = `Unknown role "${roleId}". Choose one of: ${AuroraData.roleIds().join(", ")}.`;
    }

    const score = Number(args.merit_score);
    if (!Number.isInteger(score) || score < 0 || score > 100) {
      errors.merit_score = "Merit score must be a whole number from 0 to 100.";
    }

    const verdict = typeof args.salary_verdict === "string" ? args.salary_verdict.trim().toUpperCase() : "";
    if (!AuroraData.SALARY_VERDICTS.includes(verdict)) {
      errors.salary_verdict = `Salary verdict must be one of: ${AuroraData.SALARY_VERDICTS.join(", ")}.`;
    }

    const seal = typeof args.blind_merit_seal === "string" ? args.blind_merit_seal.trim().toLowerCase() : "";
    if (!AuroraData.SEAL_PATTERN.test(seal)) {
      errors.blind_merit_seal = "Blind merit seal must be a 64-character hexadecimal SHA-256 hash.";
    }

    if (role && AuroraData.SEAL_PATTERN.test(seal)) {
      const duplicate = this.applications.some(
        (entry) => entry.role_id === role.role_id && entry.blind_merit_seal === seal,
      );
      if (duplicate) {
        errors.blind_merit_seal = `A blind dossier with this SHA-256 seal is already submitted for ${role.title}.`;
      }
    }

    const keys = Object.keys(errors);
    if (keys.length > 0) {
      return {
        ok: false,
        field: keys[0],
        reason: keys.map((key) => errors[key]).join(" "),
        errors: errors,
      };
    }

    return {
      ok: true,
      role: role,
      normalized: {
        role_id: role.role_id,
        merit_score: score,
        salary_verdict: verdict,
        blind_merit_seal: seal,
      },
    };
  }

  /**
   * Validate optional pseudonymous inbox alias entered locally in Aurora's own UI/window.
   * Rejects email addresses and phone numbers so personal details never enter Aurora.
   *
   * :param details: { blind_inbox_token? }
   * :return: Object of fieldName -> error message (empty when valid).
   */
  detailErrors(request, details = {}) {
    const errors = {};
    const checked = this.checkApplication(request);
    if (!checked.ok) {
      errors.request = checked.reason;
      return errors;
    }
    const rawAlias = details.blind_inbox_token === undefined || details.blind_inbox_token === null
      ? ""
      : String(details.blind_inbox_token).trim();
    if (rawAlias.length > 64) {
      errors.blind_inbox_token = "Blind inbox alias must be 64 characters or fewer.";
    } else if (rawAlias.includes("@")) {
      errors.blind_inbox_token = "Do not enter an email address. Use a pseudonymous blind inbox token or leave it blank.";
    } else if (/\+?\d[\d\s\-()]{6,}\d/.test(rawAlias)) {
      errors.blind_inbox_token = "Do not enter a phone number. Use a pseudonymous blind inbox token or leave it blank.";
    } else if (rawAlias && !/^[A-Za-z0-9._-]+$/.test(rawAlias)) {
      errors.blind_inbox_token = "Blind inbox alias may contain only letters, digits, dots, hyphens, and underscores.";
    }
    return errors;
  }

  /**
   * Return human-readable summary lines for confirmation dialogs and the bridge write window.
   *
   * :param request: { role_id, merit_score, salary_verdict, blind_merit_seal }
   * :return: Array of summary sentences.
   */
  summaryLines(request) {
    const checked = this.checkApplication(request);
    if (!checked.ok) {
      return [checked.reason];
    }
    const { role, normalized } = checked;
    const sealShort = `${normalized.blind_merit_seal.slice(0, 12)}...${normalized.blind_merit_seal.slice(-8)}`;
    return [
      `Role: ${role.title} (${role.role_id})`,
      `Published band: ${AuroraData.formatSalaryBand(role.salary_min_usd, role.salary_max_usd)} (${role.work_mode})`,
      `Merit score: ${normalized.merit_score} / 100`,
      `Salary verdict: ${AuroraData.formatVerdict(normalized.salary_verdict)} (${normalized.salary_verdict})`,
      `Blind merit seal: ${sealShort}`,
      "Privacy guarantee: No candidate name, email, phone, university, city, or private salary floor is sent or stored.",
    ];
  }

  /**
   * Check and record a blind application. Returns a PII-free receipt.
   * Optional blind_inbox_token stays inside localWindowRecord and is NEVER placed in the returned receipt.
   *
   * :param request: { role_id, merit_score, salary_verdict, blind_merit_seal }
   * :param localDetails: Optional { blind_inbox_token } kept strictly in Aurora's window/session.
   * :return: { ok: true, reference, summary, note, record } or { ok: false, reason, field, errors }
   */
  submitApplication(request, localDetails = {}) {
    const checked = this.checkApplication(request);
    if (!checked.ok) {
      return checked;
    }
    const detailErrs = this.detailErrors(request, localDetails);
    const detailKeys = Object.keys(detailErrs);
    if (detailKeys.length > 0) {
      return {
        ok: false,
        field: detailKeys[0],
        reason: detailKeys.map((key) => detailErrs[key]).join(" "),
        errors: detailErrs,
      };
    }

    const { role, normalized } = checked;
    this.sequence += 1;
    const shortRole = role.role_id.replace(/^aurora-/i, "").replace(/[^a-z0-9]/gi, "").toUpperCase();
    const sealTag = normalized.blind_merit_seal.slice(0, 6).toUpperCase();
    const seqTag = String(this.sequence).padStart(3, "0");
    const reference = `AUR-${shortRole}-${sealTag}-${seqTag}`;
    const blindInboxToken = typeof localDetails.blind_inbox_token === "string"
      ? localDetails.blind_inbox_token.trim()
      : "";

    // Public PII-free receipt record stored in the session ledger.
    const record = {
      reference: reference,
      role_id: role.role_id,
      role_title: role.title,
      merit_score: normalized.merit_score,
      salary_verdict: normalized.salary_verdict,
      blind_merit_seal: normalized.blind_merit_seal,
      has_blind_inbox_alias: Boolean(blindInboxToken),
    };
    this.applications.push(record);

    const summary = `Blind dossier submitted for ${role.title} (${role.role_id}) with merit score ${normalized.merit_score}/100 and salary verdict ${normalized.salary_verdict}.`;
    return {
      ok: true,
      reference: reference,
      summary: summary,
      note: "Recorded in Aurora Systems' blind intake queue with zero personal identifiers.",
      record: { ...record },
    };
  }

  /**
   * Return copies of all submitted blind applications in this session (always PII-free).
   *
   * :return: Array of receipt records.
   */
  submittedApplications() {
    return this.applications.map((entry) => ({ ...entry }));
  }
}
