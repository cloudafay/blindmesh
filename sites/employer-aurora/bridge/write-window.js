// Cross-origin shared write window for submit_blind_application.
// Registered by bridge/bridge-actions.js.
//
// Runs inside a window opened on Aurora Systems' own origin, styled with Aurora's
// stylesheet. Enforces BlindMesh's privacy law: never accepts name, email, phone,
// university, city, or min_salary_usd in its schema, and keeps any optional pseudonymous
// blind-inbox alias strictly inside this employer window.
import { AuroraData, AuroraStore } from "../js/roles-data.js";

export class WriteWindow {
  /**
   * Exact Candidate Hub origins allowed to invoke submit_blind_application. Never "*".
   * Matches docs/CONTRACTS.md §2 and §3 (local dev + production targets).
   */
  static CALLERS = [
    "http://127.0.0.1:8080",
    "https://blindmesh-hub.kaosbey21.workers.dev",
    "https://blindmesh-hub.pages.dev",
  ];

  /**
   * Optional pseudonymous contact alias kept strictly inside Aurora's window.
   * Never returned to the calling Hub chat.
   */
  static FIELDS = [
    {
      name: "blind_inbox_token",
      label: "Optional pseudonymous blind inbox alias (no email or phone)",
      type: "text",
      autocomplete: "off",
      maxLength: 64,
      required: false,
      placeholder: "e.g. relay-nordic-741",
    },
  ];

  static SITE_NAME = "Aurora Systems — Blind Intake";

  static CONFIRM_LABEL = "Submit blind dossier";

