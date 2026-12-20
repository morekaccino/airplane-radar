/*
 * Source-contract guards for inspector UI behavior that is otherwise only
 * covered by browser QA. Run: node --test tests/ui-contract.test.cjs
 */
"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const airframe3d = fs.readFileSync(path.join(root, "airframe-3d.js"), "utf8");

test("alert and toast states have distinct styling", () => {
  assert.match(html, /\.ci-sec-val\.alert\s*\{[^}]*var\(--alert\)/);
  assert.match(html, /\.contact-toast\[data-tone="error"\]\s*\{[^}]*var\(--alert\)/);
  assert.match(html, /showCardToast\(ok \? "COPIED SUMMARY" : "COPY FAILED", ok \? "ok" : "error"\)/);
  assert.match(html, /function clearCardToast\(\)/);
  assert.match(html, /clearCardToast\(\);/);
});

test("chart live region is outside the role=img chart container", () => {
  const wrap = html.indexOf('class="ci-chart-wrap"');
  const wrapEnd = html.indexOf("</div>", html.indexOf('id="selChartEmpty"', wrap));
  const live = html.indexOf('id="selChartAnnounce"');
  assert.ok(wrap >= 0 && wrapEnd > wrap && live > wrapEnd, "live region must follow the chart wrapper");
  assert.doesNotMatch(html.slice(wrap, wrapEnd), /id="selChartAnnounce"/);
});

test("route rail uses exact fraction and an end inset", () => {
  assert.match(html, /\.ci-route-rail\s*\{[^}]*left:\s*11px;[^}]*right:\s*11px;/);
  assert.match(html, /\.ci-route-fill\s*\{[^}]*transition:\s*width/);
  assert.match(html, /\.ci-route-plane\s*\{[^}]*transition:\s*left/);
  assert.match(html, /calc\(11px \+ \(100% - 22px\)/);
});

test("copy summary avoids duplicate registration and prefers IATA route codes", () => {
  const start = html.indexOf("function selectedSummary()");
  const end = html.indexOf("el.selCopy.addEventListener", start);
  const body = html.slice(start, end);
  assert.match(body, /rec\.data\.origin\.iata \|\| rec\.data\.origin\.icao/);
  assert.match(body, /rec\.data\.destination\.iata \|\| rec\.data\.destination\.icao/);
  assert.match(body, /!String\(typePart\)\.toUpperCase\(\)\.includes\(String\(c\.reg\)\.toUpperCase\(\)\)/);
});

test("feed refresh updates the countdown state before rendering", () => {
  const start = html.indexOf("async function poll(");
  const end = html.indexOf("let placeSeq", start);
  const body = html.slice(start, end);
  const next = body.indexOf("nextPollAt = Date.now() + delay");
  const render = body.indexOf("renderTraffic(true)", next);
  assert.ok(next >= 0 && render > next, "nextPollAt must be written before renderTraffic");
});

test("settings range change refreshes the copied link and airport load re-renders the card", () => {
  assert.match(html, /if \(master && rangeChanged && selected\) setUrlHex\(selected\);/);
  const start = html.indexOf("function loadAirports()");
  const end = html.indexOf("function setHome(", start);
  const body = html.slice(start, end);
  assert.ok((body.match(/renderContactCard\(current\)/g) || []).length >= 2);
});

test("route failure is visible and alert chips use alert styling", () => {
  assert.match(html, /ROUTE LOOKUP FAILED/);
  assert.match(html, /c\.alert\) chips\.push\(\{ text: "ALERT", icon: "alert", cls: "alert" \}\)/);
});

test("airframe stage suppresses retries and auto-spin under reduced motion", () => {
  assert.match(airframe3d, /failedKey = currentKey/);
  assert.match(airframe3d, /active && failedKey === key/);
  assert.match(airframe3d, /!reducedMotion/);
  assert.match(airframe3d, /prefers-reduced-motion: reduce/);
});

test("profile states and missing layer notes cover every disabled layer", () => {
  assert.match(html, /if \(series\.count === 1\) msg = "BUILDING PROFILE \\u00b7 1 SAMPLE"/);
  assert.match(html, /if \(missingLayers\.includes\("alt"\)\) notes\.push/);
  assert.match(html, /if \(missingLayers\.includes\("gs"\)\) notes\.push/);
  assert.match(html, /if \(missingLayers\.includes\("dist"\)\) notes\.push/);
});

