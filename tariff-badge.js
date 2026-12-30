// Reusable 0-dependency Web Component: <tariff-badge>
// Drop into any merchant storefront or Open Agentic Website in 2 lines:
//   <script type="module" src="./tariff-badge.js"></script>
//   <tariff-badge origin="CN" destination="EU" category="electronics_audio" unit-fob-usd="72" quantity="2" shipping-usd="18"></tariff-badge>

import { TariffEngine } from "./js/tariff-engine.js";

export class TariffBadgeElement extends HTMLElement {
  static get observedAttributes() {
    return ["origin", "destination", "category", "quantity", "unit-fob-usd", "shipping-usd", "insurance-usd"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  render() {
    const params = {
      origin: this.getAttribute("origin") || "CN",
      destination: this.getAttribute("destination") || "EU",
      category: this.getAttribute("category") || "electronics_audio",
      quantity: Number(this.getAttribute("quantity") || 1),
      unitFobUsd: Number(this.getAttribute("unit-fob-usd") || 100),
      shippingUsd: Number(this.getAttribute("shipping-usd") || 15),
      insuranceUsd: Number(this.getAttribute("insurance-usd") || 0),
    };

    const quote = TariffEngine.calculateLandedCost(params);
    if (!quote.ok) {
      this.shadowRoot.innerHTML = `<span style="font:12px system-ui,sans-serif;color:#b91c1c;">TariffBridge: ${quote.reason}</span>`;
      return;
    }
    const cliff = TariffEngine.analyzeDeMinimisCliff(params);
    const b = quote.breakdown;
    const badgeColor = b.dutyExempt ? "#0d6e6e" : (b.effectiveImportBurdenPct >= 25 ? "#b91c1c" : "#b45309");

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: inline-block; font-family: system-ui, -apple-system, sans-serif; }
        .tb-card {
          display: inline-flex; flex-wrap: wrap; align-items: center; gap: 10px;
          padding: 8px 12px; border-radius: 8px; border: 1px solid #d5cfc2;
          background: #faf8f4; color: #0f2942; font-size: 12.5px; line-height: 1.35;
        }
        .tb-pill {
          background: ${badgeColor}; color: #fff; font-weight: 700;
          padding: 2px 8px; border-radius: 999px; font-size: 11px; letter-spacing: 0.02em;
        }
        .tb-num { font-variant-numeric: tabular-nums; font-weight: 700; }
        .tb-muted { color: #526273; }
      </style>
      <div class="tb-card" role="region" aria-label="TariffBridge Import Estimate">
        <span class="tb-pill">${params.origin} → ${params.destination}</span>
        <span>Est. Import Charges: <span class="tb-num">$${b.totalImportChargesUsd.toFixed(2)}</span>
          <span class="tb-muted">(Duty $${b.totalDutyUsd.toFixed(2)} + ${b.taxName} $${b.vatUsd.toFixed(2)})</span>
        </span>
        <span>Landed: <span class="tb-num">$${b.totalLandedCostUsd.toFixed(2)}</span></span>
        <span class="tb-muted">${cliff.ok ? cliff.headline : ""}</span>
      </div>
    `;
  }
}

if (typeof customElements !== "undefined" && !customElements.get("tariff-badge")) {
  customElements.define("tariff-badge", TariffBadgeElement);
}
