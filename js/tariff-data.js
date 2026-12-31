// TariffBridge v2 — Official Public Customs Corridor Schedules, 36 HS-6 Categories & Live FX
// Synchronized with DutyRules Oracle (https://duty-rules-oracle-desk.vercel.app/) via canonical SHA-256 pinning.

export const RULESET_VERSION = "2026.12.31-v2";
export const FX_REFERENCE_DATE = "2026-12-30";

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
    statuteCitation: "19 U.S.C. § 1321 (Section 321); HTSUS Ch. 1–99; USTR Section 301 Lists 1–4A; 19 CFR § 24.23 (MPF).",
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
    statuteCitation: "Council Regulation (EC) No 1186/2009 Art. 23 (€150 duty relief); Council Directive (EU) 2017/2455 (IOSS VAT from €0).",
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
    statuteCitation: "Taxation (Cross-border Trade) Act 2018; UK Global Tariff (UKGT); HMRC VAT Notice 702 (£135 low-value consignment rule).",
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
    statuteCitation: "Customs Tariff Law Art. 14(18) (¥10,000 duty/tax relief; excludes specified leather/knitwear).",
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
    statuteCitation: "Customs Tariff (S.C. 1997, c. 36); Courier Imports Remission Order (C$20 general / CUSMA C$40 tax & C$150 duty).",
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
    statuteCitation: "Customs Act 1901 s. 68 (A$1,000 low-value duty threshold); Treasury Laws Amendment (GST Low Value Goods) Act 2017.",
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
    statuteCitation: "Customs Act 1960; IRAS Overseas Vendor Registration (OVR) 9% GST on Low-Value Goods (<= S$400).",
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
    statuteCitation: "Customs Law of the PRC; Tariff Law of the PRC (2024); GACC Notice No. 43 (¥50 personal postal tax relief).",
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
    id: "electronics_audio", group: "Electronics", name: "Wireless Headphones & Consumer Audio", hs6: "8518.30",
    recallCheckRecommended: false, riskLevel: "low",
    complianceFlags: ["FCC Part 15 / CE RED (Bluetooth RF)", "RoHS & WEEE labeling"],
    mfnRates: { US: 0.0, EU: 0.0, UK: 0.0, JP: 0.0, CA: 0.0, AU: 0.0, SG: 0.0, CN: 0.0 }, usSection301CnRate: 0.075,
  },
  power_banks: {
    id: "power_banks", group: "Electronics", name: "Lithium-Ion Power Banks & Batteries", hs6: "8507.60",
    recallCheckRecommended: true, riskLevel: "high",
    complianceFlags: ["UN38.3 air-transport test report (mandatory)", "UL 2056 / CE marking", "Hazmat lithium carrier surcharge likely"],
    mfnRates: { US: 0.034, EU: 0.027, UK: 0.02, JP: 0.0, CA: 0.0, AU: 0.0, SG: 0.0, CN: 0.08 }, usSection301CnRate: 0.25,
  },
  usb_chargers: {
    id: "usb_chargers", group: "Electronics", name: "GaN USB-C Wall Chargers & Power Adapters", hs6: "8504.40",
    recallCheckRecommended: true, riskLevel: "medium",
    complianceFlags: ["UL 62368-1 / ETL safety cert (US/CA)", "CE LVD + EMC + ERP standby compliance (EU)", "UKCA BS 1363 fused plug (UK)"],
    mfnRates: { US: 0.0, EU: 0.0, UK: 0.0, JP: 0.0, CA: 0.0, AU: 0.0, SG: 0.0, CN: 0.0 }, usSection301CnRate: 0.25,
  },
  smartwatches: {
    id: "smartwatches", group: "Electronics", name: "Smartwatches & Fitness Trackers", hs6: "8517.62",
    recallCheckRecommended: false, riskLevel: "medium",
    complianceFlags: ["FCC ID / CE RED wireless approval", "UN38.3 button/Li-Po battery declaration"],
    mfnRates: { US: 0.0, EU: 0.0, UK: 0.0, JP: 0.0, CA: 0.0, AU: 0.0, SG: 0.0, CN: 0.0 }, usSection301CnRate: 0.075,
  },
  mechanical_keyboards: {
    id: "mechanical_keyboards", group: "Electronics", name: "Mechanical Keyboards & PC Peripherals", hs6: "8471.60",
    recallCheckRecommended: false, riskLevel: "low",
    complianceFlags: ["FCC Part 15B unintentional radiator", "CE EMC + RoHS (if wireless, add RED + UN38.3)"],
    mfnRates: { US: 0.0, EU: 0.0, UK: 0.0, JP: 0.0, CA: 0.0, AU: 0.0, SG: 0.0, CN: 0.0 }, usSection301CnRate: 0.0,
  },
  led_desk_lamps: {
    id: "led_desk_lamps", group: "Electronics", name: "LED Desk Lamps & Smart Lighting", hs6: "9405.21",
    recallCheckRecommended: false, riskLevel: "medium",
    complianceFlags: ["UL 153 / Energy Star (US)", "EU Ecodesign & Energy Label (EPREL)", "PSE mark required for mains AC (JP)"],
    mfnRates: { US: 0.039, EU: 0.027, UK: 0.02, JP: 0.0, CA: 0.07, AU: 0.05, SG: 0.0, CN: 0.08 }, usSection301CnRate: 0.25,
  },
  action_cameras: {
    id: "action_cameras", group: "Electronics", name: "Digital Action Cameras & Webcams", hs6: "8525.89",
    recallCheckRecommended: false, riskLevel: "low",
    complianceFlags: ["FCC Part 15 / CE RED (if Wi-Fi/BT)", "UN38.3 lithium battery summary"],
    mfnRates: { US: 0.0, EU: 0.0, UK: 0.0, JP: 0.0, CA: 0.0, AU: 0.0, SG: 0.0, CN: 0.0 }, usSection301CnRate: 0.0,
  },
  phone_cases_plastic: {
    id: "phone_cases_plastic", group: "Electronics", name: "Protective Phone Cases & Silicone Sleeves", hs6: "3926.90",
    recallCheckRecommended: false, riskLevel: "low",
    complianceFlags: ["EU REACH phthalate/SVHC compliance", "California Prop 65 warning if applicable"],
    mfnRates: { US: 0.053, EU: 0.065, UK: 0.06, JP: 0.039, CA: 0.065, AU: 0.05, SG: 0.0, CN: 0.06 }, usSection301CnRate: 0.25,
  },
  baby_strollers: {
    id: "baby_strollers", group: "Baby & Kids", name: "Baby Strollers & Carriages", hs6: "8715.00",
    recallCheckRecommended: true, riskLevel: "high",
    complianceFlags: ["CPSC 16 CFR 1227 & Children's Product Certificate (US)", "Health Canada SOR/2023-101 (CA)", "EN 1888 safety standard (EU/UK)", "Live Recalled? peer check strongly recommended"],
    mfnRates: { US: 0.044, EU: 0.027, UK: 0.02, JP: 0.0, CA: 0.08, AU: 0.05, SG: 0.0, CN: 0.10 }, usSection301CnRate: 0.0,
  },
  baby_toys: {
    id: "baby_toys", group: "Baby & Kids", name: "Infant & Children's Toys", hs6: "9503.00",
    recallCheckRecommended: true, riskLevel: "high",
    complianceFlags: ["ASTM F963 & CPSIA lead/phthalate lab tests (US)", "EN 71 CE Toy Safety Directive (EU)", "Small-parts choke hazard labeling & live Recalled? screening"],
    mfnRates: { US: 0.0, EU: 0.047, UK: 0.04, JP: 0.0, CA: 0.0, AU: 0.0, SG: 0.0, CN: 0.0 }, usSection301CnRate: 0.0,
  },
  baby_carriers: {
    id: "baby_carriers", group: "Baby & Kids", name: "Soft Infant & Toddler Carriers", hs6: "6307.90",
    recallCheckRecommended: true, riskLevel: "high",
    complianceFlags: ["CPSC 16 CFR 1226 Soft Infant Carrier rule (US)", "CPSIA tracking label permanent requirement", "Live Recalled? peer check strongly recommended"],
    mfnRates: { US: 0.07, EU: 0.063, UK: 0.06, JP: 0.047, CA: 0.17, AU: 0.05, SG: 0.0, CN: 0.08 }, usSection301CnRate: 0.075,
  },
  baby_bottles_silicone: {
    id: "baby_bottles_silicone", group: "Baby & Kids", name: "Baby Feeding Bottles & Silicone Bibs", hs6: "3924.10",
    recallCheckRecommended: true, riskLevel: "high",
    complianceFlags: ["FDA 21 CFR 177.2600 food-contact silicone & BPA-free", "CPSIA Children's Product Certificate (US)", "EN 14350 drinking equipment standard (EU)"],
    mfnRates: { US: 0.034, EU: 0.065, UK: 0.06, JP: 0.039, CA: 0.065, AU: 0.05, SG: 0.0, CN: 0.06 }, usSection301CnRate: 0.075,
  },
  apparel_cotton: {
    id: "apparel_cotton", group: "Apparel & Footwear", name: "Knitted Cotton Apparel & T-Shirts", hs6: "6109.10",
    recallCheckRecommended: false, riskLevel: "low",
    complianceFlags: ["Fiber content & country-of-origin permanent care label", "EU REACH azo-dye compliance"],
    mfnRates: { US: 0.165, EU: 0.12, UK: 0.12, JP: 0.109, CA: 0.18, AU: 0.05, SG: 0.0, CN: 0.06 }, usSection301CnRate: 0.075,
  },
  athleisure_leggings: {
    id: "athleisure_leggings", group: "Apparel & Footwear", name: "Synthetic Athleisure & Yoga Leggings", hs6: "6104.63",
    recallCheckRecommended: false, riskLevel: "low",
    complianceFlags: ["FTC Care Labeling & Textile Fiber Products ID Act (US)", "EU Textile Regulation (EU) No 1007/2011"],
    mfnRates: { US: 0.282, EU: 0.12, UK: 0.12, JP: 0.109, CA: 0.18, AU: 0.05, SG: 0.0, CN: 0.08 }, usSection301CnRate: 0.075,
  },
  outerwear_jackets: {
    id: "outerwear_jackets", group: "Apparel & Footwear", name: "Insulated & Waterproof Outdoor Jackets", hs6: "6201.40",
    recallCheckRecommended: false, riskLevel: "medium",
    complianceFlags: ["PFAS-free waterproof treatment restrictions (NY/CA/EU)", "Flammability 16 CFR 1610 compliance"],
    mfnRates: { US: 0.277, EU: 0.12, UK: 0.12, JP: 0.128, CA: 0.18, AU: 0.05, SG: 0.0, CN: 0.08 }, usSection301CnRate: 0.075,
  },
  footwear_athletic: {
    id: "footwear_athletic", group: "Apparel & Footwear", name: "Athletic & Running Footwear", hs6: "6404.11",
    recallCheckRecommended: false, riskLevel: "low",
    complianceFlags: ["Upper/sole material breakdown declaration", "EU Footwear Directive 94/11/EC pictograms"],
    mfnRates: { US: 0.20, EU: 0.169, UK: 0.16, JP: 0.08, CA: 0.20, AU: 0.05, SG: 0.0, CN: 0.10 }, usSection301CnRate: 0.075,
  },
  leather_handbags: {
    id: "leather_handbags", group: "Apparel & Footwear", name: "Leather Handbags & Crossbody Bags", hs6: "4202.21",
    recallCheckRecommended: false, riskLevel: "medium",
    complianceFlags: ["Japan ¥10,000 exemption EXCLUDED for leather bags", "CITES declaration if exotic hides; REACH Chromium VI limit"],
    mfnRates: { US: 0.09, EU: 0.03, UK: 0.02, JP: 0.10, CA: 0.10, AU: 0.05, SG: 0.0, CN: 0.08 }, usSection301CnRate: 0.25,
  },
  travel_backpacks: {
    id: "travel_backpacks", group: "Apparel & Footwear", name: "Nylon & Canvas Travel Backpacks", hs6: "4202.92",
    recallCheckRecommended: false, riskLevel: "low",
    complianceFlags: ["Country-of-origin sewn label", "US Section 301 List 3 25% surcharge applies to CN-origin luggage"],
    mfnRates: { US: 0.176, EU: 0.027, UK: 0.02, JP: 0.08, CA: 0.11, AU: 0.05, SG: 0.0, CN: 0.08 }, usSection301CnRate: 0.25,
  },
  ceramic_tableware: {
    id: "ceramic_tableware", group: "Home & Kitchen", name: "Ceramic & Porcelain Tableware", hs6: "6911.10",
    recallCheckRecommended: false, riskLevel: "medium",
    complianceFlags: ["FDA Food-Contact Leachable Lead/Cadmium test (US)", "EU EC 1935/2004 Food Contact Material declaration"],
    mfnRates: { US: 0.098, EU: 0.12, UK: 0.12, JP: 0.0, CA: 0.07, AU: 0.05, SG: 0.0, CN: 0.12 }, usSection301CnRate: 0.075,
  },
  kitchen_appliances: {
    id: "kitchen_appliances", group: "Home & Kitchen", name: "Small Countertop Kitchen Appliances", hs6: "8516.79",
    recallCheckRecommended: true, riskLevel: "high",
    complianceFlags: ["UL / ETL electrical safety certification (US/CA)", "CE LVD + EMC + RoHS (EU)", "UKCA plug compliance (UK)"],
    mfnRates: { US: 0.039, EU: 0.027, UK: 0.02, JP: 0.0, CA: 0.08, AU: 0.05, SG: 0.0, CN: 0.10 }, usSection301CnRate: 0.25,
  },
  stainless_tumblers: {
    id: "stainless_tumblers", group: "Home & Kitchen", name: "Insulated Stainless-Steel Tumblers & Flasks", hs6: "9617.00",
    recallCheckRecommended: false, riskLevel: "low",
    complianceFlags: ["FDA / LFGB food-grade 304/316 steel contact compliance", "Lead-free solder seal verification"],
    mfnRates: { US: 0.072, EU: 0.067, UK: 0.06, JP: 0.039, CA: 0.075, AU: 0.05, SG: 0.0, CN: 0.10 }, usSection301CnRate: 0.075,
  },
  cotton_bedding: {
    id: "cotton_bedding", group: "Home & Kitchen", name: "Cotton Bed Sheets & Duvet Covers", hs6: "6302.31",
    recallCheckRecommended: false, riskLevel: "low",
    complianceFlags: ["FTC Textile fiber & thread-count truth labeling", "OEKO-TEX / REACH dye compliance"],
    mfnRates: { US: 0.067, EU: 0.12, UK: 0.12, JP: 0.045, CA: 0.17, AU: 0.05, SG: 0.0, CN: 0.06 }, usSection301CnRate: 0.075,
  },
  scented_candles: {
    id: "scented_candles", group: "Home & Kitchen", name: "Scented Soy & Beeswax Candles", hs6: "3406.00",
    recallCheckRecommended: false, riskLevel: "medium",
    complianceFlags: ["EU CLP fragrance allergen hazard label (UFI if hazardous)", "US anti-dumping order check on CN petroleum wax candles (soy exempt with cert)"],
    mfnRates: { US: 0.0, EU: 0.0, UK: 0.0, JP: 0.0, CA: 0.055, AU: 0.05, SG: 0.0, CN: 0.06 }, usSection301CnRate: 0.075,
  },
  ergonomic_chairs: {
    id: "ergonomic_chairs", group: "Home & Kitchen", name: "Ergonomic Office & Swivel Chairs", hs6: "9401.39",
    recallCheckRecommended: false, riskLevel: "medium",
    complianceFlags: ["TB 117-2013 upholstery flammability (US)", "UK Furniture Fire Safety Regulations 1988 (strict)", "TSCA Title VI formaldehyde cert if wood core"],
    mfnRates: { US: 0.0, EU: 0.0, UK: 0.0, JP: 0.0, CA: 0.08, AU: 0.05, SG: 0.0, CN: 0.0 }, usSection301CnRate: 0.25,
  },
  cosmetics_skincare: {
    id: "cosmetics_skincare", group: "Beauty & Health", name: "Beauty & Skincare Cosmetics", hs6: "3304.99",
    recallCheckRecommended: false, riskLevel: "high",
    complianceFlags: ["FDA MoCRA facility & product listing (US)", "EU CPNP Responsible Person & PIF dossier", "Full INCI ingredient list required"],
    mfnRates: { US: 0.0, EU: 0.0, UK: 0.0, JP: 0.0, CA: 0.065, AU: 0.05, SG: 0.0, CN: 0.02 }, usSection301CnRate: 0.25,
  },
  hair_styling_tools: {
    id: "hair_styling_tools", group: "Beauty & Health", name: "Electric Hair Dryers & Curling Tools", hs6: "8516.31",
    recallCheckRecommended: true, riskLevel: "high",
    complianceFlags: ["UL 859 ALCI immersion protection plug mandatory (US)", "CE LVD + EMC + RoHS (EU)", "PSE mark mandatory (JP)"],
    mfnRates: { US: 0.039, EU: 0.027, UK: 0.02, JP: 0.0, CA: 0.0, AU: 0.05, SG: 0.0, CN: 0.06 }, usSection301CnRate: 0.075,
  },
  dietary_supplements: {
    id: "dietary_supplements", group: "Beauty & Health", name: "Vitamins & Dietary Supplements", hs6: "2106.90",
    recallCheckRecommended: false, riskLevel: "high",
    complianceFlags: ["FDA Prior Notice + DSHEA Supplement Facts panel (US)", "EFSA Novel Food / health-claim restrictions (EU)", "TGA listing check required (AU)"],
    mfnRates: { US: 0.064, EU: 0.09, UK: 0.08, JP: 0.12, CA: 0.11, AU: 0.04, SG: 0.0, CN: 0.12 }, usSection301CnRate: 0.075,
  },
  sunglasses_eyewear: {
    id: "sunglasses_eyewear", group: "Beauty & Health", name: "Polarized Sunglasses & Non-Rx Eyewear", hs6: "9004.10",
    recallCheckRecommended: false, riskLevel: "medium",
    complianceFlags: ["FDA 21 CFR 801.410 drop-ball impact resistance cert (US)", "ISO 12312-1 / CE Class I UV filter category mark (EU)"],
    mfnRates: { US: 0.02, EU: 0.029, UK: 0.02, JP: 0.053, CA: 0.05, AU: 0.05, SG: 0.0, CN: 0.06 }, usSection301CnRate: 0.075,
  },
  bicycles_ebike: {
    id: "bicycles_ebike", group: "Sports & Mobility", name: "Bicycles & Pedal-Assist E-Bikes", hs6: "8711.60",
    recallCheckRecommended: true, riskLevel: "high",
    complianceFlags: ["UL 2849 e-bike electrical system safety (US)", "EN 15194 EPAC certification (EU)", "EU anti-dumping duty check required for CN-origin e-bikes"],
    mfnRates: { US: 0.0, EU: 0.06, UK: 0.06, JP: 0.0, CA: 0.085, AU: 0.05, SG: 0.0, CN: 0.20 }, usSection301CnRate: 0.25,
  },
  camping_tents: {
    id: "camping_tents", group: "Sports & Mobility", name: "Ultralight Synthetic Camping Tents", hs6: "6306.22",
    recallCheckRecommended: false, riskLevel: "low",
    complianceFlags: ["CPAI-84 flame-retardant labeling (US/CA)", "PFAS-free DWR compliance check (EU/US states)"],
    mfnRates: { US: 0.088, EU: 0.12, UK: 0.12, JP: 0.053, CA: 0.18, AU: 0.05, SG: 0.0, CN: 0.08 }, usSection301CnRate: 0.075,
  },
  yoga_fitness_mats: {
    id: "yoga_fitness_mats", group: "Sports & Mobility", name: "TPE & Natural Rubber Yoga Mats", hs6: "9506.91",
    recallCheckRecommended: false, riskLevel: "low",
    complianceFlags: ["EU REACH phthalate/PAH testing", "Zero MFN duty in US/JP/CA/SG"],
    mfnRates: { US: 0.046, EU: 0.027, UK: 0.02, JP: 0.0, CA: 0.0, AU: 0.05, SG: 0.0, CN: 0.06 }, usSection301CnRate: 0.075,
  },
  pet_accessories: {
    id: "pet_accessories", group: "Sports & Mobility", name: "Pet Harnesses, Leashes & Smart Collars", hs6: "4201.00",
    recallCheckRecommended: false, riskLevel: "low",
    complianceFlags: ["Add FCC/CE RED + UN38.3 if GPS/LED electronics included", "Australia biosecurity inspection if animal hide/wool"],
    mfnRates: { US: 0.024, EU: 0.027, UK: 0.02, JP: 0.053, CA: 0.07, AU: 0.05, SG: 0.0, CN: 0.08 }, usSection301CnRate: 0.25,
  },
  specialty_coffee: {
    id: "specialty_coffee", group: "Food & Specialty", name: "Roasted Specialty Coffee Beans", hs6: "0901.21",
    recallCheckRecommended: false, riskLevel: "medium",
    complianceFlags: ["FDA Prior Notice of Imported Foods (US)", "Phytosanitary / organic certificate if labeled organic"],
    mfnRates: { US: 0.0, EU: 0.075, UK: 0.06, JP: 0.12, CA: 0.0, AU: 0.0, SG: 0.0, CN: 0.06 }, usSection301CnRate: 0.0,
  },
  loose_leaf_tea: {
    id: "loose_leaf_tea", group: "Food & Specialty", name: "Matcha & Loose-Leaf Green/Oolong Tea", hs6: "0902.10",
    recallCheckRecommended: false, riskLevel: "medium",
    complianceFlags: ["FDA Prior Notice (US)", "EU Maximum Residue Limit (MRL) pesticide compliance", "BICON biosecurity clearance (AU)"],
    mfnRates: { US: 0.064, EU: 0.032, UK: 0.02, JP: 0.17, CA: 0.0, AU: 0.0, SG: 0.0, CN: 0.06 }, usSection301CnRate: 0.075,
  },
  handmade_jewelry: {
    id: "handmade_jewelry", group: "Food & Specialty", name: "Fashion & Imitation Jewelry", hs6: "7117.19",
    recallCheckRecommended: false, riskLevel: "medium",
    complianceFlags: ["EU REACH nickel/cadmium/lead release limits", "California Prop 65 heavy metal compliance"],
    mfnRates: { US: 0.11, EU: 0.04, UK: 0.04, JP: 0.052, CA: 0.085, AU: 0.05, SG: 0.0, CN: 0.08 }, usSection301CnRate: 0.075,
  },
  printed_books_stationery: {
    id: "printed_books_stationery", group: "Food & Specialty", name: "Printed Art Books & Planners", hs6: "4901.99",
    recallCheckRecommended: false, riskLevel: "low",
    complianceFlags: ["0% MFN duty across most WTO corridors", "Reduced VAT (0%–5%) applies to books in UK/EU/AU (standard rate shown conservatively)"],
    mfnRates: { US: 0.0, EU: 0.0, UK: 0.0, JP: 0.0, CA: 0.0, AU: 0.0, SG: 0.0, CN: 0.0 }, usSection301CnRate: 0.075,
  },
});

export const PARTNER_DIRECTORY = Object.freeze({
  dutyRulesOracle: {
    name: "DutyRules Oracle",
    url: "https://duty-rules-oracle-desk.vercel.app/",
    networkUrl: "https://duty-rules-oracle-desk.vercel.app/duty_rules_oracle",
    purpose: "Independent SHA-256 verifiable statutory customs ruleset and import restrictions peer (8 corridors, 36 HS-6 categories).",
  },
  recalled: {
    name: "Recalled?",
    url: "https://chen931222.github.io/recalled/",
    networkUrl: "https://chen931222.github.io/recalled/recall_check",
    purpose: "Checks U.S. CPSC and Health Canada recall notices for baby and kids gear before you import or list products.",
  },
});

export const SITE_FACTS = Object.freeze({
  name: "TariffBridge",
  rulesetVersion: RULESET_VERSION,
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
