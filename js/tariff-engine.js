// Pure deterministic landed-cost, de minimis cliff, corridor comparison,
// and Web Crypto SHA-256 / ECDSA P-256 dossier signing engine.
// Zero external dependencies; runs identically in Browser, Bridge iframe, and Node.js.

import { CORRIDORS, CATEGORIES, ORIGINS, DEFAULT_FX_RATES } from "./tariff-data.js";

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export class TariffEngine {
  static listCorridors() {
    return Object.values(CORRIDORS).map((c) => ({
      code: c.code,
      name: c.name,
      currency: c.currency,
      valuationBasis: c.valuationBasis,
      vatRatePct: round2(c.vatRate * 100),
      dutyDeMinimisLocal: c.dutyDeMinimisLocal,
      taxDeMinimisLocal: c.taxDeMinimisLocal,
      authority: c.authority,
      sourceUrl: c.sourceUrl,
    }));
  }

  static listCategories() {
    return Object.values(CATEGORIES).map((c) => ({
      id: c.id,
      name: c.name,
      hs6: c.hs6,
      recallCheckRecommended: c.recallCheckRecommended,
      complianceFlags: c.complianceFlags,
    }));
  }

  static listOrigins() {
    return ORIGINS.map((o) => ({ ...o }));
  }

  static validateInput(params) {
    if (!params || typeof params !== "object") {
      return { ok: false, reason: "Missing shipment parameters." };
    }
    const origin = String(params.origin || "").toUpperCase();
    const destination = String(params.destination || "").toUpperCase();
    const category = String(params.category || "");
    const quantity = Number(params.quantity);
    const unitFobUsd = Number(params.unitFobUsd);
    const shippingUsd = params.shippingUsd === undefined ? 0 : Number(params.shippingUsd);
    const insuranceUsd = params.insuranceUsd === undefined ? 0 : Number(params.insuranceUsd);

    if (!ORIGINS.some((o) => o.code === origin)) {
      return { ok: false, field: "origin", reason: `Unsupported origin "${origin}". Valid origins: ${ORIGINS.map((o) => o.code).join(", ")}.` };
    }
    if (!Object.hasOwn(CORRIDORS, destination)) {
      return { ok: false, field: "destination", reason: `Unsupported destination "${destination}". Valid destinations: ${Object.keys(CORRIDORS).join(", ")}.` };
    }
    if (origin === destination) {
      return { ok: false, field: "destination", reason: "Origin and destination cannot be the same country for cross-border import calculation." };
    }
    if (!Object.hasOwn(CATEGORIES, category)) {
      return { ok: false, field: "category", reason: `Unsupported category "${category}". Valid categories: ${Object.keys(CATEGORIES).join(", ")}.` };
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) {
      return { ok: false, field: "quantity", reason: "Quantity must be an integer between 1 and 100,000." };
    }
    if (!Number.isFinite(unitFobUsd) || unitFobUsd <= 0 || unitFobUsd > 1000000) {
      return { ok: false, field: "unitFobUsd", reason: "Unit FOB value (USD) must be greater than 0 and at most 1,000,000." };
    }
    if (!Number.isFinite(shippingUsd) || shippingUsd < 0 || shippingUsd > 500000) {
      return { ok: false, field: "shippingUsd", reason: "Shipping cost (USD) must be between 0 and 500,000." };
    }
    if (!Number.isFinite(insuranceUsd) || insuranceUsd < 0 || insuranceUsd > 100000) {
      return { ok: false, field: "insuranceUsd", reason: "Insurance cost (USD) must be between 0 and 100,000." };
    }

    return {
      ok: true,
      normalized: {
        origin,
        destination,
        category,
        quantity,
        unitFobUsd: round2(unitFobUsd),
        shippingUsd: round2(shippingUsd),
        insuranceUsd: round2(insuranceUsd),
      },
    };
  }

  /**
   * Compute full deterministic landed-cost breakdown.
   */
  static calculateLandedCost(params, fxRates = DEFAULT_FX_RATES) {
    const check = TariffEngine.validateInput(params);
    if (!check.ok) return check;

    const input = check.normalized;
    const corridor = CORRIDORS[input.destination];
    const cat = CATEGORIES[input.category];
    const fx = Number(fxRates?.[corridor.currency] || DEFAULT_FX_RATES[corridor.currency] || 1);

    const goodsFobUsd = round2(input.quantity * input.unitFobUsd);
    const cifUsd = round2(goodsFobUsd + input.shippingUsd + input.insuranceUsd);
    const customsValueUsd = corridor.valuationBasis === "FOB" ? goodsFobUsd : cifUsd;
    const customsValueLocal = round2(customsValueUsd * fx);
    const intrinsicLocal = round2(goodsFobUsd * fx);

    // Effective de minimis thresholds (handle Canada USMCA courier threshold and US CN-origin exclusion)
    let dutyThresholdLocal = corridor.dutyDeMinimisLocal;
    let taxThresholdLocal = corridor.taxDeMinimisLocal;
    let deMinimisReason = "";

    if (input.destination === "CA" && input.origin === "US") {
      dutyThresholdLocal = corridor.usmcaCourierDutyDeMinimisLocal;
      taxThresholdLocal = corridor.usmcaCourierTaxDeMinimisLocal;
      deMinimisReason = "US-to-Canada CUSMA courier thresholds (C$150 duty / C$40 tax) applied.";
    }

    let dutyExempt = false;
    let taxExempt = false;

    if (input.destination === "US" && input.origin === "CN" && corridor.cnOriginDeMinimisExcluded) {
      dutyExempt = false;
      taxExempt = false;
      deMinimisReason = "US Section 321 $800 de minimis is excluded for CN-origin goods subject to Section 301 / tariff proclamations.";
    } else if (input.destination === "EU" || input.destination === "UK") {
      // Intrinsic goods value determines duty exemption; VAT always applies from 0.
      dutyExempt = intrinsicLocal <= dutyThresholdLocal;
      taxExempt = false;
      deMinimisReason = dutyExempt
        ? `Intrinsic goods value (${corridor.symbol}${intrinsicLocal.toFixed(2)}) is within the ${corridor.symbol}${dutyThresholdLocal} duty-free threshold; import VAT still applies.`
        : `Intrinsic goods value (${corridor.symbol}${intrinsicLocal.toFixed(2)}) exceeds ${corridor.symbol}${dutyThresholdLocal}; full MFN duty and formal entry apply.`;
    } else if (input.destination === "CN") {
      // China postal exemption compares calculated tax vs ¥50, here general trade applies above ¥50.
      dutyExempt = customsValueLocal <= dutyThresholdLocal;
      taxExempt = customsValueLocal <= taxThresholdLocal;
    } else {
      dutyExempt = customsValueLocal <= dutyThresholdLocal;
      taxExempt = taxThresholdLocal > 0 && customsValueLocal <= taxThresholdLocal;
      if (dutyExempt) {
        deMinimisReason = `Customs value (${corridor.symbol}${customsValueLocal.toFixed(2)}) is at or below ${corridor.symbol}${dutyThresholdLocal} duty de minimis.`;
      }
    }

    const baseMfnRate = cat.mfnRates[input.destination] ?? 0;
    const surchargeRate = input.destination === "US" && input.origin === "CN" ? cat.usSection301CnRate : 0;
    const effectiveDutyRate = dutyExempt ? 0 : baseMfnRate + surchargeRate;

    const baseDutyUsd = dutyExempt ? 0 : round2(customsValueUsd * baseMfnRate);
    const surchargeDutyUsd = dutyExempt ? 0 : round2(customsValueUsd * surchargeRate);
    const totalDutyUsd = round2(baseDutyUsd + surchargeDutyUsd);

    const vatBaseUsd = corridor.vatIncludesDuty ? round2(customsValueUsd + totalDutyUsd) : customsValueUsd;
    const vatUsd = taxExempt ? 0 : round2(vatBaseUsd * corridor.vatRate);

    // US Merchandise Processing Fee applies on formal entries (non-exempt or > $2500 or CN Section 301)
    let mpfUsd = 0;
    if (input.destination === "US" && !dutyExempt) {
      const rawMpf = customsValueUsd * corridor.mpfRate;
      mpfUsd = round2(Math.min(corridor.mpfMaxUsd, Math.max(corridor.mpfMinUsd, rawMpf)));
    }

    const brokerageUsd = dutyExempt && taxExempt ? 0 : corridor.brokerageFeeUsd;
    const totalImportChargesUsd = round2(totalDutyUsd + vatUsd + mpfUsd + brokerageUsd);
    const totalLandedCostUsd = round2(cifUsd + totalImportChargesUsd);
    const totalLandedCostLocal = round2(totalLandedCostUsd * fx);
    const landedUnitCostUsd = round2(totalLandedCostUsd / input.quantity);
    const effectiveImportBurdenPct = goodsFobUsd > 0 ? round2((totalImportChargesUsd / goodsFobUsd) * 100) : 0;

    return {
      ok: true,
      input,
      corridor: {
        code: corridor.code,
        name: corridor.name,
        currency: corridor.currency,
        symbol: corridor.symbol,
        fxRatePerUsd: fx,
        valuationBasis: corridor.valuationBasis,
        authority: corridor.authority,
        sourceUrl: corridor.sourceUrl,
        notes: corridor.notes,
      },
      category: {
        id: cat.id,
        name: cat.name,
        hs6: cat.hs6,
        recallCheckRecommended: cat.recallCheckRecommended,
        complianceFlags: cat.complianceFlags,
      },
      breakdown: {
        goodsFobUsd,
        shippingUsd: input.shippingUsd,
        insuranceUsd: input.insuranceUsd,
        cifUsd,
        customsValueUsd,
        customsValueLocal,
        dutyExempt,
        taxExempt,
        dutyDeMinimisLocal: dutyThresholdLocal,
        dutyDeMinimisUsd: round2(dutyThresholdLocal / fx),
        deMinimisReason,
        baseMfnRatePct: round2(baseMfnRate * 100),
        surchargeRatePct: round2(surchargeRate * 100),
        effectiveDutyRatePct: round2(effectiveDutyRate * 100),
        baseDutyUsd,
        surchargeDutyUsd,
        totalDutyUsd,
        taxName: corridor.taxName,
        vatRatePct: round2(corridor.vatRate * 100),
        vatUsd,
        mpfUsd,
        brokerageUsd,
        totalImportChargesUsd,
        totalLandedCostUsd,
        totalLandedCostLocal,
        landedUnitCostUsd,
        effectiveImportBurdenPct,
      },
    };
  }

  /**
   * Analyze whether a shipment sits near or just above a duty de minimis cliff,
   * and compute split-shipment or unit-cap savings.
   */
  static analyzeDeMinimisCliff(params, fxRates = DEFAULT_FX_RATES) {
    const quote = TariffEngine.calculateLandedCost(params, fxRates);
    if (!quote.ok) return quote;

    const { input, corridor, breakdown } = quote;
    const thresholdUsd = breakdown.dutyDeMinimisUsd;
    const basisUsd = (input.destination === "EU" || input.destination === "UK")
      ? breakdown.goodsFobUsd
      : breakdown.customsValueUsd;

    if (input.destination === "US" && input.origin === "CN") {
      return {
        ok: true,
        status: "excluded",
        thresholdUsd,
        basisUsd,
        deltaUsd: round2(basisUsd - thresholdUsd),
        headline: "Section 321 de minimis excluded for CN-origin goods",
        recommendation: "Splitting parcels will not unlock the $800 US duty-free threshold for CN-origin Section 301 categories. Consider consolidating shipments to amortize the $32.71 minimum MPF and $18 brokerage fee across more units.",
        maxUnitsUnderThreshold: 0,
        splitOption: null,
      };
    }

    if (thresholdUsd <= 0) {
      return {
        ok: true,
        status: "no_threshold",
        thresholdUsd: 0,
        basisUsd,
        deltaUsd: basisUsd,
        headline: "No duty de minimis threshold in this corridor",
        recommendation: "Consolidate orders to reduce per-unit freight and brokerage overhead.",
        maxUnitsUnderThreshold: 0,
        splitOption: null,
      };
    }

    const deltaUsd = round2(basisUsd - thresholdUsd);
    const ratio = basisUsd / thresholdUsd;
    const maxUnitsUnder = Math.floor(thresholdUsd / input.unitFobUsd);

    let status = "above_threshold";
    let headline = `Above ${corridor.symbol}${breakdown.dutyDeMinimisLocal} (~$${thresholdUsd}) duty threshold by $${deltaUsd.toFixed(2)}`;
    let recommendation = "";
    let splitOption = null;

    if (deltaUsd <= 0 && ratio >= 0.8) {
      status = "near_cliff_below";
      headline = `Near de minimis cliff: only $${Math.abs(deltaUsd).toFixed(2)} below the ${corridor.symbol}${breakdown.dutyDeMinimisLocal} duty threshold`;
      recommendation = `FX movement of ${round2(((1 - ratio) * 100))}% or adding 1 unit could trigger ${breakdown.baseMfnRatePct}% duty plus formal clearance. Keep total intrinsic value at or below ${maxUnitsUnder} units.`;
    } else if (deltaUsd <= 0) {
      status = "safely_under";
      headline = `Safely under ${corridor.symbol}${breakdown.dutyDeMinimisLocal} (~$${thresholdUsd}) duty threshold`;
      recommendation = `Shipment qualifies for duty exemption. You have $${Math.abs(deltaUsd).toFixed(2)} of headroom before hitting the cliff.`;
    } else if (ratio <= 2.2 && input.quantity > 1 && maxUnitsUnder >= 1) {
      status = "cliff_crossed_splittable";
      const numParcels = Math.ceil(input.quantity / maxUnitsUnder);
      const perParcelQty = Math.ceil(input.quantity / numParcels);
      const singleParcelQuote = TariffEngine.calculateLandedCost({
        ...input,
        quantity: perParcelQty,
        shippingUsd: round2(input.shippingUsd / numParcels),
        insuranceUsd: round2(input.insuranceUsd / numParcels),
      }, fxRates);

      if (singleParcelQuote.ok) {
        const splitLandedTotal = round2(singleParcelQuote.breakdown.totalLandedCostUsd * numParcels);
        const netDelta = round2(breakdown.totalLandedCostUsd - splitLandedTotal);
        splitOption = {
          parcels: numParcels,
          unitsPerParcel: perParcelQty,
          estimatedSplitLandedUsd: splitLandedTotal,
          estimatedSavingsUsd: netDelta,
          worthSplitting: netDelta > 0,
        };
        recommendation = netDelta > 0
          ? `Splitting into ${numParcels} separate consignments (<= ${maxUnitsUnder} units each, if shipped on distinct orders) could save ~$${netDelta.toFixed(2)} in duties (subject to carrier shipping minimums and customs anti-splitting rules).`
          : `Although above the threshold, splitting into ${numParcels} parcels would cost $${Math.abs(netDelta).toFixed(2)} more due to duplicated brokerage/freight. Keep consolidated.`;
      }
    } else {
      recommendation = `Shipment is well above the ${corridor.symbol}${breakdown.dutyDeMinimisLocal} threshold. Consolidate freight to lower per-unit landed cost ($${breakdown.landedUnitCostUsd.toFixed(2)}/unit).`;
    }

    return {
      ok: true,
      status,
      thresholdLocal: breakdown.dutyDeMinimisLocal,
      thresholdCurrency: corridor.currency,
      thresholdUsd,
      basisUsd,
      deltaUsd,
      maxUnitsUnderThreshold: maxUnitsUnder,
      headline,
      recommendation,
      splitOption,
    };
  }

  /**
   * Compare landed costs across all valid destination corridors for a given origin & product.
   */
  static compareCorridors(params, fxRates = DEFAULT_FX_RATES) {
    const origin = String(params?.origin || "CN").toUpperCase();
    const results = [];
    for (const destCode of Object.keys(CORRIDORS)) {
      if (destCode === origin) continue;
      const q = TariffEngine.calculateLandedCost({ ...params, origin, destination: destCode }, fxRates);
      if (!q.ok) return q;
      results.push({
        destination: destCode,
        destinationName: q.corridor.name,
        currency: q.corridor.currency,
        dutyExempt: q.breakdown.dutyExempt,
        effectiveDutyRatePct: q.breakdown.effectiveDutyRatePct,
        vatRatePct: q.breakdown.vatRatePct,
        totalDutyUsd: q.breakdown.totalDutyUsd,
        vatUsd: q.breakdown.vatUsd,
        totalImportChargesUsd: q.breakdown.totalImportChargesUsd,
        totalLandedCostUsd: q.breakdown.totalLandedCostUsd,
        landedUnitCostUsd: q.breakdown.landedUnitCostUsd,
        effectiveImportBurdenPct: q.breakdown.effectiveImportBurdenPct,
      });
    }
    results.sort((a, b) => a.totalLandedCostUsd - b.totalLandedCostUsd);
    return {
      ok: true,
      origin,
      category: params.category,
      quantity: params.quantity,
      unitFobUsd: params.unitFobUsd,
      corridors: results,
      lowestCostCorridor: results[0]?.destination || null,
      highestCostCorridor: results[results.length - 1]?.destination || null,
    };
  }

  /**
   * Deterministic canonical JSON stringification (sorted keys) for SHA-256 verification.
   */
  static canonicalJson(value) {
    if (value === null || typeof value !== "object") {
      return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
      return "[" + value.map((v) => TariffEngine.canonicalJson(v)).join(",") + "]";
    }
    const keys = Object.keys(value).sort();
    return "{" + keys.map((k) => JSON.stringify(k) + ":" + TariffEngine.canonicalJson(value[k])).join(",") + "}";
  }

  static async sha256Hex(text) {
    const data = new TextEncoder().encode(text);
    const hashBuf = await globalThis.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  /**
   * Sign a dossier payload with Web Crypto SHA-256 + ECDSA P-256.
   */
  static async sealDossierCrypto(payload, keyPair = null) {
    const canonical = TariffEngine.canonicalJson(payload);
    const sha256 = await TariffEngine.sha256Hex(canonical);
    let signatureB64 = null;
    let publicJwk = null;

    try {
      const kp = keyPair || await globalThis.crypto.subtle.generateKey(
        { name: "ECDSA", namedCurve: "P-256" },
        true,
        ["sign", "verify"],
      );
      const sigBuf = await globalThis.crypto.subtle.sign(
        { name: "ECDSA", hash: "SHA-256" },
        kp.privateKey,
        new TextEncoder().encode(canonical),
      );
      const bytes = new Uint8Array(sigBuf);
      let bin = "";
      for (const b of bytes) bin += String.fromCharCode(b);
      signatureB64 = globalThis.btoa(bin);
      publicJwk = await globalThis.crypto.subtle.exportKey("jwk", kp.publicKey);
    } catch {
      // Fallback if subtle ECDSA is unavailable in a restricted context; SHA-256 always stands.
    }

    return {
      algorithm: signatureB64 ? "ECDSA-P256-SHA256" : "SHA-256",
      sha256,
      signatureB64,
      publicJwk,
      payload,
    };
  }

  /**
   * Verify a sealed dossier for 1-byte tampering.
   */
  static async verifyDossierCrypto(sealed) {
    if (!sealed || !sealed.payload || !sealed.sha256) {
      return { valid: false, reason: "Missing dossier payload or SHA-256 digest." };
    }
    const canonical = TariffEngine.canonicalJson(sealed.payload);
    const recomputed = await TariffEngine.sha256Hex(canonical);
    if (recomputed !== sealed.sha256) {
      return {
        valid: false,
        reason: `Digest mismatch (1-byte tamper detected). Expected ${sealed.sha256.slice(0, 16)}…, got ${recomputed.slice(0, 16)}….`,
      };
    }
    if (sealed.signatureB64 && sealed.publicJwk) {
      try {
        const pubKey = await globalThis.crypto.subtle.importKey(
          "jwk",
          sealed.publicJwk,
          { name: "ECDSA", namedCurve: "P-256" },
          false,
          ["verify"],
        );
        const bin = globalThis.atob(sealed.signatureB64);
        const sigBytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) sigBytes[i] = bin.charCodeAt(i);
        const sigOk = await globalThis.crypto.subtle.verify(
          { name: "ECDSA", hash: "SHA-256" },
          pubKey,
          sigBytes,
          new TextEncoder().encode(canonical),
        );
        if (!sigOk) {
          return { valid: false, reason: "ECDSA P-256 signature verification failed." };
        }
      } catch (err) {
        return { valid: false, reason: `Signature check error: ${err.message}` };
      }
    }
    return { valid: true, sha256: recomputed, algorithm: sealed.algorithm };
  }
}
