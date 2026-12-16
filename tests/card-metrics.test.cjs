/*
 * Tests for card-metrics.js.
 * Run: node --test tests/card-metrics.test.cjs
 */
"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const M = require("../card-metrics.js");

function near(actual, expected, tol = 1e-6, label = "") {
  assert.ok(Math.abs(actual - expected) <= tol, `${label} ${actual} != ${expected}`);
}

const HOME = { lat: 0, lon: 0 };
const RUNWAY = {
  id: "09/27", le: [0, -0.05], he: [0, 0.05],
  len: 11000, wid: 150, surface: "ASP",
};
const AIRPORT = { code: "KTST", name: "Test Field", lat: 0, lon: 0, runways: [RUNWAY] };

test("module surface: browser global and CommonJS export agree", () => {
  assert.equal(globalThis.RADAR_METRICS, M);
  for (const name of [
    "haversineNm", "bearingDeg", "angularDiff", "phase", "motion", "distanceTrend",
    "nearestAirport", "aircraftAge", "callsignKind", "sourceInfo", "accuracyInfo",
    "profileFromTrack", "profileStats", "routeDistanceNm", "speedTrend", "historySeries",
    "routeProgress", "formatEta", "formatAge", "formatRcNm",
  ]) assert.equal(typeof M[name], "function", name);
});

test("haversineNm: zero, one degree, transatlantic", () => {
  assert.equal(M.haversineNm(0, 0, 0, 0), 0);
  near(M.haversineNm(0, 0, 0, 1), 60.04, 0.05, "one degree lon");
  near(M.haversineNm(0, 0, 1, 0), 60.04, 0.05, "one degree lat");
  near(M.haversineNm(40.6413, -73.7781, 51.47, -0.4543), 3000, 40, "JFK-LHR");
  assert.ok(Number.isNaN(M.haversineNm(0, 0, "x", 0)));
});

test("bearingDeg and angularDiff wrap correctly", () => {
  near(M.bearingDeg(0, 0, 1, 0), 0, 1e-9, "north");
  near(M.bearingDeg(0, 0, 0, 1), 90, 1e-9, "east");
  near(M.bearingDeg(0, 0, -1, 0), 180, 1e-9, "south");
  near(M.bearingDeg(0, 0, 0, -1), 270, 1e-9, "west");
  assert.equal(M.angularDiff(350, 10), 20);
  assert.equal(M.angularDiff(10, 350), 20);
  assert.equal(M.angularDiff(0, 180), 180);
  assert.equal(M.angularDiff(90, 270), 180);
  assert.ok(Number.isNaN(M.angularDiff(null, 10)));
});

test("phase: taxi, ground, approach, climb, descent, level", () => {
  assert.equal(M.phase({ ground: true, gs: 10 }, null).id, "taxi");
  assert.equal(M.phase({ ground: true, gs: 40 }, null).id, "ground");
  assert.equal(M.phase({ ground: true, gs: null }, null).id, "ground");
  const aligned = { runway: { aligned: true } };
  assert.equal(M.phase({ ground: false, alt: 3000, vs: -600 }, aligned).id, "approach");
  assert.equal(M.phase({ ground: false, alt: 3000, vs: null }, aligned).id, "approach");
  assert.equal(M.phase({ alt: 3000, vs: -100 }, aligned).id, "level");
  assert.equal(M.phase({ alt: 3000, vs: -600 }, { runway: { aligned: false } }).id, "descend");
  assert.equal(M.phase({ alt: 3000, vs: -600 }, null).id, "descend");
  assert.equal(M.phase({ alt: 3000, vs: 800 }, null).id, "climb");
  assert.equal(M.phase({ alt: 3000, vs: -800 }, null).id, "descend");
  assert.equal(M.phase({ alt: 3000, vs: 100 }, null).id, "level");
  assert.deepEqual(M.phase({ vs: 0 }, null), { id: "level", label: "LEVEL", icon: "level" });
});

