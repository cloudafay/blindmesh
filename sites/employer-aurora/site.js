// Mounts the Aurora Systems assistant inside index.html.
// Load with <script type="module" src="site.js"></script>.
import { App } from "./script.js";
import { AuroraData } from "./js/roles-data.js";

/**
 * Boots the browser runtime in the page's assistant section and provides custom
 * visitor-readable confirmation dialogs for irreversible local page actions.
 */
export class AssistantMount {
  static GREETING = "I can share Aurora Systems' open Rust, WebAssembly, and browser security roles with published USD salary bands, explain our zero-PII blind hiring rules, filter the open roles list, or submit a blind merit dossier with your confirmation.";

  static DIALOGS = {
    apply_blind_on_page: {
      title: "Submit this blind merit dossier to Aurora Systems?",
      sentence: "Aurora Systems will record the PII-free blind merit dossier below in this session's intake queue. No personal identity or private salary floor is included.",
      confirm: "Submit blind dossier",
      decline: "Don't submit",
    },
  };

  /**
   * Boot the runtime and report connection status in #assistant-status.
   *
   * :return: The runtime engine, or null when boot fails.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      const needsKey = AssistantMount.needsKey(booted.engine);
      status.textContent = needsKey
        ? "Assistant needs your AI provider key. Add it in AI model settings below."
        : "Assistant connected to this page.";
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      status.textContent = "The assistant could not load. You can still use the page directly.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Report whether the chat needs the visitor's own API key before answering.
   *
   * :param engine: The runtime engine.
   * :return: True when the site uses a real model without publisher funding and has no key.
   */
  static needsKey(engine) {
    return !engine.mockLLM
      && !engine.publisherFundedLLM
      && (!engine.byokKey || engine.byokKey === "demo");
  }

  /**
   * Replace the runtime's default first message with GREETING.
   */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  /**
   * Confirm actions before execution. Page-local irreversible actions listed in DIALOGS
   * get Aurora's readable confirmation dialog; partner actions and other bundles defer
   * to the runtime's dialog.
   *
   * :param items: Pending actions with action, origin, effect, and arguments.
   * :return: True when confirmed.
   */
  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`);
        }
      }
    }
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /**
   * Focus the newest consent card while it waits, then return focus to chat.
   *
   * :param info: Consent prompt details.
   * :return: The visitor's decision ("allow", "always", or "decline").
   */
  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    AssistantMount.keepFocusInChat();
    return decision;
  }

  /**
   * Name the newest consent card after its title and move focus unless the visitor is
   * typing inside the page's own form.
   */
  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    title.tabIndex = -1;
    title.focus();
  }

  /**
   * Build plain-data confirmation dialog content for an action.
   *
   * :param item: Action waiting for confirmation.
   * :return: Dialog copy, details, refusal if invalid, and exact technical payload.
   */
  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details: details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  /**
   * Validate and format human-readable details using the page's read-only check.
   *
   * :param action: Action name.
   * :param args: Action arguments.
   * :return: Label-to-value details map or { refusal: reason }.
   */
  static reviewDetails(action, args) {
    if (action === "apply_blind_on_page") {
      const check = App.page.checkApplication(args);
      if (!check.ok) {
        return { refusal: check.reason };
      }
      const { role, normalized } = check;
      return {
        "Role": `${role.title} (${role.role_id})`,
        "Published band": `${AuroraData.formatSalaryBand(role.salary_min_usd, role.salary_max_usd)} (${role.work_mode})`,
        "Merit score": `${normalized.merit_score} / 100`,
        "Salary verdict": `${AuroraData.formatVerdict(normalized.salary_verdict)} (${normalized.salary_verdict})`,
        "Blind merit seal": normalized.blind_merit_seal,
        "Personal data sent": "None (PII-free blind dossier)",
      };
    }
    return {};
  }

  /**
   * Open the modal confirmation dialog.
   *
   * :param content: Content from dialogContent().
   * :param resolve: Resolves true on confirm, false otherwise.
   */
  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      exact.open = true;
    }
    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
