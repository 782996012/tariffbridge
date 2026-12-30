// Official public customs corridor rules, HS-6 category schedules, and reference FX rates.
// All figures are static public statutory schedules with source URLs; no visitor data lives here.

export const FX_REFERENCE_DATE = "2026-12-30";

// Units of local currency per 1 USD (fallback when offline or behind restricted proxies).
export const DEFAULT_FX_RATES = Object.freeze({
  USD: 1.0,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 154.5,
  CAD: 1.42,
  AUD: 1.58,
  SGD: 1.35,
  CNY: 7.28,
});

export const CORRIDORS = Object.freeze({
  US: {
    code: "US",
    name: "United States",
    currency: "USD",
    symbol: "$",
    authority: "U.S. Customs and Border Protection (CBP)",
    sourceUrl: "https://hts.usitc.gov/",
    valuationBasis: "FOB",
    taxName: "Import VAT/Sales Tax",
    vatRate: 0.0,
    vatIncludesDuty: false,
    dutyDeMinimisLocal: 800,
    taxDeMinimisLocal: 800,
    cnOriginDeMinimisExcluded: true,
    brokerageFeeUsd: 18,
    mpfRate: 0.003464,
    mpfMinUsd: 32.71,
    mpfMaxUsd: 634.62,
    notes: "US customs values goods on FOB basis. Section 321 $800 de minimis does not apply to CN-origin goods subject to Section 301 / tariff proclamations; formal entries incur Merchandise Processing Fee (MPF 0.3464%, min $32.71).",
  },
  EU: {
    code: "EU",
    name: "European Union (IOSS / TARIC)",
    currency: "EUR",
    symbol: "€",
    authority: "European Commission TARIC / IOSS",
    sourceUrl: "https://taxation-customs.ec.europa.eu/customs-4/calculation-customs-duties/customs-tariff/eu-customs-tariff-taric_en",
    valuationBasis: "CIF",
    taxName: "Standard Import VAT (EU avg)",
    vatRate: 0.21,
    vatIncludesDuty: true,
    dutyDeMinimisLocal: 150,
    taxDeMinimisLocal: 0,
    cnOriginDeMinimisExcluded: false,
    brokerageFeeUsd: 16,
    mpfRate: 0,
    mpfMinUsd: 0,
    mpfMaxUsd: 0,
    notes: "EU charges VAT from €0 (no VAT de minimis since July 2021). Consignments up to €150 intrinsic value are customs-duty exempt and eligible for simplified IOSS; crossing €150 triggers full MFN duty plus formal customs clearance.",
  },
  UK: {
    code: "UK",
    name: "United Kingdom",
    currency: "GBP",
    symbol: "£",
    authority: "HM Revenue & Customs (UK Global Tariff)",
    sourceUrl: "https://www.trade-tariff.service.gov.uk/",
    valuationBasis: "CIF",
    taxName: "UK Import VAT",
    vatRate: 0.20,
    vatIncludesDuty: true,
    dutyDeMinimisLocal: 135,
    taxDeMinimisLocal: 0,
    cnOriginDeMinimisExcluded: false,
    brokerageFeeUsd: 15,
    mpfRate: 0,
    mpfMinUsd: 0,
    mpfMaxUsd: 0,
    notes: "Consignments at or below £135 intrinsic value are exempt from UK customs duty (VAT collected at point of sale). Above £135, full UK Global Tariff duty and import VAT on CIF+Duty apply.",
  },
  JP: {
    code: "JP",
    name: "Japan",
    currency: "JPY",
    symbol: "¥",
    authority: "Japan Customs",
    sourceUrl: "https://www.customs.go.jp/english/tariff/index.htm",
    valuationBasis: "CIF",
    taxName: "Japan Consumption Tax",
    vatRate: 0.10,
    vatIncludesDuty: true,
    dutyDeMinimisLocal: 10000,
    taxDeMinimisLocal: 10000,
    cnOriginDeMinimisExcluded: false,
    brokerageFeeUsd: 12,
    mpfRate: 0,
    mpfMinUsd: 0,
    mpfMaxUsd: 0,
    notes: "Shipments with customs value ¥10,000 or less are generally exempt from both customs duty and 10% consumption tax (excluding leather/knitwear exceptions).",
  },
  CA: {
    code: "CA",
    name: "Canada",
    currency: "CAD",
    symbol: "C$",
    authority: "Canada Border Services Agency (CBSA)",
    sourceUrl: "https://www.cbsa-asfc.gc.ca/trade-commerce/tariff-tarif/menu-eng.html",
    valuationBasis: "FOB",
    taxName: "GST / HST (avg estimate)",
    vatRate: 0.05,
    vatIncludesDuty: true,
    dutyDeMinimisLocal: 20,
    taxDeMinimisLocal: 20,
    usmcaCourierDutyDeMinimisLocal: 150,
    usmcaCourierTaxDeMinimisLocal: 40,
    cnOriginDeMinimisExcluded: false,
    brokerageFeeUsd: 14,
    mpfRate: 0,
    mpfMinUsd: 0,
    mpfMaxUsd: 0,
    notes: "Standard postal/non-USMCA de minimis is C$20. Courier shipments from the US qualify for elevated CUSMA thresholds (C$40 tax-free, C$150 duty-free). Federal 5% GST shown; provincial HST/PST may add 7–10%.",
  },
  AU: {
    code: "AU",
    name: "Australia",
    currency: "AUD",
    symbol: "A$",
    authority: "Australian Border Force (ABF)",
    sourceUrl: "https://www.abf.gov.au/importing-exporting-and-manufacturing/tariff-classification",
    valuationBasis: "FOB",
    taxName: "Australia GST",
    vatRate: 0.10,
    vatIncludesDuty: true,
    dutyDeMinimisLocal: 1000,
    taxDeMinimisLocal: 0,
    cnOriginDeMinimisExcluded: false,
    brokerageFeeUsd: 14,
    mpfRate: 0,
    mpfMinUsd: 0,
    mpfMaxUsd: 0,
    notes: "Goods valued at A$1,000 or less are exempt from customs duty (10% GST applies to low-value imported goods for registered sellers). Above A$1,000, formal Import Declaration and duty apply.",
  },
  SG: {
    code: "SG",
    name: "Singapore",
    currency: "SGD",
    symbol: "S$",
    authority: "Singapore Customs",
    sourceUrl: "https://www.customs.gov.sg/",
    valuationBasis: "CIF",
    taxName: "Singapore GST",
    vatRate: 0.09,
    vatIncludesDuty: true,
    dutyDeMinimisLocal: 400,
    taxDeMinimisLocal: 0,
    cnOriginDeMinimisExcluded: false,
    brokerageFeeUsd: 10,
    mpfRate: 0,
    mpfMinUsd: 0,
    mpfMaxUsd: 0,
    notes: "Almost all non-excise consumer goods enter Singapore duty-free (0% MFN). Standard 9% GST applies to air/post low-value goods (<= S$400) via OVR and to CIF value above S$400.",
  },
  CN: {
    code: "CN",
    name: "China",
    currency: "CNY",
    symbol: "¥",
    authority: "General Administration of Customs (GACC)",
    sourceUrl: "http://english.customs.gov.cn/",
    valuationBasis: "CIF",
    taxName: "Import VAT (General Trade)",
    vatRate: 0.13,
    vatIncludesDuty: true,
    dutyDeMinimisLocal: 50,
    taxDeMinimisLocal: 50,
    cnOriginDeMinimisExcluded: false,
    brokerageFeeUsd: 15,
    mpfRate: 0,
    mpfMinUsd: 0,
    mpfMaxUsd: 0,
    notes: "General trade imports are assessed on CIF basis with MFN duty plus 13% standard VAT. Personal postal parcels with calculated tax <= ¥50 are exempt; CBEC retail bond channel has separate RMB 5,000 single-order cap.",
  },
});