test("motion: closing head-on with overhead ETA", () => {
  const m = M.motion({ lat: 10 / 60, lon: 0, gs: 120, track: 180 }, HOME);
  near(m.rangeRateKt, 120, 1e-6, "range rate");
  assert.equal(m.closing, true);
  near(m.etaMin, 5, 1e-6, "eta");
  near(m.cpaNm, 0, 1e-6, "cpa");
  near(m.cpaMin, 5, 1e-6, "cpa min");
  assert.equal(m.overhead, true);
});

test("motion: opening target has no ETA", () => {
  const m = M.motion({ lat: 10 / 60, lon: 0, gs: 120, track: 0 }, HOME);
  near(m.rangeRateKt, -120, 1e-6, "range rate");
  assert.equal(m.closing, false);
  assert.equal(m.etaMin, null);
  near(m.cpaNm, 10, 1e-6, "cpa");
  assert.equal(m.cpaMin, 0);
  assert.equal(m.overhead, false);
});

test("motion: slow and invalid targets stay null", () => {
  const slow = M.motion({ lat: 0.1, lon: 0, gs: 0, track: 90 }, HOME);
  assert.equal(slow.etaMin, null);
  assert.equal(slow.cpaNm, null);
  assert.equal(slow.cpaMin, null);
  assert.equal(slow.closing, false);
  const bad = M.motion({ lat: NaN, lon: 0, gs: 100, track: 90 }, HOME);
  assert.equal(bad.etaMin, null);
  assert.equal(bad.closing, false);
});

test("motion: missing GS or track gives no trend", () => {
  const noGs = M.motion({ lat: 0.1, lon: 0, gs: null, track: 90 }, HOME);
  assert.equal(noGs.rangeRateKt, null);
  assert.equal(noGs.closing, false);
  const noTrack = M.motion({ lat: 0.1, lon: 0, gs: 120, track: null }, HOME);
  assert.equal(noTrack.rangeRateKt, null);
  assert.equal(noTrack.cpaNm, null);
});

test("motion: matches across the antimeridian", () => {
  const home = { lat: 0, lon: 179.9 };
  const closing = M.motion({ lat: 0, lon: -179.9, gs: 120, track: 270 }, home);
  near(closing.rangeRateKt, 120, 1e-6, "closing rate across dateline");
  assert.equal(closing.closing, true);
  const opening = M.motion({ lat: 0, lon: -179.9, gs: 120, track: 90 }, home);
  near(opening.rangeRateKt, -120, 1e-6, "opening rate across dateline");
  assert.equal(opening.closing, false);
});

test("motion: overhead is false past 60 minutes", () => {
  const m = M.motion({ lat: 100 / 60, lon: 0, gs: 50, track: 180 }, HOME);
  near(m.etaMin, 120, 1e-6, "eta");
  assert.equal(m.overhead, false);
});

test("distanceTrend: closing, opening, gaps, nulls", () => {
  assert.deepEqual(
    M.distanceTrend([{ t: 0, distNm: 50 }, { t: 60, distNm: 40 }]),
    { closingKt: 600, closing: true },
  );
  const opening = M.distanceTrend([{ t: 0, distNm: 40 }, { t: 60, distNm: 50 }]);
  assert.equal(opening.closingKt, -600);
  assert.equal(opening.closing, false);
  const gap = M.distanceTrend([
    { t: 0, distNm: 50 }, { t: 1, distNm: 49 }, { t: 60, distNm: 40 },
  ]);
  near(gap.closingKt, 549.15, 0.01, "gap rate");
  assert.equal(M.distanceTrend([{ t: 0, distNm: 50 }]), null);
  assert.equal(M.distanceTrend([{ t: 0, distNm: 50 }, { t: 1, distNm: 40 }]), null);
  assert.equal(M.distanceTrend([{ t: 0, distNm: null }, { t: 60 }]), null);
  assert.equal(M.distanceTrend(null), null);
});

