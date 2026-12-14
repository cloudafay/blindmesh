// Helio Climate Tech careers page controller.
// Exports App with a single App.page instance shared by the manual UI, site-actions.js,
// and site.js confirmation dialogs.
import { HelioData, HelioStore } from "./js/roles-data.js";

export class App {
  static page = null;

  constructor() {
    this.store = new HelioStore();
    this.selectedRoleId = HelioData.ROLES[0].role_id;
    this.elements = {
      rolesCount: document.getElementById("roles-count"),
      rolesList: document.getElementById("roles-list"),
      filterForm: document.getElementById("filter-form"),
      filterWorkMode: document.getElementById("filter-work-mode"),
      filterSkill: document.getElementById("filter-skill"),
      filterResetBtn: document.getElementById("filter-reset-btn"),
      filterError: document.getElementById("filter-error"),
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
      policySummary: document.getElementById("policy-summary"),
      rolesFeedLink: document.getElementById("roles-feed-link"),
    };
    this.bindEvents();
    this.renderRoles();
    this.renderApplications();
  }

  bindEvents() {
    this.elements.filterForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const res = this.filterRoles({
        work_mode: this.elements.filterWorkMode.value || "all",
        skill: this.elements.filterSkill.value || "",
      });
      if (!res.ok) {
        this.showFilterError(res.reason);
        this.focusFilterField(res.field);
      }
    });

    this.elements.filterResetBtn.addEventListener("click", () => {
      this.filterRoles({ work_mode: "all", skill: "" });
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
    return HelioData.roleIds();
  }

  getOpenRoles() {
    const feed = HelioData.publicFeed();
    const submitted = this.store.submittedApplications();
    const feedHref = this.elements.rolesFeedLink.href || "./roles.json";
    return {
      employer: feed.employer,
      origin: feed.origin,
      policy: feed.policy,
      roles: feed.roles,
      roles_feed_url: feedHref,
      active_filter: { ...this.store.filter },
      visible_role_ids: this.store.filteredRoles().map((role) => role.role_id),
      submitted_count: submitted.length,
      latest_application: submitted.length ? submitted[submitted.length - 1] : null,
    };
  }

  filterRoles(criteria = {}) {
    const res = this.store.setFilter(criteria);
    if (!res.ok) {
      return res;
    }
    this.clearFilterError();
    this.elements.filterWorkMode.value = res.filter.work_mode;
    this.elements.filterSkill.value = res.filter.skill;
    this.renderRoles();
    return {
      ok: true,
      active_filter: res.filter,
      matching_count: res.roles.length,
      roles: res.roles,
    };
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
    if (!HelioData.findRole(roleId)) {
      return;
    }
    this.selectedRoleId = roleId;
    this.elements.applyRoleId.value = roleId;
    this.renderRoles();
  }

  renderRoles() {
    const total = HelioData.ROLES.length;
    const visible = this.store.filteredRoles();
    this.elements.rolesCount.textContent = `Showing ${visible.length} of ${total} open roles.`;

    const nodes = [];
    if (visible.length === 0) {
      const empty = document.createElement("p");
      empty.className = "roles-empty";
      empty.textContent = "No open roles match the current filter. Reset the filter to view all Helio Climate Tech openings.";
      nodes.push(empty);
    } else {
      for (const role of visible) {
        nodes.push(this.buildRoleEntry(role));
      }
    }
    this.elements.rolesList.replaceChildren(...nodes);
  }

  buildRoleEntry(role) {
    const entry = document.createElement("article");
    entry.className = role.role_id === this.selectedRoleId ? "role-entry selected-role" : "role-entry";
    entry.dataset.roleId = role.role_id;

    const top = document.createElement("div");
    top.className = "role-top";
    const titleWrap = document.createElement("div");
    titleWrap.className = "role-title-wrap";
    const title = document.createElement("h3");
    title.className = "role-title";
    title.textContent = role.title;
    const idTag = document.createElement("span");
    idTag.className = "role-id-tag";
    idTag.textContent = role.role_id;
    titleWrap.append(title, idTag);

    const salary = document.createElement("span");
    salary.className = "role-salary-pill";
    salary.textContent = HelioData.formatSalaryBand(role.salary_min_usd, role.salary_max_usd);
    top.append(titleWrap, salary);

    const desc = document.createElement("p");
    desc.className = "role-desc";
    desc.textContent = role.description;

    const bottom = document.createElement("div");
    bottom.className = "role-bottom";
    const skills = document.createElement("div");
    skills.className = "skill-groups";
    skills.append(
      this.buildSkillGroup("Required:", role.required_skills, false),
      this.buildSkillGroup("Preferred:", role.preferred_skills, true),
    );

    const footActions = document.createElement("div");
    footActions.className = "role-foot-actions";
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

    footActions.append(specs, selectBtn);
    bottom.append(skills, footActions);
    entry.append(top, desc, bottom);
    return entry;
  }

  buildSkillGroup(labelText, skills, isPreferred) {
    const group = document.createElement("div");
    group.className = "skill-group";
    const label = document.createElement("span");
    label.className = "skill-label";
    label.textContent = labelText;
    group.append(label);
    for (const skill of skills) {
      const chip = document.createElement("span");
      chip.className = isPreferred ? "skill-chip preferred" : "skill-chip";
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

  showFilterError(reason) {
    this.elements.filterError.textContent = reason;
    this.elements.filterError.hidden = false;
  }

  clearFilterError() {
    this.elements.filterError.textContent = "";
    this.elements.filterError.hidden = true;
  }

  showApplyError(reason) {
    this.elements.applyError.textContent = reason;
    this.elements.applyError.hidden = false;
  }

  clearApplyError() {
    this.elements.applyError.textContent = "";
    this.elements.applyError.hidden = true;
  }

  focusFilterField(field) {
    if (field === "work_mode") {
      this.elements.filterWorkMode.focus();
    } else if (field === "skill") {
      this.elements.filterSkill.focus();
    }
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
