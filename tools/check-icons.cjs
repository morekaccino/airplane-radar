/*
 * Validate the airframe library, generated files, resolver, card sprite, and engine glyphs.
 * Run: node tools/check-icons.cjs
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
globalThis.window = globalThis;
require(path.join(ROOT, "data.js"));
require(path.join(ROOT, "icons", "aircraft-shapes.js"));
require(path.join(ROOT, "aircraft-icons.js"));
require(path.join(ROOT, "card-icons.js"));
require(path.join(ROOT, "engine-icons.js"));

const LIB = globalThis.RADAR_SHAPES;
const ICONS = globalThis.RADAR_ICONS;
const CARD = globalThis.RADAR_CARD_ICONS;
const ENGINES = globalThis.RADAR_ENGINE_ICONS;
const TYPES = globalThis.RADAR_DATA.TYPES;
const problems = [];

function fail(msg) { problems.push(msg); }

/* ---------------------------------------------------------------- geometry */

function parseBounds(d) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const tokens = d.match(/[MLQCZ]|-?\d+(?:\.\d+)?/g) || [];
  let nums = [];
  const flush = () => {
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const x = nums[i], y = nums[i + 1];
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    nums = [];
  };
  for (const t of tokens) {
    if (/^[MLQCZ]$/.test(t)) {
      flush();
    } else {
      nums.push(Number(t));
    }
  }
  flush();
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}

function validPath(id, tier, layer, d) {
  if (!d) return;
  if (/NaN|undefined|Infinity/.test(d)) { fail(`${id}/${tier}/${layer}: bad number`); return; }
  if (!/^[MLQCZ0-9.\- ]+$/.test(d)) { fail(`${id}/${tier}/${layer}: unsupported path token`); return; }
  if (!d.startsWith("M")) fail(`${id}/${tier}/${layer}: path does not start with M`);
  if (layer === "body" || layer === "parts" || layer === "glass") {
    const mCount = (d.match(/M/g) || []).length;
    const zCount = (d.match(/Z/g) || []).length;
    if (mCount !== zCount) fail(`${id}/${tier}/${layer}: open subpath (${mCount} M, ${zCount} Z)`);
  }
  const b = parseBounds(d);
  if (!(b.w > 0 && b.h > 0)) fail(`${id}/${tier}/${layer}: zero extent`);
  if (b.x0 < 2.5 || b.y0 < 2.5 || b.x1 > 125.5 || b.y1 > 125.5) {
    fail(`${id}/${tier}/${layer}: outside 128 viewBox (${b.x0.toFixed(1)},${b.y0.toFixed(1)}..${b.x1.toFixed(1)},${b.y1.toFixed(1)})`);
  }
}

const ids = LIB.ids;
if (ids.length !== Object.keys(LIB.shapes).length) fail("id count mismatch");
if (new Set(ids).size !== ids.length) fail("duplicate ids");
let totalBytes = 0;
for (const id of ids) {
  const def = LIB.shapes[id];
  if (!def.code && !LIB.classLabels[id]) fail(`${id}: missing class label`);
  if (!(def.scale > 0 && def.scale <= 1.2)) fail(`${id}: bad scale`);
  if (typeof def.spin !== "boolean") fail(`${id}: bad spin`);
  for (const tier of ["compact", "full"]) {
    const t = def.tiers[tier];
    for (const layer of ["body", "parts", "lines", "glass", "windows"]) {
      if (typeof t[layer] !== "string") fail(`${id}/${tier}/${layer}: missing layer`);
      validPath(id, tier, layer, t[layer]);
      totalBytes += (t[layer] || "").length;
    }
    if (!t.body) fail(`${id}/${tier}: empty body`);
    if (tier === "compact" && (t.lines || t.glass || t.windows)) fail(`${id}/compact: technical layers must be empty`);
    const b = parseBounds(t.body);
    if (Math.abs((b.x0 + b.x1) / 2 - 64) > 1.2) fail(`${id}/${tier}: silhouette is off centre (${((b.x0 + b.x1) / 2).toFixed(2)})`);
    if (Math.max(b.w, b.h) > 124) fail(`${id}/${tier}: silhouette leaves margin`);
  }
  const file = path.join(ROOT, "icons", def.code ? "types" : "", `${id}.svg`);
  if (!fs.existsSync(file)) {
    fail(`${id}: missing generated svg`);
  } else {
    const svg = fs.readFileSync(file, "utf8");
    if (!svg.includes('viewBox="0 0 128 128"')) fail(`${id}: bad viewBox in svg`);
    if (!svg.includes(def.tiers.full.body.slice(0, 48))) fail(`${id}: svg body mismatch`);
    if (def.tiers.full.parts && !svg.includes('class="shape-parts"')) fail(`${id}: svg missing parts layer`);
  }
}

