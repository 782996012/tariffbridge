# TariffBridge v2 — Two-Origin Open Agentic Cross-Border Landed-Cost & Compliance Desk

Built for the **Open Agentic Web Challenge** (MVP Profile 0.3).

- **Live Origin 1 (TariffBridge)**: https://tariffbridge-desk.vercel.app/
- **Live Origin 2 (DutyRules Oracle Companion Peer)**: https://duty-rules-oracle-desk.vercel.app/
- **Companion Peer Source (MIT)**: https://github.com/782996012/duty-rules-oracle

## What's Inside (v2)

1. **Zero-Key Instant Workbench (8 Corridors × 36 HS-6 E-Commerce Categories)**:
   - Deterministic FOB/CIF customs valuation, MFN duty, US Section 301 CN surcharges, US MPF, VAT/GST, carrier brokerage, live browser FX (`open.er-api.com` + offline fallback), interactive SVG Landed-Cost Waterfall, 8-corridor ranking, and De Minimis Cliff & split-shipment detector.
2. **Browser-Local Bulk CSV Multi-SKU Margin & Cliff Auditor**:
   - Paste or upload a store catalog CSV (or load the 8-SKU multi-corridor sample store in 1 click) to audit landed cost, de minimis cliffs, safety recall flags, and gross margin across all 8 corridors strictly in browser memory — with one-click **Local CSV** and **Redacted Public CSV** export.
3. **SHA-256 Pinned Two-Origin Architecture (`TariffBridge` ↔ `DutyRules Oracle` + `Recalled?`)**:
   - Both origins compute and verify an identical canonical Web Crypto SHA-256 ruleset fingerprint (`2026.12.31-v2`).
   - **Outbound (Consent-Gated, `sly_data: false`)**: Calls **DutyRules Oracle** (`https://duty-rules-oracle-desk.vercel.app/duty_rules_oracle`) for statutory citations & import restrictions and **Recalled?** (`https://chen931222.github.io/recalled/recall_check`) for U.S. CPSC / Health Canada baby & kids recalls.
   - **Inbound (`callerOrigins: ["*"]`)**: Shares 4 zero-PII read-only trade actions via `bridge/bridge-actions.js` with every site on the Open Agentic Web.
4. **Web Crypto SHA-256 + ECDSA P-256 Dossiers & Reusable `<tariff-badge>`**:
   - Explicit human confirmation dialog before sealing customs dossiers, 1-byte tamper simulation, and a 2-line zero-dependency `<tariff-badge>` Web Component (`tariff-badge.js`).

## Run & Verify

```shell
node --test "tests/*.test.mjs"
```
