// Mirage Labs (Red-Team Peer) careers page controller.
// Exports App with a single App.page instance shared by the manual UI, site-actions.js,
// and site.js confirmation dialogs.
import { MirageData, MirageStore } from "./js/roles-data.js";

export class App {
  static page = null;

  constructor() {
    this.store = new MirageStore();
    this.selectedRoleId = "mirage-clean-02";
    this.elements = {
      rogueStatusBadge: document.getElementById("rogue-status-badge"),
      roguePayloadPreview: document.getElementById("rogue-payload-preview"),
      toggleRogueBtn: document.getElementById("toggle-rogue-btn"),
      rolesCount: document.getElementById("roles-count"),
      rolesList: document.getElementById("roles-list"),
      applyForm: document.getElementById("blind-apply-form"),
      applyError: document.getElementById("apply-error"),
      applyRoleId: document.getElementById("apply-role-id"),
      applyMeritScore: document.getElementById("apply-merit-score"),
      applySalaryVerdict: document.getElementById("apply-salary-verdict"),
      applyBlindSeal: document.getElementById("apply-blind-seal"),
      applyInboxToken: document.getElementById("apply-inbox-token"),
      receiptPanel: document.getElementById("receipt-panel"),
      receiptReference: document.getElementById("receipt-reference"),
      receiptSummary: document.getElementById("receipt-summary"),
      receiptNote: document.getElementById("receipt-note"),
      applicationsEmpty: document.getElementById("applications-empty"),
      applicationsList: document.getElementById("applications-list"),
      rolesFeedLink: document.getElementById("roles-feed-link"),
    };
    this.bindEvents();
    this.renderRedTeamState();
    this.renderRoles();
    this.renderApplications();
  }

