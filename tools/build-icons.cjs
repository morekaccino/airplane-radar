/*
 * Build standalone SVG files, the manifest, contact sheets, and icon previews.
 * Run: node tools/build-icons.cjs
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "icons");
const TYPES_OUT = path.join(OUT, "types");

globalThis.window = globalThis;
require(path.join(ROOT, "data.js"));
require(path.join(OUT, "aircraft-shapes.js"));
require(path.join(ROOT, "aircraft-icons.js"));
require(path.join(ROOT, "card-icons.js"));
require(path.join(ROOT, "engine-icons.js"));

const LIB = globalThis.RADAR_SHAPES;
const ICONS = globalThis.RADAR_ICONS;
const CARD = globalThis.RADAR_CARD_ICONS;
const ENGINES = globalThis.RADAR_ENGINE_ICONS;
const TYPES = (globalThis.RADAR_DATA && globalThis.RADAR_DATA.TYPES) || {};

const CLASS_SAMPLES = {
  "heavy-quad": "A388 / B744 / A346", "heavy-twin": "B77W / B789 / A359",
  "heavy-trijet": "MD11 / DC10 / L101", "narrow-twin": "B738 / A20N / BCS3",
  "narrow-quad": "B461 / RJ85", "regional-rear": "CRJ9 / E145 / F100",
  "narrow-rear": "MD82 / B712 / DC9", "narrow-trijet": "B722 / T154 / YK42",
  "regional-wing": "E75L / E195 / SU95", "turboprop-high": "AT76 / DH8D / D328",
  "turboprop-low": "SF34 / B350 / JS41", "turboprop-single": "C208 / PC12 / TBM9",
  bizjet: "C68A / GLF6 / CL30", "bizjet-trijet": "FA7X / F900",
  "light-single": "C172 / C182 / P28A", "light-twin": "BE58 / DA42 / PA34",
  seaplane: "DHC2 / DHC3 / DHC5", fighter: "F16 / F22 / F35",
  bomber: "B52 / B1B / TU95", "flying-wing": "B2 / B21",
  heli: "R44 / B407 / H145", gyro: "MTO3 / CA22",
  "drone-quad": "MAVIC / PHANTOM / B6", "drone-fixed": "MQ9 / RQ4 / TB2",
  glider: "DG / ASW / LS8", balloon: "BAL / CAMERON",
  chute: "B3", ultralight: "B4 / P92 / CTLS", space: "SHUT / B7",
  ground: "C1-C6", "military-transport": "C17 / C5 / K35R", unknown: "No reliable class or type",
};

const SAMPLES = {};
for (const code of Object.keys(TYPES)) SAMPLES[code] = TYPES[code][0];
SAMPLES["military-transport"] = "C-17 / C-5 / KC-135";

const CARD_MEANINGS = {
  "ci-dist": "distance / radar", "ci-alt": "altitude", "ci-gs": "ground speed",
  "ci-vs": "vertical rate", "ci-brg": "bearing / compass", "ci-sqk": "squawk code",
  "ci-trk": "track / heading", "ci-age": "age / clock", "ci-phase": "flight phase",
  "ci-trend": "closing trend", "ci-eta": "estimated arrival", "ci-airport": "airport tower",
  "ci-runway": "runway", "ci-route": "route", "ci-operator": "operator / hangar",
  "ci-country": "country / flag", "ci-wake": "wake turbulence", "ci-engine": "turbine fan",
  "ci-built": "build year", "ci-hex": "transponder hex", "ci-category": "category",
  "ci-signal": "signal strength", "ci-accuracy": "accuracy / target", "ci-source": "broadcast source",
  "ci-alert": "alert", "ci-ground": "on ground", "ci-ident": "ident pulse",
  "ci-military": "military", "ci-cargo": "cargo", "ci-stale": "stale / limited",
  "ci-live": "live", "ci-copy": "copy", "ci-share": "share / link", "ci-pin": "pin / location",
  "ci-info": "info", "ci-chevron": "disclosure", "ci-search": "search", "ci-filter": "filter",
  "ci-close": "close", "ci-refresh": "refresh",
};

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function typeLabel(id) {
  const def = LIB.shapes[id];
  if (def.code && TYPES[def.code]) return TYPES[def.code][0];
  return def.label;
}

function sampleFor(id) {
  const def = LIB.shapes[id];
  if (def.code) {
    const row = TYPES[def.code];
    return row ? row[0] + " / " + row[2] : def.code;
  }
  return CLASS_SAMPLES[id] || "";
}

function fileFor(id) {
  return LIB.shapes[id].code ? `icons/types/${id}.svg` : `icons/${id}.svg`;
}

/* ---------------------------------------------------------------- standalone */

