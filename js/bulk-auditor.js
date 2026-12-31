// Browser-Local Bulk CSV Multi-SKU Landed-Cost & Margin Auditor
// Pure zero-dependency ESM: runs 100% locally in browser memory.
// Supplier names, internal SKUs, and retail prices never leave the browser.

import { TariffEngine } from "./tariff-engine.js";
import { DEFAULT_FX_RATES } from "./tariff-data.js";

export const SAMPLE_STORE_CSV = [
  "sku,supplier,origin,destination,category,qty,unit_fob_usd,shipping_usd,retail_usd",
  "STR-EU-01,Shenzhen Harbor OEM,CN,EU,baby_strollers,3,58,42,165",
  "PB-US-20,Dongguan CellTech,CN,US,power_banks,20,19,85,49",
  "AUD-UK-04,Hanoi Acoustics,VN,UK,electronics_audio,4,44,28,119",
  "COF-JP-06,Portland Roasters,US,JP,specialty_coffee,6,12,24,26",
  "LEG-US-50,Ho Chi Minh Knit,VN,US,athleisure_leggings,50,11.5,140,48",
  "BAG-JP-02,Guangzhou Leather Co,CN,JP,leather_handbags,2,46,26,135",
  "GAN-EU-10,Shenzhen PowerLab,CN,EU,usb_chargers,10,14.5,25,39",
  "TOY-CA-08,Ningbo PlayWorks,CN,CA,baby_toys,8,14,32,38",
].join("\n");

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export class BulkSkuAuditor {
  /**
   * Audit a multi-SKU CSV string locally in browser memory.
   */
  static auditCsv(csvText, fxRates = DEFAULT_FX_RATES, minMarginPct = 40) {
    const rawLines = String(csvText || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (rawLines.length < 2) {
      return { ok: false, reason: "Provide a CSV header row plus at least one SKU row." };
    }

    const headers = parseCsvLine(rawLines[0]).map((h) => h.toLowerCase());
    const idx = (name) => headers.indexOf(name);
    const reqCols = ["origin", "destination", "category", "qty", "unit_fob_usd"];
    for (const col of reqCols) {
      if (idx(col) === -1) {
        return { ok: false, reason: `Missing required CSV column "${col}". Required: ${reqCols.join(", ")}.` };
      }
    }

    const rows = [];
    const errors = [];
    let totalFobUsd = 0;
    let totalImportChargesUsd = 0;
    let totalLandedUsd = 0;
    let totalRevenueUsd = 0;
    let totalProfitUsd = 0;
    let cliffAlertCount = 0;
    let recallAlertCount = 0;
    let lowMarginCount = 0;

    for (let r = 1; r < rawLines.length; r++) {
      const cols = parseCsvLine(rawLines[r]);
      const sku = idx("sku") >= 0 ? cols[idx("sku")] || `SKU-${r}` : `SKU-${r}`;
      const supplier = idx("supplier") >= 0 ? cols[idx("supplier")] || "" : "";
      const params = {
        origin: (cols[idx("origin")] || "").toUpperCase(),
        destination: (cols[idx("destination")] || "").toUpperCase(),
        category: cols[idx("category")] || "",
        quantity: parseInt(cols[idx("qty")] || "1", 10),
        unitFobUsd: parseFloat(cols[idx("unit_fob_usd")] || "0"),
        shippingUsd: idx("shipping_usd") >= 0 ? parseFloat(cols[idx("shipping_usd")] || "0") : 0,
        insuranceUsd: idx("insurance_usd") >= 0 ? parseFloat(cols[idx("insurance_usd")] || "0") : 0,
      };
      const retailUsd = idx("retail_usd") >= 0 ? parseFloat(cols[idx("retail_usd")] || "0") : 0;

      const quote = TariffEngine.calculateLandedCost(params, fxRates);
      if (!quote.ok) {
        errors.push({ row: r + 1, sku, reason: quote.reason });
        continue;
      }
      const cliff = TariffEngine.analyzeDeMinimisCliff(params, fxRates);
      const b = quote.breakdown;
      const unitProfitUsd = retailUsd > 0 ? round2(retailUsd - b.landedUnitCostUsd) : null;
      const grossMarginPct = retailUsd > 0 ? round2((unitProfitUsd / retailUsd) * 100) : null;
      const batchRevenueUsd = retailUsd > 0 ? round2(retailUsd * params.quantity) : 0;
      const batchProfitUsd = retailUsd > 0 ? round2(unitProfitUsd * params.quantity) : 0;

      const isCliffAlert = cliff.ok && (cliff.status === "cliff_crossed_splittable" || cliff.status === "near_cliff_below" || cliff.status === "excluded");
      const isLowMargin = grossMarginPct !== null && grossMarginPct < minMarginPct;
      const isRecallFlag = Boolean(quote.category.recallCheckRecommended);

      if (isCliffAlert) cliffAlertCount++;
      if (isRecallFlag) recallAlertCount++;
      if (isLowMargin) lowMarginCount++;

      totalFobUsd = round2(totalFobUsd + b.goodsFobUsd);
      totalImportChargesUsd = round2(totalImportChargesUsd + b.totalImportChargesUsd);
      totalLandedUsd = round2(totalLandedUsd + b.totalLandedCostUsd);
      totalRevenueUsd = round2(totalRevenueUsd + batchRevenueUsd);
      totalProfitUsd = round2(totalProfitUsd + batchProfitUsd);

      rows.push({
        sku,
        supplier,
        origin: params.origin,
        destination: params.destination,
        category: params.category,
        categoryName: quote.category.name,
        hs6: quote.category.hs6,
        quantity: params.quantity,
        unitFobUsd: params.unitFobUsd,
        landedUnitCostUsd: b.landedUnitCostUsd,
        totalImportChargesUsd: b.totalImportChargesUsd,
        totalLandedCostUsd: b.totalLandedCostUsd,
        effectiveImportBurdenPct: b.effectiveImportBurdenPct,
        retailUsd: retailUsd > 0 ? retailUsd : null,
        unitProfitUsd,
        grossMarginPct,
        batchProfitUsd: retailUsd > 0 ? batchProfitUsd : null,
        cliffStatus: cliff.ok ? cliff.status : "unknown",
        cliffHeadline: cliff.ok ? cliff.headline : "",
        isCliffAlert,
        isLowMargin,
        isRecallFlag,
      });
    }

    if (!rows.length) {
      return { ok: false, reason: errors[0]?.reason || "No valid SKU rows parsed.", errors };
    }

    const portfolioMarginPct = totalRevenueUsd > 0 ? round2((totalProfitUsd / totalRevenueUsd) * 100) : null;

    return {
      ok: true,
      summary: {
        skuCount: rows.length,
        errorCount: errors.length,
        totalFobUsd,
        totalImportChargesUsd,
        totalLandedUsd,
        totalRevenueUsd,
        totalProfitUsd,
        portfolioMarginPct,
        cliffAlertCount,
        recallAlertCount,
        lowMarginCount,
      },
      rows,
      errors,
    };
  }

  /**
   * Export audit results to CSV. When redactPrivate is true, supplier names, internal SKUs,
   * and retail margin targets are stripped before export.
   */
  static toCsv(auditResult, { redactPrivate = false } = {}) {
    if (!auditResult?.ok) return "";
    const cols = redactPrivate
      ? ["row_id", "origin", "destination", "hs6", "category", "qty", "unit_fob_usd", "landed_unit_usd", "import_charges_usd", "total_landed_usd", "burden_pct", "cliff_status"]
      : ["sku", "supplier", "origin", "destination", "hs6", "category", "qty", "unit_fob_usd", "landed_unit_usd", "import_charges_usd", "total_landed_usd", "burden_pct", "retail_usd", "unit_profit_usd", "gross_margin_pct", "cliff_status"];

    const csvEsc = (v) => {
      const s = v === null || v === undefined ? "" : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const lines = [cols.join(",")];
    auditResult.rows.forEach((r, i) => {
      const vals = redactPrivate
        ? [`ROW-${i + 1}`, r.origin, r.destination, r.hs6, r.category, r.quantity, r.unitFobUsd, r.landedUnitCostUsd, r.totalImportChargesUsd, r.totalLandedCostUsd, r.effectiveImportBurdenPct, r.cliffStatus]
        : [r.sku, r.supplier, r.origin, r.destination, r.hs6, r.category, r.quantity, r.unitFobUsd, r.landedUnitCostUsd, r.totalImportChargesUsd, r.totalLandedCostUsd, r.effectiveImportBurdenPct, r.retailUsd ?? "", r.unitProfitUsd ?? "", r.grossMarginPct ?? "", r.cliffStatus];
      lines.push(vals.map(csvEsc).join(","));
    });
    return lines.join("\n");
  }
}