test("nearestAirport: nearest threshold, heading, alignment", () => {
  const ap = M.nearestAirport({ lat: 0, lon: 0.08, alt: 3000 }, [AIRPORT]);
  assert.equal(ap.code, "KTST");
  near(ap.nm, 4.8, 0.01, "airport distance");
  near(ap.bearing, 270, 0.01, "airport bearing");
  assert.equal(ap.runway.end, "he");
  assert.equal(ap.runway.id, "09/27");
  near(ap.runway.delta, 0, 0.01, "delta");
  near(ap.runway.thresholdNm, 1.8, 0.01, "threshold");
  near(ap.runway.heading, 270, 0.01, "runway heading");
  assert.equal(ap.runway.aligned, true);
});

test("nearestAirport: high altitude, far threshold, no runway, empty list", () => {
  const high = M.nearestAirport({ lat: 0, lon: 0.02, alt: 20000 }, [AIRPORT]);
  assert.equal(high.runway.aligned, false);
  const far = M.nearestAirport({ lat: 0.3, lon: 0.02, alt: 3000 }, [AIRPORT]);
  assert.equal(far.runway.aligned, false);
  assert.ok(far.runway.thresholdNm > 15);
  const bare = M.nearestAirport({ lat: 0, lon: 0.02, alt: 3000 }, [
    { code: "KBAR", name: "Bare", lat: 0, lon: 0, runways: [] },
  ]);
  assert.equal(bare.runway, null);
  assert.equal(M.nearestAirport({ lat: 0, lon: 0 }, []), null);
  assert.equal(M.nearestAirport(null, [AIRPORT]), null);
});

test("nearestAirport: closest airport wins even with no runway", () => {
  const far = { code: "KFAR", name: "Far", lat: 1, lon: 1, runways: [RUNWAY] };
  const ap = M.nearestAirport({ lat: 0, lon: 0.02 }, [far, AIRPORT]);
  assert.equal(ap.code, "KTST");
});

test("aircraftAge: valid range, future year, junk", () => {
  const now = new Date("2026-06-01T00:00:00Z");
  assert.deepEqual(M.aircraftAge(2004, now), { year: 2004, age: 22 });
  assert.deepEqual(M.aircraftAge(2026, now), { year: 2026, age: 0 });
  assert.equal(M.aircraftAge(2027, now), null);
  assert.equal(M.aircraftAge(1899, now), null);
  assert.equal(M.aircraftAge("nope", now), null);
  assert.equal(M.aircraftAge(null, now), null);
});

test("callsignKind: airline, cargo, military, private, unknown", () => {
  const opts = {
    airlines: { AAL: "American Airlines", FDX: "FedEx Express" },
    cargo: ["FDX", "GTI"],
    military: ["CFC"],
  };
  assert.equal(M.callsignKind({ flight: "AAL123", reg: "N123AA" }, opts).id, "airline");
  assert.equal(M.callsignKind({ flight: "aal123" }, opts).id, "airline");
  assert.equal(M.callsignKind({ flight: "FDX902" }, opts).id, "cargo");
  assert.equal(M.callsignKind({ flight: "CFC101" }, opts).id, "military");
  assert.equal(M.callsignKind({ flight: "RCH456" }, opts).id, "military");
  assert.equal(M.callsignKind({ flight: "EVAC01" }, opts).id, "military");
  assert.equal(M.callsignKind({ flight: "N51234" }, opts).id, "private");
  assert.equal(M.callsignKind({ flight: "N51234", reg: "N51234" }, opts).id, "private");
  const unknown = M.callsignKind({ flight: "ZZZ1" }, opts);
  assert.deepEqual(unknown, { id: "unknown", label: "UNKNOWN", icon: "unknown" });
  assert.equal(M.callsignKind({ flight: "AAL1" }, {}).id, "unknown");
});

