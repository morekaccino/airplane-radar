/*
 * Build standalone SVG icon files and the visual contact sheet.
 * Run: node tools/build-icons.cjs
 */
const fs = require("fs");
const path = require("path");

require("../icons/aircraft-shapes.js");
const LIB = globalThis.RADAR_SHAPES;

const OUT = path.join(__dirname, "..", "icons");

const SAMPLES = {
  "heavy-quad": "A388 / B744 / A346",
  "heavy-twin": "B77W / B789 / A359",
  "heavy-trijet": "MD11 / DC10 / L101",
  "narrow-twin": "B738 / A20N / BCS3",
  "narrow-quad": "B461 / RJ85",
  "regional-rear": "CRJ9 / E145 / F100",
  "narrow-rear": "MD82 / B712 / DC9",
  "narrow-trijet": "B722 / T154 / YK42",
  "regional-wing": "E75L / E195 / SU95",
  "turboprop-high": "AT76 / DH8D / D328",
  "turboprop-low": "SF34 / B350 / J41",
  "turboprop-single": "C208 / PC12 / TBM9",
  bizjet: "C68A / GLF6 / CL35",
  "bizjet-trijet": "FA7X / F900",
  "light-single": "C172 / SR22 / P28A",
  "light-twin": "BE58 / DA42 / PA34",
  seaplane: "DHC2 / PC6 / C185",
  fighter: "F16 / F35 / EF20",
  bomber: "B52 / B1B / TU95",
  "flying-wing": "B2 / B21",
  heli: "R44 / B407 / H145",
  gyro: "MTO3 / CA22",
  "drone-quad": "B6 / DJI / MAVIC",
  "drone-fixed": "MQ9 / RQ4 / TB2",
  glider: "DG / ASW / LS8",
  balloon: "B2 / BAL",
  chute: "B3",
  ultralight: "B4 / P92 / CTLS",
  space: "B7 / SHUT",
  ground: "C1-C6",
};

const STYLE = `
:root {
  --bg: #000;
  --surface-1: #0a0f0a;
  --surface-2: #121614;
  --surface-3: #1a211c;
  --border: #233026;
  --border-strong: #35503d;
  --text-1: #c9f5c9;
  --text-2: #9adb9a;
  --text-3: #6fb36f;
  --text-4: #4e7a4e;
  --signal: #00e05a;
  --warn: #ffc24b;
  --font-data: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  --font-ui: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}
* { box-sizing: border-box; }
html, body { margin: 0; background: var(--bg); color: var(--text-2); }
body { font-family: var(--font-ui); padding: 32px; }
header { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; border-bottom: 1px solid var(--border-strong); padding-bottom: 12px; }
h1 { margin: 0; font-family: var(--font-data); font-size: 1rem; letter-spacing: .12em; font-weight: 600; color: var(--text-1); text-transform: uppercase; }
header p { margin: 0; font-family: var(--font-data); font-size: .6875rem; letter-spacing: .08em; color: var(--text-3); text-transform: uppercase; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; margin-top: 20px; }
.card { background: var(--surface-1); border: 1px solid var(--border); padding: 16px; display: grid; gap: 12px; }
.card-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.card-title { font-family: var(--font-data); font-size: .75rem; letter-spacing: .08em; color: var(--text-1); text-transform: uppercase; }
.card-code { font-family: var(--font-data); font-size: .625rem; color: var(--text-4); }
.hero { display: flex; align-items: center; justify-content: center; min-height: 132px; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); background: radial-gradient(circle, rgba(0,224,90,.05), transparent 70%); }
.hero svg { width: 112px; height: 112px; color: var(--signal); }
.sizes { display: flex; align-items: flex-end; gap: 18px; font-family: var(--font-data); font-size: .5625rem; color: var(--text-4); }
.sizes figure { margin: 0; display: grid; justify-items: center; gap: 6px; }
.sizes svg { color: var(--text-2); }
.sample { font-family: var(--font-data); font-size: .625rem; color: var(--text-3); letter-spacing: .03em; }
.scope-wrap { margin-top: 28px; display: grid; grid-template-columns: minmax(260px, 420px) minmax(260px, 1fr); gap: 16px; }
.panel { background: var(--surface-1); border: 1px solid var(--border); padding: 12px; }
.panel h2 { margin: 0 0 10px; font-family: var(--font-data); font-size: .6875rem; letter-spacing: .1em; color: var(--text-3); font-weight: 500; text-transform: uppercase; }
canvas { display: block; width: 100%; background: #000; border: 1px solid var(--border); }
.note { margin-top: 24px; font-family: var(--font-ui); font-size: .75rem; line-height: 1.5; color: var(--text-3); max-width: 70ch; }
.shape-body { fill: url(#sheetFill); stroke: currentColor; stroke-width: 2.8; paint-order: stroke fill; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.shape-mid { fill: none; stroke: #6fb36f; stroke-width: .9; opacity: .62; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
@media (max-width: 760px) { body { padding: 16px; } .scope-wrap { grid-template-columns: 1fr; } }
`;

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function svgMarkup(def, size, cls) {
  const level = size >= 30 ? 1 : 0;
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" role="img" aria-label="${esc(def.label)}"${cls ? ` class="${cls}"` : ""}>` +
    `<path class="shape-body" d="${def.body}"/>` +
    (level >= 1 && def.detail ? `<path class="shape-mid" d="${def.detail}"/>` : "") +
    `</svg>`;
}

