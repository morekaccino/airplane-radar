/*
 * Airplane Radar card metrics.
 * Derives aircraft detail-card values from one ADS-B contact, the local
 * OpenSky track, and the nearest-airport record. Pure functions only:
 * no DOM, no network, no storage, no dependencies.
 * Loads as window.RADAR_METRICS and exports the same object to CommonJS.
 */
(function () {
  "use strict";
  const root = typeof window !== "undefined" ? window : globalThis;

  const D2R = Math.PI / 180;
  const EARTH_NM = 3440.065;
  const NM_PER_DEG = 60;
  const METERS_PER_NM = 1852;
  const MAX_PROFILE = 96;

  const num = (v) => {
    if (v == null || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const text = (v) => (v == null ? "" : String(v).trim().toUpperCase());

  function haversineNm(lat1, lon1, lat2, lon2) {
    const a1 = num(lat1), o1 = num(lon1), a2 = num(lat2), o2 = num(lon2);
    if (a1 == null || o1 == null || a2 == null || o2 == null) return NaN;
    const p1 = a1 * D2R, p2 = a2 * D2R;
    const dp = (a2 - a1) * D2R, dl = (o2 - o1) * D2R;
    const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
    return 2 * EARTH_NM * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function bearingDeg(lat1, lon1, lat2, lon2) {
    const a1 = num(lat1), o1 = num(lon1), a2 = num(lat2), o2 = num(lon2);
    if (a1 == null || o1 == null || a2 == null || o2 == null) return NaN;
    const p1 = a1 * D2R, p2 = a2 * D2R;
    const dl = (o2 - o1) * D2R;
    const y = Math.sin(dl) * Math.cos(p2);
    const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return (Math.atan2(y, x) / D2R + 360) % 360;
  }

  function angularDiff(a, b) {
    if (num(a) == null || num(b) == null) return NaN;
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }

  const PHASE = {
    taxi: { id: "taxi", label: "TAXI", icon: "taxi" },
    ground: { id: "ground", label: "GROUND", icon: "ground" },
    approach: { id: "approach", label: "APPROACH", icon: "approach" },
    climb: { id: "climb", label: "CLIMB", icon: "climb" },
    descend: { id: "descend", label: "DESCENT", icon: "descend" },
    level: { id: "level", label: "LEVEL", icon: "level" },
  };

  function phase(c, airport) {
    const gs = num(c && c.gs);
    const alt = num(c && c.alt);
    const vs = num(c && c.vs);
    if (c && c.ground) return gs != null && gs < 25 ? PHASE.taxi : PHASE.ground;
    const rw = airport && airport.runway;
    if (rw && rw.aligned && (alt == null || alt < 12000) && (vs == null || vs < -200)) {
      return PHASE.approach;
    }
    if (vs != null && vs > 400) return PHASE.climb;
    if (vs != null && vs < -400) return PHASE.descend;
    return PHASE.level;
  }

  function motion(c, home) {
    const gs = num(c && c.gs);
    const track = num(c && c.track);
    const lat = num(c && c.lat), lon = num(c && c.lon);
    const hlat = num(home && home.lat), hlon = num(home && home.lon);
    const out = {
      rangeRateKt: null, closing: false, etaMin: null,
      cpaNm: null, cpaMin: null, overhead: false,
    };
    if (lat == null || lon == null || hlat == null || hlon == null) return out;
    if (gs == null || track == null) return out;
    const dLon = (((lon - hlon + 180) % 360) + 360) % 360 - 180;
    const dx = dLon * NM_PER_DEG * Math.cos(hlat * D2R);
    const dy = (lat - hlat) * NM_PER_DEG;
    const range = Math.hypot(dx, dy);
    const speed = gs;
    const vx = speed * Math.sin(track * D2R);
    const vy = speed * Math.cos(track * D2R);
    out.rangeRateKt = range > 0 ? -(dx * vx + dy * vy) / range : 0;
    out.closing = out.rangeRateKt > 0;
    if (speed >= 1) {
      const t = Math.max(0, -(dx * vx + dy * vy) / (speed * speed));
      out.cpaNm = Math.hypot(dx + vx * t, dy + vy * t);
      out.cpaMin = t * 60;
      if (out.closing && range > 0) out.etaMin = (range / out.rangeRateKt) * 60;
    }
    out.overhead = out.etaMin != null && out.etaMin <= 60;
    return out;
  }

  function distanceTrend(samples) {
    if (!Array.isArray(samples)) return null;
    const valid = samples.filter((s) => s && num(s.distNm) != null && num(s.t) != null);
    for (let i = valid.length - 1; i > 0; i--) {
      const b = valid[i];
      for (let j = i - 1; j >= 0; j--) {
        const a = valid[j];
        const dt = num(b.t) - num(a.t);
        if (dt < 2) continue;
        const closingKt = ((num(a.distNm) - num(b.distNm)) / dt) * 3600;
        return { closingKt, closing: closingKt > 0 };
      }
    }
    return null;
  }

  function bestRunway(lat, lon, alt, runways) {
    if (!Array.isArray(runways)) return null;
    let pick = null;
    for (const rw of runways) {
      if (!rw || !Array.isArray(rw.le) || !Array.isArray(rw.he)) continue;
      const ends = [["le", rw.le, rw.he], ["he", rw.he, rw.le]];
      for (const [end, near, far] of ends) {
        const nearNm = haversineNm(lat, lon, near[0], near[1]);
        if (!Number.isFinite(nearNm)) continue;
        if (pick && nearNm >= pick.thresholdNm) continue;
        const heading = bearingDeg(near[0], near[1], far[0], far[1]);
        const delta = angularDiff(bearingDeg(lat, lon, near[0], near[1]), heading);
        pick = { id: rw.id, aligned: false, delta, thresholdNm: nearNm, end, heading };
      }
    }
    if (!pick) return null;
    pick.aligned = pick.delta <= 15 && pick.thresholdNm <= 15 && (alt == null || alt < 12000);
    return pick;
  }

  function nearestAirport(c, airports) {
    const lat = num(c && c.lat), lon = num(c && c.lon);
    const alt = num(c && c.alt);
    if (lat == null || lon == null || !Array.isArray(airports)) return null;
    let best = null;
    for (const ap of airports) {
      const al = num(ap && ap.lat), ao = num(ap && ap.lon);
      if (al == null || ao == null) continue;
      const nm = haversineNm(lat, lon, al, ao);
      if (!best || nm < best.nm) best = { ap, nm };
    }
    if (!best) return null;
    const ap = best.ap;
    return {
      code: ap.code,
      name: ap.name,
      lat: num(ap.lat),
      lon: num(ap.lon),
      nm: best.nm,
      bearing: bearingDeg(lat, lon, ap.lat, ap.lon),
      runway: bestRunway(lat, lon, alt, ap.runways),
    };
  }

  function aircraftAge(year, now) {
    const y = num(year);
    if (y == null) return null;
    const yr = Math.trunc(y);
    let when = Date.now();
    if (now instanceof Date) when = now.getTime();
    else if (now != null) when = Number(now);
    if (!Number.isFinite(when)) return null;
    const currentYear = new Date(when).getUTCFullYear();
    if (yr < 1900 || yr > currentYear) return null;
    return { year: yr, age: Math.max(0, currentYear - yr) };
  }

  const KIND = {
    airline: { id: "airline", label: "AIRLINE", icon: "airline" },
    cargo: { id: "cargo", label: "CARGO", icon: "cargo" },
    military: { id: "military", label: "MILITARY", icon: "military" },
    private: { id: "private", label: "PRIVATE", icon: "private" },
    unknown: { id: "unknown", label: "UNKNOWN", icon: "unknown" },
  };
  const MILITARY_HEADS = ["RCH", "PAT", "SAM", "EVAC", "JAKE", "SPAR", "CONVOY"];
  const inList = (list, code) => Array.isArray(list) && list.some((v) => text(v) === code);

  function callsignKind(c, opts) {
    const o = opts || {};
    const flight = text(c && c.flight);
    const reg = text(c && c.reg);
    const prefix = flight.slice(0, 3);
    const airlines = o.airlines || {};
    const known = flight.length >= 3 && Object.prototype.hasOwnProperty.call(airlines, prefix);
    if (flight && flight === reg) return KIND.private;
    if (/^N[0-9]/.test(flight) && !known) return KIND.private;
    if (inList(o.cargo, prefix)) return KIND.cargo;
    if (inList(o.military, prefix)) return KIND.military;
    if (MILITARY_HEADS.some((h) => flight.startsWith(h))) return KIND.military;
    if (known) return KIND.airline;
    return KIND.unknown;
  }

  function sourceInfo(c) {
    const version = text(c && c.version).replace(/^V/, "");
    const detail = version ? "v" + version : "";
    const hasSource = (v) => (Array.isArray(v) ? v.length > 0 : v === true || (typeof v === "string" && v !== ""));
    if (hasSource(c && c.tisb)) return { id: "tisb", label: "TIS-B", detail };
    if (hasSource(c && c.mlat)) return { id: "mlat", label: "MLAT", detail };
    const type = text((c && c.sourceType) || (c && c.type));
    if (/^TISB/.test(type)) return { id: "tisb", label: "TIS-B", detail };
    if (/^MLAT/.test(type)) return { id: "mlat", label: "MLAT", detail };
    if (/^ADSB/.test(type)) return { id: "adsb", label: "ADS-B", detail };
    return { id: "unknown", label: "UNKNOWN", detail };
  }

  function formatRcNm(nm) {
    const value = num(nm);
    if (value == null || value <= 0) return "";
    if (value < 0.1 - 1e-9) return "<0.1 NM";
    return (value < 1 ? value.toFixed(1) : String(Math.round(value))) + " NM";
  }

  function accuracyInfo(c) {
    const nic = num(c && c.nic);
    const rc = num(c && c.rc);
    const rcNm = rc != null && rc > 0 ? rc / METERS_PER_NM : null;
    const level = nic != null && nic >= 8 ? "high"
      : nic != null && nic >= 5 ? "medium"
        : nic != null && nic >= 1 ? "low" : "unknown";
    let detail = "NIC " + (nic == null ? "--" : String(nic));
    if (rcNm != null) {
      detail += " \u00b7 RC " + formatRcNm(rcNm);
    }
    return { level, label: level.toUpperCase(), detail };
  }

  function downsample(list, max) {
    if (list.length <= max) return list;
    const out = [];
    for (let i = 0; i < max; i++) {
      out.push(list[Math.round((i * (list.length - 1)) / (max - 1))]);
    }
    return out;
  }

  function profileFromTrack(points) {
    if (!Array.isArray(points)) return [];
    const list = [];
    for (const p of points) {
      const t = num(p && p.t), alt = num(p && p.alt);
      if (t == null || alt == null) continue;
      list.push({ t, alt: Math.max(-1000, alt) });
    }
    list.sort((a, b) => a.t - b.t);
    const dedup = list.filter((p, i) => i === 0 || p.t !== list[i - 1].t);
    return downsample(dedup, MAX_PROFILE);
  }

  function profileStats(points) {
    if (!Array.isArray(points)) return null;
    const valid = points.filter((p) => p && num(p.t) != null && num(p.alt) != null);
    if (valid.length < 2) return null;
    let minAlt = Infinity, maxAlt = -Infinity, distanceNm = 0;
    for (let i = 0; i < valid.length; i++) {
      const alt = num(valid[i].alt);
      minAlt = Math.min(minAlt, alt);
      maxAlt = Math.max(maxAlt, alt);
      if (i === 0) continue;
      const a = valid[i - 1], b = valid[i];
      const leg = haversineNm(a.lat, a.lon, b.lat, b.lon);
      if (Number.isFinite(leg)) distanceNm += leg;
    }
    const spanMin = (num(valid[valid.length - 1].t) - num(valid[0].t)) / 60000;
    const hours = spanMin / 60;
    return {
      minAlt, maxAlt, spanMin, distanceNm,
      avgGs: hours > 0 ? distanceNm / hours : null,
    };
  }

  function routeDistanceNm(origin, dest) {
    if (!origin || !dest) return null;
    const nm = haversineNm(origin.latitude, origin.longitude, dest.latitude, dest.longitude);
    return Number.isFinite(nm) ? nm : null;
  }

  function speedTrend(samples) {
    if (!Array.isArray(samples)) return null;
    const valid = samples
      .filter((s) => s && num(s.gs) != null && num(s.t) != null)
      .map((s) => ({ t: num(s.t), gs: num(s.gs) }))
      .sort((a, b) => a.t - b.t);
    if (valid.length < 2) return null;
    const last = valid[valid.length - 1];
    const recent = valid.filter((p) => p.t >= last.t - 60000);
    const first = recent[0];
    const spanSec = (last.t - first.t) / 1000;
    if (spanSec < 5) return null;
    const deltaKt = last.gs - first.gs;
    const trend = Math.abs(deltaKt) < 2 ? "level" : deltaKt > 0 ? "up" : "down";
    return { deltaKt, spanSec, trend, rateKtPerMin: deltaKt / (spanSec / 60) };
  }

  function historySeries(c, layer) {
    const want = layer === "gs" || layer === "dist" ? layer : "alt";
    const collect = (list, key) => {
      if (!Array.isArray(list)) return [];
      const out = [];
      for (const p of list) {
        if (!p) continue;
        const t = num(p.t);
        const value = num(p[key]);
        if (t == null || value == null) continue;
        const lat = num(p.lat);
        const lon = num(p.lon);
        out.push({
          t,
          value,
          lat: lat == null ? null : lat,
          lon: lon == null ? null : lon,
        });
      }
      out.sort((a, b) => a.t - b.t);
      const dedup = out.filter((p, i, arr) => i === 0 || p.t !== arr[i - 1].t);
      return downsample(dedup, MAX_PROFILE);
    };

    let points = [];
    let source = "";
    if (want === "alt") {
      const track = collect(c && c.prev, "alt");
      const local = collect(c && c.samples, "alt");
      if (track.length >= 2) {
        points = track;
        source = "OPENSKY";
      } else if (local.length >= 2) {
        points = local;
        source = "LOCAL";
      }
    } else {
      points = collect(c && c.samples, want === "gs" ? "gs" : "distNm");
      source = "LOCAL";
    }

    const available = points.length >= 2;
    const first = points[0];
    const last = points[points.length - 1];
    let min = null, max = null, latest = null, distanceNm = null;
    if (points.length) {
      for (const p of points) {
        if (min == null || p.value < min) min = p.value;
        if (max == null || p.value > max) max = p.value;
      }
      latest = last.value;
      if (available && points.every((p) => p.lat != null && p.lon != null)) {
        distanceNm = 0;
        for (let i = 1; i < points.length; i++) {
          const leg = haversineNm(points[i - 1].lat, points[i - 1].lon, points[i].lat, points[i].lon);
          if (Number.isFinite(leg)) distanceNm += leg;
        }
      }
    }
    return {
      layer: want,
      source: available ? source : "",
      points,
      available,
      count: points.length,
      spanMin: available ? Math.max(0, (last.t - first.t) / 60000) : 0,
      min,
      max,
      latest,
      distanceNm,
    };
  }

  function routeProgress(origin, dest, pos) {
    const latOf = (p) => num(p && (p.latitude != null ? p.latitude : p.lat));
    const lonOf = (p) => num(p && (p.longitude != null ? p.longitude : p.lon));
    const toVec = (p) => {
      const lat = latOf(p), lon = lonOf(p);
      if (lat == null || lon == null) return null;
      const phi = lat * D2R, lam = lon * D2R;
      return [Math.cos(phi) * Math.cos(lam), Math.cos(phi) * Math.sin(lam), Math.sin(phi)];
    };
    const a = toVec(origin), b = toVec(dest), p = toVec(pos);
    if (!a || !b || !p) return null;
    const oLat = latOf(origin), oLon = lonOf(origin);
    const dLat = latOf(dest), dLon = lonOf(dest);
    const pLat = latOf(pos), pLon = lonOf(pos);
    const totalNm = haversineNm(oLat, oLon, dLat, dLon);
    if (!Number.isFinite(totalNm) || totalNm <= 0.001) return null;
    const cross = (u, v) => [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const n = cross(a, b);
    const nLen = Math.hypot(n[0], n[1], n[2]);
    if (nLen < 1e-9) return null;
    const nHat = [n[0] / nLen, n[1] / nLen, n[2] / nLen];
    const dPn = dot(p, nHat);
    const proj = [p[0] - nHat[0] * dPn, p[1] - nHat[1] * dPn, p[2] - nHat[2] * dPn];
    const projLen = Math.hypot(proj[0], proj[1], proj[2]);
    const totalAngle = Math.atan2(Math.hypot(...cross(a, b)), dot(a, b));
    if (!(totalAngle > 1e-9) || projLen < 1e-9) return null;
    const pHat = [proj[0] / projLen, proj[1] / projLen, proj[2] / projLen];
    const along = Math.atan2(dot(cross(a, pHat), nHat), dot(a, pHat));
    const raw = along / totalAngle;
    const beforeOrigin = raw < 0;
    const afterDestination = raw > 1;
    const toDestNm = haversineNm(pLat, pLon, dLat, dLon);
    let fraction;
    if (beforeOrigin || afterDestination) {
      const fromOriginNm = haversineNm(oLat, oLon, pLat, pLon);
      const span = fromOriginNm + toDestNm;
      fraction = Number.isFinite(span) && span > 1e-9
        ? Math.max(0, Math.min(1, fromOriginNm / span))
        : Math.max(0, Math.min(1, raw));
    } else {
      fraction = Math.max(0, Math.min(1, raw));
    }
    const atDestination = toDestNm <= 1e-6;
    const percent = atDestination ? 100 : Math.min(99, Math.round(fraction * 100));
    return {
      fraction,
      percent,
      totalNm,
      progressNm: totalNm * fraction,
      remainingNm: totalNm * (1 - fraction),
      beforeOrigin,
      afterDestination,
    };
  }

  function formatEta(minutes) {
    const m = num(minutes);
    if (m == null || m < 0) return "--";
    if (m < 1) return "<1 MIN";
    const total = Math.round(m);
    if (total < 60) return total + " MIN";
    const h = Math.floor(total / 60);
    const mm = total % 60;
    return h + " HR " + String(mm).padStart(2, "0");
  }

  function formatAge(seconds) {
    const s = num(seconds);
    if (s == null || s < 0) return "--";
    const total = Math.floor(s);
    if (total < 60) return total + "s";
    if (total < 3600) return Math.floor(total / 60) + "m " + (total % 60) + "s";
    return Math.floor(total / 3600) + "h " + Math.floor((total % 3600) / 60) + "m";
  }

  const API = {
    haversineNm, bearingDeg, angularDiff, phase, motion, distanceTrend,
    nearestAirport, aircraftAge, callsignKind, sourceInfo, accuracyInfo,
    profileFromTrack, profileStats, routeDistanceNm, speedTrend, historySeries,
    routeProgress, formatEta, formatAge, formatRcNm,
  };
  root.RADAR_METRICS = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})();