test("200% text keeps footer metadata and wide tool labels", () => {
  assert.doesNotMatch(html, /\[data-text="large"\] \.contact-meta\s*\{\s*display:\s*none/);
  assert.doesNotMatch(html, /\[data-text="large"\] \.tool-label\s*\{\s*display:\s*none/);
  assert.match(html, /\[data-text="large"\] \.contact-foot\s*\{\s*flex-wrap:\s*wrap/);
});

test("200% text tabs pin before the scroll body and wrap", () => {
  assert.match(html, /\[data-text="large"\] \.ci-tabs\s*\{[^}]*order:\s*-1/);
  assert.match(html, /\[data-text="large"\] \.ci-tabs\s*\{[^}]*flex-wrap:\s*wrap/);
  assert.match(html, /\[data-text="large"\] \.ci-scroll\s*\{[^}]*display:\s*flex/);
  assert.match(html, /dataset\.text === "large"[\s\S]{0,300}el\.ciScroll\.scrollTop = Math\.max/);
});

test("primary actions use an outlined signal treatment", () => {
  const start = html.indexOf(".btn.primary {");
  const end = html.indexOf("}", start);
  const rule = html.slice(start, end);
  assert.match(rule, /background:\s*var\(--surface-2\)/);
  assert.match(rule, /border-color:\s*var\(--signal\)/);
  assert.doesNotMatch(rule, /background:\s*var\(--signal\)/);
});

test("micro keeps labels and nearest flight identity", () => {
  assert.doesNotMatch(html, /html\[data-tier="micro"\] \.meta-label\s*\{\s*display:\s*none/);
  assert.match(html, /const compactNearest = tier === "micro"/);
  assert.match(html, /tier !== "micro" && c === nearest/);
});

test("situation sentence only names a target in the direction of travel", () => {
  const start = html.indexOf("function buildSituationSentence");
  const end = html.indexOf("function basePlaceName", start);
  const body = html.slice(start, end);
  assert.match(body, /phase\.id === "climb" && targetAbove/);
  assert.match(body, /phase\.id === "descend" && targetBelow/);
  assert.match(html, /Math\.max\(0, ac\.alt_baro\)/);
});

test("large-screen rails include laptop, tablet-land, and the scope rail reserve", () => {
  assert.match(html, /console: "rail", consoleCount: 8/);
  assert.match(html, /consoleCount: 14/);
  assert.match(html, /railReserved/);
  assert.match(html, /html\[data-tier="laptop"\] \{ --rail-w: 200px; \}/);
  assert.match(html, /html\[data-tier="wide"\] \{ --rail-w: 400px; \}/);
});

test("traffic preview keeps the select action outside the scrolling body", () => {
  const start = html.indexOf('<aside class="traffic-preview"');
  const end = html.indexOf("</aside>", start);
  const preview = html.slice(start, end);
  const scrollStart = preview.indexOf('class="preview-scroll"');
  const metaEnd = preview.indexOf('id="previewMeta"');
  const select = preview.indexOf('id="previewSelect"');
  assert.ok(scrollStart > 0 && metaEnd > scrollStart && select > metaEnd, "select action follows the scrolling body");
  assert.match(html, /\.preview-scroll\s*\{[^}]*overflow-y:\s*auto/);
});

test("active scroll region fades its lower edge", () => {
  assert.match(html, /\.ci-scroll\.fade-bottom\s*\{[^}]*mask-image:\s*linear-gradient/);
  assert.match(html, /function updateCardScrollFade\(\)/);
});

test("settings and station persist in a cookie with legacy migration", () => {
  assert.match(html, /function writeCookie\(name, value\)/);
  assert.match(html, /Max-Age=\$\{COOKIE_MAX_AGE\}; Path=\/; SameSite=Lax/);
  assert.match(html, /writeCookie\(SETTINGS_KEY, JSON\.stringify\(payload\)\)/);
  assert.match(html, /localStorage\.removeItem\(SETTINGS_KEY\)/);
  assert.match(html, /persistedStation = \{/);
  assert.match(html, /source: stationSource/);
  assert.match(html, /payload\.station = persistedStation/);
});

test("first open resolves device location then network fallback", () => {
  assert.match(html, /if \(await geolocationPermission\(\) !== "granted"\) return;/);
  assert.match(html, /if \(permission !== "denied"\)/);
  assert.match(html, /const guess = await networkStation\(\);/);
  assert.match(html, /initStation\(\);/);
});

test("Dockerfile copies every runtime asset in the page", () => {
  const dockerfile = fs.readFileSync(path.join(root, "Dockerfile"), "utf8");
  for (const asset of [
    "index.html", "data.js", "flags.js", "operator-logos.js", "aircraft-icons.js",
    "card-metrics.js", "card-icons.js", "engine-icons.js", "airframe-models.js",
    "airframe-3d.js", "serve.py", "tz.js", "favicon.svg", "logo.png", "icons", "vendor", "models",
  ]) {
    const copied = dockerfile.split(/\r?\n/)
      .filter(line => line.startsWith("COPY "))
      .some(line => line.split(/\s+/).includes(asset));
    assert.ok(copied, `${asset} must be copied`);
  }
  assert.doesNotMatch(dockerfile, /COPY licenses/);
});