function standalone(def) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512" color="#00e05a" role="img" aria-label="${esc(def.label)}">` +
    `<title>${esc(def.label)}</title>` +
    `<defs><linearGradient id="bodyFill" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#1f5a35"/><stop offset=".5" stop-color="#12331d"/><stop offset="1" stop-color="#08190e"/>` +
    `</linearGradient></defs>` +
    `<path d="${def.body}" fill="url(#bodyFill)" stroke="currentColor" stroke-width="2.8" paint-order="stroke fill" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` +
    (def.detail ? `<path d="${def.detail}" fill="none" stroke="#6fb36f" stroke-width=".9" opacity=".62" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` : "") +
    `</svg>\n`;
}

fs.mkdirSync(OUT, { recursive: true });

const defs = Object.values(LIB.shapes);
for (const def of defs) {
  fs.writeFileSync(path.join(OUT, `${def.id}.svg`), standalone(def), "utf8");
}

const manifest = defs.map(def => ({
  id: def.id,
  label: def.label,
  file: `icons/${def.id}.svg`,
  viewBox: "0 0 64 64",
  scale: def.scale,
  spin: def.spin,
  samples: SAMPLES[def.id] || "",
}));
fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify({ viewBox: 64, icons: manifest }, null, 2) + "\n", "utf8");

const cards = defs.map(def => `<article class="card">
  <div class="card-head"><span class="card-title">${esc(def.label)}</span><span class="card-code">${esc(def.id)}</span></div>
  <div class="hero">${svgMarkup(def, 112)}</div>
  <div class="sizes">
    ${[20, 28, 40, 56, 80].map(s => `<figure>${svgMarkup(def, s)}<figcaption>${s}</figcaption></figure>`).join("")}
  </div>
  <div class="sample">${esc(SAMPLES[def.id] || "")}</div>
</article>`).join("\n");

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Airframe Library</title>
<style>${STYLE}</style>
</head>
<body>
<svg width="0" height="0" aria-hidden="true"><defs>
  <linearGradient id="sheetFill" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#1f5a35"/><stop offset=".5" stop-color="#12331d"/><stop offset="1" stop-color="#08190e"/>
  </linearGradient>
</defs></svg>
<header>
  <h1>Airframe Library</h1>
  <p>${defs.length} shapes &middot; 64 x 64 &middot; vector</p>
</header>
<div class="grid">
${cards}
</div>
<div class="scope-wrap">
  <div class="panel"><h2>Scope &middot; 320 px</h2><canvas id="scopeSmall" width="320" height="320"></canvas></div>
  <div class="panel"><h2>Scope &middot; 640 px</h2><canvas id="scopeLarge" width="640" height="640"></canvas></div>
