// Single source of truth for Helio Climate Tech open roles and blind-application rules.
// Imported by both script.js (page UI) and bridge/ modules (cross-origin action bridge).
// Must never touch document or window on load, because the bridge frame has no page.

export class HelioData {
  static EMPLOYER_NAME = "Helio Climate Tech";

  static EMPLOYER_ORIGIN = "https://blindmesh-helio.kaosbey21.workers.dev";

  static CAREERS_URL = "https://blindmesh-helio.kaosbey21.workers.dev/";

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
    salary_transparency: "Every Helio Climate Tech engineering role publishes its full USD base band upfront so candidates check overlap privately on their own device.",
    summary: "Helio Climate Tech reviews candidates solely on verified engineering merit, private salary-band compatibility verdicts, and SHA-256 blind merit seals. Personal identifiers and private salary floors are strictly rejected.",
  };

  // 3 distinct Go/Climate roles spanning StrongOverlap, NegotiableBorder, and BelowCandidateFloor
  // against BlindMesh Candidate Hub's $112,000 default systems preset.
  static ROLES = [
    {
      role_id: "helio-go-01",
      employer_name: HelioData.EMPLOYER_NAME,
      employer_origin: HelioData.EMPLOYER_ORIGIN,
      title: "Backend Distributed Systems Engineer (Go)",
      salary_min_usd: 105000,
      salary_max_usd: 138000,
      min_years: 3,
      work_mode: "remote",
      required_skills: ["Go", "Distributed Systems"],
      preferred_skills: ["Rust", "PostgreSQL", "TypeScript"],
      description: "Stream real-time renewable grid telemetry and build fault-tolerant dispatch pipelines in Go.",
      careers_url: HelioData.CAREERS_URL,
    },
    {
      role_id: "helio-data-02",
      employer_name: HelioData.EMPLOYER_NAME,
      employer_origin: HelioData.EMPLOYER_ORIGIN,
      title: "Climate Telemetry & Carbon Pipeline Engineer",
      salary_min_usd: 94000,
      salary_max_usd: 110000,
      min_years: 3,
      work_mode: "hybrid",
      required_skills: ["Go", "PostgreSQL"],
      preferred_skills: ["Distributed Systems", "TypeScript", "TimescaleDB"],
      description: "Architect verifiable regional grid carbon-intensity indices and deterministic ingestion pipelines for utility partners.",
      careers_url: HelioData.CAREERS_URL,
    },
    {
      role_id: "helio-fe-02",
      employer_name: HelioData.EMPLOYER_NAME,
      employer_origin: HelioData.EMPLOYER_ORIGIN,
      title: "Product Engineer (TypeScript & Data Viz)",
      salary_min_usd: 82000,
      salary_max_usd: 96000,
      min_years: 2,
      work_mode: "remote",
      required_skills: ["TypeScript", "HTML/CSS"],
      preferred_skills: ["Go", "WebAssembly"],
      description: "Craft fast, accessible grid visualization tools that run directly in standard web browsers.",
      careers_url: HelioData.CAREERS_URL,
    },
  ];

  static openRoles() {
    return HelioData.ROLES.map((role) => ({
      ...role,
      required_skills: [...role.required_skills],
      preferred_skills: [...role.preferred_skills],
    }));
  }

  static roleIds() {
    return HelioData.ROLES.map((role) => role.role_id);
  }

  static findRole(roleId) {
    const clean = typeof roleId === "string" ? roleId.trim() : "";
    const match = HelioData.ROLES.find((role) => role.role_id === clean);
    if (!match) {
      return null;
    }
    return {
      ...match,
      required_skills: [...match.required_skills],
      preferred_skills: [...match.preferred_skills],
    };
  }

  static formatSalaryBand(minUsd, maxUsd) {
    const fmt = (n) => `$${Number(n).toLocaleString("en-US")}`;
    return `${fmt(minUsd)} - ${fmt(maxUsd)} USD`;
  }

  static formatVerdict(verdict) {
    const labels = {
      STRONG_OVERLAP: "Strong band overlap",
      NEGOTIABLE_BORDER: "Negotiable band border",
      BELOW_CANDIDATE_FLOOR: "Below candidate floor",
      UNPUBLISHED_BAND: "Unpublished band",
    };
    return labels[verdict] || String(verdict || "");
  }

  static publicFeed() {
    return {
      employer: HelioData.EMPLOYER_NAME,
      origin: HelioData.EMPLOYER_ORIGIN,
      policy: {
        ...HelioData.POLICY,
        pii_rejected: [...HelioData.POLICY.pii_rejected],
      },
      roles: HelioData.openRoles(),
    };
  }
}