const SVG_STYLE =
  ".shape-body{fill:url(#bodyFill);stroke:currentColor;stroke-width:2.4px;stroke-linejoin:round;stroke-linecap:round;paint-order:stroke fill;vector-effect:non-scaling-stroke}" +
  ".shape-parts{fill:#1c5333;stroke:currentColor;stroke-width:1.8px;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}" +
  ".shape-glass{fill:#6fb36f;fill-opacity:.24;stroke:#6fb36f;stroke-opacity:.55;stroke-width:1px;stroke-linejoin:round;vector-effect:non-scaling-stroke}" +
  ".shape-lines{fill:none;stroke:#6fb36f;stroke-width:1.05px;opacity:.66;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}" +
  ".shape-windows{fill:none;stroke:#6fb36f;stroke-width:1.5px;opacity:.72;stroke-linecap:round;stroke-dasharray:3 7.4;vector-effect:non-scaling-stroke}";

function standalone(id) {
  const def = LIB.shapes[id];
  const l = def.tiers.full;
  const title = esc(typeLabel(id));
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="512" height="512" color="#00e05a" role="img" aria-label="${title}">` +
    `<title>${title}</title>` +
    `<style>${SVG_STYLE}</style>` +
    `<defs><linearGradient id="bodyFill" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#1f5a35"/><stop offset=".55" stop-color="#12331d"/><stop offset="1" stop-color="#08190e"/>` +
    `</linearGradient></defs>` +
    (l.body ? `<path class="shape-body" d="${l.body}"/>` : "") +
    (l.parts ? `<path class="shape-parts" d="${l.parts}"/>` : "") +
    (l.glass ? `<path class="shape-glass" d="${l.glass}"/>` : "") +
    (l.lines ? `<path class="shape-lines" d="${l.lines}"/>` : "") +
    (l.windows ? `<path class="shape-windows" d="${l.windows}"/>` : "") +
    `</svg>\n`;
  return out;
}

/* ---------------------------------------------------------------- preview svg */

function svgMarkup(id, size, tier, extraClass) {
  const def = LIB.shapes[id];
  const l = tier === "compact" ? def.tiers.compact : def.tiers.full;
  const cls = "ac" + (extraClass ? " " + extraClass : "");
  let out = `<svg class="${cls}" viewBox="0 0 128 128" width="${size}" height="${size}" aria-hidden="true" focusable="false">`;
  if (l.body) out += `<path class="shape-body" d="${l.body}"/>`;
  if (l.parts) out += `<path class="shape-parts" d="${l.parts}"/>`;
  if (tier === "plate") {
    if (l.glass) out += `<path class="shape-glass" d="${l.glass}"/>`;
    if (l.lines) out += `<path class="shape-lines" d="${l.lines}"/>`;
    if (l.windows) out += `<path class="shape-windows" d="${l.windows}"/>`;
  }
  return out + "</svg>";
}

