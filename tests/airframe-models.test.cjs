/*
 * Tests for airframe-models.js and the local 3D model catalog.
 * Run: node --test tests/airframe-models.test.cjs
 */
"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

require("../icons/aircraft-shapes.js");
const catalog = require("../airframe-models.js");
const root = path.join(__dirname, "..");

floorCheck();
function floorCheck() {
  const shapes = globalThis.RADAR_SHAPES;
  assert.ok(shapes && shapes.ids.length > 100, "shape library loaded");
}

test("every model file exists and is non-trivial", () => {
  const ids = Object.keys(catalog.MODELS);
  assert.ok(ids.length >= 60, `expected 60+ models, got ${ids.length}`);
  for (const id of ids) {
    const file = path.join(root, catalog.MODELS[id].file);
    const stat = fs.statSync(file);
    assert.ok(stat.size > 10000, `${id} too small`);
    assert.ok(stat.size < 3 * 1024 * 1024, `${id} too large`);
  }
});

test("every mapped id resolves to a real model", () => {
  for (const [code, id] of Object.entries(catalog.TYPE_MODELS)) {
    assert.ok(catalog.MODELS[id], `${code} -> missing model ${id}`);
  }
  for (const [kind, id] of Object.entries(catalog.CLASS_MODELS)) {
    assert.ok(catalog.MODELS[id], `class ${kind} -> missing model ${id}`);
  }
});

test("all measured type shapes resolve to a 3D model", () => {
  const classIds = new Set(Object.keys(globalThis.RADAR_SHAPES.classLabels));
  const missing = [];
  for (const id of globalThis.RADAR_SHAPES.ids) {
    if (classIds.has(id)) continue;
    const hit = catalog.modelFor({ shape: id, type: id });
    if (!hit) missing.push(id);
  }
  assert.deepEqual(missing, []);
});

test("class resolution maps known classes and leaves plate-only classes alone", () => {
  const plateClasses = ["flying-wing", "drone-quad", "drone-fixed", "balloon", "chute", "space", "ground", "unknown"];
  for (const kind of plateClasses) {
    assert.equal(catalog.modelFor({ kind }), null, `${kind} should stay on the plate`);
  }
  assert.equal(catalog.modelFor({ kind: "narrow-twin" }).id, "a320");
  assert.equal(catalog.modelFor({ kind: "light-single" }).id, "c182");
  assert.equal(catalog.modelFor({ kind: "heli" }).id, "heli");
});

test("type aliases and extra codes resolve", () => {
  const cases = {
    A20N: "a320", A35K: "a359", B38M: "b738", B77W: "b773", E75L: "e170",
    CRJ7: "crj700", AT76: "at75", SR20: "sr22", SR22: "sr22", C150: "c150", C152: "c152", C172: "c172",
    TBM9: "pc12", B712: "b712", B722: "b722", L101: "l1011", A306: "a300", A310: "a300",
    D328: "d328", C750: "c750", F16: "f16", F15: "f15", F18: "f18", A10: "a10", R44: "r44",
    BE35: "be35", B430: "b430", AS50: "as50",
    BE20: "b200", DHC6: "dhc6", T134: "t134", TU54: "tu154", IL76: "il76", MD11: "md11",
    B707: "b707", DC8: "dc8", GLF6: "g550", C56X: "c561",
    E45X: "e145", E550: "c750", E75S: "e170", F2TH: "fa50", GL7T: "g550", H25B: "c550",
    LJ60: "c561", H500: "b407", C700: "c750",
  };
  for (const [type, expected] of Object.entries(cases)) {
    assert.equal(catalog.modelFor({ type }).id, expected, type);
  }
  assert.equal(catalog.modelFor({ type: "ZZZZ" }), null);
});

test("resolved class override prevents mismatched 3D models", () => {
  assert.equal(catalog.modelFor({ type: "A320", shape: "ground", kind: "ground" }), null);
  assert.equal(catalog.modelFor({ type: "C208", shape: "seaplane", kind: "seaplane" }).id, "dhc6");
  assert.equal(catalog.modelFor({ type: "B738", shape: "balloon", kind: "balloon" }), null);
  assert.equal(catalog.modelFor({ type: "A320", shape: "A320", kind: "narrow-twin" }).id, "a320");
});

test("catalog exposes model resolution only", () => {
  assert.equal(typeof catalog.modelFor, "function");
  assert.equal(catalog.liveryFor, undefined);
  assert.equal(catalog.LIVERY_RULES, undefined);
});
