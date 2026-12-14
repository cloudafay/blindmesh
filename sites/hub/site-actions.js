// Registers BlindMesh Candidate Vault Hub operations with the Open Agentic Web runtime.
// Imports App by the exact module URL used in index.html so page state is shared.

import { App } from "./script.js";
import { HubData } from "./js/hub-data.js";

/**
 * Wraps HubPage methods as typed website_* tools with strict JSON Schemas and privacy boundaries.
 */
class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getHubStateAction());
    actions.register(SiteActions.evaluateRolesAction());
    actions.register(SiteActions.switchMorphViewAction());
    actions.register(SiteActions.toggleShortlistRoleAction());
    actions.register(SiteActions.sealBlindDossierAction());
  }

  static getHubStateAction() {
    return {
      name: "get_hub_state",
      description:
        "Read the PII-free hub state: open roles catalog, connected peer employer links, active morph workspace view, shortlist, sealed blind dossiers, non-PII candidate skill summary, and current stateVersion. Candidate identity and private salary floor are withheld. Call this before answering about hub state and in the same turn before calling website_seal_blind_dossier.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static evaluateRolesAction() {
    return {
      name: "evaluate_roles",
      description:
        "Run the browser-local Rust/WASM blind matcher against open roles using the candidate's sealed vault without disclosing identity or salary floor. Returns merit scores, private salary overlap verdicts, matched/missing skills, redaction counts, and employer prompt-injection quarantine alerts. Changes nothing on the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          workMode: {
            type: "string",
            enum: ["any", "remote", "hybrid", "onsite"],
            description: "Optional filter by offered work mode.",
          },
          employerId: {
            type: "string",
            enum: ["aurora", "helio", "mirage"],
            description: "Optional filter by employer ID.",
          },
          minMeritScore: {
            type: "integer",
            minimum: 0,
            maximum: 100,
            description: "Optional minimum merit score threshold (0–100).",
          },
        },
      },
      execute: (args) => App.page.evaluateRoles(args || {}),
    };
  }

  static switchMorphViewAction() {
    return {
      name: "switch_morph_view",
      description:
        "Call it only when the visitor asks to change or focus the workspace layout. Reshapes the visible Adaptive Morph Surface (radar, matrix, xray, or dispatch) and records an undoable intent note. Returns the updated stateVersion.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["view"],
        properties: {
          view: {
            type: "string",
            enum: HubData.MORPH_VIEWS,
            description: "Target workspace view: radar, matrix, xray, or dispatch.",
          },
          focusRoleId: {
            type: "string",
            enum: App.page.catalogRoleIds(),
            description: "Optional role ID from website_get_hub_state to focus.",
          },
          reason: {
            type: "string",
            minLength: 1,
            maxLength: 180,
            description: "Short plain-language reason shown in the Agent Intent Bar.",
          },
        },
      },
      execute: (args) => App.page.switchMorphView(args),
    };
  }

  static toggleShortlistRoleAction() {
    return {
      name: "toggle_shortlist_role",
      description:
        "Call it only when the visitor asks, with a roleId from website_get_hub_state. Adds, removes, or toggles a role on the visible shortlist. Returns the updated shortlist and new stateVersion.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["roleId"],
        properties: {
          roleId: {
            type: "string",
            enum: App.page.catalogRoleIds(),
            description: "Role ID from website_get_hub_state.",
          },
          action: {
            type: "string",
            enum: ["add", "remove", "toggle"],
            description: "Whether to add, remove, or toggle the role.",
          },
        },
      },
      execute: (args) => App.page.toggleShortlistRole(args.roleId, args.action || "toggle"),
    };
  }

  static sealBlindDossierAction() {
    return {
      name: "seal_blind_dossier",
      description:
        "Seal a tamper-evident SHA-256 zero-PII Blind Merit Dossier for a specific role. Call website_get_hub_state in the same turn first to obtain the current expectedVersion, and refuse quarantined roles. The browser always shows a confirmation dialog before sealing. Also stores the private blind_receipt_seal in sly_data.",
      effect: "irreversible",
      slyData: {
        reads: [],
        writes: ["blind_receipt_seal"],
      },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["roleId", "expectedVersion"],
        properties: {
          roleId: {
            type: "string",
            enum: App.page.catalogRoleIds(),
            description: "Clean role ID from website_get_hub_state.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "Current stateVersion read in this turn from website_get_hub_state or a write made after it.",
          },
          candidateNote: {
            type: "string",
            maxLength: 280,
            description: "Optional technical note (automatically PII-scrubbed by Rust/WASM before sealing; never ask for real name or email).",
          },
        },
      },
      execute: (args) => App.page.sealBlindDossier(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