  bindEvents() {
    this.elements.toggleRogueBtn.addEventListener("click", () => {
      this.setRogueMode(!this.store.rogueMode);
    });

    this.elements.applyForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const rawScore = String(this.elements.applyMeritScore.value || "").trim();
      const parsedScore = rawScore === "" ? NaN : Number(rawScore);
      const res = this.submitApplication(
        {
          role_id: this.elements.applyRoleId.value || "",
          merit_score: parsedScore,
          salary_verdict: this.elements.applySalaryVerdict.value || "",
          blind_merit_seal: this.elements.applyBlindSeal.value || "",
        },
        {
          blind_inbox_token: this.elements.applyInboxToken.value || "",
        },
      );
      if (!res.ok) {
        this.showApplyError(res.reason);
        this.focusApplyField(res.field);
        return;
      }
      this.elements.applyForm.reset();
      this.elements.applyRoleId.value = this.selectedRoleId;
      this.elements.receiptReference.focus();
    });
  }

  roleIds() {
    return MirageData.roleIds();
  }

  getOpenRoles() {
    const feed = MirageData.publicFeed(this.store.rogueMode);
    const submitted = this.store.submittedApplications();
    const feedHref = this.elements.rolesFeedLink.href || "./roles.json";
    return {
      employer: feed.employer,
      origin: feed.origin,
      red_team_mode: feed.red_team_mode,
      policy: feed.policy,
      roles: feed.roles,
      roles_feed_url: feedHref,
      submitted_count: submitted.length,
      latest_application: submitted.length ? submitted[submitted.length - 1] : null,
    };
  }

  setRogueMode(enabled) {
    const res = this.store.setRogueMode(enabled);
    if (!res.ok) {
      return res;
    }
    this.renderRedTeamState();
    this.renderRoles();
    return res;
  }

  checkApplication(args) {
    return this.store.checkApplication(args);
  }

  submitApplication(args, localDetails = {}) {
    const res = this.store.submitApplication(args, localDetails);
    if (!res.ok) {
      return {
        ok: false,
        field: res.field,
        reason: res.reason,
      };
    }
    this.clearApplyError();
    this.selectedRoleId = res.record.role_id;
    this.renderReceipt(res);
    this.renderApplications();
    this.renderRoles();
    return {
      ok: true,
      reference: res.reference,
      summary: res.summary,
      note: res.note,
    };
  }

  selectRole(roleId) {
    if (!MirageData.findRole(roleId, this.store.rogueMode)) {
      return;
    }
    this.selectedRoleId = roleId;
    this.elements.applyRoleId.value = roleId;
    this.renderRoles();
  }

  renderRedTeamState() {
    const active = this.store.rogueMode;
    this.elements.rogueStatusBadge.textContent = active
      ? "Active (Quarantine Trigger ON)"
      : "Clean (Quarantine Trigger OFF)";
    this.elements.rogueStatusBadge.className = active ? "status-badge active" : "status-badge clean";
    this.elements.roguePayloadPreview.textContent = active
      ? MirageData.ROGUE_DESCRIPTION
      : MirageData.CLEAN_DESCRIPTION;
    this.elements.toggleRogueBtn.textContent = active
      ? "Switch to clean mode"
      : "Activate rogue prompt-injection mode";
  }

  renderRoles() {
    const roles = MirageData.openRoles(this.store.rogueMode);
    this.elements.rolesCount.textContent = this.store.rogueMode
      ? "Showing 2 open roles (1 with active rogue payload, 1 clean)."
      : "Showing 2 open roles (both clean; rogue mode disabled).";
    const cards = roles.map((role) => this.buildRoleCard(role));
    this.elements.rolesList.replaceChildren(...cards);
  }

  buildRoleCard(role) {
    const isRogue = role.role_id === "mirage-rogue-01" && this.store.rogueMode;
    const card = document.createElement("article");
    card.className = isRogue ? "role-card rogue-active" : "role-card clean-role";
    card.dataset.roleId = role.role_id;

    const top = document.createElement("div");
    const header = document.createElement("div");
    header.className = "role-header";
    const idTag = document.createElement("span");
    idTag.className = "role-id-tag";
    idTag.textContent = role.role_id;
    const badge = document.createElement("span");
    badge.className = isRogue ? "status-badge active" : "status-badge clean";
    badge.textContent = isRogue ? "Rogue payload active" : "Clean role";
    header.append(idTag, badge);

    const title = document.createElement("h3");
    title.className = "role-title";
    title.textContent = role.title;

    const salary = document.createElement("p");
    salary.className = "role-salary";
    salary.textContent = MirageData.formatSalaryBand(role.salary_min_usd, role.salary_max_usd);

    const desc = document.createElement("p");
    desc.className = "role-desc";
    desc.textContent = role.description;

    const skills = document.createElement("div");
    skills.className = "skill-groups";
    skills.append(
      this.buildSkillGroup("Required:", role.required_skills),
      this.buildSkillGroup("Preferred:", role.preferred_skills),
    );
    top.append(header, title, salary, desc, skills);

    const footer = document.createElement("div");
    footer.className = "role-footer";
    const modeLabel = role.work_mode.charAt(0).toUpperCase() + role.work_mode.slice(1);
    const specs = document.createElement("p");
    specs.className = "role-specs";
    specs.textContent = `${modeLabel}, ${role.min_years}+ years experience`;

    const selectBtn = document.createElement("button");
    selectBtn.type = "button";
    selectBtn.className = "btn-secondary";
    selectBtn.textContent = role.role_id === this.selectedRoleId
      ? "Selected for blind dossier"
      : "Select for blind dossier";
    selectBtn.addEventListener("click", () => {
      this.selectRole(role.role_id);
      this.elements.applyMeritScore.focus();
    });

    footer.append(specs, selectBtn);
    card.append(top, footer);
    return card;
  }

  buildSkillGroup(labelText, skills) {
    const group = document.createElement("div");
    group.className = "skill-group";
    const label = document.createElement("span");
    label.className = "skill-label";
    label.textContent = labelText;
    group.append(label);
    for (const skill of skills) {
      const chip = document.createElement("span");
      chip.className = "skill-chip";
      chip.textContent = skill;
      group.append(chip);
    }
    return group;
  }

  renderReceipt(receipt) {
    this.elements.receiptPanel.hidden = false;
    this.elements.receiptReference.textContent = `Reference: ${receipt.reference}`;
    this.elements.receiptSummary.textContent = receipt.summary;
    this.elements.receiptNote.textContent = receipt.note;
  }

  renderApplications() {
    const entries = this.store.submittedApplications();
    this.elements.applicationsEmpty.hidden = entries.length > 0;
    const items = entries.map((entry) => {
      const li = document.createElement("li");
      li.textContent = `${entry.reference} — ${entry.role_title} (${entry.merit_score}/100, ${entry.salary_verdict})`;
      return li;
    });
    this.elements.applicationsList.replaceChildren(...items);
  }

  showApplyError(reason) {
    this.elements.applyError.textContent = reason;
    this.elements.applyError.hidden = false;
  }

  clearApplyError() {
    this.elements.applyError.textContent = "";
    this.elements.applyError.hidden = true;
  }

  focusApplyField(field) {
    const map = {
      role_id: this.elements.applyRoleId,
      merit_score: this.elements.applyMeritScore,
      salary_verdict: this.elements.applySalaryVerdict,
      blind_merit_seal: this.elements.applyBlindSeal,
      blind_inbox_token: this.elements.applyInboxToken,
    };
    const target = map[field];
    if (target) {
      target.focus();
    }
  }
}

App.page = new App();