test("sourceInfo: priority TIS-B, MLAT, ADS-B, unknown", () => {
  assert.deepEqual(
    M.sourceInfo({ tisb: "1", mlat: "2", type: "adsb_icao", version: 2 }),
    { id: "tisb", label: "TIS-B", detail: "v2" },
  );
  assert.deepEqual(
    M.sourceInfo({ mlat: "2", type: "adsb_icao" }),
    { id: "mlat", label: "MLAT", detail: "" },
  );
  assert.deepEqual(
    M.sourceInfo({ type: "adsb_icao", version: "2" }),
    { id: "adsb", label: "ADS-B", detail: "v2" },
  );
  assert.deepEqual(
    M.sourceInfo({ type: "mode_s" }),
    { id: "unknown", label: "UNKNOWN", detail: "" },
  );
  assert.equal(
    M.sourceInfo({ tisb: false, mlat: false, type: "adsb_icao" }).label,
    "ADS-B",
  );
  assert.equal(M.sourceInfo({ tisb: true, type: "adsb_icao" }).label, "TIS-B");
  assert.equal(M.sourceInfo({ mlat: true, type: "adsb_icao" }).label, "MLAT");
  assert.equal(M.sourceInfo({ sourceType: "adsb_icao", type: "B739" }).label, "ADS-B");
});

test("accuracyInfo: levels and RC conversion", () => {
  assert.deepEqual(M.accuracyInfo({ nic: 9, rc: 185.2 }), {
    level: "high", label: "HIGH", detail: "NIC 9 \u00b7 RC 0.1 NM",
  });
  assert.equal(M.accuracyInfo({ nic: 8 }).level, "high");
  assert.equal(M.accuracyInfo({ nic: 6 }).level, "medium");
  assert.equal(M.accuracyInfo({ nic: 2 }).level, "low");
  assert.equal(M.accuracyInfo({}).level, "unknown");
  assert.equal(M.accuracyInfo({}).label, "UNKNOWN");
  assert.equal(M.accuracyInfo({ nic: 8, rc: 3704 }).detail, "NIC 8 \u00b7 RC 2 NM");
  assert.equal(M.accuracyInfo({ nic: 8 }).detail, "NIC 8");
  assert.equal(M.accuracyInfo({ nic: 9, rc: 75 }).detail, "NIC 9 \u00b7 RC <0.1 NM");
  assert.equal(M.accuracyInfo({ nic: 0, rc: 0 }).detail, "NIC 0");
  assert.equal(M.accuracyInfo({ nic: 0, rc: 0 }).level, "unknown");
});

test("profileFromTrack: filter, clamp, sort, dedupe", () => {
  const out = M.profileFromTrack([
    { t: 30, alt: 2000, lat: 0, lon: 0 },
    { t: 10, alt: 1000, lat: 0, lon: 0 },
    { t: 10, alt: 1100, lat: 0, lon: 0 },
    { t: 20, alt: null, lat: 0, lon: 0 },
    { t: 25, alt: "x", lat: 0, lon: 0 },
    { t: 40, alt: -2000, lat: 0, lon: 0 },
  ]);
  assert.deepEqual(out, [
    { t: 10, alt: 1000 },
    { t: 30, alt: 2000 },
    { t: 40, alt: -1000 },
  ]);
  assert.deepEqual(M.profileFromTrack(null), []);
});

test("profileFromTrack: downsamples evenly to 96 and keeps ends", () => {
  const raw = [];
  for (let i = 0; i < 200; i++) raw.push({ t: i * 10, alt: 1000 + i, lat: 0, lon: 0 });
  const out = M.profileFromTrack(raw);
  assert.equal(out.length, 96);
  assert.equal(out[0].t, 0);
  assert.equal(out[out.length - 1].t, 1990);
  for (let i = 1; i < out.length; i++) assert.ok(out[i].t > out[i - 1].t);
});

test("profileStats: altitude span, distance, average speed", () => {
  const stats = M.profileStats([
    { t: 0, alt: 1000, lat: 0, lon: 0 },
    { t: 600000, alt: 2000, lat: 0.1, lon: 0 },
    { t: 1200000, alt: 1500, lat: 0.2, lon: 0 },
  ]);
  assert.equal(stats.minAlt, 1000);
  assert.equal(stats.maxAlt, 2000);
  near(stats.spanMin, 20, 1e-9, "span");
  near(stats.distanceNm, 12.008, 0.01, "distance");
  near(stats.avgGs, 36.02, 0.05, "average gs");
  assert.equal(M.profileStats([{ t: 0, alt: 1000, lat: 0, lon: 0 }]), null);
  assert.equal(M.profileStats(null), null);
});