const SHEET_CSS = `
:root {
  --bg: #000; --surface-1: #0a0f0a; --surface-2: #121614; --surface-3: #1a211c;
  --border: #233026; --border-strong: #35503d; --text-1: #c9f5c9; --text-2: #9adb9a;
  --text-3: #6fb36f; --text-4: #4e7a4e; --signal: #00e05a; --warn: #ffc24b;
  --font-data: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  --font-ui: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}
* { box-sizing: border-box; }
html, body { margin: 0; background: var(--bg); color: var(--text-2); }
body { font-family: var(--font-ui); padding: 28px; }
h1, h2, p { margin: 0; }
header { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 20px; border-bottom: 1px solid var(--border-strong); padding-bottom: 12px; }
h1 { font-family: var(--font-data); font-size: 1rem; letter-spacing: .12em; font-weight: 600; color: var(--text-1); text-transform: uppercase; }
header p { font-family: var(--font-data); font-size: .6875rem; letter-spacing: .06em; color: var(--text-3); text-transform: uppercase; }
.lead { margin-top: 12px; max-width: 86ch; font-size: .8125rem; line-height: 1.45; color: var(--text-3); }
.tiers { display: flex; flex-wrap: wrap; gap: 8px 22px; margin-top: 12px; font-family: var(--font-data); font-size: .625rem; letter-spacing: .04em; color: var(--text-2); }
.tiers b { color: var(--text-1); font-weight: 600; }
.toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 18px; margin-top: 16px; }
.tabs { display: flex; flex-wrap: wrap; gap: 4px; }
.tabs button, .search { font-family: var(--font-data); font-size: .6875rem; letter-spacing: .05em; text-transform: uppercase; color: var(--text-2); background: var(--surface-1); border: 1px solid var(--border-strong); border-radius: 1px; min-height: 36px; padding: 0 12px; }
.tabs button[aria-pressed="true"] { background: var(--surface-3); color: var(--text-1); border-color: var(--signal); }
.tabs button:focus-visible, .search:focus-visible { outline: 2px solid var(--signal); outline-offset: 1px; }
.search { width: min(280px, 100%); text-transform: none; letter-spacing: .02em; padding: 0 10px; }
.group { margin-top: 26px; }
.group[hidden] { display: none; }
.group-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; border-bottom: 1px solid var(--border); padding-bottom: 6px; margin-bottom: 12px; }
.group-head h2 { font-family: var(--font-data); font-size: .75rem; letter-spacing: .1em; color: var(--text-1); text-transform: uppercase; }
.group-head span { font-family: var(--font-data); font-size: .625rem; color: var(--text-3); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(236px, 1fr)); gap: 12px; }
.card { background: var(--surface-1); border: 1px solid var(--border); padding: 10px; display: grid; gap: 8px; align-content: start; }
.card[hidden] { display: none; }
.card-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.card-title { font-family: var(--font-data); font-size: .75rem; letter-spacing: .04em; color: var(--text-1); min-width: 0; overflow-wrap: anywhere; }
.card-code { font-family: var(--font-data); font-size: .625rem; color: var(--text-3); white-space: nowrap; }
.hero { display: flex; align-items: center; justify-content: center; min-height: 148px; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); background: var(--surface-2); }
.hero .ac { color: var(--signal); }
.sizes { display: flex; align-items: flex-end; justify-content: space-between; gap: 8px; }
.sizes figure { margin: 0; display: grid; justify-items: center; gap: 4px; font-family: var(--font-data); font-size: .5625rem; color: var(--text-3); }
.sizes .ac { color: var(--text-2); }
.sample { font-family: var(--font-data); font-size: .625rem; line-height: 1.35; color: var(--text-3); }
.kind { color: var(--text-3); }
.ac .shape-body { fill: url(#sheetFill); stroke: currentColor; stroke-width: 1.45px; stroke-linejoin: round; stroke-linecap: round; paint-order: stroke fill; vector-effect: non-scaling-stroke; }
.ac .shape-parts { fill: #1c5333; stroke: currentColor; stroke-width: 1.05px; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.ac .shape-glass { fill: #6fb36f; fill-opacity: .24; stroke: #6fb36f; stroke-opacity: .55; stroke-width: .62px; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.ac .shape-lines { fill: none; stroke: #6fb36f; stroke-width: .72px; opacity: .66; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.ac .shape-windows { fill: none; stroke: #6fb36f; stroke-width: 1px; opacity: .72; stroke-linecap: round; stroke-dasharray: 1.9 4.8; vector-effect: non-scaling-stroke; }
.hero .ac .shape-body { stroke-width: 1.6px; }
.hero .ac .shape-parts { stroke-width: 1.15px; }
.sizes .ac .shape-body { stroke-width: 1.25px; }
.sizes .ac .shape-parts { stroke-width: .95px; }
.sizes .ac .shape-glass, .sizes .ac .shape-lines, .sizes .ac .shape-windows { display: none; }
.sizes .tier-plate .shape-glass, .sizes .tier-plate .shape-lines, .sizes .tier-plate .shape-windows { display: inline; }
.sizes .tier-plate .shape-body { stroke-width: 1.5px; }
.sizes .tier-plate .shape-parts { stroke-width: 1.1px; }
.scope-panel { margin-top: 24px; background: var(--surface-1); border: 1px solid var(--border); padding: 12px; }
.scope-panel h2 { font-family: var(--font-data); font-size: .6875rem; letter-spacing: .1em; color: var(--text-3); font-weight: 500; text-transform: uppercase; margin-bottom: 10px; }
.scope-panel canvas { display: block; width: 100%; max-width: 760px; height: 300px; background: #000; border: 1px solid var(--border); }
.note { margin-top: 20px; max-width: 86ch; font-size: .75rem; line-height: 1.5; color: var(--text-3); }
@media (max-width: 560px) {
  body { padding: 14px; }
  .grid { grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; }
  .hero { min-height: 124px; }
}
@media (prefers-reduced-motion: reduce) { * { scroll-behavior: auto !important; } }
`;