// Every measured type must keep the span/length proportion it was built with.
for (const code of Object.keys(LIB.byType)) {
  const dim = LIB.dims[code];
  if (!dim) { fail(`${code}: missing dimension record`); continue; }
  const b = parseBounds(LIB.shapes[code].tiers.full.body);
  const expected = dim.span / dim.length;
  const got = b.w / b.h;
  const ratio = got / expected;
  // Propellers, floats, and rotors legitimately extend the bounds past span or length.
  if (ratio < 0.76 || ratio > 1.3) fail(`${code}: silhouette aspect ${got.toFixed(3)} vs measured ${expected.toFixed(3)}`);
  if (code === "A388" && !(b.w > b.h)) fail("A388: span must exceed length");
  if (code === "A319" && !(b.w < b.h)) fail("A319: length must exceed span");
}

// Same-family stretches must become longer, and therefore narrower in planform.
const ratioOf = id => {
  const b = parseBounds(LIB.shapes[id].tiers.full.body);
  return b.w / b.h;
};
const stretchOrders = [
  ["A319", "A320", "A321"], ["A332", "A333"], ["B788", "B789", "B78X"],
  ["A359", "A35K"], ["E170", "E75L", "E190", "E195"], ["CRJ2", "CRJ7", "CRJ9", "CRJX"],
];
for (const order of stretchOrders) {
  for (let i = 0; i + 1 < order.length; i++) {
    if (!(ratioOf(order[i]) > ratioOf(order[i + 1]))) {
      fail(`stretch order ${order[i]} -> ${order[i + 1]}: ${ratioOf(order[i]).toFixed(3)} <= ${ratioOf(order[i + 1]).toFixed(3)}`);
    }
  }
}

/* ---------------------------------------------------------------- classifier */

const cases = [
  ["A388", "A5", "", "heavy-quad", "A388"],
  ["B77W", "A5", "", "heavy-twin", "B77W"],
  ["A319", "A3", "", "narrow-twin", "A319"],
  ["A20N", "A3", "", "narrow-twin", "A20N"],
  ["PC12", "A1", "", "turboprop-single", "PC12"],
  ["F50", "A3", "", "turboprop-high", "F50"],
  ["B738", "A3", "", "narrow-twin", "B738"],
  ["MD11", "A5", "", "heavy-trijet", "MD11"],
  ["B461", "A3", "", "narrow-quad", "B461"],
  ["MD82", "A3", "", "narrow-rear", "MD82"],
  ["B722", "A3", "", "narrow-trijet", "narrow-trijet"],
  ["CRJ9", "A3", "", "regional-rear", "CRJ9"],
  ["E75L", "A3", "", "regional-wing", "E75L"],
  ["AT76", "A3", "", "turboprop-high", "AT76"],
  ["B350", "A2", "", "turboprop-low", "B350"],
  ["C208", "A1", "", "turboprop-single", "C208"],
  ["C68A", "A2", "", "bizjet", "C68A"],
  ["FA7X", "A3", "", "bizjet-trijet", "FA7X"],
  ["C172", "A1", "", "light-single", "C172"],
  ["BE58", "A1", "", "light-twin", "light-twin"],
  ["DHC2", "A1", "", "seaplane", "seaplane"],
  ["F16", "A6", "", "fighter", "fighter"],
  ["B52", "A5", "", "bomber", "bomber"],
  ["B2", "A5", "", "flying-wing", "flying-wing"],
  ["R44", "A7", "", "heli", "heli"],
  ["MTO3", "A7", "", "gyro", "gyro"],
  ["", "B6", "DJI MAVIC 3", "drone-quad", "drone-quad"],
  ["MQ9", "B6", "", "drone-fixed", "drone-fixed"],
  ["DG", "B1", "", "glider", "glider"],
  ["BAL", "B2", "", "balloon", "balloon"],
  ["B3", "B3", "", "chute", "chute"],
  ["P92", "B4", "", "ultralight", "ultralight"],
  ["SHUT", "B7", "", "space", "space"],
  ["C2", "C2", "", "ground", "ground"],
  ["C17", "A5", "", "military-transport", "C17"],
  ["C130", "A5", "", "military-transport", "C130"],
];

