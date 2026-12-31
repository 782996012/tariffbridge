// Post-judging commercial monetization configuration.
// Kept disabled (enabled: false) during Open Agentic Web Challenge judging so the
// hackathon submission remains 100% pure, ad-free, and focused on open web standards.
// Flip `enabled: true` and insert your real partner/checkout URLs after January 19, 2027.

export const MONETIZATION_CONFIG = Object.freeze({
  enabled: false,
  proBulkCheckoutUrl: "",
  affiliates: [
    {
      id: "fx-payout",
      label: "Multi-Currency Supplier FX (Wise Business / Airwallex)",
      description: "Save 1.5%–3% on cross-border supplier wires & FX spreads.",
      url: "",
    },
    {
      id: "freight-quote",
      label: "Compare Live Freight & Customs Brokerage Quotes",
      description: "Instant DDP/DDU quotes across express & ocean forwarders.",
      url: "",
    },
  ],
});