function cardHtml(id, group) {
  const def = LIB.shapes[id];
  const title = typeLabel(id);
  const kind = ICONS.labelFor(def.kind);
  const search = `${id} ${title} ${kind} ${def.kind || ""}`.toLowerCase();
  return `<article class="card" data-group="${group}" data-search="${esc(search)}">` +
    `<div class="card-head"><span class="card-title">${esc(title)}</span><span class="card-code">${esc(id)}</span></div>` +
    `<div class="hero">${svgMarkup(id, 144, "plate")}</div>` +
    `<div class="sizes">` +
      `<figure>${svgMarkup(id, 20, "compact")}<figcaption>20</figcaption></figure>` +
      `<figure>${svgMarkup(id, 28, "structural")}<figcaption>28</figcaption></figure>` +
      `<figure>${svgMarkup(id, 48, "structural")}<figcaption>48</figcaption></figure>` +
      `<figure class="tier-plate">${svgMarkup(id, 68, "plate")}<figcaption>68</figcaption></figure>` +
    `</div>` +
    `<div class="sample"><span class="kind">${esc(kind)}</span> &middot; ${esc(sampleFor(id))}</div>` +
    `</article>`;
}

function buildSheet() {
  const classes = Object.keys(LIB.classLabels).filter(id => LIB.shapes[id]);
  const types = Object.keys(LIB.byType);
  const total = classes.length + types.length;
  const classCards = classes.map(id => cardHtml(id, "class")).join("\n");
  const typeCards = types.map(id => cardHtml(id, "type")).join("\n");
  const scopeScript = `
(function () {
  var canvas = document.getElementById("scopeSample");
  if (!canvas || !window.RADAR_ICONS || !window.RADAR_SHAPES) return;
  var ctx = canvas.getContext("2d");
  var samples = [
    ["A320", 0.62, 0.30, 48, "#c9f5c9"],
    ["B789", 0.30, 0.22, 90, "#9adb9a"],
    ["A388", 0.80, 0.66, 132, "#9adb9a"],
    ["CRJ9", 0.24, 0.70, 300, "#9adb9a"],
    ["AT72", 0.50, 0.62, 210, "#9adb9a"],
    ["heli", 0.40, 0.46, 25, "#9adb9a"],
    ["C172", 0.86, 0.26, 60, "#9adb9a"],
    ["B744", 0.13, 0.38, 165, "#9adb9a"],
    ["B738", 0.66, 0.84, 255, "#00e05a"]
  ];
  function draw() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = canvas.clientWidth || 760;
    var h = 300;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
    var cx = w / 2, cy = h / 2;
    ctx.strokeStyle = "rgba(69,107,71,.42)"; ctx.lineWidth = 1;
    for (var r = 36; r <= 132; r += 32) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(cx - 144, cy); ctx.lineTo(cx + 144, cy); ctx.moveTo(cx, cy - 136); ctx.lineTo(cx, cy + 136); ctx.strokeStyle = "rgba(69,107,71,.25)"; ctx.stroke();
    samples.forEach(function (s) {
      var x = s[1] * w, y = s[2] * h;
      ctx.save(); ctx.translate(x, y);
      ctx.shadowColor = s[0] === "B738" ? "rgba(0,224,90,.4)" : "transparent";
      ctx.shadowBlur = s[0] === "B738" ? 5 : 0;
      ctx.rotate(s[3] * Math.PI / 180);
      window.RADAR_ICONS.draw(ctx, s[0], 30, { fill: s[0] === "B738" ? "#1a4a2a" : "#102b18", partsFill: "#1a4a2a", stroke: s[4], lineWidth: 1.25 });
      ctx.restore();
      ctx.fillStyle = s[4]; ctx.font = "11px ui-monospace, Consolas, monospace";
      ctx.fillText(s[0].toUpperCase(), x + 18, y + 4);
    });
  }
  draw();
  window.addEventListener("resize", draw);
})();`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Airframe Library</title>
<style>${SHEET_CSS}</style>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
  <linearGradient id="sheetFill" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#1f5a35"/><stop offset=".55" stop-color="#12331d"/><stop offset="1" stop-color="#08190e"/>
  </linearGradient>
</defs></svg>
<header>
  <h1>Airframe Library</h1>
  <p>${classes.length} class planforms &middot; ${types.length} measured type planforms &middot; 128 &times; 128 vector</p>
</header>
<p class="lead">Top-down technical plates. Nose up, true planform, original paths. Each shape has a compact optical drawing for small scope contacts and a full drawing that adds engines, glazing, control surfaces, and window rails as the icon grows.</p>
<div class="tiers">
  <span><b>COMPACT</b> 16-27 px &middot; full optical body and key parts</span>
  <span><b>STRUCTURAL</b> 28-63 px &middot; measured planform, engines, rotors, floats</span>
  <span><b>TECHNICAL</b> 64 px and up &middot; glazing, fans, control lines, windows</span>
</div>
<div class="toolbar">
  <div class="tabs" role="group" aria-label="Shape groups">
    <button type="button" data-filter="all" aria-pressed="true">All ${total}</button>
    <button type="button" data-filter="class" aria-pressed="false">Classes ${classes.length}</button>
    <button type="button" data-filter="type" aria-pressed="false">Types ${types.length}</button>
  </div>
  <input class="search" id="shapeSearch" type="search" placeholder="Filter by code, name, or class" aria-label="Filter shapes">
</div>
<section class="group" id="groupClass">
  <div class="group-head"><h2>Class planforms</h2><span>${classes.length} fallback shapes</span></div>
  <div class="grid">
${classCards}
  </div>
</section>
<section class="group" id="groupType">
  <div class="group-head"><h2>Measured type planforms</h2><span>${types.length} ICAO designators</span></div>
  <div class="grid">
${typeCards}
  </div>
</section>
<section class="scope-panel">
  <h2>Scope simulation &middot; 30 px contacts, compact and structural tiers</h2>
  <canvas id="scopeSample" aria-hidden="true"></canvas>
</section>
<p class="note">The compact drawing is an optical redraw, not a scaled-down full master. Small gaps open, wing tips thicken, and tiny linework drops out. At 28 px the measured planform returns. Technical linework joins at 64 px. Run <code>node tools/check-icons.cjs</code> after any shape edit.</p>
<script src="aircraft-shapes.js"></script>
<script src="../aircraft-icons.js"></script>
<script>
(function () {
  var buttons = Array.prototype.slice.call(document.querySelectorAll(".tabs button"));
  var search = document.getElementById("shapeSearch");
  var groupClass = document.getElementById("groupClass");
  var groupType = document.getElementById("groupType");
  var cards = Array.prototype.slice.call(document.querySelectorAll(".card"));
  var mode = "all";
  function apply() {
    var q = (search.value || "").trim().toLowerCase();
    cards.forEach(function (card) {
      var show = (mode === "all" || card.dataset.group === mode) && (!q || card.dataset.search.indexOf(q) !== -1);
      card.hidden = !show;
    });
    groupClass.hidden = mode === "type";
    groupType.hidden = mode === "class";
  }
  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      mode = b.dataset.filter;
      buttons.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      apply();
    });
  });
  search.addEventListener("input", apply);
})();
${scopeScript}
</script>
</body>
</html>
`;
}

/* ---------------------------------------------------------------- write shapes */

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TYPES_OUT, { recursive: true });

const ids = LIB.ids;
const manifestIcons = [];
for (const id of ids) {
  const def = LIB.shapes[id];
  const rel = def.code ? `types/${id}.svg` : `${id}.svg`;
  fs.writeFileSync(path.join(OUT, rel), standalone(id), "utf8");
  manifestIcons.push({
    id,
    code: def.code || null,
    label: typeLabel(id),
    kind: def.kind,
    file: `icons/${rel}`,
    viewBox: "0 0 128 128",
    scale: def.scale,
    spin: def.spin,
    samples: sampleFor(id),
  });
}

fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify({
  viewBox: 128,
  grid: 128,
  tiers: { compact: "< 28 px", structural: "28-63 px", plate: ">= 64 px" },
  layers: ["body", "parts", "glass", "lines", "windows"],
  icons: manifestIcons,
}, null, 2) + "\n", "utf8");

fs.writeFileSync(path.join(OUT, "index.html"), buildSheet(), "utf8");

/* ---------------------------------------------------------------- card icons sheet */

let cardSheet = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Card icons</title>
<style>
  :root { color-scheme: dark; --bg:#000; --surface-1:#0a0f0a; --surface-2:#121614; --border:#233026; --border-strong:#35503d; --text-1:#c9f5c9; --text-2:#9adb9a; --text-3:#6fb36f; --signal:#00e05a; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; background: var(--bg); color: var(--text-2);
    font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; }
  h1 { margin: 0 0 6px; font-size: 16px; letter-spacing: .08em; text-transform: uppercase; color: var(--text-1); }
  h2 { margin: 26px 0 0; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: var(--text-1); }
  p { max-width: 76ch; color: var(--text-3); font-size: 12px; line-height: 18px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: 1px; background: var(--border); border: 1px solid var(--border); margin-top: 16px; }
  figure { margin: 0; padding: 12px; background: var(--surface-1); display: grid;
    grid-template-columns: 24px 1fr; gap: 4px 10px; align-items: start; }
  figure > svg { width: 24px; height: 24px; color: var(--text-1); }
  figcaption { display: grid; gap: 2px; min-width: 0; }
  figcaption b { font-size: 11px; color: var(--text-1); }
  figcaption span { font-size: 10px; line-height: 14px; color: var(--text-3); }
  .sizes { grid-column: 1 / 3; display: flex; align-items: center; gap: 12px; padding-top: 6px; border-top: 1px solid var(--border); color: var(--text-2); }
  .sizes svg { display: block; }
  .engines { display: flex; flex-wrap: wrap; gap: 1px; background: var(--border); border: 1px solid var(--border); margin-top: 16px; }
  .engine { background: var(--surface-1); padding: 14px 20px; display: flex; align-items: center; gap: 14px; }
  .engine svg { display: block; }
  .engine b { font-size: 10px; letter-spacing: .06em; color: var(--text-3); font-weight: 500; }
  .note { margin-top: 22px; }
</style>
</head>
<body>
  <h1>Card icons</h1>
  <p>${CARD.names.length} original symbols. 24 x 24 grid. 1.8 px stroke. Round caps and joins. currentColor.
  Each row shows the symbol at 24, 16, and 11 px. No third-party icon set.</p>
  <div class="grid">`;