for (const [t, category, desc, kind, shape] of cases) {
  const ac = { t, category, desc };
  const gotKind = ICONS.classFor(ac);
  if (gotKind !== kind) fail(`classify ${t || desc}: ${gotKind} != ${kind}`);
  const r = ICONS.resolve(ac);
  if (r.shape !== shape) fail(`shape ${t || desc}: ${r.shape} != ${shape}`);
  if (r.label === "CLASS UNKNOWN") fail(`label ${t || desc}: CLASS UNKNOWN`);
  if (!LIB.classLabels[r.kind]) fail(`kind ${t || desc}: missing label for ${r.kind}`);
}

for (const code of Object.keys(TYPES)) {
  const area = code.charAt(0) === "B" || code.charAt(0) === "A" ? "A3" : "A1";
  const r = ICONS.resolve({ t: code, category: area });
  if (r.shape !== code) fail(`local type ${code}: resolved ${r.shape}`);
  if (r.label === "CLASS UNKNOWN") fail(`local type ${code}: unknown label`);
  if (r.kind !== LIB.shapes[code].kind) fail(`local type ${code}: classifier kind ${r.kind} != planform kind ${LIB.shapes[code].kind}`);
}

const unknown = ICONS.resolve({ t: "ZZZZ", category: "", desc: "UNIDENTIFIED OBJECT" });
if (unknown.kind !== "unknown" || unknown.shape !== "unknown" || unknown.label !== "CLASS UNKNOWN") {
  fail("unknown type must use the neutral unknown shape and CLASS UNKNOWN label");
}
if (!LIB.has(unknown.shape)) fail("unknown type must still have a drawable shape");
if (!ICONS.markup("unknown", 2).includes("shape-body")) fail("unknown shape markup is empty");

// Emitter categories that override a type code must also override its drawing.
const overrides = [
  [{ t: "A320", category: "C2" }, "ground", "ground"],
  [{ t: "A320", category: "B1" }, "glider", "glider"],
  [{ t: "B738", category: "B2" }, "balloon", "balloon"],
  [{ t: "DHC6", category: "A1", desc: "SEAPLANE ON FLOATS" }, "seaplane", "seaplane"],
];
for (const [ac, kind, shape] of overrides) {
  const r = ICONS.resolve(ac);
  if (r.kind !== kind || r.shape !== shape) fail(`override ${ac.t}/${ac.category || ac.desc}: ${r.kind}/${r.shape} != ${kind}/${shape}`);
}

const familyCases = [
  ["A389", "A388"], ["B73X", "B738"], ["B788", "B788"], ["A358", "A359"],
  ["C130J", "C130"], ["C5M", "C5"], ["K35R", "K35R"], ["A400M", "A400"],
  ["C25B", "C25A"], ["GLF5", "GLF6"], ["B739", "B739"], ["E175", "E75L"], ["A318", "A319"],
];
for (const [code, expected] of familyCases) {
  const got = ICONS.resolve({ t: code, category: "A3" }).shape;
  if (got !== expected) fail(`family ${code}: ${got} != ${expected}`);
}

/* ---------------------------------------------------------------- tiers and markup */

if (ICONS.tierFor(20) !== "compact") fail("20 px must use compact tier");
if (ICONS.tierFor(27.9) !== "compact") fail("27.9 px must use compact tier");
if (ICONS.tierFor(28) !== "structural") fail("28 px must use structural tier");
if (ICONS.tierFor(63.9) !== "structural") fail("63.9 px must use structural tier");
if (ICONS.tierFor(64) !== "plate") fail("64 px must use plate tier");

