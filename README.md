# TariffBridge — Privacy-First Cross-Border Landed-Cost & Customs Compliance Desk

Built for the **Open Agentic Web Challenge** (MVP Profile 0.3).

TariffBridge is a browser-native Open Agentic Website that helps cross-border merchants, indie hardware founders, and international buyers compute deterministic landed costs, import duties, US Section 301 surcharges, VAT/GST, and de minimis threshold cliffs across **8 global trade corridors** (US, EU, UK, JP, CA, AU, SG, CN) — while keeping confidential supplier names, internal SKUs, and retail profit margins locked locally in browser memory.

## Why TariffBridge

- **Zero-Key Instant Workbench**: Works immediately on load with no API key required — live FX rates via public CORS APIs (with dated offline reference fallback), interactive SVG Landed-Cost Waterfall chart, 8-corridor ranking bars, and De Minimis Cliff & split-shipment detector.
- **3-Agent Neuro SAN Network (`tariff_bridge.network.json`)**:
  - `tariff_concierge` (front agent): Coordinates user requests, renders structured Markdown/CRUSE components, and calls the live safety-recall peer after explicit visitor consent.
  - `duty_calculator` (specialist): Runs grounded read-only landed-cost math, de minimis cliff analysis, multi-corridor rankings, and reversible workbench updates.
  - `compliance_auditor` (specialist): Isolates the irreversible `seal_customs_dossier` action behind optimistic `expectedVersion` validation and an explicit human confirmation dialog.
- **Real Two-Way Cross-Site Agent Interoperability**:
  - **Outbound**: Calls the live listed Open Agentic Website **[Recalled?](https://chen931222.github.io/recalled/)** (`https://chen931222.github.io/recalled/recall_check`) after an explicit visitor Consent Card when screening baby/kids consumer gear for U.S. CPSC or Health Canada safety recalls.
  - **Inbound**: Publishes `bridge/bridge-actions.js` sharing **4 strictly public, zero-PII read-only actions** (`get_desk_state`, `calculate_landed_cost`, `check_de_minimis_cliff`, `compare_corridors`) with `callerOrigins: ["*"]`, so any e-commerce store, procurement desk, or personal shopping agent on the Open Agentic Web can query import duties directly.
- **Privacy-First Local Vault + Verifiable Web Crypto Dossiers**:
  - Supplier names, internal SKUs, and target retail prices live strictly inside browser memory and are excluded from agent tools, peer bridge calls, and sealed dossiers.
  - Sealed customs dossiers are cryptographically hashed and signed in-browser using **Web Crypto SHA-256 + ECDSA P-256**, with one-click integrity verification and 1-byte tamper simulation.
- **Reusable Open-Source Building Block**:
  - Ships a zero-dependency `<tariff-badge>` Web Component (`tariff-badge.js`) and pure ESM `js/tariff-engine.js` module that any website can embed in 2 lines.

## Linked Site

- **Partner Network URL**: `https://chen931222.github.io/recalled/recall_check` (**Recalled? Safety Recall Desk**)
- Before any request leaves the browser, the runtime displays a Consent Card showing the partner label, host (`chen931222.github.io`), and the first 140 characters of the request. Choosing **Always allow** skips the card for that host until page reload.
- Requests contain only the product type/category (never supplier names, SKUs, names, emails, or personal details). Visitors review the exact request on the consent card before allowing it.
- Recalled?'s network runs inside the visitor's browser on the visitor's own LLM key, using only the read-only actions its bridge shares.

## Run Locally & Test

Requires Node.js 22+.

```shell
# 1. Run unit tests
node --test "tests/*.test.mjs"

# 2. Serve with CORS headers (using the agentify-website server)
node ../_specs/agentic-web/skills/agentify-website/scripts/serve_site.mjs . --port 8787
```

Open `http://127.0.0.1:8787/`. To test the 3-agent assistant live, expand **⚙ AI model settings**, connect Otari or OpenRouter (or enter a low-limit API key), and try the sample queries.

## Static Hosting & Required Headers

Deploy this folder as-is to **Cloudflare Pages**, **Vercel**, **Netlify**, or **GitHub Pages** (over HTTPS). Both `_headers` (Cloudflare Pages / Netlify) and `vercel.json` (Vercel) are included and configure `Access-Control-Allow-Origin: *` on:

- `/agent-manifest.json`
- `/tariff_bridge.network.json`
- `/links.json`
- `/agent-mcp.json`
- `/.well-known/nsdeploy.json` and `/.well-known/nsdeploy-agent.json`
- `/bridge/agent-manifest.json`, `/bridge/bridge-actions.js`, and `/bridge/action-bridge.html`

## Limitations & Disclaimer

- Informational customs estimate only; not a binding CBP/HMRC/TARIC ruling or legal/tax advice.
- Cannot file customs declarations, calculate AD/CVD or excise taxes, collect payments, or buy shipping labels.
- Static hosting with visitor-supplied LLM credentials (BYOK); the network file and agent instructions are public by design.