test("routeDistanceNm: valid route, missing fields", () => {
  near(
    M.routeDistanceNm({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 }),
    60.04, 0.05, "route",
  );
  assert.equal(M.routeDistanceNm({ latitude: 0 }, { longitude: 1 }), null);
  assert.equal(M.routeDistanceNm(null, null), null);
});

test("formatEta: under a minute, hours, invalid", () => {
  assert.equal(M.formatEta(0.5), "<1 MIN");
  assert.equal(M.formatEta(6), "6 MIN");
  assert.equal(M.formatEta(45), "45 MIN");
  assert.equal(M.formatEta(90), "1 HR 30");
  assert.equal(M.formatEta(160), "2 HR 40");
  assert.equal(M.formatEta(-1), "--");
  assert.equal(M.formatEta(NaN), "--");
  assert.equal(M.formatEta(null), "--");
});

test("speedTrend: rising, falling, steady, sparse", () => {
  const up = M.speedTrend([
    { t: 1000, gs: 200 }, { t: 11000, gs: 206 }, { t: 21000, gs: 212 },
  ]);
  assert.equal(up.trend, "up");
  near(up.deltaKt, 12, 1e-9, "delta");
  near(up.spanSec, 20, 1e-9, "span");
  near(up.rateKtPerMin, 36, 1e-6, "rate");
  assert.equal(M.speedTrend([{ t: 0, gs: 250 }, { t: 20000, gs: 240 }]).trend, "down");
  assert.equal(M.speedTrend([{ t: 0, gs: 250 }, { t: 20000, gs: 251 }]).trend, "level");
  assert.equal(M.speedTrend([{ t: 0, gs: 250 }, { t: 2000, gs: 240 }]), null);
  assert.equal(M.speedTrend([{ t: 0, gs: 250 }]), null);
  assert.equal(M.speedTrend([{ t: 0, gs: null }, { t: 60000, gs: 200 }]), null);
  assert.equal(M.speedTrend(null), null);
});

test("historySeries: OpenSky altitude, local fallback, speed, distance", () => {
  const prev = [
    { t: 20000, alt: 3000, lat: 0, lon: 0.02 },
    { t: 0, alt: 2000, lat: 0, lon: 0 },
    { t: 10000, alt: 2500, lat: 0, lon: 0.01 },
  ];
  const samples = [
    { t: 0, alt: 1000, gs: 100, distNm: 10, lat: 0, lon: 0 },
    { t: 10000, alt: 1200, gs: 110, distNm: 9.5, lat: 0, lon: 0.01 },
    { t: 20000, alt: 1400, gs: 120, distNm: 9, lat: 0, lon: 0.02 },
  ];
  const alt = M.historySeries({ prev, samples }, "alt");
  assert.equal(alt.source, "OPENSKY");
  assert.equal(alt.available, true);
  assert.equal(alt.count, 3);
  assert.equal(alt.min, 2000);
  assert.equal(alt.max, 3000);
  assert.equal(alt.latest, 3000);
  near(alt.spanMin, 20 / 60, 1e-9, "span min");
  near(alt.distanceNm, 1.2, 0.01, "track distance");

  const localAlt = M.historySeries({ prev: [{ t: 0, alt: 1000 }], samples }, "alt");
  assert.equal(localAlt.source, "LOCAL");
  assert.equal(localAlt.count, 3);
  assert.equal(localAlt.max, 1400);

  const gs = M.historySeries({ prev, samples }, "gs");
  assert.equal(gs.layer, "gs");
  assert.equal(gs.source, "LOCAL");
  assert.equal(gs.latest, 120);
  assert.equal(gs.max, 120);
  near(gs.distanceNm, 1.2, 0.01, "speed series distance");

  const dist = M.historySeries({ prev, samples }, "dist");
  assert.equal(dist.layer, "dist");
  assert.equal(dist.min, 9);
  assert.equal(dist.max, 10);
  assert.equal(dist.latest, 9);
  near(dist.distanceNm, 1.2, 0.01, "local distance");

  const short = M.historySeries({ samples: [samples[0]] }, "gs");
  assert.equal(short.available, false);
  assert.equal(short.source, "");
  assert.equal(M.historySeries(null, "alt").available, false);
});