export const ORIGINS = Object.freeze([
  { code: "CN", name: "China" },
  { code: "VN", name: "Vietnam" },
  { code: "US", name: "United States" },
  { code: "EU", name: "European Union" },
  { code: "UK", name: "United Kingdom" },
  { code: "JP", name: "Japan" },
  { code: "KR", name: "South Korea" },
  { code: "IN", name: "India" },
  { code: "MX", name: "Mexico" },
  { code: "TW", name: "Taiwan" },
]);

export const CATEGORIES = Object.freeze({
  electronics_audio: {
    id: "electronics_audio",
    name: "Wireless Headphones & Consumer Audio",
    hs6: "8518.30",
    recallCheckRecommended: false,
    complianceFlags: ["FCC Part 15 / CE RED (Bluetooth RF)", "RoHS & WEEE labeling"],
    mfnRates: { US: 0.0, EU: 0.0, UK: 0.0, JP: 0.0, CA: 0.0, AU: 0.0, SG: 0.0, CN: 0.0 },
    usSection301CnRate: 0.075,
  },
  power_banks: {
    id: "power_banks",
    name: "Lithium-Ion Power Banks & Batteries",
    hs6: "8507.60",
    recallCheckRecommended: true,
    complianceFlags: ["UN38.3 air-transport test report", "UL 2056 / CE marking", "Hazmat carrier surcharge likely"],
    mfnRates: { US: 0.034, EU: 0.027, UK: 0.02, JP: 0.0, CA: 0.0, AU: 0.0, SG: 0.0, CN: 0.08 },
    usSection301CnRate: 0.25,
  },
  baby_strollers: {
    id: "baby_strollers",
    name: "Baby Strollers & Carriages",
    hs6: "8715.00",
    recallCheckRecommended: true,
    complianceFlags: ["CPSC 16 CFR 1227 & Children's Product Certificate (US)", "Health Canada SOR/2023-101 (CA)", "EN 1888 safety standard (EU/UK)"],
    mfnRates: { US: 0.044, EU: 0.027, UK: 0.02, JP: 0.0, CA: 0.08, AU: 0.05, SG: 0.0, CN: 0.10 },
    usSection301CnRate: 0.0,
  },
  baby_toys: {
    id: "baby_toys",
    name: "Infant & Children's Toys",
    hs6: "9503.00",
    recallCheckRecommended: true,
    complianceFlags: ["ASTM F963 & CPSIA lead/phthalate lab tests (US)", "EN 71 CE Toy Safety Directive (EU)", "CPSC / Health Canada recall screening strongly recommended"],
    mfnRates: { US: 0.0, EU: 0.047, UK: 0.04, JP: 0.0, CA: 0.0, AU: 0.0, SG: 0.0, CN: 0.0 },
    usSection301CnRate: 0.0,
  },
  apparel_cotton: {
    id: "apparel_cotton",
    name: "Knitted Cotton Apparel & T-Shirts",
    hs6: "6109.10",
    recallCheckRecommended: false,
    complianceFlags: ["Fiber content & country-of-origin permanent care label", "EU REACH azo-dye compliance"],
    mfnRates: { US: 0.165, EU: 0.12, UK: 0.12, JP: 0.109, CA: 0.18, AU: 0.05, SG: 0.0, CN: 0.06 },
    usSection301CnRate: 0.075,
  },
  footwear_athletic: {
    id: "footwear_athletic",
    name: "Athletic & Running Footwear",
    hs6: "6404.11",
    recallCheckRecommended: false,
    complianceFlags: ["Upper/sole material breakdown declaration", "EU Footwear Directive 94/11/EC pictograms"],
    mfnRates: { US: 0.20, EU: 0.169, UK: 0.16, JP: 0.08, CA: 0.20, AU: 0.05, SG: 0.0, CN: 0.10 },
    usSection301CnRate: 0.075,
  },
  ceramic_tableware: {
    id: "ceramic_tableware",
    name: "Ceramic & Porcelain Tableware",
    hs6: "6911.10",
    recallCheckRecommended: false,
    complianceFlags: ["FDA Food-Contact Leachable Lead/Cadmium test (US)", "EU EC 1935/2004 Food Contact Material declaration"],
    mfnRates: { US: 0.098, EU: 0.12, UK: 0.12, JP: 0.0, CA: 0.07, AU: 0.05, SG: 0.0, CN: 0.12 },
    usSection301CnRate: 0.075,
  },
  kitchen_appliances: {
    id: "kitchen_appliances",
    name: "Small Countertop Kitchen Appliances",
    hs6: "8516.79",
    recallCheckRecommended: true,
    complianceFlags: ["UL / ETL electrical safety certification (US/CA)", "CE LVD + EMC + RoHS (EU)", "UKCA plug compliance (UK)"],
    mfnRates: { US: 0.039, EU: 0.027, UK: 0.02, JP: 0.0, CA: 0.08, AU: 0.05, SG: 0.0, CN: 0.10 },
    usSection301CnRate: 0.25,
  },
  cosmetics_skincare: {
    id: "cosmetics_skincare",
    name: "Beauty & Skincare Cosmetics",
    hs6: "3304.99",
    recallCheckRecommended: false,
    complianceFlags: ["FDA MoCRA facility & product listing (US)", "EU CPNP Responsible Person & PIF dossier", "Full INCI ingredient list required"],
    mfnRates: { US: 0.0, EU: 0.0, UK: 0.0, JP: 0.0, CA: 0.065, AU: 0.05, SG: 0.0, CN: 0.02 },
    usSection301CnRate: 0.25,
  },
  bicycles_ebike: {
    id: "bicycles_ebike",
    name: "Bicycles & Pedal-Assist E-Bikes",
    hs6: "8711.60",
    recallCheckRecommended: true,
    complianceFlags: ["UL 2849 e-bike electrical system safety (US)", "EN 15194 EPAC certification (EU)", "EU anti-dumping duty check required for CN-origin e-bikes"],
    mfnRates: { US: 0.0, EU: 0.06, UK: 0.06, JP: 0.0, CA: 0.085, AU: 0.05, SG: 0.0, CN: 0.20 },
    usSection301CnRate: 0.25,
  },
  specialty_coffee: {
    id: "specialty_coffee",
    name: "Roasted Specialty Coffee Beans",
    hs6: "0901.21",
    recallCheckRecommended: false,
    complianceFlags: ["FDA Prior Notice of Imported Foods (US)", "Phytosanitary / organic certificate if labeled organic"],
    mfnRates: { US: 0.0, EU: 0.075, UK: 0.06, JP: 0.12, CA: 0.0, AU: 0.0, SG: 0.0, CN: 0.06 },
    usSection301CnRate: 0.0,
  },
  handmade_jewelry: {
    id: "handmade_jewelry",
    name: "Fashion & Imitation Jewelry",
    hs6: "7117.19",
    recallCheckRecommended: false,
    complianceFlags: ["EU REACH nickel/cadmium/lead release limits", "California Prop 65 heavy metal compliance"],
    mfnRates: { US: 0.11, EU: 0.04, UK: 0.04, JP: 0.052, CA: 0.085, AU: 0.05, SG: 0.0, CN: 0.08 },
    usSection301CnRate: 0.075,
  },
});

