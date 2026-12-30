import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { TariffEngine } from "../js/tariff-engine.js";
import { App } from "../js/app.js";
import { registerActions as registerSiteActions } from "../site-actions.js";
import { registerActions as registerBridgeActions } from "../bridge/bridge-actions.js";
import { AssistantMount } from "../site.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("EU IOSS EUR 150 cliff: CN -> EU strollers triggers duty above EUR 150 and exempts below", () => {
  // 3 x $58 = $174 FOB -> EUR 160.08 (> EUR 150 -> NOT duty exempt)
  const above = TariffEngine.calculateLandedCost({
    origin: "CN",
    destination: "EU",
    category: "baby_strollers",
    quantity: 3,
    unitFobUsd: 58,
    shippingUsd: 42,
    insuranceUsd: 6,
  });
  assert.equal(above.ok, true);
  assert.equal(above.breakdown.dutyExempt, false);
  assert.ok(above.breakdown.totalDutyUsd > 0);
  assert.ok(above.breakdown.vatUsd > 0);

  // 2 x $58 = $116 FOB -> EUR 106.72 (<= EUR 150 -> duty exempt, VAT still charged)
  const below = TariffEngine.calculateLandedCost({
    origin: "CN",
    destination: "EU",
    category: "baby_strollers",
    quantity: 2,
    unitFobUsd: 58,
    shippingUsd: 30,
    insuranceUsd: 4,
  });
  assert.equal(below.ok, true);
  assert.equal(below.breakdown.dutyExempt, true);
  assert.equal(below.breakdown.totalDutyUsd, 0);
  assert.ok(below.breakdown.vatUsd > 0);
});

test("US Section 301 + MPF + Section 321 exclusion for CN-origin power banks", () => {
  const quote = TariffEngine.calculateLandedCost({
    origin: "CN",
    destination: "US",
    category: "power_banks",
    quantity: 20,
    unitFobUsd: 19,
    shippingUsd: 85,
    insuranceUsd: 12,
  });
  assert.equal(quote.ok, true);
  assert.equal(quote.breakdown.dutyExempt, false);
  assert.equal(quote.breakdown.surchargeRatePct, 25);
  assert.ok(quote.breakdown.surchargeDutyUsd > 0);
  assert.equal(quote.breakdown.mpfUsd, 32.71);

  const cliff = TariffEngine.analyzeDeMinimisCliff({
    origin: "CN",
    destination: "US",
    category: "power_banks",
    quantity: 20,
    unitFobUsd: 19,
    shippingUsd: 85,
    insuranceUsd: 12,
  });
  assert.equal(cliff.ok, true);
  assert.equal(cliff.status, "excluded");
});

test("Japan JPY 10,000 exemption exempts both duty and consumption tax", () => {
  const quote = TariffEngine.calculateLandedCost({
    origin: "US",
    destination: "JP",
    category: "specialty_coffee",
    quantity: 3,
    unitFobUsd: 12,
    shippingUsd: 15,
    insuranceUsd: 0,
  });
  assert.equal(quote.ok, true);
  assert.equal(quote.breakdown.dutyExempt, true);
  assert.equal(quote.breakdown.taxExempt, true);
  assert.equal(quote.breakdown.totalImportChargesUsd, 0);
});

test("Multi-corridor comparison returns sorted destinations excluding origin", () => {
  const cmp = TariffEngine.compareCorridors({
    origin: "VN",
    category: "electronics_audio",
    quantity: 4,
    unitFobUsd: 44,
    shippingUsd: 28,
  });
  assert.equal(cmp.ok, true);
  assert.equal(cmp.corridors.length, 8);
  for (let i = 1; i < cmp.corridors.length; i++) {
    assert.ok(cmp.corridors[i].totalLandedCostUsd >= cmp.corridors[i - 1].totalLandedCostUsd);
  }
});

test("Private vault secrets never leak into getState, bridge actions, or sealed dossiers", async () => {
  App.page.privateVault.supplierName = "SUPER_SECRET_FACTORY_CO";
  App.page.privateVault.internalSku = "SECRET-SKU-999";
  App.page.privateVault.targetRetailUsd = 299;

  const stateJson = JSON.stringify(App.page.getState());
  assert.equal(stateJson.includes("SUPER_SECRET_FACTORY_CO"), false);
  assert.equal(stateJson.includes("SECRET-SKU-999"), false);
  assert.equal(stateJson.includes("299"), false);

  const bridgeTools = new Map();
  registerBridgeActions({ register: (def) => bridgeTools.set(def.name, def) });
  assert.equal(bridgeTools.size, 4);
  for (const def of bridgeTools.values()) {
    assert.equal(def.effect, "read");
    assert.equal(def.availability, "bridge");
    assert.deepEqual(def.callerOrigins, ["*"]);
  }
  const bridgeStateJson = JSON.stringify(await bridgeTools.get("get_desk_state").execute({}));
  assert.equal(bridgeStateJson.includes("SUPER_SECRET_FACTORY_CO"), false);
  assert.equal(bridgeStateJson.includes("SECRET-SKU-999"), false);

  const sealRes = await App.page.sealDossier({
    shipmentLabel: "Privacy Audit Test",
    expectedVersion: App.page.version,
  });
  assert.equal(sealRes.ok, true);
  const sealed = App.page.dossiers[0];
  const sealedJson = JSON.stringify(sealed);
  assert.equal(sealedJson.includes("SUPER_SECRET_FACTORY_CO"), false);
  assert.equal(sealedJson.includes("SECRET-SKU-999"), false);

  // Verify intact signature & 1-byte tamper rejection
  const validCheck = await TariffEngine.verifyDossierCrypto(sealed);
  assert.equal(validCheck.valid, true);

  const tampered = structuredClone(sealed);
  tampered.payload.breakdown.totalLandedCostUsd += 0.01;
  const tamperCheck = await TariffEngine.verifyDossierCrypto(tampered);
  assert.equal(tamperCheck.valid, false);
});

test("Site actions match manifest agentTools and optimistic expectedVersion rejects stale seal", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "agent-manifest.json"), "utf8"));
  const siteTools = new Map();
  registerSiteActions({ register: (def) => siteTools.set(def.name, def) });

  assert.deepEqual([...siteTools.keys()].sort(), [...manifest.actions.agentTools].sort());
  assert.equal(siteTools.get("update_shipment_plan").effect, "write");
  assert.ok(siteTools.get("update_shipment_plan").description.includes("only when the visitor asks"));
  assert.equal(siteTools.get("seal_customs_dossier").effect, "irreversible");

  const staleReview = AssistantMount.reviewDetails("seal_customs_dossier", {
    shipmentLabel: "Stale Test",
    expectedVersion: App.page.version + 99,
  });
  assert.ok(staleReview.refusal);

  const validReview = AssistantMount.reviewDetails("seal_customs_dossier", {
    shipmentLabel: "Valid Test",
    expectedVersion: App.page.version,
  });
  assert.equal(validReview.refusal, undefined);
  assert.ok(validReview["Total landed cost"]);
});
