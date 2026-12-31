// TariffBridge Workbench Application
// Exports App with static App.page so index.html controls, site-actions.js, and site.js
// all execute the exact same deterministic business rules and share one state store.

import {
  CORRIDORS,
  CATEGORIES,
  ORIGINS,
  DEFAULT_FX_RATES,
  FX_REFERENCE_DATE,
  SITE_FACTS,
  fetchLiveFxRates,
} from "./tariff-data.js";
import { TariffEngine } from "./tariff-engine.js";
import { BulkSkuAuditor, SAMPLE_STORE_CSV } from "./bulk-auditor.js";
import { MONETIZATION_CONFIG } from "./monetization-config.js";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtUsd(n) {
  return `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export class TariffDeskPage {
  constructor() {
    this.fx = {
      source: "Embedded reference rates (initial)",
      live: false,
      asOf: FX_REFERENCE_DATE,
      rates: { ...DEFAULT_FX_RATES },
    };

    // Active public shipment parameters (readable/updatable by the agent)
    this.shipment = {
      origin: "CN",
      destination: "EU",
      category: "baby_strollers",
      quantity: 3,
      unitFobUsd: 58,
      shippingUsd: 42,
      insuranceUsd: 6,
    };

    this.version = 1;

    // Browser-local Confidential Trade-Secret Vault (NEVER exposed to bridge or partner requests)
    this.privateVault = {
      supplierName: "",
      internalSku: "",
      targetRetailUsd: 165,
      minGrossMarginPct: 45,
    };

    this.dossiers = [];
    this.egressLog = [
      {
        at: new Date().toISOString().slice(11, 19) + " UTC",
        target: "Browser-local workbench",
        sent: "No external peer contacted yet.",
        blocked: "supplierName, internalSku, targetRetailUsd, minGrossMarginPct (locked locally)",
      },
    ];
    this.signingKeyPair = null;
    this.dossierCounter = 0;
    this.categoryFilter = "";
    this.lastBulkAudit = null;
    this.rulesetSha256 = null;
  }

  corridorCodes() {
    return Object.keys(CORRIDORS);
  }

  originCodes() {
    return ORIGINS.map((o) => o.code);
  }

  categoryIds() {
    return Object.keys(CATEGORIES);
  }

  /**
   * Read-only snapshot of public catalog, active shipment, latest calculation,
   * de minimis cliff status, FX metadata, and sealed dossier summaries.
   * Private vault secrets (supplierName, internalSku) are NEVER returned here.
   */
  getState() {
    const quote = TariffEngine.calculateLandedCost(this.shipment, this.fx.rates);
    const cliff = TariffEngine.analyzeDeMinimisCliff(this.shipment, this.fx.rates);
    return {
      site: SITE_FACTS,
      fx: {
        source: this.fx.source,
        live: this.fx.live,
        asOf: this.fx.asOf,
        rates: { ...this.fx.rates },
      },
      shipment: { ...this.shipment, version: this.version },
      expectedVersion: this.version,
      currentQuote: quote,
      currentCliff: cliff,
      corridors: TariffEngine.listCorridors(),
      categories: TariffEngine.listCategories(),
      origins: TariffEngine.listOrigins(),
      sealedDossiers: this.dossiers.map((d) => ({
        dossierId: d.payload.dossierId,
        shipmentLabel: d.payload.shipmentLabel,
        sealedAt: d.payload.sealedAt,
        corridor: `${d.payload.input.origin} -> ${d.payload.input.destination}`,
        category: d.payload.category.name,
        totalLandedCostUsd: d.payload.breakdown.totalLandedCostUsd,
        sha256: d.sha256,
        algorithm: d.algorithm,
      })),
      privateVaultStatus: {
        redactedFromAgentsAndPeers: true,
        fieldsLockedLocally: ["supplierName", "internalSku", "targetRetailUsd", "minGrossMarginPct"],
        hasSupplierName: Boolean(this.privateVault.supplierName.trim()),
        hasInternalSku: Boolean(this.privateVault.internalSku.trim()),
      },
    };
  }

  /**
   * Pure read-only quote calculation for arbitrary parameters.
   */
  calculateQuote(args) {
    const quote = TariffEngine.calculateLandedCost(args, this.fx.rates);
    if (!quote.ok) return quote;
    const cliff = TariffEngine.analyzeDeMinimisCliff(args, this.fx.rates);
    return {
      ...quote,
      cliff,
      fxSource: this.fx.source,
      fxAsOf: this.fx.asOf,
    };
  }

  /**
   * Pure read-only de minimis cliff analysis.
   */
  checkDeMinimisCliff(args) {
    return TariffEngine.analyzeDeMinimisCliff(args, this.fx.rates);
  }

  /**
   * Pure read-only corridor comparison across all destinations.
   */
  compareAllCorridors(args) {
    return TariffEngine.compareCorridors(args, this.fx.rates);
  }

  /**
   * Reversible write: updates active workbench shipment inputs and re-renders.
   */
  updateShipmentPlan(args) {
    const merged = {
      origin: args.origin ?? this.shipment.origin,
      destination: args.destination ?? this.shipment.destination,
      category: args.category ?? this.shipment.category,
      quantity: args.quantity ?? this.shipment.quantity,
      unitFobUsd: args.unitFobUsd ?? this.shipment.unitFobUsd,
      shippingUsd: args.shippingUsd ?? this.shipment.shippingUsd,
      insuranceUsd: args.insuranceUsd ?? this.shipment.insuranceUsd,
    };
    const check = TariffEngine.validateInput(merged);
    if (!check.ok) {
      return check;
    }
    this.shipment = check.normalized;
    this.version += 1;
    this.render();
    const quote = TariffEngine.calculateLandedCost(this.shipment, this.fx.rates);
    const cliff = TariffEngine.analyzeDeMinimisCliff(this.shipment, this.fx.rates);
    return {
      ok: true,
      version: this.version,
      expectedVersion: this.version,
      shipment: { ...this.shipment },
      quote,
      cliff,
    };
  }

  /**
   * Read-only validation check for sealing a dossier. Called both before the confirmation
   * dialog (site.js reviewDetails) and inside sealDossier().
   */
  checkDossier(args) {
    if (!args || typeof args !== "object") {
      return { ok: false, reason: "Missing dossier sealing parameters." };
    }
    const label = String(args.shipmentLabel || "").trim();
    if (!label || label.length > 100) {
      return { ok: false, field: "shipmentLabel", reason: "Provide a shipmentLabel between 1 and 100 characters." };
    }
    if (args.expectedVersion !== undefined && args.expectedVersion !== this.version) {
      return {
        ok: false,
        field: "expectedVersion",
        reason: `Shipment state changed (expected version ${args.expectedVersion}, current version is ${this.version}). Read website_get_desk_state again before sealing.`,
      };
    }
    const quote = TariffEngine.calculateLandedCost(this.shipment, this.fx.rates);
    if (!quote.ok) {
      return quote;
    }
    if (args.expectedLandedTotalUsd !== undefined) {
      const diff = Math.abs(Number(args.expectedLandedTotalUsd) - quote.breakdown.totalLandedCostUsd);
      if (diff > 0.5) {
        return {
          ok: false,
          field: "expectedLandedTotalUsd",
          reason: `Landed total changed: expected $${Number(args.expectedLandedTotalUsd).toFixed(2)}, current total is $${quote.breakdown.totalLandedCostUsd.toFixed(2)}.`,
        };
      }
    }
    const cliff = TariffEngine.analyzeDeMinimisCliff(this.shipment, this.fx.rates);
    return {
      ok: true,
      shipmentLabel: label,
      notes: String(args.complianceNotes || "").trim().slice(0, 400),
      quote,
      cliff,
      version: this.version,
    };
  }

  /**
   * Irreversible action: seals a cryptographically signed (SHA-256 + ECDSA P-256)
   * customs landed-cost dossier with all private vault secrets stripped.
   */
  async sealDossier(args) {
    const check = this.checkDossier(args);
    if (!check.ok) {
      return check;
    }
    this.dossierCounter += 1;
    const dossierId = `TB-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${String(this.dossierCounter).padStart(3, "0")}`;
    const payload = {
      schema: "tariffbridge.dossier.v1",
      dossierId,
      shipmentLabel: check.shipmentLabel,
      sealedAt: new Date().toISOString(),
      fxSource: this.fx.source,
      fxAsOf: this.fx.asOf,
      input: check.quote.input,
      corridor: check.quote.corridor,
      category: check.quote.category,
      breakdown: check.quote.breakdown,
      cliffHeadline: check.cliff.ok ? check.cliff.headline : "",
      complianceNotes: check.notes,
      privacyAttestation: "Browser-local supplier name, SKU code, and retail margin target were excluded before hashing.",
      disclaimer: SITE_FACTS.disclaimer,
    };

    const sealed = await TariffEngine.sealDossierCrypto(payload, this.signingKeyPair);
    this.dossiers.unshift(sealed);
    this.egressLog.unshift({
      at: new Date().toISOString().slice(11, 19) + " UTC",
      target: `Local Dossier Seal (${dossierId})`,
      sent: `${payload.input.origin}->${payload.input.destination} | ${payload.category.hs6} | Landed ${fmtUsd(payload.breakdown.totalLandedCostUsd)}`,
      blocked: "supplierName, internalSku, targetRetailUsd, minGrossMarginPct (stripped)",
    });
    this.render();
    return {
      ok: true,
      dossierId,
      shipmentLabel: payload.shipmentLabel,
      algorithm: sealed.algorithm,
      sha256: sealed.sha256,
      totalLandedCostUsd: payload.breakdown.totalLandedCostUsd,
      landedUnitCostUsd: payload.breakdown.landedUnitCostUsd,
      privacyAttestation: payload.privacyAttestation,
    };
  }

  /**
   * Initialize browser DOM bindings and fetch live FX rates asynchronously.
   */
  mountDom() {
    if (typeof document === "undefined") return;
    this.populateSelects();
    this.bindEvents();
    this.render();
    this.refreshLiveFx();
    this.computeAndDisplayRulesetPin();
    this.renderMonetizationSlot();
  }

  async computeAndDisplayRulesetPin() {
    const el = document.querySelector("#oracle-pin-status");
    try {
      const canonical = TariffEngine.canonicalJson({
        version: SITE_FACTS.rulesetVersion,
        corridors: CORRIDORS,
        categories: CATEGORIES,
      });
      this.rulesetSha256 = await TariffEngine.sha256Hex(canonical);
      if (el) {
        el.innerHTML = `Pinned Ruleset <code>${esc(SITE_FACTS.rulesetVersion)}</code> · SHA-256 <code>${esc(this.rulesetSha256.slice(0, 18))}…</code> · Peer: <a href="${esc(SITE_FACTS.partners.dutyRulesOracle.url)}" target="_blank" rel="noopener">DutyRules Oracle ↗</a>`;
      }
    } catch {
      if (el) el.textContent = "Ruleset pin unavailable in this browser context.";
    }
  }

  renderMonetizationSlot() {
    const slot = document.querySelector("#commercial-ops-slot");
    if (!slot) return;
    if (!MONETIZATION_CONFIG.enabled) {
      slot.hidden = true;
      return;
    }
    slot.hidden = false;
    const links = MONETIZATION_CONFIG.affiliates.filter((a) => a.url);
    slot.innerHTML = links.map((a) => `<a class="btn-chip" href="${esc(a.url)}" target="_blank" rel="noopener sponsored">${esc(a.label)}</a>`).join("");
  }

  async refreshLiveFx() {
    const badge = document.querySelector("#fx-status");
    if (badge) badge.textContent = "Fetching live ECB / market FX rates…";
    const fx = await fetchLiveFxRates();
    this.fx = fx;
    this.render();
  }

  populateSelects() {
    const originSel = document.querySelector("#inp-origin");
    const destSel = document.querySelector("#inp-destination");
    const catSel = document.querySelector("#inp-category");
    if (!originSel || !destSel || !catSel) return;

    originSel.innerHTML = ORIGINS.map(
      (o) => `<option value="${esc(o.code)}">${esc(o.code)} — ${esc(o.name)}</option>`,
    ).join("");

    destSel.innerHTML = Object.values(CORRIDORS).map(
      (c) => `<option value="${esc(c.code)}">${esc(c.code)} — ${esc(c.name)} (${esc(c.currency)})</option>`,
    ).join("");

    catSel.innerHTML = Object.values(CATEGORIES)
      .filter((c) => {
        const q = this.categoryFilter.trim().toLowerCase();
        if (!q) return true;
        return c.name.toLowerCase().includes(q) || c.hs6.includes(q) || c.group.toLowerCase().includes(q) || c.id.includes(q);
      })
      .map((c) => `<option value="${esc(c.id)}">HS ${esc(c.hs6)} — ${esc(c.name)} (${esc(c.group)})</option>`)
      .join("");
    if (catSel.options.length && ![...catSel.options].some((o) => o.value === this.shipment.category)) {
      this.shipment.category = catSel.options[0].value;
    }
    catSel.value = this.shipment.category;
  }

  bindEvents() {
    const form = document.querySelector("#shipment-form");
    if (form) {
      form.addEventListener("input", () => this.readShipmentForm());
      form.addEventListener("change", () => this.readShipmentForm());
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        this.readShipmentForm();
      });
    }

    const vaultForm = document.querySelector("#vault-form");
    if (vaultForm) {
      vaultForm.addEventListener("input", () => {
        this.privateVault.supplierName = document.querySelector("#vault-supplier")?.value || "";
        this.privateVault.internalSku = document.querySelector("#vault-sku")?.value || "";
        this.privateVault.targetRetailUsd = Number(document.querySelector("#vault-retail")?.value || 0);
        this.privateVault.minGrossMarginPct = Number(document.querySelector("#vault-margin")?.value || 0);
        this.renderMarginCard();
      });
    }

    document.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = btn.getAttribute("data-preset");
        if (preset === "stroller-eu") {
          this.updateShipmentPlan({ origin: "CN", destination: "EU", category: "baby_strollers", quantity: 3, unitFobUsd: 58, shippingUsd: 42, insuranceUsd: 6 });
        } else if (preset === "powerbank-us") {
          this.updateShipmentPlan({ origin: "CN", destination: "US", category: "power_banks", quantity: 20, unitFobUsd: 19, shippingUsd: 85, insuranceUsd: 12 });
        } else if (preset === "coffee-jp") {
          this.updateShipmentPlan({ origin: "US", destination: "JP", category: "specialty_coffee", quantity: 6, unitFobUsd: 12, shippingUsd: 24, insuranceUsd: 2 });
        } else if (preset === "audio-uk") {
          this.updateShipmentPlan({ origin: "VN", destination: "UK", category: "electronics_audio", quantity: 4, unitFobUsd: 44, shippingUsd: 28, insuranceUsd: 4 });
        }
      });
    });

    const sealBtn = document.querySelector("#btn-seal-dossier");
    if (sealBtn) {
      sealBtn.addEventListener("click", async () => {
        const labelInput = document.querySelector("#inp-dossier-label");
        const label = (labelInput?.value || "").trim() || `${this.shipment.origin}→${this.shipment.destination} ${CATEGORIES[this.shipment.category].hs6} Quote`;
        const res = await this.sealDossier({
          shipmentLabel: label,
          expectedVersion: this.version,
        });
        const msg = document.querySelector("#dossier-feedback");
        if (msg) {
          msg.textContent = res.ok
            ? `Sealed ${res.dossierId} (${res.algorithm}) — SHA-256 ${res.sha256.slice(0, 16)}…`
            : `Could not seal: ${res.reason}`;
        }
      });
    }

    const fxBtn = document.querySelector("#btn-refresh-fx");
    if (fxBtn) {
      fxBtn.addEventListener("click", () => this.refreshLiveFx());
    }

    const catSearch = document.querySelector("#inp-cat-search");
    if (catSearch) {
      catSearch.addEventListener("input", () => {
        this.categoryFilter = catSearch.value;
        this.populateSelects();
        this.render();
      });
    }

    const btnSampleCsv = document.querySelector("#btn-load-sample-csv");
    if (btnSampleCsv) {
      btnSampleCsv.addEventListener("click", () => {
        const ta = document.querySelector("#bulk-csv-input");
        if (ta) ta.value = SAMPLE_STORE_CSV;
        this.runBulkAudit();
      });
    }

    const btnRunBulk = document.querySelector("#btn-run-bulk");
    if (btnRunBulk) {
      btnRunBulk.addEventListener("click", () => this.runBulkAudit());
    }

    const fileCsv = document.querySelector("#bulk-csv-file");
    if (fileCsv) {
      fileCsv.addEventListener("change", async () => {
        const file = fileCsv.files?.[0];
        if (!file) return;
        const text = await file.text();
        const ta = document.querySelector("#bulk-csv-input");
        if (ta) ta.value = text;
        this.runBulkAudit();
      });
    }

    document.querySelector("#btn-export-bulk-full")?.addEventListener("click", () => this.downloadBulkCsv(false));
    document.querySelector("#btn-export-bulk-redacted")?.addEventListener("click", () => this.downloadBulkCsv(true));
  }

  runBulkAudit() {
    const ta = document.querySelector("#bulk-csv-input");
    const errEl = document.querySelector("#bulk-error");
    const res = BulkSkuAuditor.auditCsv(ta?.value || "", this.fx.rates, this.privateVault.minGrossMarginPct || 40);
    if (!res.ok) {
      if (errEl) errEl.textContent = res.reason;
      return;
    }
    if (errEl) errEl.textContent = res.errors.length ? `Parsed ${res.summary.skuCount} SKUs (${res.errors.length} skipped rows).` : "";
    this.lastBulkAudit = res;
    this.renderBulkResults(res);
  }

  renderBulkResults(res) {
    const kpiHost = document.querySelector("#bulk-kpis");
    const tbody = document.querySelector("#bulk-rows");
    const expRow = document.querySelector("#bulk-export-row");
    if (expRow) expRow.hidden = false;
    if (kpiHost) {
      const s = res.summary;
      kpiHost.innerHTML = `
        <div class="bulk-kpi"><span class="muted">SKUs Audited</span><strong>${s.skuCount}</strong></div>
        <div class="bulk-kpi"><span class="muted">Total Landed Cost</span><strong class="num">${esc(fmtUsd(s.totalLandedUsd))}</strong></div>
        <div class="bulk-kpi"><span class="muted">Total Import Charges</span><strong class="num">${esc(fmtUsd(s.totalImportChargesUsd))}</strong></div>
        <div class="bulk-kpi"><span class="muted">Portfolio Gross Margin</span><strong class="num ${s.portfolioMarginPct !== null && s.portfolioMarginPct < 40 ? "neg" : "pos"}">${s.portfolioMarginPct !== null ? `${s.portfolioMarginPct.toFixed(1)}%` : "—"}</strong></div>
        <div class="bulk-kpi"><span class="muted">Cliff / Recall / Low-Margin Flags</span><strong>${s.cliffAlertCount} / ${s.recallAlertCount} / ${s.lowMarginCount}</strong></div>
      `;
    }
    if (tbody) {
      tbody.innerHTML = res.rows.map((r) => {
        const flags = [];
        if (r.isCliffAlert) flags.push(`<span class="mini-flag flag-amber">Cliff</span>`);
        if (r.isRecallFlag) flags.push(`<span class="mini-flag flag-red">Recall Check</span>`);
        if (r.isLowMargin) flags.push(`<span class="mini-flag flag-red">Low Margin</span>`);
        return `
          <tr>
            <td><strong>${esc(r.sku)}</strong><br><span class="muted">${esc(r.supplier || "Local only")}</span></td>
            <td>${esc(r.origin)} → ${esc(r.destination)}<br><span class="muted">HS ${esc(r.hs6)}</span></td>
            <td class="num">${r.quantity} × ${esc(fmtUsd(r.unitFobUsd))}</td>
            <td class="num">${esc(fmtUsd(r.landedUnitCostUsd))}</td>
            <td class="num">${esc(fmtUsd(r.totalLandedCostUsd))}<br><span class="muted">+${r.effectiveImportBurdenPct.toFixed(1)}%</span></td>
            <td class="num ${r.isLowMargin ? "neg" : "pos"}">${r.grossMarginPct !== null ? `${r.grossMarginPct.toFixed(1)}%` : "—"}<br><span class="muted">${r.batchProfitUsd !== null ? esc(fmtUsd(r.batchProfitUsd)) : ""}</span></td>
            <td>${flags.length ? flags.join(" ") : `<span class="mini-flag flag-ok">Clean</span>`}</td>
          </tr>
        `;
      }).join("");
    }
  }

  downloadBulkCsv(redactPrivate) {
    if (!this.lastBulkAudit?.ok) return;
    const csv = BulkSkuAuditor.toCsv(this.lastBulkAudit, { redactPrivate });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = redactPrivate ? "tariffbridge-audit-redacted.csv" : "tariffbridge-audit-local.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  readShipmentForm() {
    const errEl = document.querySelector("#form-error");
    const candidate = {
      origin: document.querySelector("#inp-origin")?.value,
      destination: document.querySelector("#inp-destination")?.value,
      category: document.querySelector("#inp-category")?.value,
      quantity: parseInt(document.querySelector("#inp-qty")?.value || "1", 10),
      unitFobUsd: parseFloat(document.querySelector("#inp-fob")?.value || "0"),
      shippingUsd: parseFloat(document.querySelector("#inp-shipping")?.value || "0"),
      insuranceUsd: parseFloat(document.querySelector("#inp-insurance")?.value || "0"),
    };
    const res = this.updateShipmentPlan(candidate);
    if (errEl) {
      errEl.textContent = res.ok ? "" : res.reason;
    }
  }

  syncFormInputs() {
    const setVal = (sel, val) => {
      const el = document.querySelector(sel);
      if (el && document.activeElement !== el) el.value = String(val);
    };
    setVal("#inp-origin", this.shipment.origin);
    setVal("#inp-destination", this.shipment.destination);
    setVal("#inp-category", this.shipment.category);
    setVal("#inp-qty", this.shipment.quantity);
    setVal("#inp-fob", this.shipment.unitFobUsd);
    setVal("#inp-shipping", this.shipment.shippingUsd);
    setVal("#inp-insurance", this.shipment.insuranceUsd);
  }

  render() {
    if (typeof document === "undefined") return;
    this.syncFormInputs();

    const quote = TariffEngine.calculateLandedCost(this.shipment, this.fx.rates);
    const cliff = TariffEngine.analyzeDeMinimisCliff(this.shipment, this.fx.rates);
    const cmp = TariffEngine.compareCorridors(this.shipment, this.fx.rates);

    const fxBadge = document.querySelector("#fx-status");
    if (fxBadge) {
      fxBadge.textContent = this.fx.live
        ? `Live FX: ${this.fx.source} (${this.fx.asOf})`
        : `Reference FX (${this.fx.asOf}) — offline fallback active`;
      fxBadge.dataset.live = String(this.fx.live);
    }

    if (!quote.ok) return;
    const b = quote.breakdown;
    const c = quote.corridor;
    const cat = quote.category;

    const setText = (id, text) => {
      const el = document.querySelector(id);
      if (el) el.textContent = text;
    };

    setText("#kpi-landed-total", fmtUsd(b.totalLandedCostUsd));
    setText("#kpi-landed-local", `${c.symbol}${b.totalLandedCostLocal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${c.currency} (1 USD = ${c.fxRatePerUsd} ${c.currency})`);
    setText("#kpi-unit-landed", fmtUsd(b.landedUnitCostUsd));
    setText("#kpi-unit-delta", `+${fmtUsd(b.landedUnitCostUsd - this.shipment.unitFobUsd)} above FOB`);
    setText("#kpi-import-charges", fmtUsd(b.totalImportChargesUsd));
    setText("#kpi-burden-pct", `${b.effectiveImportBurdenPct.toFixed(1)}% of goods FOB`);
    setText("#kpi-hs-code", `HS ${cat.hs6}`);
    setText("#kpi-duty-summary", b.dutyExempt ? "Duty-exempt (de minimis)" : `MFN ${b.baseMfnRatePct}%${b.surchargeRatePct > 0 ? ` + Sec.301 ${b.surchargeRatePct}%` : ""}`);

    // De minimis cliff banner
    const cliffBox = document.querySelector("#cliff-banner");
    if (cliffBox && cliff.ok) {
      cliffBox.dataset.status = cliff.status;
      cliffBox.innerHTML = `
        <div class="cliff-title">${esc(cliff.headline)}</div>
        <p class="cliff-rec">${esc(cliff.recommendation)}</p>
      `;
    }

    // Waterfall SVG
    this.renderWaterfallSvg(quote);

    // Line-item breakdown table
    const tbody = document.querySelector("#breakdown-rows");
    if (tbody) {
      const rows = [
        ["Goods Value (FOB)", `${this.shipment.quantity} × ${fmtUsd(this.shipment.unitFobUsd)}`, fmtUsd(b.goodsFobUsd)],
        ["International Freight + Insurance", `Freight ${fmtUsd(b.shippingUsd)} + Ins. ${fmtUsd(b.insuranceUsd)}`, fmtUsd(b.shippingUsd + b.insuranceUsd)],
        [`Customs Valuation (${c.valuationBasis})`, `${c.symbol}${b.customsValueLocal.toFixed(2)} ${c.currency}`, fmtUsd(b.customsValueUsd)],
        ["Base MFN Customs Duty", b.dutyExempt ? "Exempt under de minimis" : `${b.baseMfnRatePct}% on ${c.valuationBasis}`, fmtUsd(b.baseDutyUsd)],
        ...(b.surchargeRatePct > 0 ? [["US Section 301 CN Surcharge", `${b.surchargeRatePct}% on FOB`, fmtUsd(b.surchargeDutyUsd)]] : []),
        [b.taxName, b.taxExempt ? "Exempt" : `${b.vatRatePct}% on ${c.valuationBasis}${CORRIDORS[c.code].vatIncludesDuty ? " + Duty" : ""}`, fmtUsd(b.vatUsd)],
        ...(b.mpfUsd > 0 ? [["US Merchandise Processing Fee (MPF)", "0.3464% (min $32.71)", fmtUsd(b.mpfUsd)]] : []),
        ["Est. Carrier Brokerage / Disbursement", b.brokerageUsd === 0 ? "Waived under informal exemption" : "Express clearance estimate", fmtUsd(b.brokerageUsd)],
      ];
      tbody.innerHTML = rows.map(
        ([label, detail, amt]) => `<tr><td>${esc(label)}</td><td class="muted">${esc(detail)}</td><td class="num">${esc(amt)}</td></tr>`,
      ).join("") + `<tr class="total-row"><td><strong>Total Landed Cost</strong></td><td class="muted">${esc(c.authority)}</td><td class="num"><strong>${esc(fmtUsd(b.totalLandedCostUsd))}</strong></td></tr>`;
    }

    // Compliance & Statutory Source box
    const compEl = document.querySelector("#compliance-list");
    if (compEl) {
      const recallNote = cat.recallCheckRecommended
        ? `<li class="flag-warn"><strong>Recall screening recommended:</strong> Category flagged for consumer safety recalls. Ask the assistant to check the live <a href="${esc(SITE_FACTS.partners.recalled.url)}" target="_blank" rel="noopener">Recalled?</a> peer (CPSC / Health Canada) after your consent card.</li>`
        : "";
      compEl.innerHTML = recallNote
        + cat.complianceFlags.map((f) => `<li>${esc(f)}</li>`).join("")
        + `<li class="muted">Statutory source: <a href="${esc(c.sourceUrl)}" target="_blank" rel="noopener">${esc(c.authority)}</a> — ${esc(c.notes)}</li>`;
    }

    // Multi-corridor comparison chart
    if (cmp.ok) {
      this.renderCorridorComparison(cmp);
    }

    // Live <tariff-badge> preview sync
    const liveBadge = document.querySelector("#live-embed-badge");
    if (liveBadge) {
      liveBadge.setAttribute("origin", this.shipment.origin);
      liveBadge.setAttribute("destination", this.shipment.destination);
      liveBadge.setAttribute("category", this.shipment.category);
      liveBadge.setAttribute("quantity", String(this.shipment.quantity));
      liveBadge.setAttribute("unit-fob-usd", String(this.shipment.unitFobUsd));
      liveBadge.setAttribute("shipping-usd", String(this.shipment.shippingUsd));
      liveBadge.setAttribute("insurance-usd", String(this.shipment.insuranceUsd));
    }

    const embedCode = document.querySelector("#embed-snippet");
    if (embedCode) {
      embedCode.textContent = `<script type="module" src="./tariff-badge.js"></script>\n<tariff-badge origin="${this.shipment.origin}" destination="${this.shipment.destination}" category="${this.shipment.category}" quantity="${this.shipment.quantity}" unit-fob-usd="${this.shipment.unitFobUsd}" shipping-usd="${this.shipment.shippingUsd}"></tariff-badge>`;
    }

    this.renderMarginCard();
    this.renderDossiers();
  }

  renderWaterfallSvg(quote) {
    const host = document.querySelector("#waterfall-chart");
    if (!host) return;
    const b = quote.breakdown;
    const bars = [
      { label: "Goods FOB", val: b.goodsFobUsd, color: "#0f2942" },
      { label: "Freight+Ins", val: b.shippingUsd + b.insuranceUsd, color: "#335c81" },
      { label: "Duty+Sec301", val: b.totalDutyUsd, color: "#b45309" },
      { label: "VAT/GST", val: b.vatUsd, color: "#0d6e6e" },
      { label: "MPF+Broker", val: b.mpfUsd + b.brokerageUsd, color: "#64748b" },
      { label: "Landed", val: b.totalLandedCostUsd, color: "#155e75", isTotal: true },
    ];
    const maxVal = Math.max(b.totalLandedCostUsd, 1);
    const W = 640;
    const H = 220;
    const padL = 18;
    const padB = 34;
    const padT = 26;
    const plotH = H - padB - padT;
    const slotW = (W - padL * 2) / bars.length;

    let cumulative = 0;
    const rects = bars.map((bar, i) => {
      const x = padL + i * slotW + 10;
      const bw = slotW - 20;
      const h = Math.max(2, (bar.val / maxVal) * plotH);
      let y;
      if (bar.isTotal) {
        y = padT + plotH - h;
      } else {
        const topVal = cumulative + bar.val;
        y = padT + plotH - (topVal / maxVal) * plotH;
        cumulative = topVal;
      }
      const valText = `$${bar.val.toFixed(0)}`;
      return `
        <g>
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${bar.color}" />
          <text x="${(x + bw / 2).toFixed(1)}" y="${Math.max(14, y - 6).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#0f2942">${esc(valText)}</text>
          <text x="${(x + bw / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="11" fill="#475569">${esc(bar.label)}</text>
        </g>
      `;
    }).join("");

    host.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Landed cost waterfall chart in USD">
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padL}" y2="${padT + plotH}" stroke="#cbd5e1" stroke-width="1" />
        ${rects}
      </svg>
    `;
  }

  renderCorridorComparison(cmp) {
    const el = document.querySelector("#corridor-bars");
    if (!el) return;
    const maxCost = Math.max(...cmp.corridors.map((r) => r.totalLandedCostUsd), 1);
    el.innerHTML = cmp.corridors.map((r) => {
      const pct = Math.max(8, (r.totalLandedCostUsd / maxCost) * 100);
      const isActive = r.destination === this.shipment.destination;
      return `
        <div class="corridor-row ${isActive ? "active" : ""}">
          <div class="corridor-label">
            <strong>${esc(r.destination)}</strong>
            <span class="muted">${r.dutyExempt ? "Duty-free" : `Duty ${r.effectiveDutyRatePct}%`} · Tax ${r.vatRatePct}%</span>
          </div>
          <div class="corridor-track">
            <div class="corridor-fill" style="width:${pct.toFixed(1)}%"></div>
          </div>
          <div class="corridor-val num">${esc(fmtUsd(r.totalLandedCostUsd))}</div>
        </div>
      `;
    }).join("");
  }

  renderMarginCard() {
    const out = document.querySelector("#vault-margin-output");
    if (!out) return;
    const quote = TariffEngine.calculateLandedCost(this.shipment, this.fx.rates);
    if (!quote.ok) return;
    const unitLanded = quote.breakdown.landedUnitCostUsd;
    const retail = Number(this.privateVault.targetRetailUsd || 0);
    const minMargin = Number(this.privateVault.minGrossMarginPct || 0);
    if (retail <= 0) {
      out.innerHTML = `<p class="muted">Enter a target retail price above to compute browser-local net margin.</p>`;
      return;
    }
    const unitProfit = retail - unitLanded;
    const marginPct = (unitProfit / retail) * 100;
    const totalProfit = unitProfit * this.shipment.quantity;
    const pass = marginPct >= minMargin;
    const skuTag = this.privateVault.internalSku ? `SKU ${esc(this.privateVault.internalSku)} · ` : "";
    const supTag = this.privateVault.supplierName ? `Supplier "${esc(this.privateVault.supplierName)}" (redacted from agents)` : "Browser-only calculation";

    out.innerHTML = `
      <div class="vault-kpis">
        <div><span class="muted">Unit Gross Profit</span><strong class="num ${unitProfit < 0 ? "neg" : "pos"}">${esc(fmtUsd(unitProfit))}</strong></div>
        <div><span class="muted">Gross Margin</span><strong class="num ${pass ? "pos" : "neg"}">${marginPct.toFixed(1)}% ${pass ? "✓" : `(below ${minMargin}% target)`}</strong></div>
        <div><span class="muted">Batch Profit (${this.shipment.quantity}u)</span><strong class="num">${esc(fmtUsd(totalProfit))}</strong></div>
      </div>
      <p class="vault-privacy-note">${skuTag}${supTag}</p>
    `;
  }

  renderDossiers() {
    const listEl = document.querySelector("#dossier-ledger");
    if (listEl) {
      if (!this.dossiers.length) {
        listEl.innerHTML = `<p class="muted">No sealed dossiers yet. Seal the active quote above or ask the assistant to seal a customs dossier after your confirmation.</p>`;
      } else {
        listEl.innerHTML = this.dossiers.map((d, idx) => `
          <article class="dossier-card">
            <div class="dossier-head">
              <strong>${esc(d.payload.dossierId)} — ${esc(d.payload.shipmentLabel)}</strong>
              <span class="pill-ok">${esc(d.algorithm)}</span>
            </div>
            <p class="muted">${esc(d.payload.input.origin)} → ${esc(d.payload.input.destination)} · HS ${esc(d.payload.category.hs6)} · Landed <strong>${esc(fmtUsd(d.payload.breakdown.totalLandedCostUsd))}</strong> (${esc(fmtUsd(d.payload.breakdown.landedUnitCostUsd))}/unit)</p>
            <code class="hash-line">SHA-256: ${esc(d.sha256)}</code>
            <div class="dossier-actions">
              <button type="button" class="btn-secondary" data-verify="${idx}">Verify Integrity</button>
              <button type="button" class="btn-secondary" data-tamper="${idx}">Simulate 1-Byte Tamper</button>
              <button type="button" class="btn-secondary" data-download="${idx}">Download JSON</button>
              <span class="verify-status" id="verify-status-${idx}"></span>
            </div>
          </article>
        `).join("");

        listEl.querySelectorAll("[data-verify]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const idx = Number(btn.getAttribute("data-verify"));
            const res = await TariffEngine.verifyDossierCrypto(this.dossiers[idx]);
            const out = document.querySelector(`#verify-status-${idx}`);
            if (out) {
              out.textContent = res.valid ? "✓ Verified intact (digest & signature match)" : `✗ ${res.reason}`;
              out.className = `verify-status ${res.valid ? "pos" : "neg"}`;
            }
          });
        });

        listEl.querySelectorAll("[data-tamper]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const idx = Number(btn.getAttribute("data-tamper"));
            const clone = structuredClone(this.dossiers[idx]);
            clone.payload.breakdown.totalLandedCostUsd = Number((clone.payload.breakdown.totalLandedCostUsd + 0.01).toFixed(2));
            const res = await TariffEngine.verifyDossierCrypto(clone);
            const out = document.querySelector(`#verify-status-${idx}`);
            if (out) {
              out.textContent = res.valid ? "Unexpected pass" : `✗ Caught +$0.01 tamper: ${res.reason}`;
              out.className = "verify-status neg";
            }
          });
        });

        listEl.querySelectorAll("[data-download]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.getAttribute("data-download"));
            const d = this.dossiers[idx];
            const blob = new Blob([JSON.stringify(d, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${d.payload.dossierId}.json`;
            a.click();
            URL.revokeObjectURL(url);
          });
        });
      }
    }

    const logEl = document.querySelector("#egress-log");
    if (logEl) {
      logEl.innerHTML = this.egressLog.slice(0, 6).map(
        (e) => `<li><strong>${esc(e.at)}</strong> · ${esc(e.target)}<br><span class="muted">Sent: ${esc(e.sent)}</span><br><span class="pos">Kept local: ${esc(e.blocked)}</span></li>`,
      ).join("");
    }
  }
}

export class App {
  static CORRIDORS = CORRIDORS;
  static CATEGORIES = CATEGORIES;
  static ORIGINS = ORIGINS;
  static page = new TariffDeskPage();
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => App.page.mountDom());
  } else {
    App.page.mountDom();
  }
}