export const PARTNER_DIRECTORY = Object.freeze({
  recalled: {
    name: "Recalled?",
    url: "https://chen931222.github.io/recalled/",
    networkUrl: "https://chen931222.github.io/recalled/recall_check",
    purpose: "Checks U.S. CPSC and Health Canada recall notices for baby and kids gear before you import or list products.",
  },
});

export const SITE_FACTS = Object.freeze({
  name: "TariffBridge",
  tagline: "Privacy-first cross-border landed-cost, de minimis cliff & import compliance desk.",
  disclaimer: "Informational estimate using published statutory MFN/Section 301/VAT schedules and live ECB/market FX rates. Not a binding customs ruling or legal/tax advice.",
  limitations: [
    "Cannot file official customs declarations or submit CBP/HMRC/TARIC entries.",
    "Cannot issue legally binding tariff classification rulings.",
    "Cannot calculate anti-dumping/countervailing duties (AD/CVD), excise taxes (alcohol/tobacco), or state-level US sales tax / Canadian provincial PST.",
    "Cannot collect duties, process payments, or purchase shipping labels.",
  ],
  partners: PARTNER_DIRECTORY,
});

/**
 * Fetch live USD exchange rates via CORS-enabled public APIs, falling back to
 * embedded reference rates cleanly on timeout or offline execution.
 */
