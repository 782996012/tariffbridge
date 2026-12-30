// Registers TariffBridge's page operations with the Open Agentic Web browser runtime.
// Only actions listed in agent-manifest.json actions.agentTools become website_* tools.

import { App } from "./js/app.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getDeskStateAction());
    actions.register(SiteActions.calculateLandedCostAction());
    actions.register(SiteActions.checkDeMinimisCliffAction());
    actions.register(SiteActions.compareCorridorsAction());
    actions.register(SiteActions.updateShipmentPlanAction());
    actions.register(SiteActions.sealCustomsDossierAction());
  }

  static getDeskStateAction() {
    return {
      name: "get_desk_state",
      description: "Read the active shipment plan (origin, destination, category, quantity, FOB, shipping, insurance, and version), its current landed-cost breakdown and de minimis cliff status, live FX rates, all supported trade corridors and HS-6 categories, sealed dossier summaries, and official partner links (including Recalled?). Changes nothing. Call it before answering about current shipment numbers, corridors, categories, or before sealing a dossier.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static calculateLandedCostAction() {
    return {
      name: "calculate_landed_cost",
      description: "Calculate deterministic cross-border import duties, Section 301 surcharges, VAT/GST, US MPF, brokerage fees, and total landed cost in USD and local currency for any supported origin, destination, HS-6 category, quantity, and value. Does not modify the active workbench.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["origin", "destination", "category", "quantity", "unitFobUsd"],
        properties: {
          origin: {
            type: "string",
            enum: App.page.originCodes(),
            description: "Origin country code (e.g. CN, VN, US, EU, JP).",
          },
          destination: {
            type: "string",
            enum: App.page.corridorCodes(),
            description: "Destination customs corridor code (US, EU, UK, JP, CA, AU, SG, CN).",
          },
          category: {
            type: "string",
            enum: App.page.categoryIds(),
            description: "HS-6 product category id from website_get_desk_state.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 100000,
            description: "Number of units in the shipment.",
          },
          unitFobUsd: {
            type: "number",
            minimum: 0.01,
            maximum: 1000000,
            description: "Unit FOB value in USD.",
          },
          shippingUsd: {
            type: "number",
            minimum: 0,
            maximum: 500000,
            description: "Total international shipping cost in USD (optional, default 0).",
          },
          insuranceUsd: {
            type: "number",
            minimum: 0,
            maximum: 100000,
            description: "Total cargo insurance cost in USD (optional, default 0).",
          },
        },
      },
      execute: (args) => App.page.calculateQuote(args),
    };
  }

  static checkDeMinimisCliffAction() {
    return {
      name: "check_de_minimis_cliff",
      description: "Check whether a shipment is safely below, near, or just above the destination's duty de minimis threshold (such as EU EUR 150 IOSS, UK GBP 135, JP JPY 10,000, AU AUD 1,000, CA CAD 20/150, or US Section 321 CN exclusion), and compute exact split-shipment savings or maximum unit counts.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["origin", "destination", "category", "quantity", "unitFobUsd"],
        properties: {
          origin: {
            type: "string",
            enum: App.page.originCodes(),
            description: "Origin country code.",
          },
          destination: {
            type: "string",
            enum: App.page.corridorCodes(),
            description: "Destination customs corridor code.",
          },
          category: {
            type: "string",
            enum: App.page.categoryIds(),
            description: "HS-6 product category id.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 100000,
            description: "Number of units.",
          },
          unitFobUsd: {
            type: "number",
            minimum: 0.01,
            maximum: 1000000,
            description: "Unit FOB value in USD.",
          },
          shippingUsd: {
            type: "number",
            minimum: 0,
            maximum: 500000,
            description: "Total international shipping cost in USD.",
          },
          insuranceUsd: {
            type: "number",
            minimum: 0,
            maximum: 100000,
            description: "Total cargo insurance cost in USD.",
          },
        },
      },
      execute: (args) => App.page.checkDeMinimisCliff(args),
    };
  }

  static compareCorridorsAction() {
    return {
      name: "compare_corridors",
      description: "Compare total landed cost, effective duty rate, VAT/GST, and total import burden across all valid destination corridors for a given origin, product category, quantity, and unit value. Read-only.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["origin", "category", "quantity", "unitFobUsd"],
        properties: {
          origin: {
            type: "string",
            enum: App.page.originCodes(),
            description: "Origin country code.",
          },
          category: {
            type: "string",
            enum: App.page.categoryIds(),
            description: "HS-6 product category id.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 100000,
            description: "Number of units.",
          },
          unitFobUsd: {
            type: "number",
            minimum: 0.01,
            maximum: 1000000,
            description: "Unit FOB value in USD.",
          },
          shippingUsd: {
            type: "number",
            minimum: 0,
            maximum: 500000,
            description: "Estimated shipping cost in USD.",
          },
        },
      },
      execute: (args) => App.page.compareAllCorridors(args),
    };
  }

  static updateShipmentPlanAction() {
    return {
      name: "update_shipment_plan",
      description: "Call it only when the visitor asks to update the workbench shipment parameters on the page. Updates any supplied fields (origin, destination, category, quantity, unitFobUsd, shippingUsd, insuranceUsd), recalculates the visible SVG waterfall and KPIs, and increments the shipment version. Reversible; does not seal a dossier.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          origin: {
            type: "string",
            enum: App.page.originCodes(),
            description: "Origin country code.",
          },
          destination: {
            type: "string",
            enum: App.page.corridorCodes(),
            description: "Destination customs corridor code.",
          },
          category: {
            type: "string",
            enum: App.page.categoryIds(),
            description: "HS-6 product category id.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 100000,
            description: "Number of units.",
          },
          unitFobUsd: {
            type: "number",
            minimum: 0.01,
            maximum: 1000000,
            description: "Unit FOB value in USD.",
          },
          shippingUsd: {
            type: "number",
            minimum: 0,
            maximum: 500000,
            description: "Shipping cost in USD.",
          },
          insuranceUsd: {
            type: "number",
            minimum: 0,
            maximum: 100000,
            description: "Insurance cost in USD.",
          },
        },
      },
      execute: (args) => App.page.updateShipmentPlan(args),
    };
  }

  static sealCustomsDossierAction() {
    return {
      name: "seal_customs_dossier",
      description: "Seal the current active workbench landed-cost quote into an immutable, Web Crypto SHA-256 and ECDSA P-256 signed customs dossier in the page ledger. Browser-local private vault secrets (supplier name, SKU, retail price) are automatically excluded. Before calling, read website_get_desk_state in this turn to get the latest expectedVersion. The browser asks the visitor to confirm before sealing.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["shipmentLabel", "expectedVersion"],
        properties: {
          shipmentLabel: {
            type: "string",
            minLength: 1,
            maxLength: 100,
            description: "Short human label for the sealed customs dossier (e.g. 'Q1 EU Stroller Batch').",
          },
          expectedVersion: {
            type: "integer",
            minimum: 1,
            description: "Current shipment version from website_get_desk_state or website_update_shipment_plan.",
          },
          complianceNotes: {
            type: "string",
            maxLength: 400,
            description: "Optional non-sensitive compliance notes (such as safety recall check outcome).",
          },
        },
      },
      execute: (args) => App.page.sealDossier(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
