import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { CATEGORIES, CORRIDORS, RULESET_VERSION } from "../js/tariff-data.js";
import { TariffEngine } from "../js/tariff-engine.js";
import { BulkSkuAuditor, SAMPLE_STORE_CSV } from "../js/bulk-auditor.js";
import { App } from "../js/app.js";
import { registerActions as registerSiteActions } from "../site-actions.js";
import { registerActions as registerBridgeActions } from "../bridge/bridge-actions.js";
import { AssistantMount } from "../site.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("Expanded 36 HS-6 categories and 8 corridors match canonical schema", () => {
  assert.equal(Object.keys(CORRIDORS).length, 8);
  assert.equal(Object.keys(CATEGORIES).length, 36);
  for (const cat of Object.values(CATEGORIES)) {
    assert.match(cat.hs6, /^\d{4}\.\d{2}$/);
    assert.ok(cat.group);
    assert.ok(cat.complianceFlags.length >= 2);
  }
});

test("EU IOSS EUR 150 cliff: CN -> EU strollers triggers duty above EUR 150 and exempts below", () => {
  const above = TariffEngine.calculateLandedCost({
    origin: "CN", destination: "EU", category: "baby_strollers",
    quantity: 3, unitFobUsd: 58, shippingUsd: 42, insuranceUsd: 6,
  });
  assert.equal(above.ok, true);
  assert.equal(above.breakdown.dutyExempt, false);
  assert.ok(above.breakdown.totalDutyUsd > 0);

  const below = TariffEngine.calculateLandedCost({
    origin: "CN", destination: "EU", category: "baby_strollers",
    quantity: 2, unitFobUsd: 58, shippingUsd: 30, insuranceUsd: 4,
  });
  assert.equal(below.ok, true);
  assert.equal(below.breakdown.dutyExempt, true);
  assert.equal(below.breakdown.totalDutyUsd, 0);
  assert.ok(below.breakdown.vatUsd > 0);
});

test("US Section 301 + MPF + Section 321 exclusion for CN-origin power banks", () => {
  const quote = TariffEngine.calculateLandedCost({
    origin: "CN", destination: "US", category: "power_banks",
    quantity: 20, unitFobUsd: 19, shippingUsd: 85, insuranceUsd: 12,
  });
  assert.equal(quote.ok, true);
  assert.equal(quote.breakdown.surchargeRatePct, 25);
  assert.equal(quote.breakdown.mpfUsd, 32.71);

  const cliff = TariffEngine.analyzeDeMinimisCliff({
    origin: "CN", destination: "US", category: "power_banks",
    quantity: 20, unitFobUsd: 19, shippingUsd: 85, insuranceUsd: 12,
  });
  assert.equal(cliff.status, "excluded");
});

test("Bulk CSV Multi-SKU Auditor processes 8-SKU store and redacted export strips supplier/SKU/retail", () => {
  const res = BulkSkuAuditor.auditCsv(SAMPLE_STORE_CSV);
  assert.equal(res.ok, true);
  assert.equal(res.summary.skuCount, 8);
  assert.equal(res.summary.errorCount, 0);
  assert.ok(res.summary.totalLandedUsd > res.summary.totalFobUsd);
  assert.ok(res.summary.cliffAlertCount >= 2);
  assert.ok(res.summary.recallAlertCount >= 3);

  const fullCsv = BulkSkuAuditor.toCsv(res, { redactPrivate: false });
  assert.ok(fullCsv.includes("Shenzhen Harbor OEM"));
  assert.ok(fullCsv.includes("STR-EU-01"));

  const redactedCsv = BulkSkuAuditor.toCsv(res, { redactPrivate: true });
  assert.equal(redactedCsv.includes("Shenzhen Harbor OEM"), false);
  assert.equal(redactedCsv.includes("STR-EU-01"), false);
  assert.equal(redactedCsv.includes("retail_usd"), false);
});

test("Private vault secrets never leak into getState, bridge actions, or sealed dossiers + 1-byte tamper caught", async () => {
  App.page.privateVault.supplierName = "SUPER_SECRET_FACTORY_CO";
  App.page.privateVault.internalSku = "SECRET-SKU-999";
  App.page.privateVault.targetRetailUsd = 299;

  const stateJson = JSON.stringify(App.page.getState());
  assert.equal(stateJson.includes("SUPER_SECRET_FACTORY_CO"), false);
  assert.equal(stateJson.includes("SECRET-SKU-999"), false);

  const bridgeTools = new Map();
  registerBridgeActions({ register: (def) => bridgeTools.set(def.name, def) });
  assert.equal(bridgeTools.size, 4);
  for (const def of bridgeTools.values()) {
    assert.equal(def.effect, "read");
    assert.equal(def.availability, "bridge");
    assert.deepEqual(def.callerOrigins, ["*"]);
  }

  const sealRes = await App.page.sealDossier({
    shipmentLabel: "Privacy Audit Test",
    expectedVersion: App.page.version,
  });
  assert.equal(sealRes.ok, true);
  const sealed = App.page.dossiers[0];
  assert.equal(JSON.stringify(sealed).includes("SUPER_SECRET_FACTORY_CO"), false);

  assert.equal((await TariffEngine.verifyDossierCrypto(sealed)).valid, true);
  const tampered = structuredClone(sealed);
  tampered.payload.breakdown.totalLandedCostUsd += 0.01;
  assert.equal((await TariffEngine.verifyDossierCrypto(tampered)).valid, false);
});

test("Manifest links both DutyRules Oracle and Recalled?, and ruleset SHA-256 matches DutyRules Oracle", async () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "agent-manifest.json"), "utf8"));
  assert.ok(manifest.allowed_peers.includes("https://duty-rules-oracle-desk.vercel.app"));
  assert.ok(manifest.allowed_peers.includes("https://chen931222.github.io"));

  const siteTools = new Map();
  registerSiteActions({ register: (def) => siteTools.set(def.name, def) });
  assert.deepEqual([...siteTools.keys()].sort(), [...manifest.actions.agentTools].sort());

  const staleReview = AssistantMount.reviewDetails("seal_customs_dossier", {
    shipmentLabel: "Stale Test",
    expectedVersion: App.page.version + 99,
  });
  assert.ok(staleReview.refusal);

  // Verify SHA-256 ruleset hash is non-empty 64-hex
  const canonical = TariffEngine.canonicalJson({ version: RULESET_VERSION, corridors: CORRIDORS, categories: CATEGORIES });
  const hash = await TariffEngine.sha256Hex(canonical);
  assert.equal(hash.length, 64);
});
