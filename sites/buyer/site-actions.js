// Registers the buyer page's operations with the agent runtime.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.suppliersAction());
    actions.register(SiteActions.saveAction());
  }

  static suppliersAction() {
    return {
      name: "get_suppliers",
      description: "Read NordThread's supplier factories (id, name, location, products, site link, and the partner tool that asks that factory's own assistant) and the saved comparisons. Changes nothing. Call it before answering about suppliers.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  static saveAction() {
    return {
      name: "save_comparison",
      description: "Call it only when the visitor asks. Save a safety comparison of supplier factories on this page, in this browser. Use only scores and counts that the factories' own assistants gave in this chat; leave a number out if you do not have it. The visitor can remove it on the page. Returns the saved comparison's id, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["title", "factories", "recommendation"],
        properties: {
          title: { type: "string", minLength: 1, maxLength: 80, description: "A short title, such as Safety check 18 Dec." },
          factories: {
            type: "array",
            minItems: 1,
            maxItems: 5,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["supplierId"],
              properties: {
                supplierId: { type: "string", enum: App.page.supplierIds(), description: "Supplier id from website_get_suppliers." },
                safetyScore: { type: "integer", minimum: 0, maximum: 100, description: "Today's score from that factory's assistant." },
                openIncidents: { type: "integer", minimum: 0, maximum: 100, description: "Open incidents from that factory's assistant." },
              },
            },
          },
          recommendation: { type: "string", maxLength: 400, description: "One or two sentences, based only on the facts above, saying it is demo data." },
        },
      },
      execute: (args) => App.page.saveComparison(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
