// Actions Helio Climate Tech shares with other agentic websites via its action bridge.
// build_network.mjs names this file in bridge/agent-manifest.json.
// Never imports script.js because the bridge runs inside a hidden frame with no page DOM.
import { HelioData } from "../js/roles-data.js";
import { WriteWindow } from "./write-window.js";

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.getOpenRolesAction());
    actions.register(WriteWindow.definition());
  }

  static getOpenRolesAction() {
    return {
      name: "get_open_roles",
      description: "Read Helio Climate Tech's public open engineering roles, published USD salary bands, required and preferred skills, and zero-PII blind hiring policy. Changes nothing. Call this before answering questions about Helio Climate Tech's openings or compensation.",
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

  static getOpenRoles() {
    return HelioData.publicFeed();
  }
}

export const registerActions = BridgeActions.registerActions;
