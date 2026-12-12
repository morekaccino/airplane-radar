/*
 * Validate the airframe library, generated files, and classifier.
 * Run: node tools/check-icons.cjs
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
globalThis.window = globalThis;
require(path.join(ROOT, "data.js"));
require(path.join(ROOT, "icons", "aircraft-shapes.js"));
require(path.join(ROOT, "aircraft-icons.js"));

const LIB = globalThis.RADAR_SHAPES;
const ICONS = globalThis.RADAR_ICONS;
const problems = [];

const ids = LIB.ids;
if (ids.length !== Object.keys(LIB.shapes).length) problems.push("id count mismatch");
if (new Set(ids).size !== ids.length) problems.push("duplicate ids");

for (const id of ids) {
  const def = LIB.shapes[id];
  if (!def.body || typeof def.body !== "string") problems.push(`${id}: missing body`);
  if (/NaN|undefined/.test(def.body)) problems.push(`${id}: bad body token`);
  if (def.detail && /NaN|undefined/.test(def.detail)) problems.push(`${id}: bad detail token`);
  if (!(def.scale > 0 && def.scale <= 1.2)) problems.push(`${id}: bad scale`);
  if (!def.label) problems.push(`${id}: missing label`);
  const file = path.join(ROOT, "icons", `${id}.svg`);
  if (!fs.existsSync(file)) {
    problems.push(`${id}: missing svg`);
  } else {
    const svg = fs.readFileSync(file, "utf8");
    if (!svg.includes('viewBox="0 0 64 64"')) problems.push(`${id}: bad viewBox`);
    if (!svg.includes(def.body.slice(0, 40))) problems.push(`${id}: svg body mismatch`);
  }
}

const manifestFile = path.join(ROOT, "icons", "manifest.json");
if (!fs.existsSync(manifestFile)) {
  problems.push("missing manifest.json");
} else {
  const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
  if (!Array.isArray(manifest.icons) || manifest.icons.length !== ids.length) {
    problems.push("manifest count mismatch");
  }
}

const cases = [
  ["A388", "A5", "", "heavy-quad"],
  ["B77W", "A5", "", "heavy-twin"],
  ["MD11", "A5", "", "heavy-trijet"],
  ["B738", "A3", "", "narrow-twin"],
  ["B461", "A3", "", "narrow-quad"],
  ["MD82", "A3", "", "narrow-rear"],
  ["B722", "A3", "", "narrow-trijet"],
  ["CRJ9", "A3", "", "regional-rear"],
  ["E75L", "A3", "", "regional-wing"],
  ["AT76", "A3", "", "turboprop-high"],
  ["B350", "A2", "", "turboprop-low"],
  ["C208", "A1", "", "turboprop-single"],
  ["C68A", "A2", "", "bizjet"],
  ["FA7X", "A3", "", "bizjet-trijet"],
  ["C172", "A1", "", "light-single"],
  ["BE58", "A1", "", "light-twin"],
  ["DHC2", "A1", "", "seaplane"],
  ["F16", "A6", "", "fighter"],
  ["B52", "A5", "", "bomber"],
  ["B2", "A5", "", "flying-wing"],
  ["R44", "A7", "", "heli"],
  ["MTO3", "A7", "", "gyro"],
  ["B6", "B6", "DJI MAVIC 3", "drone-quad"],
  ["MQ9", "B6", "", "drone-fixed"],
  ["DG", "B1", "", "glider"],
  ["BAL", "B2", "", "balloon"],
  ["B3", "B3", "", "chute"],
  ["P92", "B4", "", "ultralight"],
  ["SHUT", "B7", "", "space"],
  ["C2", "C2", "", "ground"],
];

for (const [t, category, desc, expected] of cases) {
  const got = ICONS.classFor({ t, category, desc });
  if (got !== expected) problems.push(`classify ${t || desc}: ${got} != ${expected}`);
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`OK ${ids.length} shapes, ${cases.length} classifier cases`);