  /**
   * Describe submit_blind_application per docs/CONTRACTS.md §2.
   *
   * :return: The action definition.
   */
  static definition() {
    return {
      name: "submit_blind_application",
      description: "Submit a PII-free blind merit dossier to Aurora Systems from an authorized Candidate Hub. Call website_get_open_roles first to get a valid role_id. Requires role_id, merit_score (0-100), salary_verdict, and a 64-character SHA-256 blind_merit_seal. Never pass name, email, phone, university, city, or private salary floor. Opens Aurora Systems' own confirmation window where the visitor verifies the dossier and may optionally enter a pseudonymous blind inbox alias that never returns to the caller. Returns { ok, reference, summary, note } or { ok: false, reason }.",
      effect: "irreversible",
      availability: "bridge",
      callerOrigins: WriteWindow.CALLERS,
      confirmsInWindow: true,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: [
          "role_id",
          "merit_score",
          "salary_verdict",
          "blind_merit_seal",
        ],
        properties: {
          role_id: {
            type: "string",
            enum: AuroraStore.roleIds(),
            description: "Role id from website_get_open_roles.",
          },
          merit_score: {
            type: "integer",
            minimum: 0,
            maximum: 100,
            description: "Deterministic blind merit score (0 to 100).",
          },
          salary_verdict: {
            type: "string",
            enum: AuroraData.SALARY_VERDICTS,
            description: "Zero-leak salary band compatibility verdict.",
          },
          blind_merit_seal: {
            type: "string",
            minLength: 64,
            maxLength: 64,
            description: "64-character hexadecimal SHA-256 blind merit seal.",
          },
        },
      },
      execute: WriteWindow.start,
    };
  }

  /**
   * Check the blind dossier with AuroraStore rules before opening the confirmation form.
   *
   * :param args: Validated blind dossier arguments.
   * :param context: Bridge call context including callerOrigin.
   * :return: Immediate refusal or a promise resolved when the visitor confirms or cancels.
   */
  static start(args, context) {
    const store = new AuroraStore();
    const checked = store.checkApplication(args);
    if (!checked.ok) {
      return {
        ok: false,
        reason: checked.reason,
      };
    }
    const state = {
      store: store,
      request: checked.normalized,
      caller: WriteWindow.hostOf(context?.callerOrigin),
      done: false,
    };
    return new Promise(WriteWindow.showForm.bind(null, state));
  }

  /**
   * Render the confirmation summary and optional blind-alias form in Aurora's window.
   *
   * :param state: Window state.
   * :param resolve: Promise resolver for the bridge call.
   */
  static showForm(state, resolve) {
    state.resolve = resolve;
    document.title = WriteWindow.SITE_NAME;
    WriteWindow.addStyles();
    const box = WriteWindow.element("main", "", "window-shell");
    box.append(
      WriteWindow.intro(state),
      WriteWindow.summaryCard(state),
      WriteWindow.form(state, box),
    );
    document.body.append(WriteWindow.header(), box);
    state.form.elements[WriteWindow.FIELDS[0].name].focus();
  }

  static addStyles() {
    const sheet = document.createElement("link");
    sheet.rel = "stylesheet";
    sheet.href = new URL("../styles.css", import.meta.url).href;
    document.head.append(sheet);
  }

  static header() {
    const header = document.createElement("header");
    header.className = "site-header";
    header.append(WriteWindow.element("span", WriteWindow.SITE_NAME, "brand"));
    return header;
  }

  static intro(state) {
    const intro = WriteWindow.element("section", "", "intro");
    intro.append(
      WriteWindow.element("h1", "Confirm blind merit dossier submission"),
      WriteWindow.element(
        "p",
        `The assistant on ${state.caller} prepared this PII-free blind merit dossier for Aurora Systems. Review every field below. Any optional pseudonymous blind inbox alias you enter stays strictly in this Aurora Systems window and never returns to ${state.caller}.`,
      ),
    );
    return intro;
  }

  static summaryCard(state) {
    const card = WriteWindow.element("section", "", "panel");
    card.setAttribute("aria-label", "Blind dossier summary");
    for (const line of state.store.summaryLines(state.request)) {
      card.append(WriteWindow.element("p", line));
    }
    return card;
  }

  static form(state, box) {
    const form = WriteWindow.element("form", "", "panel");
    form.noValidate = true;
    state.form = form;
    state.messages = {};
    state.messages.request = WriteWindow.message("request");
    state.messages.request.setAttribute("role", "alert");
    const fieldset = document.createElement("fieldset");
    fieldset.append(WriteWindow.element("legend", "Optional blind reply channel (employer window only)"));
    for (const field of WriteWindow.FIELDS) {
      fieldset.append(WriteWindow.field(state, field));
    }
    const confirmButton = WriteWindow.element("button", WriteWindow.CONFIRM_LABEL);
    confirmButton.type = "submit";
    const cancelButton = WriteWindow.element("button", "Don't submit", "secondary");
    cancelButton.type = "button";
    const actions = WriteWindow.element("div", "", "actions");
    actions.append(confirmButton, cancelButton);
    form.append(state.messages.request, fieldset, actions);
    form.addEventListener("submit", WriteWindow.submit.bind(null, state, box));
    cancelButton.addEventListener("click", WriteWindow.cancel.bind(null, state, box));
    return form;
  }

  static field(state, field) {
    const id = `write-${field.name}`;
    const wrap = WriteWindow.element("div", "", "field");
    const label = WriteWindow.element("label", field.label);
    label.htmlFor = id;
    const input = document.createElement("input");
    input.id = id;
    input.name = field.name;
    input.type = field.type;
    input.autocomplete = field.autocomplete;
    input.maxLength = field.maxLength;
    input.required = Boolean(field.required);
    if (field.placeholder) {
      input.placeholder = field.placeholder;
    }
    state.messages[field.name] = WriteWindow.message(field.name);
    input.setAttribute("aria-describedby", state.messages[field.name].id);
    wrap.append(label, input, state.messages[field.name]);
    return wrap;
  }

  static submit(state, box, event) {
    event.preventDefault();
    if (state.done) {
      return;
    }
    const details = {};
    for (const field of WriteWindow.FIELDS) {
      details[field.name] = state.form.elements[field.name].value;
    }
    const errors = state.store.detailErrors(state.request, details);
    WriteWindow.showErrors(state, errors);
    if (Object.keys(errors).length > 0) {
      return;
    }
    const done = state.store.submitApplication(state.request, details);
    if (!done.ok) {
      WriteWindow.showErrors(state, { request: done.reason });
      return;
    }
    state.done = true;
    box.replaceChildren(WriteWindow.confirmation(state, done));
    state.resolve(WriteWindow.result(done));
  }

  static showErrors(state, errors) {
    let first = null;
    for (const name of Object.keys(state.messages)) {
      const text = errors[name] || "";
      state.messages[name].textContent = text;
      state.messages[name].hidden = !text;
      const input = state.form.elements[name];
      if (input) {
        input.setAttribute("aria-invalid", text ? "true" : "false");
        if (text && !first) {
          first = input;
        }
      }
    }
    first?.focus();
  }

  static confirmation(state, done) {
    const box = WriteWindow.element("section", "", "confirmation");
    box.append(
      WriteWindow.element("h2", "Blind dossier submitted"),
      WriteWindow.element("p", `Reference: ${done.reference}`),
      WriteWindow.element("p", done.summary),
      WriteWindow.element("p", `This window closes now. The chat on ${state.caller} receives only the reference and PII-free summary.`),
    );
    return box;
  }

  static cancel(state, box) {
    if (state.done) {
      return;
    }
    state.done = true;
    const notice = WriteWindow.element("section", "", "panel");
    notice.append(
      WriteWindow.element("h2", "Submission cancelled"),
      WriteWindow.element("p", `Nothing was submitted to Aurora Systems. This window closes now, and the chat on ${state.caller} carries on.`),
    );
    box.replaceChildren(notice);
    state.resolve({
      ok: false,
      reason: "The visitor cancelled in Aurora Systems' window. Nothing was submitted.",
    });
  }

  /**
   * Build the PII-free receipt returned to the calling Hub.
   * Never returns any alias or personal detail typed in this window.
   *
   * :param done: Result from AuroraStore.submitApplication().
   * :return: { ok: true, reference, summary, note }
   */
  static result(done) {
    return {
      ok: true,
      reference: done.reference,
      summary: done.summary,
      note: "Recorded in Aurora Systems' blind intake queue. Visitor confirmed in Aurora Systems' own window; no personal data or alias was returned.",
    };
  }

  static hostOf(origin) {
    try {
      return new URL(origin).host;
    } catch {
      return "another site";
    }
  }

  static element(tag, text, className = "") {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) {
      element.className = className;
    }
    return element;
  }

  static message(name) {
    const line = WriteWindow.element("p", "", "field-error");
    line.id = `write-${name}-error`;
    line.hidden = true;
    return line;
  }
}
