// Checks for the specialist layer: the knowledge pool, the compatibility
// engine, the layout planner actions. Run with the other tests:
//   node --test "<site>/tests/*.test.mjs"
// The engine tests use the real pool from knowledge-data.js; the action
// tests drive the real page object on the stub document, like the main
// suite does.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { StubDocument } from "./stub_document.mjs";
import { StubOption } from "./stub_option.mjs";
import { CLAIMS, LAYOUT_STYLES, SETUP } from "../knowledge-data.js";
import { careGuide, checkCompatibility, liveClaims, suggestLayout } from "../specialist.js";

const BASE = "http://localhost:8080";
globalThis.document = StubDocument.fromHtml(await readFile(new URL("../index.html", import.meta.url), "utf8"), `${BASE}/`);
globalThis.Option = StubOption;
const { App } = await import("../script.js");
App.fixedNow = "2026-11-13T18:30:00";

const POOL = { setup: SETUP, claims: CLAIMS };
const ALL_IDS = App.CATALOG.map((item) => item.id);

test("the pool has live claims for every catalog item", () => {
  assert.ok(liveClaims(POOL).length >= 40);
  for (const id of ALL_IDS) {
    assert.ok(careGuide(POOL, id) !== null, `no care knowledge for ${id}`);
  }
});

test("care guide returns claims with evidence, and keeps the contested pair visible", () => {
  const guide = careGuide(POOL, "seiryu-stone");
  assert.ok(guide.claims.length >= 3);
  for (const claim of guide.claims) {
    assert.ok(claim.evidence.length > 0 && claim.source.length > 0, `claim ${claim.id} lacks evidence or source`);
  }
  assert.equal(guide.contested.length, 1);
  assert.equal(guide.contested[0].predicate, "effect.ph");
  assert.deepEqual(guide.contested[0].claims.map((c) => c.id).sort(), ["k-seiryu-effect-a", "k-seiryu-effect-b"]);
});

test("compatibility flags a high-light, CO2-recommended plant in a low-tech setup", () => {
  const result = checkCompatibility(POOL, ["dwarf-hairgrass"], { light: "low", co2: false });
  const messages = result.issues.map((i) => i.message).join("\n");
  assert.match(messages, /needs light at high level/);
  assert.match(messages, /CO2 is recommended/);
  for (const issue of result.issues) assert.ok(issue.claimIds.length > 0);
});

test("compatibility passes an easy plant in a matching setup", () => {
  const result = checkCompatibility(POOL, ["anubias-nana-petite"], { light: "low", co2: false, temperatureC: 25, ph: 7.0 });
  assert.deepEqual(result.issues, []);
});

test("compatibility warns when Seiryu Stone can push Monte Carlo out of its pH range", () => {
  const result = checkCompatibility(POOL, ["seiryu-stone", "monte-carlo"], { ph: 7.4 });
  const warning = result.issues.find((i) => i.subject === "monte-carlo" && i.severity === "warning");
  assert.ok(warning, "expected a cross-item pH warning");
  assert.ok(warning.claimIds.includes("k-seiryu-effect-a"));
  assert.ok(result.notes.some((n) => n.subject === "seiryu-stone"), "contested note missing");
});

test("compatibility credits the aquasoil for a root feeder's substrate need", () => {
  const bare = checkCompatibility(POOL, ["amazon-sword"], { equipment: [] });
  assert.ok(bare.issues.some((i) => i.message.includes("nutrient substrate")));
  const covered = checkCompatibility(POOL, ["amazon-sword", "aquasoil-substrate"], { equipment: [] });
  assert.ok(!covered.issues.some((i) => i.message.includes("nutrient substrate")));
});

test("low-tech suggestions contain only no-CO2, low-or-medium-light plants", () => {
  const proposal = suggestLayout(POOL, LAYOUT_STYLES, "low-tech", ALL_IDS);
  assert.ok(proposal.placements.length >= 4);
  const ids = new Set(proposal.placements.map((p) => p.id));
  assert.ok(!ids.has("dwarf-hairgrass"), "hairgrass needs high light and CO2");
  assert.ok(ids.has("anubias-nana-petite"));
  for (const reason of proposal.reasons) assert.ok(reason.claimIds.length > 0);
});

test("iwagumi suggestion puts the feature stone on a golden point with a support stone", () => {
  const proposal = suggestLayout(POOL, LAYOUT_STYLES, "iwagumi", ALL_IDS);
  const stones = proposal.placements.filter((p) => p.id === "seiryu-stone");
  assert.equal(stones.length, 2);
  assert.ok(Math.abs(stones[0].x - 0.382) < 1e-9 || Math.abs(stones[0].x - 0.618) < 1e-9);
  assert.ok(stones[0].scale > stones[1].scale);
});

test("the page's care guide action refuses an unknown id and answers a known one", () => {
  assert.equal(App.page.careGuide("no-such-item").ok, false);
  const guide = App.page.careGuide("java-fern");
  assert.equal(guide.ok, true);
  assert.equal(guide.subject, "java-fern");
});

test("the page's compatibility action defaults to the cart and validates its input", () => {
  assert.equal(App.page.checkCompatibility({}).ok, false);
  App.page.addItem("dwarf-hairgrass", 1);
  const result = App.page.checkCompatibility({ setup: { light: "low", co2: false } });
  assert.equal(result.ok, true);
  assert.ok(result.issues.length >= 2);
  assert.equal(App.page.checkCompatibility({ ids: ["java-fern"], setup: { light: "dim" } }).ok, false);
  App.page.setQuantities([{ id: "dwarf-hairgrass", quantity: 0 }]);
});

test("layout actions validate, replace and version the draft", () => {
  const before = App.page.layoutState();
  assert.equal(App.page.setLayout([{ id: "nope", x: 0.5, y: 0.5 }]).ok, false);
  assert.equal(App.page.setLayout([{ id: "java-fern", x: 1.5, y: 0.5 }]).ok, false);
  assert.deepEqual(App.page.layoutState(), before);
  const set = App.page.setLayout([{ id: "spider-wood", x: 0.382, y: 0.55, scale: 1.5, layer: 2 }]);
  assert.equal(set.ok, true);
  assert.equal(set.layout.version, before.version + 1);
  assert.deepEqual(App.page.layoutState().placements, [{ id: "spider-wood", x: 0.382, y: 0.55, scale: 1.5, layer: 2 }]);
  const state = App.page.getState();
  assert.equal(state.layout.version, set.layout.version);
});

test("the page's suggest action refuses an unknown style", () => {
  assert.equal(App.page.suggestLayout("dutch").ok, false);
  assert.equal(App.page.suggestLayout("jungle").ok, true);
});