</div>
<p class="note">Silhouettes are original vector paths. The body is an opaque gradient fill with a 1.4 px signal outline. Engine fans, spinners, floats, and rotor parts appear above 30 px. There are no cabin windows or panel lines. Nose points up before the scope rotates the contact to its track.</p>
<script src="aircraft-shapes.js"></script>
<script>
(() => {
  const LIB = window.RADAR_SHAPES;
  const ids = LIB.ids;
  const labels = {
    "heavy-quad": "QFA1", "heavy-twin": "UAL9", "heavy-trijet": "FDX3",
    "narrow-twin": "SWA8", "narrow-quad": "BMR7", "regional-rear": "SKW5",
    "regional-wing": "RPA2", "turboprop-high": "WEN4", "turboprop-low": "KAP6",
    "turboprop-single": "N721", bizjet: "EJA9", "bizjet-trijet": "FA7X",
    "light-single": "N172", "light-twin": "N58B", seaplane: "N6PC",
    fighter: "VIPR1", bomber: "B52", "flying-wing": "B2", heli: "N44R",
    gyro: "N22G", "drone-quad": "UAV1", "drone-fixed": "MQ9", glider: "N3DG",
    balloon: "N2BL", chute: "SKY1", ultralight: "N92U", space: "SHUT",
    ground: "SVC1",
  };
  const order = ids.filter(id => id !== "ground");
  function draw(canvas, size) {
    const dpr = Math.max(1, Math.min(3, devicePixelRatio || 1));
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + "px";
    canvas.style.height = size + "px";
    const g = canvas.getContext("2d");
    g.scale(dpr, dpr);
    const cx = size / 2, cy = size / 2, R = size / 2 - 18;
    g.fillStyle = "#000";
    g.fillRect(0, 0, size, size);
    g.strokeStyle = "rgba(69,107,71,.38)";
    g.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      g.beginPath();
      g.arc(cx, cy, (R * i) / 4, 0, Math.PI * 2);
      g.stroke();
    }
    for (let a = 0; a < 360; a += 30) {
      const r = a * Math.PI / 180;
      g.strokeStyle = a % 90 ? "rgba(69,107,71,.16)" : "rgba(69,107,71,.3)";
      g.beginPath();
      g.moveTo(cx + Math.cos(r) * 12, cy + Math.sin(r) * 12);
      g.lineTo(cx + Math.cos(r) * R, cy + Math.sin(r) * R);
      g.stroke();
    }
    g.fillStyle = "#00e05a";
    g.beginPath();
    g.arc(cx, cy, 2.5, 0, Math.PI * 2);
    g.fill();
    const total = order.length;
    order.forEach((id, i) => {
      const def = LIB.get(id);
      const bearing = (i / total) * Math.PI * 2 + .22;
      const dist = (0.22 + (i % 4) * 0.2) * R;
      const x = cx + Math.cos(bearing) * dist;
      const y = cy + Math.sin(bearing) * dist;
      const px = (size < 400 ? 22 : 26) * def.scale;
      g.save();
      g.translate(x, y);
      g.rotate((i * 47) % 360 * Math.PI / 180);
      const scale = px / 64;
      g.scale(scale, scale);
      g.strokeStyle = "#9adb9a";
      g.lineWidth = 2 / scale;
      const body = new Path2D(def.body);
      g.stroke(body);
      const grad = g.createLinearGradient(0, 0, 0, 64);
      grad.addColorStop(0, "#1f5a35");
      grad.addColorStop(.5, "#12331d");
      grad.addColorStop(1, "#08190e");
      g.fillStyle = grad;
      g.fill(body);
      if (px >= 30 && def.detail) {
        g.globalAlpha = .62;
        g.strokeStyle = "#6fb36f";
        g.lineWidth = .8 / scale;
        g.stroke(new Path2D(def.detail));
      }
      g.restore();
      g.fillStyle = "#9adb9a";
      g.font = (size < 400 ? 9 : 11) + "px ui-monospace, Menlo, Consolas, monospace";
      g.textBaseline = "middle";
      g.fillText(labels[id] || id, x + 15, y + 1);
    });
  }
  draw(document.getElementById("scopeSmall"), 320);
  draw(document.getElementById("scopeLarge"), 640);
})();
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(OUT, "index.html"), page, "utf8");

console.log(`Wrote ${defs.length} SVG files, manifest.json, and index.html to ${OUT}`);
