// Actions Aurora Systems shares with other agentic websites via its action bridge.
// build_network.mjs names this file in bridge/agent-manifest.json.
// Never imports script.js because the bridge runs inside a hidden frame with no page DOM.
import { AuroraData } from "../js/roles-data.js";
import { WriteWindow } from "./write-window.js";

/**
 * Publishes Aurora Systems' cross-origin read (get_open_roles) and Hub-restricted
 * blind dossier write (submit_blind_application) per docs/CONTRACTS.md §2.
 */
class BridgeActions {
  /**
   * Public read feed: returns only the public open roles and blind-hiring policy shown
   * on Aurora Systems' public careers page (docs/CONTRACTS.md §2: callerOrigins ["*"]).
   */
  static EVERY_SITE = ["*"];

  /**
   * Register shared bridge actions.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.getOpenRolesAction());
    actions.register(WriteWindow.definition());
  }

  /**
   * Describe the shared cross-origin read of Aurora Systems' public open roles.
   *
   * :return: The action definition.
   */
  static getOpenRolesAction() {
    return {
      name: "get_open_roles",
      description: "Read Aurora Systems' public open engineering roles, published USD salary bands, required and preferred skills, and zero-PII blind hiring policy. Changes nothing. Call this before answering questions about Aurora Systems' openings or compensation.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.getOpenRoles,
    };
  }

  /**
   * Return Aurora Systems' public EmployerRole[] feed matching docs/CONTRACTS.md.
   *
   * :return: { employer, origin, policy, roles }
   */
  static getOpenRoles() {
    return AuroraData.publicFeed();
  }
}

export const registerActions = BridgeActions.registerActions;