for (const id of ["A320", "B744", "C172", "heli"]) {
  const compact = ICONS.markup(id, 0);
  const structural = ICONS.markup(id, 1);
  const plate = ICONS.markup(id, 2);
  if (!compact.includes("shape-body") || compact.includes("shape-lines") || compact.includes("shape-glass") || compact.includes("shape-windows")) fail(`${id}: compact markup has technical layers`);
  if (!structural.includes("shape-parts") || structural.includes("shape-lines")) fail(`${id}: structural markup has wrong layers`);
  if (!plate.includes("shape-body") || !plate.includes("shape-parts")) fail(`${id}: plate markup is incomplete`);
}
if (!ICONS.markup("A320", 2).includes("shape-lines")) fail("A320 plate markup missing control lines");
if (ICONS.markup(null, 2) !== "") fail("markup(null) must be empty");

/* ---------------------------------------------------------------- manifest and sheets */

const manifestFile = path.join(ROOT, "icons", "manifest.json");
if (!fs.existsSync(manifestFile)) {
  fail("missing manifest.json");
} else {
  const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
  if (manifest.viewBox !== 128) fail("manifest viewBox must be 128");
  if (!Array.isArray(manifest.icons) || manifest.icons.length !== ids.length) fail("manifest icon count mismatch");
  for (const item of manifest.icons) {
    if (!fs.existsSync(path.join(ROOT, item.file))) fail(`manifest missing file ${item.file}`);
    if (!item.label || !item.kind) fail(`manifest entry ${item.id} lacks label or kind`);
  }
}
for (const page of ["index.html", "card-icons.html"]) {
  const html = fs.readFileSync(path.join(ROOT, "icons", page), "utf8");
  if (!html.includes("<!doctype html>")) fail(`icons/${page}: missing doctype`);
  if (/tabler|lucide/i.test(html)) fail(`icons/${page}: stale third-party credit`);
}

/* ---------------------------------------------------------------- sprite and engines */

const EXPECTED_NAMES = [
  "ci-dist", "ci-alt", "ci-gs", "ci-vs", "ci-brg", "ci-sqk", "ci-trk", "ci-age",
  "ci-phase", "ci-trend", "ci-eta", "ci-airport", "ci-runway", "ci-route", "ci-operator",
  "ci-country", "ci-wake", "ci-engine", "ci-built", "ci-hex", "ci-category", "ci-signal",
  "ci-accuracy", "ci-source", "ci-alert", "ci-ground", "ci-ident", "ci-military", "ci-cargo",
  "ci-stale", "ci-live", "ci-copy", "ci-share", "ci-pin", "ci-info", "ci-chevron", "ci-search",
  "ci-filter", "ci-close", "ci-refresh",
];
if (CARD.names.length !== 40) fail(`card sprite has ${CARD.names.length} names, expected 40`);
for (const name of EXPECTED_NAMES) {
  if (!CARD.names.includes(name)) fail(`sprite missing ${name}`);
  if (!CARD.sprite.includes(`id="${name}"`)) fail(`sprite markup missing ${name}`);
}
for (const name of CARD.names) {
  if (!EXPECTED_NAMES.includes(name)) fail(`unexpected sprite name ${name}`);
  if (!CARD.symbols[name] || !CARD.symbols[name].trim()) fail(`empty symbol ${name}`);
}
const cardSource = fs.readFileSync(path.join(ROOT, "card-icons.js"), "utf8");
if (/tabler|lucide/i.test(cardSource)) fail("card-icons.js still credits a third-party set");
if (/https?:\/\/(?!www\.w3\.org)/.test(cardSource)) fail("card-icons.js contains an external URL");
for (const key of ["J", "T", "P", "E"]) {
  if (!ENGINES[key] || !ENGINES[key].includes("<svg")) fail(`engine glyph ${key} missing`);
  if (!ENGINES[key].includes("viewBox=\"0 0 24 24\"")) fail(`engine glyph ${key} has bad viewBox`);
}
if (/NaN|undefined/.test(JSON.stringify(ENGINES))) fail("engine glyph contains bad token");

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`OK ${ids.length} shapes (${Object.keys(LIB.classLabels).length} classes, ${Object.keys(LIB.byType).length} types), ${cases.length} classifier cases, ${familyCases.length} family cases, ${CARD.names.length} card symbols, ${Object.keys(ENGINES).length} engine glyphs.`);
console.log(`Path data: ${(totalBytes / 1024).toFixed(0)} KB across compact and full tiers.`);