/**
 * Pure stateful store for filtering Helio Climate Tech roles and recording PII-free
 * blind applications. Shared by the careers page and cross-origin write window.
 */
export class HelioStore {
  constructor() {
    this.filter = {
      work_mode: "all",
      skill: "",
    };
    this.applications = [];
    this.sequence = 0;
  }

  static roleIds() {
    return HelioData.roleIds();
  }

  checkFilter(criteria = {}) {
    const rawMode = criteria.work_mode === undefined || criteria.work_mode === null
      ? "all"
      : String(criteria.work_mode).trim().toLowerCase();
    if (!HelioData.WORK_MODES.includes(rawMode)) {
      return {
        ok: false,
        field: "work_mode",
        reason: `Work mode must be one of: ${HelioData.WORK_MODES.join(", ")}.`,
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

  filteredRoles() {
    const skillNeedle = this.filter.skill.toLowerCase();
    return HelioData.openRoles().filter((role) => {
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

  checkApplication(args) {
    if (!args || typeof args !== "object") {
      return {
        ok: false,
        field: "role_id",
        reason: "Application details are required.",
        errors: { role_id: "Application details are required." },
      };
    }
    for (const forbidden of HelioData.FORBIDDEN_PII_FIELDS) {
      if (Object.hasOwn(args, forbidden) && args[forbidden] !== undefined && args[forbidden] !== "") {
        const reason = `Helio Climate Tech does not accept personal identifier field "${forbidden}". Submit only merit score, salary verdict, and SHA-256 blind merit seal.`;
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
    const role = HelioData.findRole(roleId);
    if (!role) {
      errors.role_id = `Unknown role "${roleId}". Choose one of: ${HelioData.roleIds().join(", ")}.`;
    }

    const score = Number(args.merit_score);
    if (!Number.isInteger(score) || score < 0 || score > 100) {
      errors.merit_score = "Merit score must be a whole number from 0 to 100.";
    }

    const verdict = typeof args.salary_verdict === "string" ? args.salary_verdict.trim().toUpperCase() : "";
    if (!HelioData.SALARY_VERDICTS.includes(verdict)) {
      errors.salary_verdict = `Salary verdict must be one of: ${HelioData.SALARY_VERDICTS.join(", ")}.`;
    }

    const seal = typeof args.blind_merit_seal === "string" ? args.blind_merit_seal.trim().toLowerCase() : "";
    if (!HelioData.SEAL_PATTERN.test(seal)) {
      errors.blind_merit_seal = "Blind merit seal must be a 64-character hexadecimal SHA-256 hash.";
    }

    if (role && HelioData.SEAL_PATTERN.test(seal)) {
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

  summaryLines(request) {
    const checked = this.checkApplication(request);
    if (!checked.ok) {
      return [checked.reason];
    }
    const { role, normalized } = checked;
    const sealShort = `${normalized.blind_merit_seal.slice(0, 12)}...${normalized.blind_merit_seal.slice(-8)}`;
    return [
      `Role: ${role.title} (${role.role_id})`,
      `Published band: ${HelioData.formatSalaryBand(role.salary_min_usd, role.salary_max_usd)} (${role.work_mode})`,
      `Merit score: ${normalized.merit_score} / 100`,
      `Salary verdict: ${HelioData.formatVerdict(normalized.salary_verdict)} (${normalized.salary_verdict})`,
      `Blind merit seal: ${sealShort}`,
      "Privacy guarantee: No candidate name, email, phone, university, city, or private salary floor is sent or stored.",
    ];
  }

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
    const shortRole = role.role_id.replace(/^helio-/i, "").replace(/[^a-z0-9]/gi, "").toUpperCase();
    const sealTag = normalized.blind_merit_seal.slice(0, 6).toUpperCase();
    const seqTag = String(this.sequence).padStart(3, "0");
    const reference = `HEL-${shortRole}-${sealTag}-${seqTag}`;
    const blindInboxToken = typeof localDetails.blind_inbox_token === "string"
      ? localDetails.blind_inbox_token.trim()
      : "";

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
      note: "Recorded in Helio Climate Tech's blind intake queue with zero personal identifiers.",
      record: { ...record },
    };
  }

  submittedApplications() {
    return this.applications.map((entry) => ({ ...entry }));
  }
}
