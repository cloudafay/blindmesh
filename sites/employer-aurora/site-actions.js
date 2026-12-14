// Registers Aurora Systems' page-local operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module".
// Only the names listed in "actions.agentTools" become website_<name> tools.
import { App } from "./script.js";
import { AuroraData } from "./js/roles-data.js";

/**
 * Wraps Aurora Systems' page operations as local-only site actions.
 */
class SiteActions {
  /**
   * Register every local-only page action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.getOpenRolesAction());
    actions.register(SiteActions.filterOpenRolesAction());
    actions.register(SiteActions.applyBlindOnPageAction());
  }

  /**
   * Read open roles, published USD salary bands, blind hiring policy, active filter,
   * and current session receipts.
   *
   * :return: The action definition.
   */
  static getOpenRolesAction() {
    return {
      name: "get_open_roles",
      description: "Read Aurora Systems' real open engineering roles, published USD salary bands, required and preferred skills, blind hiring policy, active filter, and any blind dossiers submitted in this session. Call this before answering questions about roles, compensation, or policy, and again in each turn that needs current state.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.getOpenRoles,
    };
  }

  static getOpenRoles() {
    return App.page.getOpenRoles();
  }

  /**
   * Reversible write: update the visible roles filter on the page.
   *
   * :return: The action definition.
   */
  static filterOpenRolesAction() {
    return {
      name: "filter_open_roles",
      description: "Call it only when the visitor asks to filter or reset the visible open roles list on this page. Updates the work mode filter and optional skill keyword without submitting anything. Returns the active filter and matching roles, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          work_mode: {
            type: "string",
            enum: AuroraData.WORK_MODES,
            description: "Work mode filter: all, remote, or hybrid.",
          },
          skill: {
            type: "string",
            maxLength: 40,
            description: "Optional skill or title keyword to filter by, or empty string to clear.",
          },
        },
      },
      execute: SiteActions.filterOpenRoles,
    };
  }

  static filterOpenRoles(args) {
    return App.page.filterRoles(args);
  }

  /**
   * Irreversible local page action: submit a PII-free blind merit dossier on Aurora's page.
   *
   * :return: The action definition.
   */
  static applyBlindOnPageAction() {
    return {
      name: "apply_blind_on_page",
      description: "Submit a PII-free blind merit dossier directly on Aurora Systems' careers page. Call website_get_open_roles first to confirm a real role_id. Requires role_id, merit_score (0-100), salary_verdict, and a 64-character SHA-256 blind_merit_seal. Never ask for or pass name, email, phone, university, city, or private salary floor. The browser asks the visitor to confirm before recording.",
      effect: "irreversible",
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
            enum: App.page.roleIds(),
            description: "Role id from website_get_open_roles.",
          },
          merit_score: {
            type: "integer",
            minimum: 0,
            maximum: 100,
            description: "Whole-number merit score from 0 to 100.",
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
      execute: SiteActions.applyBlindOnPage,
    };
  }

  static applyBlindOnPage(args) {
    return App.page.submitApplication(args);
  }
}

export const registerActions = SiteActions.registerActions;
