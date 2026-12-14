// Public read-only actions BlindMesh Candidate Vault Hub shares with other agentic websites.
// NEVER reads or exposes any visitor's private browser vault (sly_data), shortlist, or dossiers.

import { HubData } from "../js/hub-data.js";

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.readHubDirectoryAction());
  }

  static readHubDirectoryAction() {
    return {
      name: "get_hub_state",
      description:
        "Read the public BlindMesh Hub protocol metadata, connected employer origins, and published open role catalog. Never accesses any visitor's private candidate vault or sealed dossiers. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readPublicState,
    };
  }

  static readPublicState() {
    return {
      protocol: HubData.PROTOCOL_INFO,
      peers: structuredClone(HubData.PEER_EMPLOYERS),
      roles: HubData.PUBLISHED_ROLES.map((r) => ({
        role_id: r.role_id,
        employer_id: r.employer_id,
        employer_name: r.employer_name,
        employer_origin: r.employer_origin,
        title: r.title,
        salary_range_display: `$${r.salary_min_usd.toLocaleString("en-US")}–$${r.salary_max_usd.toLocaleString("en-US")}`,
        min_years: r.min_years,
        work_mode: r.work_mode,
        required_skills: [...r.required_skills],
        preferred_skills: [...r.preferred_skills],
        careers_url: r.careers_url,
      })),
      note: "Private candidate vault matching runs strictly inside the visitor's own browser on the BlindMesh Hub page.",
    };
  }
}

export const registerActions = BridgeActions.registerActions;