for (const id of CARD.names) {
  cardSheet += `
    <figure>
      <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}"></use></svg>
      <figcaption><b>${id}</b><span>${esc(CARD_MEANINGS[id] || "card symbol")}</span></figcaption>
      <div class="sizes">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><use href="#${id}"></use></svg>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><use href="#${id}"></use></svg>
        <svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><use href="#${id}"></use></svg>
      </div>
    </figure>`;
}
cardSheet += `
  </div>
  <h2>Engine glyphs</h2>
  <p>Two-tone engine symbols at 48, 24, and 16 px. These live in <code>engine-icons.js</code> and share the card palette.</p>
  <div class="engines">`;
const engineMeaning = { J: "TURBOFAN", T: "TURBOPROP", P: "PISTON RADIAL", E: "ELECTRIC MOTOR" };
for (const key of Object.keys(ENGINES)) {
  const svg = ENGINES[key];
  const at = size => svg.replace("<svg ", `<svg width="${size}" height="${size}" `);
  cardSheet += `
    <div class="engine">${at(48)}${at(24)}${at(16)}<b>${key} &middot; ${engineMeaning[key] || ""}</b></div>`;
}
cardSheet += `
  </div>
  <p class="note">Open this page from the repository so <code>../card-icons.js</code> and <code>../engine-icons.js</code> resolve.</p>
  <script src="../card-icons.js"></script>
  <script src="../engine-icons.js"></script>
</body>
</html>
`;
fs.writeFileSync(path.join(OUT, "card-icons.html"), cardSheet, "utf8");

console.log(`Built ${manifestIcons.length} shapes (${Object.keys(LIB.classLabels).length} classes, ${Object.keys(LIB.byType).length} types), manifest, contact sheet, and card icon sheet.`);
