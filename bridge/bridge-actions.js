// Public read-only actions TariffBridge shares with every other Open Agentic Website
// through its action bridge (callerOrigins: ["*"]).
// Strictly zero visitor state, zero private vault data, zero writes.

import { CORRIDORS, CATEGORIES, ORIGINS, DEFAULT_FX_RATES, FX_REFERENCE_DATE, SITE_FACTS } from "../js/tariff-data.js";
import { TariffEngine } from "../js/tariff-engine.js";

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.getDeskStateAction());
    actions.register(BridgeActions.calculateLandedCostAction());
    actions.register(BridgeActions.checkDeMinimisCliffAction());
    actions.register(BridgeActions.compareCorridorsAction());
  }

  static getDeskStateAction() {
    return {
      name: "get_desk_state",
      description: "Read TariffBridge's public trade corridors, HS-6 product categories, statutory customs rules, reference FX rates, and disclaimer. Changes nothing and contains no visitor data.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => ({
        site: SITE_FACTS,
        fx: {
          source: "TariffBridge reference rates",
          live: false,
          asOf: FX_REFERENCE_DATE,
          rates: { ...DEFAULT_FX_RATES },
        },
        corridors: TariffEngine.listCorridors(),
        categories: TariffEngine.listCategories(),
        origins: TariffEngine.listOrigins(),
      }),
    };
  }

  static calculateLandedCostAction() {
    return {
      name: "calculate_landed_cost",
      description: "Calculate cross-border import duties, Section 301 surcharges, VAT/GST, US MPF, brokerage fees, and total landed cost in USD and local currency for any supported origin, destination, HS-6 category, quantity, and value.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["origin", "destination", "category", "quantity", "unitFobUsd"],
        properties: {
          origin: { type: "string", enum: ORIGINS.map((o) => o.code) },
          destination: { type: "string", enum: Object.keys(CORRIDORS) },
          category: { type: "string", enum: Object.keys(CATEGORIES) },
          quantity: { type: "integer", minimum: 1, maximum: 100000 },
          unitFobUsd: { type: "number", minimum: 0.01, maximum: 1000000 },
          shippingUsd: { type: "number", minimum: 0, maximum: 500000 },
          insuranceUsd: { type: "number", minimum: 0, maximum: 100000 },
        },
      },
      execute: (args) => TariffEngine.calculateLandedCost(args, DEFAULT_FX_RATES),
    };
  }

  static checkDeMinimisCliffAction() {
    return {
      name: "check_de_minimis_cliff",
      description: "Analyze whether a cross-border shipment is below, near, or above a destination duty de minimis cliff and calculate split-shipment or unit-cap options.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["origin", "destination", "category", "quantity", "unitFobUsd"],
        properties: {
          origin: { type: "string", enum: ORIGINS.map((o) => o.code) },
          destination: { type: "string", enum: Object.keys(CORRIDORS) },
          category: { type: "string", enum: Object.keys(CATEGORIES) },
          quantity: { type: "integer", minimum: 1, maximum: 100000 },
          unitFobUsd: { type: "number", minimum: 0.01, maximum: 1000000 },
          shippingUsd: { type: "number", minimum: 0, maximum: 500000 },
          insuranceUsd: { type: "number", minimum: 0, maximum: 100000 },
        },
      },
      execute: (args) => TariffEngine.analyzeDeMinimisCliff(args, DEFAULT_FX_RATES),
    };
  }

  static compareCorridorsAction() {
    return {
      name: "compare_corridors",
      description: "Compare total landed cost and effective import tax burden across all 8 destination corridors for a given origin, HS-6 category, quantity, and unit value.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["origin", "category", "quantity", "unitFobUsd"],
        properties: {
          origin: { type: "string", enum: ORIGINS.map((o) => o.code) },
          category: { type: "string", enum: Object.keys(CATEGORIES) },
          quantity: { type: "integer", minimum: 1, maximum: 100000 },
          unitFobUsd: { type: "number", minimum: 0.01, maximum: 1000000 },
          shippingUsd: { type: "number", minimum: 0, maximum: 500000 },
        },
      },
      execute: (args) => TariffEngine.compareCorridors(args, DEFAULT_FX_RATES),
    };
  }
}

export const registerActions = BridgeActions.registerActions;