test("historySeries: downsamples long local histories", () => {
  const samples = [];
  for (let i = 0; i < 300; i++) samples.push({ t: i * 1000, gs: 200 + i, lat: 0, lon: 0 });
  const out = M.historySeries({ samples }, "gs");
  assert.equal(out.count, 96);
  assert.equal(out.points[0].t, 0);
  assert.equal(out.points[out.points.length - 1].t, 299000);
});

test("routeProgress: along-track fraction, off-track projection, clamping", () => {
  const origin = { latitude: 0, longitude: 0 };
  const dest = { latitude: 0, longitude: 10 };
  const mid = M.routeProgress(origin, dest, { latitude: 0, longitude: 2.5 });
  near(mid.fraction, 0.25, 1e-6, "fraction");
  assert.equal(mid.percent, 25);
  near(mid.totalNm, 600.4, 1, "total");
  near(mid.remainingNm, 450.3, 1, "remaining");
  assert.equal(mid.beforeOrigin, false);
  assert.equal(mid.afterDestination, false);

  const off = M.routeProgress(origin, dest, { latitude: 2, longitude: 2.5 });
  near(off.fraction, 0.25, 0.01, "off-track projection");

  const almost = M.routeProgress(origin, dest, { latitude: 0, longitude: 9.995 });
  assert.equal(almost.percent, 99, "never shows 100 with distance remaining");
  assert.ok(almost.remainingNm > 0.1);

  const closest = M.routeProgress(origin, dest, { latitude: 0, longitude: 9.999 });
  assert.equal(closest.percent, 99, "still caps at 99 while distance remains");
  assert.ok(closest.remainingNm > 0);

  const arrived = M.routeProgress(origin, dest, { latitude: 0, longitude: 10 });
  assert.equal(arrived.percent, 100, "reaches 100 only at destination");
  assert.equal(arrived.remainingNm, 0);

  const before = M.routeProgress(origin, dest, { latitude: 0, longitude: -2 });
  near(before.fraction, 1 / 7, 1e-6, "before-origin distance ratio");
  assert.equal(before.beforeOrigin, true);
  assert.equal(before.percent, 14);
  assert.ok(before.remainingNm > 0);
  const after = M.routeProgress(origin, dest, { latitude: 0, longitude: 12 });
  near(after.fraction, 6 / 7, 1e-6, "after-destination distance ratio");
  assert.equal(after.afterDestination, true);
  assert.equal(after.percent, 86);
  assert.ok(after.remainingNm > 0);

  const dateline = M.routeProgress(
    { latitude: 0, longitude: 175 },
    { latitude: 0, longitude: -175 },
    { latitude: 0, longitude: 180 },
  );
  near(dateline.fraction, 0.5, 1e-6, "dateline");

  assert.equal(M.routeProgress(origin, origin, { latitude: 0, longitude: 1 }), null);
  assert.equal(M.routeProgress(origin, dest, null), null);
  assert.equal(M.routeProgress(null, dest, mid), null);
});

test("formatAge: seconds, minutes, hours, invalid", () => {
  assert.equal(M.formatAge(4), "4s");
  assert.equal(M.formatAge(80), "1m 20s");
  assert.equal(M.formatAge(3840), "1h 4m");
  assert.equal(M.formatAge(0), "0s");
  assert.equal(M.formatAge(-5), "--");
  assert.equal(M.formatAge(null), "--");
  assert.equal(M.formatAge("x"), "--");
});