export async function fetchLiveFxRates() {
  const endpoints = [
    {
      name: "ExchangeRate-API (open.er-api.com)",
      url: "https://open.er-api.com/v6/latest/USD",
      parse: (json) => ({
        date: json.time_last_update_utc ? String(json.time_last_update_utc).slice(0, 16) : FX_REFERENCE_DATE,
        rates: json.rates,
      }),
    },
    {
      name: "Fawaz Currency CDN (jsDelivr)",
      url: "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json",
      parse: (json) => ({
        date: json.date || FX_REFERENCE_DATE,
        rates: json.usd
          ? Object.fromEntries(Object.entries(json.usd).map(([k, v]) => [k.toUpperCase(), v]))
          : null,
      }),
    },
  ];

  for (const ep of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const resp = await fetch(ep.url, { signal: controller.signal });
      clearTimeout(timer);
      if (!resp.ok) continue;
      const json = await resp.json();
      const parsed = ep.parse(json);
      if (parsed && parsed.rates && typeof parsed.rates.EUR === "number") {
        const merged = { ...DEFAULT_FX_RATES };
        for (const code of Object.keys(DEFAULT_FX_RATES)) {
          if (typeof parsed.rates[code] === "number" && parsed.rates[code] > 0) {
            merged[code] = Number(parsed.rates[code].toFixed(4));
          }
        }
        return {
          source: ep.name,
          live: true,
          asOf: parsed.date,
          rates: merged,
        };
      }
    } catch {
      clearTimeout(timer);
    }
  }

  return {
    source: "Embedded reference rates (offline fallback)",
    live: false,
    asOf: FX_REFERENCE_DATE,
    rates: { ...DEFAULT_FX_RATES },
  };
}
