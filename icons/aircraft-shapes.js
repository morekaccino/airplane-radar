/*
 * Airplane Radar airframe plate library.
 * Original top-down vector planforms on a 128 x 128 grid, nose up.
 * Geometry is measured from published aircraft dimensions. Every shape has
 * two optical constructions:
 *   compact - redrawn for 16-27 px, with thicker wing tips and key parts
 *   full    - true planform with parts, linework, glazing, and window rails
 * The same data feeds the canvas scope, the SVG cards, and icons/*.svg.
 * No external assets and no network access.
 */
(function () {
  "use strict";
  const root = typeof window !== "undefined" ? window : globalThis;
  const VB = 128;
  const FIT = 118;
  const CX = VB / 2;
  const CY = VB / 2;
  const RAD = Math.PI / 180;

  /* ---------------------------------------------------------------- geometry */

  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  function area(pts) {
    let s = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return s / 2;
  }

  function orient(pts) {
    return area(pts) < 0 ? pts.slice().reverse() : pts;
  }

  function closedSmooth(pts) {
    const p = orient(pts);
    const n = p.length;
    if (n < 3) return closedRound(p, 0);
    const start = mid(p[n - 1], p[0]);
    const out = [["M", start[0], start[1]]];
    for (let i = 0; i < n; i++) {
      const cur = p[i];
      const m = mid(cur, p[(i + 1) % n]);
      out.push(["Q", cur[0], cur[1], m[0], m[1]]);
    }
    out.push(["Z"]);
    return out;
  }

  function closedRound(pts, radius) {
    const p = orient(pts);
    const n = p.length;
    const r = radius || 0;
    if (r <= 0 || n < 3) {
      const out = [["M", p[0][0], p[0][1]]];
      for (let i = 1; i < n; i++) out.push(["L", p[i][0], p[i][1]]);
      out.push(["Z"]);
      return out;
    }
    const pIn = [];
    const pOut = [];
    for (let i = 0; i < n; i++) {
      const prev = p[(i + n - 1) % n];
      const cur = p[i];
      const next = p[(i + 1) % n];
      const lp = dist(prev, cur);
      const ln = dist(next, cur);
      const trim = Math.min(r, lp * 0.46, ln * 0.46);
      if (trim < 0.02 || lp < 0.001 || ln < 0.001) {
        pIn.push(cur);
        pOut.push(cur);
        continue;
      }
      pIn.push([
        cur[0] + (prev[0] - cur[0]) / lp * trim,
        cur[1] + (prev[1] - cur[1]) / lp * trim,
      ]);
      pOut.push([
        cur[0] + (next[0] - cur[0]) / ln * trim,
        cur[1] + (next[1] - cur[1]) / ln * trim,
      ]);
    }
    const out = [["M", pIn[0][0], pIn[0][1]]];
    for (let i = 0; i < n; i++) {
      if (pIn[i][0] === pOut[i][0] && pIn[i][1] === pOut[i][1]) {
        out.push(["L", p[i][0], p[i][1]]);
      } else {
        out.push(["Q", p[i][0], p[i][1], pOut[i][0], pOut[i][1]]);
      }
      const nxt = pIn[(i + 1) % n];
      out.push(["L", nxt[0], nxt[1]]);
    }
    out.push(["Z"]);
    return out;
  }

  function openLine(pts, smooth) {
    const out = [["M", pts[0][0], pts[0][1]]];
    if (smooth && pts.length >= 3) {
      for (let i = 1; i < pts.length - 1; i++) {
        const m = mid(pts[i], pts[i + 1]);
        out.push(["Q", pts[i][0], pts[i][1], m[0], m[1]]);
      }
      const last = pts[pts.length - 1];
      out.push(["L", last[0], last[1]]);
    } else {
      for (let i = 1; i < pts.length; i++) out.push(["L", pts[i][0], pts[i][1]]);
    }
    return out;
  }

  function circle(cx, cy, r) {
    const k = 0.5522847498 * r;
    return [
      ["M", cx + r, cy],
      ["C", cx + r, cy + k, cx + k, cy + r, cx, cy + r],
      ["C", cx - k, cy + r, cx - r, cy + k, cx - r, cy],
      ["C", cx - r, cy - k, cx - k, cy - r, cx, cy - r],
      ["C", cx + k, cy - r, cx + r, cy - k, cx + r, cy],
      ["Z"],
    ];
  }

  function arcLine(cx, cy, r, a0, a1, steps) {
    const n = steps || 10;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = (a0 + (a1 - a0) * i / n) * RAD;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return openLine(pts, false);
  }

  function rect(cx, cy, w, h, r) {
    const x = cx - w / 2;
    const y = cy - h / 2;
    return closedRound([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r || 0);
  }

  /* ---------------------------------------------------------------- transform */

  function newCtx(compact) {
    return { compact: !!compact, body: [], parts: [], lines: [], glass: [], windows: [] };
  }

  function add(layer, cmds) {
    if (cmds && cmds.length) layer.push(cmds);
  }

  const LAYER_KEYS = ["body", "parts", "lines", "glass", "windows"];

  function boundsOf(layers) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const key of LAYER_KEYS) {
      for (const cmds of layers[key]) {
        for (const c of cmds) {
          for (let i = 1; i < c.length; i += 2) {
            const x = c[i];
            const y = c[i + 1];
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
    }
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
  }

  function fitTransform(layers) {
    const b = boundsOf(layers);
    const k = FIT / Math.max(b.w, b.h, 0.01);
    const cx = (b.x0 + b.x1) / 2;
    const cy = (b.y0 + b.y1) / 2;
    return (x, y) => [CX + (x - cx) * k, CY + (y - cy) * k];
  }

  function num(v) {
    return String(Math.round(v * 100) / 100);
  }

  function serialize(layers) {
    const tf = fitTransform(layers);
    const out = {};
    for (const key of LAYER_KEYS) {
      const chunks = [];
      for (const cmds of layers[key]) {
        for (const c of cmds) {
          const op = c[0];
          if (op === "Z") {
            chunks.push("Z");
            continue;
          }
          let s = op;
          for (let i = 1; i < c.length; i += 2) {
            const p = tf(c[i], c[i + 1]);
            s += (i === 1 ? "" : " ") + num(p[0]) + " " + num(p[1]);
          }
          chunks.push(s);
        }
      }
      out[key] = chunks.length ? chunks.join(" ") + (key === "body" || key === "parts" || key === "glass" ? "" : "") : "";
      if (out[key]) out[key] = out[key].replace(/ Z(?=[A-Z]|$)/g, " Z ");
      if (out[key]) out[key] = out[key].trim();
    }
    return out;
  }

  /* ---------------------------------------------------------------- fuselages */

  function prof(points) {
    return points.map(p => [p[0], p[1]]);
  }

  const PROFILES = {
    jet: prof([[0, 0], [1.2, 0.28], [3.2, 0.6], [6, 0.84], [10, 0.96], [15, 1], [58, 1], [70, 0.95], [81, 0.74], [90, 0.46], [96, 0.24], [100, 0]]),
    ttail: prof([[0, 0], [1.2, 0.3], [3.4, 0.62], [6.5, 0.86], [11, 0.97], [16, 1], [45, 1], [68, 0.97], [79, 0.84], [88, 0.62], [94, 0.38], [98, 0.2], [100, 0]]),
    high: prof([[0, 0], [1.6, 0.36], [4, 0.68], [8, 0.9], [13, 0.99], [18, 1], [58, 1], [72, 0.94], [84, 0.72], [93, 0.42], [98, 0.2], [100, 0]]),
    biz: prof([[0, 0], [1.2, 0.3], [3.5, 0.62], [7, 0.86], [12, 0.97], [20, 1], [62, 1], [76, 0.88], [87, 0.6], [95, 0.32], [100, 0]]),
    light: prof([[0, 0], [1.8, 0.4], [4.6, 0.72], [8.5, 0.92], [14, 1], [58, 1], [70, 0.86], [82, 0.6], [92, 0.32], [100, 0]]),
    glider: prof([[0, 0], [1.8, 0.44], [4.4, 0.7], [8, 0.82], [12, 0.85], [16, 1], [22, 0.95], [62, 0.78], [78, 0.58], [90, 0.34], [100, 0]]),
    fighter: prof([[0, 0], [4, 0.35], [10, 0.62], [18, 0.86], [28, 1], [48, 1], [64, 0.95], [78, 0.86], [90, 0.74], [97, 0.6], [100, 0.5]]),
    fighterTwin: prof([[0, 0], [4, 0.32], [10, 0.58], [18, 0.84], [28, 1], [48, 1], [64, 0.98], [78, 0.9], [90, 0.8], [97, 0.7], [100, 0.62]]),
    transport: prof([[0, 0], [1.4, 0.34], [4, 0.68], [8, 0.9], [13, 0.97], [18, 1], [62, 1], [74, 0.96], [84, 0.84], [92, 0.64], [97, 0.4], [100, 0]]),
    rocket: prof([[0, 0], [3, 0.35], [9, 0.62], [20, 0.82], [40, 0.96], [70, 1], [90, 1], [97, 0.92], [100, 0.78]]),
  };

  function scaleProfile(base, fn) {
    return base.map(([t, w]) => [t, w * fn(t)]);
  }

  function stationPts(profile, hw) {
    const right = profile.map(([t, w]) => [w * hw, t]);
    const pts = right.slice();
    const n = profile.length;
    for (let i = n - 2; i >= 1; i--) pts.push([-right[i][0], right[i][1]]);
    return pts;
  }

  /* ---------------------------------------------------------------- wing plans */

  const TIP = {
    plain: { type: "plain" },
    round: { type: "round", r: 2.4 },
    small: { type: "round", r: 1.2 },
    fence: { type: "winglet", len: 1.4, fwd: 0.5, chord: 1.2, r: 0.5 },
    wl: { type: "winglet", len: 2.6, fwd: 1.2, chord: 1.05, r: 0.7 },
    wlLong: { type: "winglet", len: 3.4, fwd: 1.7, chord: 1.05, r: 0.8 },
    shark: { type: "winglet", len: 3.4, fwd: 2.1, chord: 1.0, r: 0.9 },
    a350: { type: "winglet", len: 4.0, fwd: 2.4, chord: 0.95, r: 1.5 },
    split: { type: "split", len: 2.8, fwd: 1.6, chord: 1.0, r: 0.7 },
    splitBig: { type: "split", len: 3.3, fwd: 2.0, chord: 1.0, r: 0.8 },
    rake: { type: "rake", len: 3.0, fwd: 1.8, back: 0.8, r: 0.9 },
    rakeLong: { type: "rake", len: 4.2, fwd: 2.4, back: 1.0, r: 1.0 },
    rakeSmall: { type: "rake", len: 2.0, fwd: 1.2, back: 0.5, r: 0.6 },
  };

  function tipCopy(tip) {
    return Object.assign({ type: "plain" }, tip || {});
  }

  function wingPolys(W, hw, wg, compact) {
    const right = wingPolysHalf(W, hw, wg, compact);
    return right.concat(right.map(wp => ({ pts: wp.pts.map(p => [-p[0], p[1]]), r: wp.r })));
  }

  function wingPolysHalf(W, hw, wg, compact) {
    const yR = wg.y * 100;
    const tan = Math.tan((wg.sweep || 0) * RAD);
    const chord = wg.chord * 100;
    const rawTip = wg.tipChord * 100;
    const tipChord = compact ? Math.max(rawTip, wg.minTip == null ? 4.5 : wg.minTip) : rawTip;
    const xR = Math.max(hw * (wg.rootInset == null ? 0.5 : wg.rootInset), 0.2);
    const tip = tipCopy(wg.tip);
    const out = [];
    const yAt = x => yR + tan * (x - xR);

    if (compact || tip.type === "plain" || tip.type === "round") {
      const yT = yAt(W);
      const rr = compact ? 0.8 : tip.type === "round" ? Math.min(tip.r == null ? 2.2 : tip.r, tipChord * 0.75) : 0.7;
      out.push({ pts: [[xR, yR], [W, yT], [W, yT + tipChord], [xR, yR + chord]], r: rr });
      return out;
    }

    if (tip.type === "winglet" || tip.type === "split") {
      const len = tip.len;
      const fwd = tip.fwd;
      const cw = Math.max(tipChord * (tip.chord || 1), 1.6);
      const xB = W - len;
      const yB = yAt(xB);
      out.push({
        pts: [[xR, yR], [xB, yB], [W, yB - fwd], [W, yB - fwd + cw], [xB, yB + tipChord], [xR, yR + chord]],
        r: tip.r == null ? 0.7 : tip.r,
      });
      if (tip.type === "split") {
        const len2 = len * 0.62;
        const xB2 = W - len2;
        const yB2 = yAt(xB2);
        out.push({
          pts: [[xB2, yB2 + tipChord * 0.7], [W, yB2 + tipChord * 0.86], [W - 0.2, yB2 + tipChord * 0.86 + len2 * 0.62], [xB2 - 0.2, yB2 + tipChord * 0.86], [xB2 + 0.5, yB2 + tipChord * 0.55]],
          r: 0.45,
        });
      }
      return out;
    }

    if (tip.type === "rake") {
      const len = tip.len;
      const xB = W - len;
      const yB = yAt(xB);
      out.push({
        pts: [[xR, yR], [xB, yB], [W, yB + tip.fwd], [W, yB + tip.fwd + tipChord * 0.42],
          [xB + len * 0.12, yB + tipChord + (tip.back == null ? 0.8 : tip.back)], [xR, yR + chord]],
        r: tip.r == null ? 0.9 : tip.r,
      });
      return out;
    }

    const yT = yAt(W);
    out.push({ pts: [[xR, yR], [W, yT], [W, yT + tipChord], [xR, yR + chord]], r: 0.7 });
    return out;
  }

  function tailPolys(W, hw, tl, compact) {
    const T = W * tl.span;
    const yR = tl.y * 100;
    const tan = Math.tan((tl.sweep || 0) * RAD);
    const chord = tl.chord * 100;
    const tipChord = compact ? Math.max(tl.tipChord * 100, tl.minTip == null ? 2.9 : tl.minTip) : tl.tipChord * 100;
    const xR = Math.max(hw * (tl.rootInset == null ? 0.6 : tl.rootInset), 0.2);
    const yT = yR + tan * (T - xR);
    const out = [];
    for (const s of [-1, 1]) {
      out.push({
        pts: [[s * xR, yR], [s * T, yT], [s * T, yT + tipChord], [s * xR, yR + chord]],
        r: compact ? 0.6 : (tl.round == null ? 0.9 : tl.round),
      });
    }
    return out;
  }

  function wingLE(wg, W, x, hw, compact) {
    const yR = wg.y * 100;
    const tan = Math.tan((wg.sweep || 0) * RAD);
    const xR = Math.max(hw * (wg.rootInset == null ? 0.5 : wg.rootInset), 0.2);
    return yR + tan * (x - xR);
  }

  function engineSpan(W, wg) {
    const tip = wg.tip || {};
    return W - (tip.type === "winglet" || tip.type === "split" || tip.type === "rake" ? tip.len : 0);
  }

  /* ---------------------------------------------------------------- parts */

  function addNacelle(g, cx, cy, len, wid, compact) {
    const pts = [
      [cx, cy - len * 0.5],
      [cx + wid * 0.32, cy - len * 0.41],
      [cx + wid * 0.5, cy - len * 0.14],
      [cx + wid * 0.47, cy + len * 0.24],
      [cx + wid * 0.24, cy + len * 0.47],
      [cx, cy + len * 0.5],
      [cx - wid * 0.24, cy + len * 0.47],
      [cx - wid * 0.47, cy + len * 0.24],
      [cx - wid * 0.5, cy - len * 0.14],
      [cx - wid * 0.32, cy - len * 0.41],
    ];
    add(g.parts, closedSmooth(pts));
    if (!compact) {
      add(g.glass, circle(cx, cy - len * 0.23, wid * 0.3));
      add(g.lines, circle(cx, cy - len * 0.23, wid * 0.085));
      add(g.lines, arcLine(cx, cy + len * 0.38, wid * 0.21, 25, 155, 5));
    }
  }

  function bladePts(cx, cy, radius, angle, width, sweep, rootFrac) {
    const root = radius * (rootFrac == null ? 0.14 : rootFrac);
    const local = [
      [root, -width * 0.3],
      [lerp(root, radius, 0.38), -width * 0.55 + sweep * 0.1],
      [lerp(root, radius, 0.74), -width * 0.5 + sweep * 0.5],
      [radius * 0.985, -width * 0.16 + sweep * 0.85],
      [radius, width * 0.08 + sweep * 0.88],
      [lerp(root, radius, 0.82), width * 0.42 + sweep * 0.6],
      [lerp(root, radius, 0.45), width * 0.52 + sweep * 0.22],
      [root, width * 0.3],
    ];
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return local.map(([u, v]) => [cx + c * u - s * v, cy + s * u + c * v]);
  }

  function addProp(g, cx, cy, radius, blades, phaseDeg, compact) {
    const width = radius * (compact ? 0.3 : 0.15);
    const sweep = radius * 0.13;
    const n = blades || 4;
    for (let i = 0; i < n; i++) {
      const a = ((phaseDeg || 0) + i * 360 / n) * RAD;
      add(g.parts, closedRound(bladePts(cx, cy, radius, a, width, sweep, 0.1), width * (compact ? 0.28 : 0.2)));
    }
    const hub = Math.max(radius * (compact ? 0.2 : 0.15), compact ? 1.7 : 1.3);
    add(g.parts, circle(cx, cy, hub));
    if (!compact) {
      add(g.lines, circle(cx, cy, radius));
      add(g.glass, circle(cx, cy, hub * 0.48));
    }
  }

  function addPropulsionWing(g, cfg, W, hw, wg, compact) {
    const tip = wg.tip || {};
    const xs = cfg.xs || [0.33];
    const shift = tip.type === "winglet" || tip.type === "split" || tip.type === "rake" ? tip.len || 0 : 0;
    const spanX = W - shift;
    const power = cfg.power || "jet";
    if (power === "turboprop" || power === "piston") {
      const len = compact ? Math.max((cfg.podLen || 0.105) * 100, 9.4) : (cfg.podLen || 0.105) * 100;
      const wid = compact ? Math.max((cfg.podW || 0.046) * 100, 4.8) : (cfg.podW || 0.046) * 100;
      const dia = (cfg.propDia || 0.16) * 100;
      const blades = cfg.blades || 4;
      const phase = cfg.phase == null ? 26 : cfg.phase;
      for (const xf of xs) {
        const x = xf * spanX;
        const le = wingLE(wg, W, x, hw, compact);
        const cy = le - len * 0.12;
        for (const s of [-1, 1]) {
          addNacelle(g, s * x, cy, len, wid, compact);
          addProp(g, s * x, le - len * 0.5, Math.max(dia / 2, compact ? 5.6 : 0), blades, phase, compact);
        }
      }
      return;
    }
    const len = compact ? Math.max((cfg.podLen || 0.108) * 100, 10.4) : (cfg.podLen || 0.108) * 100;
    const wid = compact ? Math.max((cfg.podW || 0.042) * 100, 4.6) : (cfg.podW || 0.042) * 100;
    for (const xf of xs) {
      const x = xf * spanX;
      const le = wingLE(wg, W, x, hw, compact);
      const cy = le - len * 0.24;
      for (const s of [-1, 1]) addNacelle(g, s * x, cy, len, wid, compact);
    }
  }

  function addPropulsionRear(g, cfg, W, hw, compact) {
    const len = compact ? Math.max((cfg.podLen || 0.15) * 100, 11.4) : (cfg.podLen || 0.15) * 100;
    const wid = compact ? Math.max((cfg.podW || 0.058) * 100, 5.0) : (cfg.podW || 0.058) * 100;
    const cy = (cfg.rearY || 0.765) * 100;
    const xc = hw * 0.86 + wid * 0.46 + (cfg.rearGap || 0.3);
    for (const s of [-1, 1]) {
      addNacelle(g, s * xc, cy, len, wid, compact);
      add(g.parts, closedRound([
        [s * hw * 0.55, cy - 1.1],
        [s * (xc - 0.6), cy - 1.1],
        [s * (xc - 0.6), cy + 1.1],
        [s * hw * 0.55, cy + 1.1],
      ], 0.4));
    }
    if (cfg.tailEngine) {
      const tl = compact ? 12.6 : 13.4;
      const tw = compact ? 5.0 : 4.6;
      addNacelle(g, 0, (cfg.tailEngineY || 0.885) * 100, tl, tw, compact);
    }
  }

  function addNoseProp(g, cfg, W, hw, compact) {
    const r = (cfg.propDia || 0.22) * 100 / 2;
    addProp(g, 0, cfg.propY == null ? 1.2 : cfg.propY, r, cfg.blades || 3, cfg.phase == null ? 20 : cfg.phase, compact);
  }

  /* ---------------------------------------------------------------- details */

  function addCockpit(g, hw, y0, scale) {
    const s = scale == null ? 1 : scale;
    const w = hw * 0.58 * s;
    const pts = [
      [-w, y0], [w, y0], [w * 1.16, y0 + 2.2 * s], [w * 0.82, y0 + 4.1 * s],
      [-w * 0.82, y0 + 4.1 * s], [-w * 1.16, y0 + 2.2 * s],
    ];
    add(g.glass, closedRound(pts, 0.5));
  }

  function addWindowRail(g, hw, y0, y1, inset) {
    const x = hw * (inset == null ? 0.62 : inset);
    add(g.windows, openLine([[x, y0], [x, y1]], false));
    add(g.windows, openLine([[-x, y0], [-x, y1]], false));
  }

  function addWingLines(g, W, hw, wg, compact) {
    if (compact) return;
    const yR = wg.y * 100;
    const tan = Math.tan((wg.sweep || 0) * RAD);
    const xR = Math.max(hw * (wg.rootInset == null ? 0.5 : wg.rootInset), 0.2);
    const chord = wg.chord * 100;
    const tipChord = wg.tipChord * 100;
    const tip = wg.tip || {};
    const xEnd = W - (tip.len || 0);
    const segs = [[0.12, 0.44, 0.72], [0.5, 0.86, 0.7]];
    for (const s of [-1, 1]) {
      for (const [a, b, frac] of segs) {
        const xa = lerp(xR, xEnd, a);
        const xb = lerp(xR, xEnd, b);
        const ca = lerp(chord, tipChord, a);
        const cb = lerp(chord, tipChord, b);
        add(g.lines, openLine([
          [s * xa, yR + tan * (xa - xR) + ca * frac],
          [s * xb, yR + tan * (xb - xR) + cb * frac],
        ], false));
      }
    }
  }

  function addTailLines(g, W, hw, tl, compact) {
    if (compact) return;
    const T = W * tl.span;
    const yR = tl.y * 100;
    const tan = Math.tan((tl.sweep || 0) * RAD);
    const xR = Math.max(hw * (tl.rootInset == null ? 0.6 : tl.rootInset), 0.2);
    const chord = tl.chord * 100;
    const tipChord = tl.tipChord * 100;
    for (const s of [-1, 1]) {
      const xa = s * lerp(xR, T, 0.16);
      const xb = s * lerp(xR, T, 0.86);
      add(g.lines, openLine([
        [xa, yR + tan * (Math.abs(xa) - xR) + chord * 0.66],
        [xb, yR + tan * (Math.abs(xb) - xR) + lerp(chord, tipChord, 0.86) * 0.66],
      ], false));
    }
  }

  function addStruts(g, W, hw, wg, compact, xs, attach) {
    const width = compact ? 2.0 : 1.25;
    for (const s of [-1, 1]) {
      const xw = (xs || 0.55) * W;
      const yw = wingLE(wg, W, xw, hw, compact) + (wg.chord * 100) * 0.42;
      const xf = hw * 0.5;
      const yf = attach == null ? 0.56 * 100 : attach;
      const pts = [[s * xf, yf], [s * xw, yw]];
      const dx = pts[1][0] - pts[0][0];
      const dy = pts[1][1] - pts[0][1];
      const l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l * width / 2;
      const ny = dx / l * width / 2;
      add(g.parts, closedRound([
        [pts[0][0] + nx, pts[0][1] + ny], [pts[1][0] + nx, pts[1][1] + ny],
        [pts[1][0] - nx, pts[1][1] - ny], [pts[0][0] - nx, pts[0][1] - ny],
      ], width * 0.3));
    }
  }

  /* ---------------------------------------------------------------- airliner */

  function baseJet(over) {
    const base = {
      profile: "jet",
      power: "jet",
      xs: [0.33],
      podLen: 0.108,
      podW: 0.042,
      wing: { y: 0.435, chord: 0.155, tipChord: 0.05, sweep: 25, tip: TIP.round, minTip: 4.6 },
      tail: { t: true, y: 0.918, span: 0.36, chord: 0.068, tipChord: 0.026, sweep: 28, rootInset: 0.62, round: 1.0, minTip: 2.9 },
      cockpitY: 5.6,
      winStart: 12.5,
      winEnd: 64,
    };
    return merge(base, over || {});
  }

  function merge(a, b) {
    const out = Array.isArray(a) ? a.slice() : Object.assign({}, a);
    for (const k of Object.keys(b || {})) {
      const v = b[k];
      if (v && typeof v === "object" && !Array.isArray(v) && a && typeof a[k] === "object" && !Array.isArray(a[k])) {
        out[k] = merge(a[k], v);
      } else {
        out[k] = v;
      }
    }
    return out;
  }

  function buildAirliner(cfg, compact) {
    const g = newCtx(compact);
    const L = cfg.L;
    const S = cfg.span;
    const W = 50 * S / L;
    const hw = (cfg.fw * 0.5 / L * 100) * (compact ? 1.05 : 1);
    const wg = cfg.wing;
    const tl = cfg.tail;
    let profile = PROFILES[cfg.profile || (tl.t ? "ttail" : "jet")] || PROFILES.jet;
    if (cfg.hump) {
      const h = cfg.hump;
      const hc = cfg.humpCenter == null ? 15 : cfg.humpCenter;
      const hw2 = cfg.humpWidth == null ? 8.5 : cfg.humpWidth;
      profile = scaleProfile(profile, t => 1 + h * Math.exp(-Math.pow((t - hc) / hw2, 2)));
    }
    add(g.body, closedSmooth(stationPts(profile, hw)));

    for (const wp of wingPolys(W, hw, wg, compact)) add(g.body, closedRound(wp.pts, wp.r));
    for (const tp of tailPolys(W, hw, tl, compact)) add(g.body, closedRound(tp.pts, tp.r));

    const hasWingPower = cfg.power !== "none" && !(cfg.noseProp);
    if (cfg.noseProp) addNoseProp(g, cfg, W, hw, compact);
    else if (cfg.rear) addPropulsionRear(g, cfg, W, hw, compact);
    else if (hasWingPower) addPropulsionWing(g, cfg, W, hw, wg, compact);

    if (cfg.struts) addStruts(g, W, hw, wg, compact, cfg.strutX, cfg.strutY);

    if (!compact) {
      if (cfg.lines !== false) {
        addWingLines(g, W, hw, wg, compact);
        addTailLines(g, W, hw, tl, compact);
      }
      if (cfg.cockpit !== false) {
        const cy = cfg.cockpitY == null ? (cfg.tail.t ? 5.8 : 5.4) : cfg.cockpitY;
        addCockpit(g, hw, cy, cfg.cockpitScale || 1);
      }
      if (cfg.windows !== false) {
        const inset = cfg.windowInset == null ? 0.62 : cfg.windowInset;
        addWindowRail(g, hw, cfg.winStart == null ? 12.5 : cfg.winStart, cfg.winEnd == null ? 64 : cfg.winEnd, inset);
      }
    }
    return g;
  }

  /* ---------------------------------------------------------------- fighters */

  function buildFighter(cfg, compact) {
    const g = newCtx(compact);
    const L = cfg.L, S = cfg.span;
    const W = 50 * S / L;
    const hw = cfg.fw * 0.5 / L * 100 * (compact ? 1.08 : 1);
    const c = merge({
      twinTail: true, twinEngine: true, canards: false,
      wingY: 0.55, rootChord: 0.36, tipChord: 0.06, sweep: 37, rootInset: 0.45, tip: "round",
      tailY: 0.84, tailSpan: 0.46, tailChord: 0.15, tailTip: 0.04, tailSweep: 40,
      lerx: true, canopy: [0.22, 0.4, 0.72],
    }, cfg);
    const profile = PROFILES[c.twinEngine ? "fighterTwin" : "fighter"];
    add(g.body, closedSmooth(stationPts(profile, hw)));

    // LERX blends the wing into the fuselage.
    if (c.lerx) {
      for (const s of [-1, 1]) {
        const pts = [
          [s * hw * 0.55, 25], [s * hw * 1.05, 34], [s * hw * 1.95, 50], [s * hw * 1.55, c.wingY * 100 + c.rootChord * 100 * 0.55],
          [s * hw * 0.55, c.wingY * 100 + 2],
        ];
        add(g.body, closedSmooth(pts));
      }
    }

    // Main wing.
    const wg = { y: c.wingY, chord: c.rootChord, tipChord: c.tipChord, sweep: c.sweep, rootInset: c.rootInset, tip: c.tip === "round" ? TIP.round : TIP.plain, minTip: 5.4 };
    for (const wp of wingPolys(W, hw, wg, compact)) add(g.body, closedRound(wp.pts, wp.r));

    // Tailplanes.
    const tp = { y: c.tailY, span: c.tailSpan, chord: c.tailChord, tipChord: c.tailTip, sweep: c.tailSweep, rootInset: 0.7, minTip: 3.0 };
    for (const t of tailPolys(W, hw, tp, compact)) add(g.body, closedRound(t.pts, t.r));

    // Canards.
    if (c.canards) {
      const cg = { y: 0.3, chord: c.rootChord * 0.42, tipChord: c.tipChord * 0.72, sweep: 46, rootInset: 0.75, tip: TIP.round, minTip: 4.2 };
      const cW = W * 0.44;
      for (const wp of wingPolys(cW, hw, cg, compact)) add(g.body, closedRound(wp.pts, wp.r));
    }

    // Twin fins or the thin single-fin spine seen from above.
    if (c.twinTail) {
      for (const s of [-1, 1]) {
        add(g.parts, closedRound([
          [s * hw * 0.72, 67], [s * hw * 1.0, 67], [s * hw * 1.12, 90], [s * hw * 0.98, 96], [s * hw * 0.84, 90],
        ], 0.6));
      }
    } else {
      add(g.parts, closedRound([
        [-hw * 0.28, 68], [hw * 0.28, 68], [hw * 0.24, 91], [0, 97], [-hw * 0.24, 91],
      ], 0.5));
    }

    // Exhaust nozzles.
    if (c.twinEngine) {
      for (const s of [-1, 1]) {
        addNacelle(g, s * hw * 0.43, 96.5, c.nozzleLen || 7.6, hw * 0.62, compact);
      }
    } else {
      addNacelle(g, 0, 96.5, 8.4, hw * 1.05, compact);
    }

    if (!compact) {
      addWingLines(g, W, hw, wg, true);
      const cy = c.canopy[0] * 100;
      const cl = c.canopy[1] * 100;
      const cw = hw * c.canopy[2];
      add(g.glass, closedSmooth([
        [0, cy - cl * 0.35], [cw, cy + cl * 0.05], [cw * 0.92, cy + cl * 0.62],
        [0, cy + cl], [-cw * 0.92, cy + cl * 0.62], [-cw, cy + cl * 0.05],
      ]));
      add(g.lines, openLine([[-hw * 0.58, 13], [hw * 0.58, 13]], false));
    }
    return g;
  }

  /* ---------------------------------------------------------------- bombers */

  function buildBomber(cfg, compact) {
    const g = newCtx(compact);
    const W = 50 * cfg.span / cfg.L;
    const hw = cfg.fw * 0.5 / cfg.L * 100 * (compact ? 1.05 : 1);
    let profile = PROFILES.transport;
    add(g.body, closedSmooth(stationPts(profile, hw)));
    const wg = { y: 0.42, chord: 0.2, tipChord: 0.075, sweep: 35, tip: TIP.round, rootInset: 0.5, minTip: 4.8 };
    for (const wp of wingPolys(W, hw, wg, compact)) add(g.body, closedRound(wp.pts, wp.r));
    const tl = { y: 0.925, span: 0.31, chord: 0.07, tipChord: 0.03, sweep: 36, rootInset: 0.6, minTip: 3.0 };
    for (const tp of tailPolys(W, hw, tl, compact)) add(g.body, closedRound(tp.pts, tp.r));

    // Eight engines in four twin pods.
    const spanX = W - (wg.tip.len || 0);
    const xs = [0.27, 0.45];
    const len = compact ? 10.2 : 12.4;
    const wid = compact ? 10 : 9.6;
    for (const xf of xs) {
      const x = xf * spanX;
      const le = wingLE(wg, W, x, hw, compact);
      for (const s of [-1, 1]) {
        const cy = le - len * 0.22;
        addNacelle(g, s * x - wid * 0.24, cy, len, wid * 0.47, compact);
        addNacelle(g, s * x + wid * 0.24, cy, len, wid * 0.47, compact);
      }
    }
    if (!compact) {
      addWingLines(g, W, hw, wg, false);
      addTailLines(g, W, hw, tl, false);
      addCockpit(g, hw, 5.8, 1.02);
      addWindowRail(g, hw, 13, 68, 0.6);
    }
    return g;
  }

  /* ---------------------------------------------------------------- flying wing */

  function buildFlyingWing(cfg, compact) {
    const g = newCtx(compact);
    const W = 50 * cfg.span / cfg.L;
    const wing = [
      [0, 7], [0.035 * W, 10], [0.14 * W, 18], [0.34 * W, 34], [0.62 * W, 52],
      [0.86 * W, 64], [W, 71], [W * 0.965, 77], [W * 0.82, 75], [W * 0.66, 80],
      [W * 0.53, 72], [W * 0.37, 86], [W * 0.27, 80], [W * 0.13, 94], [0, 91],
    ];
    const pts = wing.concat(wing.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
    add(g.body, closedSmooth(pts));
    // Center body fairing, a shallow blister on top of the wing.
    add(g.body, closedSmooth([
      [0, 18], [W * 0.055, 28], [W * 0.07, 62], [W * 0.045, 86], [0, 90],
      [-W * 0.045, 86], [-W * 0.07, 62], [-W * 0.055, 28],
    ]));
    if (!compact) {
      // Engine exhaust slots and elevon lines.
      add(g.glass, closedRound([[-W * 0.035, 77], [W * 0.035, 77], [W * 0.03, 83], [-W * 0.03, 83]], 0.6));
      for (const s of [-1, 1]) {
        add(g.lines, openLine([[s * W * 0.2, 79], [s * W * 0.55, 72], [s * W * 0.9, 70]], false));
        add(g.lines, openLine([[s * W * 0.3, 67], [s * W * 0.6, 57], [s * W * 0.86, 68]], false));
      }
      add(g.lines, openLine([[-W * 0.06, 22], [0, 19], [W * 0.06, 22]], false));
    }
    return g;
  }

  /* ---------------------------------------------------------------- helicopters */

  function buildHeli(cfg, compact) {
    const g = newCtx(compact);
    const W = 50 * cfg.span / cfg.L;
    const hw = cfg.fw * 0.5 / cfg.L * 100 * (compact ? 1.08 : 1);
    const c = merge({
      rotorY: 0.29, rotorR: 0.98, blades: 4, phase: 14, fenestron: false,
      skids: true, boomStart: 0.47, boomEnd: 0.95, tailFin: true, engineCowls: true,
    }, cfg);
    // Cabin pod.
    const pod = [
      [0, 12], [hw * 0.55, 14], [hw * 1.05, 21], [hw * 1.12, 33], [hw * 0.98, 44],
      [hw * 0.58, 50], [hw * 0.3, 56], [-hw * 0.3, 56], [-hw * 0.58, 50],
      [-hw * 0.98, 44], [-hw * 1.12, 33], [-hw * 1.05, 21], [-hw * 0.55, 14],
    ].map(p => [p[0], p[1] * 1.02]);
    add(g.body, closedSmooth(pod));
    // Tail boom.
    add(g.body, closedRound([
      [-hw * 0.3, c.boomStart * 100], [hw * 0.3, c.boomStart * 100],
      [hw * 0.2, c.boomEnd * 100], [-hw * 0.2, c.boomEnd * 100],
    ], 0.6));
    // Horizontal stabilizer at the tail.
    const stabY = c.boomEnd * 100 - 6;
    add(g.body, closedRound([
      [-hw * (c.fenestron ? 1.5 : 1.9), stabY], [hw * (c.fenestron ? 1.5 : 1.9), stabY],
      [hw * (c.fenestron ? 1.35 : 1.7), stabY + 3.4], [-hw * (c.fenestron ? 1.35 : 1.7), stabY + 3.4],
    ], 0.6));
    // Vertical fin, seen edge-on as a narrow sliver.
    add(g.parts, closedRound([
      [-hw * 0.24, stabY - 5], [hw * 0.24, stabY - 5], [hw * 0.2, c.boomEnd * 100 + 3],
      [0, c.boomEnd * 100 + 5], [-hw * 0.2, c.boomEnd * 100 + 3],
    ], 0.5));
    // Skids.
    if (c.skids) {
      const sw = compact ? 2.2 : 1.5;
      for (const s of [-1, 1]) {
        const x = s * hw * 0.86;
        add(g.parts, closedRound([
          [x - sw / 2, 16], [x + sw / 2, 16], [x + sw / 2, 44], [x - sw / 2, 44],
        ], sw * 0.4));
        add(g.parts, closedRound([
          [s * hw * 0.3, 25], [x, 25], [x, 25 + sw], [s * hw * 0.3, 25 + sw],
        ], 0.3));
        add(g.parts, closedRound([
          [s * hw * 0.3, 38], [x, 38], [x, 38 + sw], [s * hw * 0.3, 38 + sw],
        ], 0.3));
      }
    }
    // Engine cowling bulges.
    if (c.engineCowls) {
      for (const s of [-1, 1]) {
        add(g.parts, closedSmooth([
          [s * hw * 0.25, 42], [s * hw * 0.85, 41], [s * hw * 0.95, 47], [s * hw * 0.6, 51], [s * hw * 0.25, 50],
        ]));
      }
    }
    // Fenestron or exposed tail rotor.
    if (c.fenestron) {
      add(g.parts, circle(0, c.boomEnd * 100 - 1.5, hw * 0.62));
      if (!compact) add(g.lines, circle(0, c.boomEnd * 100 - 1.5, hw * 0.4));
    } else {
      const tx = hw * 1.05;
      const ty = c.boomEnd * 100 - 3.5;
      add(g.body, closedRound([
        [0, ty - 3.4], [tx, ty - 2.4], [tx, ty + 2.0], [0, ty + 3.4],
      ], 0.5));
      addProp(g, tx, ty, Math.max(hw * 1.35, compact ? 6 : 4), 2, 35, compact);
    }
    // Main rotor.
    const rr = W * c.rotorR;
    const rc = [0, c.rotorY * 100];
    add(g.parts, closedSmooth([
      [-rr * 0.055, rc[1]], [0, rc[1] - rr * 0.06], [rr * 0.055, rc[1]], [0, rc[1] + rr * 0.065],
    ]));
    const rw = compact ? Math.max(rr * 0.07, 2.4) : rr * 0.034;
    for (let i = 0; i < c.blades; i++) {
      const a = (c.phase + i * 360 / c.blades) * RAD;
      add(g.parts, closedRound(bladePts(rc[0], rc[1], rr * 0.95, a, rw, rr * 0.035, 0.04), rw * 0.35));
    }
    add(g.parts, circle(rc[0], rc[1], compact ? 2.7 : 2.1));
    if (!compact) {
      add(g.lines, circle(rc[0], rc[1], rr));
      add(g.glass, closedSmooth([[0, 19], [hw * 0.62, 22], [hw * 0.64, 30], [0, 34], [-hw * 0.64, 30], [-hw * 0.62, 22]]));
      add(g.lines, circle(rc[0], rc[1], 0.9));
    }
    return g;
  }

  function buildGyro(cfg, compact) {
    const g = newCtx(compact);
    const W = 50 * cfg.span / cfg.L;
    const hw = cfg.fw * 0.5 / cfg.L * 100 * (compact ? 1.08 : 1);
    add(g.body, closedSmooth([
      [0, 16], [hw * 0.6, 18], [hw, 25], [hw * 0.95, 35], [hw * 0.6, 44], [0, 50],
      [-hw * 0.6, 44], [-hw * 0.95, 35], [-hw, 25], [-hw * 0.6, 18],
    ]));
    add(g.body, closedRound([[0, 44], [hw * 0.24, 45], [hw * 0.2, 78], [0, 84], [-hw * 0.2, 78], [-hw * 0.24, 45]], 0.6));
    // Tailplane and twin fins.
    add(g.body, closedRound([[-W * 0.28, 74], [W * 0.28, 74], [W * 0.24, 79], [-W * 0.24, 79]], 0.8));
    for (const s of [-1, 1]) {
      add(g.parts, closedRound([[s * W * 0.24, 72], [s * W * 0.31, 72], [s * W * 0.34, 92], [s * W * 0.27, 94], [s * W * 0.22, 82]], 0.5));
    }
    // Pusher propeller.
    addProp(g, 0, 67, (cfg.propDia || 0.17) * 100 / 2, 3, 24, compact);
    add(g.parts, closedRound([[-hw * 0.34, 55], [hw * 0.34, 55], [hw * 0.3, 71], [-hw * 0.3, 71]], 0.5));
    // Free rotor.
    const rr = W * 0.96;
    const ry = 29;
    add(g.parts, closedSmooth([[-rr * 0.07, ry], [0, ry - rr * 0.075], [rr * 0.07, ry], [0, ry + rr * 0.08]]));
    const rw = compact ? Math.max(rr * 0.08, 2.4) : rr * 0.044;
    for (const a of [-78, 102]) {
      add(g.parts, closedRound(bladePts(0, ry, rr * 0.94, a * RAD, rw * 2.2, rr * 0.02, 0.06), rw * 0.55));
    }
    add(g.parts, circle(0, ry, compact ? 2.6 : 2.0));
    if (!compact) {
      add(g.lines, circle(0, ry, rr));
      add(g.glass, closedSmooth([[-hw * 0.5, 29], [0, 27], [hw * 0.5, 29], [hw * 0.44, 38], [0, 41], [-hw * 0.44, 38]]));
    }
    return g;
  }

  /* ---------------------------------------------------------------- drones */

  function buildQuad(cfg, compact) {
    const g = newCtx(compact);
    const arm = 32;
    const bx = 25, by = 25;
    const bw = compact ? 3.0 : 2.1;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const pts = [[0, 0], [sx * bx - sx * 3, sy * by - sy * 3], [sx * bx - sx * 3, sy * by + sy * 3], [0, 0]];
      // arm as a rounded quad from center to motor
      const dx = sx * bx, dy = sy * by;
      const l = Math.hypot(dx, dy);
      const nx = -dy / l * bw / 2;
      const ny = dx / l * bw / 2;
      add(g.parts, closedRound([
        [sx * 2 + nx, sy * 2 + ny], [dx + nx, dy + ny], [dx - nx, dy - ny], [sx * 2 - nx, sy * 2 - ny],
      ], bw * 0.35));
      // prop blades
      const r = 16.5;
      const w = compact ? 4.2 : 3.0;
      for (const a of (sx > 0 ? [30, 120] : [150, 60])) {
        add(g.parts, closedRound(bladePts(dx, dy, r, a * RAD, w, 0, 0.08), w * 0.35));
      }
      add(g.parts, circle(dx, dy, compact ? 3.8 : 3.2));
    }
    // Center body and battery hatch.
    add(g.body, closedRound([[-11, -13], [11, -13], [13, -8], [13, 10], [8, 14], [-8, 14], [-13, 10], [-13, -8]], 3.2));
    if (!compact) {
      add(g.glass, closedRound([[-7.5, -9], [7.5, -9], [8.5, -4], [-8.5, -4]], 1.0));
      add(g.lines, openLine([[-6, 3], [6, 3]], false));
      add(g.lines, openLine([[-6, 7], [6, 7]], false));
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        add(g.lines, circle(sx * bx, sy * by, 10.5));
      }
    }
    return g;
  }

  function buildDroneFixed(cfg, compact) {
    const g = newCtx(compact);
    const W = 50 * cfg.span / cfg.L;
    const hw = cfg.fw * 0.5 / cfg.L * 100 * (compact ? 1.08 : 1);
    // Slender fuselage with a bulbous sensor nose.
    add(g.body, closedSmooth([
      [0, 10], [hw * 0.35, 11], [hw * 1.05, 19], [hw * 1.18, 30], [hw, 40], [hw * 0.72, 53],
      [hw * 0.5, 68], [hw * 0.3, 86], [hw * 0.22, 95], [0, 97], [-hw * 0.22, 95], [-hw * 0.3, 86],
      [-hw * 0.5, 68], [-hw * 0.72, 53], [-hw, 40], [-hw * 1.18, 30], [-hw * 1.05, 19], [-hw * 0.35, 11],
    ]));
    // Long straight wing.
    const wg = { y: 0.38, chord: 0.085, tipChord: 0.036, sweep: 3, rootInset: 0.35, tip: TIP.round, minTip: 4.6 };
    for (const wp of wingPolys(W, hw, wg, compact)) add(g.body, closedRound(wp.pts, wp.r));
    // V-tail.
    const vy = 84;
    const vspan = W * 0.21;
    for (const s of [-1, 1]) {
      add(g.body, closedRound([
        [s * hw * 0.25, vy], [s * vspan, vy + 9], [s * vspan, vy + 13.5], [s * hw * 0.25, vy + 6],
      ], 0.7));
    }
    // Dorsal intake and sensor ball.
    add(g.parts, closedSmooth([
      [0, 16], [hw * 0.55, 20], [hw * 0.58, 29], [0, 32], [-hw * 0.58, 29], [-hw * 0.55, 20],
    ]));
    add(g.parts, circle(0, 24, hw * 0.46));
    // Pusher propeller.
    addProp(g, 0, 98.5, (cfg.propDia || 0.115) * 100 / 2, 3, 30, compact);
    if (!compact) {
      addWingLines(g, W, hw, wg, false);
      add(g.glass, circle(0, 24, hw * 0.28));
      add(g.lines, openLine([[-hw * 0.5, 56], [0, 53], [hw * 0.5, 56]], false));
    }
    return g;
  }

  /* ---------------------------------------------------------------- seaplane */

  function buildSeaplane(cfg, compact) {
    const g = buildAirliner(merge(baseJet({
      L: cfg.L, span: cfg.span, fw: cfg.fw,
      profile: "light", power: "piston", noseProp: true, propDia: 0.215, blades: 2,
      wing: { y: 0.33, chord: 0.17, tipChord: 0.06, sweep: 1.5, tip: TIP.round, rootInset: 0.55, minTip: 4.6 },
      tail: { t: false, y: 0.925, span: 0.35, chord: 0.07, tipChord: 0.028, sweep: 14, rootInset: 0.55, minTip: 3.0 },
      cockpitY: 10.5, winStart: 16, winEnd: 48,
    }), { struts: false, windows: false }), compact);
    const W = 50 * cfg.span / cfg.L;
    const hw = cfg.fw * 0.5 / cfg.L * 100;
    const fw = compact ? 6.4 : 5.2;
    for (const s of [-1, 1]) {
      const x = s * (hw + fw * 0.5 + 1.6);
      const pts = [
        [x, 22], [x + fw * 0.46, 15], [x + fw * 0.5, 26], [x + fw * 0.44, 58],
        [x + fw * 0.3, 90], [x, 96], [x - fw * 0.3, 90], [x - fw * 0.44, 58],
        [x - fw * 0.5, 26], [x - fw * 0.46, 15],
      ];
      add(g.parts, closedSmooth(pts));
      if (!compact) {
        add(g.lines, openLine([[x, 24], [x, 84]], false));
        add(g.glass, closedSmooth([[x, 18], [x + fw * 0.25, 24], [x, 29], [x - fw * 0.25, 24]]));
      }
      // N strut pair.
      add(g.parts, closedRound([[s * hw * 0.45, 31], [x - s * 1.0, 34], [x - s * 1.0, 36.4], [s * hw * 0.45, 34]], 0.4));
      add(g.parts, closedRound([[s * hw * 0.45, 42], [x - s * 1.0, 50], [x - s * 1.0, 52.6], [s * hw * 0.45, 45]], 0.4));
    }
    return g;
  }

  /* ---------------------------------------------------------------- glider */

  function buildGlider(cfg, compact) {
    return buildAirliner({
      profile: "glider", power: "none", L: cfg.L, span: cfg.span, fw: cfg.fw,
      wing: { y: 0.27, chord: 0.095, tipChord: 0.03, sweep: 1.5, tip: TIP.wl, rootInset: 0.55, minTip: 4.8 },
      tail: { t: true, y: 0.94, span: 0.36, chord: 0.052, tipChord: 0.02, sweep: 14, rootInset: 0.5, round: 0.9, minTip: 3.0 },
      cockpitY: 12, cockpitScale: 0.92, winStart: 24, winEnd: 62, windowInset: 0.55,
    }, compact);
  }

  /* ---------------------------------------------------------------- ultralight */

  function buildUltralight(cfg, compact) {
    const g = newCtx(compact);
    const W = 50 * cfg.span / cfg.L;
    // Delta wing with tube frame edges.
    add(g.body, closedRound([
      [0, 30], [W * 0.34, 26], [W * 0.86, 46], [W, 54], [W * 0.72, 56], [0, 60], [-W * 0.72, 56], [-W, 54], [-W * 0.86, 46], [-W * 0.34, 26],
    ], 1.3));
    // Keel and pod.
    add(g.body, closedSmooth([[-4.4, 27], [4.4, 27], [6.2, 38], [4.4, 56], [1.8, 62], [-1.8, 62], [-4.4, 56], [-6.2, 38]]));
    // Rear boom and tail surfaces.
    add(g.body, closedRound([[-1.7, 60], [1.7, 60], [1.3, 95], [-1.3, 95]], 0.5));
    add(g.body, closedRound([[-W * 0.24, 88], [W * 0.24, 88], [W * 0.2, 93], [-W * 0.2, 93]], 0.8));
    for (const s of [-1, 1]) {
      add(g.body, closedRound([
        [s * 1.0, 82], [s * W * 0.17, 86], [s * W * 0.2, 97], [s * W * 0.12, 95], [s * 1.0, 93],
      ], 0.6));
    }
    // Pilot and engine pod.
    add(g.parts, closedRound([[-5.6, 48], [5.6, 48], [5.0, 61], [-5.0, 61]], 1.6));
    addProp(g, 0, 68, compact ? 10.5 : 12, 3, 20, compact);
    if (!compact) {
      add(g.lines, openLine([[-W * 0.5, 36], [W * 0.5, 36]], false));
      add(g.lines, openLine([[-W * 0.28, 31], [0, 59]], false));
      add(g.lines, openLine([[W * 0.28, 31], [0, 59]], false));
      add(g.glass, closedSmooth([[-3.4, 36], [0, 33], [3.4, 36], [3.0, 46], [-3.0, 46]]));
    }
    return g;
  }

  /* ---------------------------------------------------------------- balloons etc */

  function buildBalloon(cfg, compact) {
    const g = newCtx(compact);
    const R = 43;
    const cy = 47;
    add(g.body, closedSmooth([
      [0, 4], [R * 0.52, 12], [R * 0.94, 30], [R, 46], [R * 0.82, 66], [R * 0.42, 80],
      [R * 0.26, 86], [R * 0.26, 96], [R * 0.13, 100], [-R * 0.13, 100], [-R * 0.26, 96], [-R * 0.26, 86],
      [-R * 0.42, 80], [-R * 0.82, 66], [-R, 46], [-R * 0.94, 30], [-R * 0.52, 12],
    ]));
    if (!compact) {
      add(g.lines, openLine([[0, 5], [0, 86]], false));
      add(g.lines, openLine([[-R * 0.4, 12], [-R * 0.55, 33], [-R * 0.45, 68], [-R * 0.26, 86]], true));
      add(g.lines, openLine([[R * 0.4, 12], [R * 0.55, 33], [R * 0.45, 68], [R * 0.26, 86]], true));
      add(g.glass, closedRound([[-R * 0.18, 90], [R * 0.18, 90], [R * 0.18, 97], [-R * 0.18, 97]], 0.8));
    } else {
      add(g.parts, closedRound([[-R * 0.3, 98], [R * 0.3, 98], [R * 0.28, 105], [-R * 0.28, 105]], 1.0));
    }
    return g;
  }

  function buildChute(cfg, compact) {
    const g = newCtx(compact);
    const R = 46;
    const cy = 44;
    // Scalloped canopy.
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI + (Math.PI * i / 14);
      const rr = i % 2 === 0 ? R : R * 0.93;
      pts.push([Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.92]);
    }
    add(g.body, closedSmooth(pts.concat([[0, cy - 2]]).concat(pts.slice().reverse().map(([x, y]) => [-x, y]))));
    // Suspension lines and jumper. At compact size a single riser keeps the
    // silhouette readable instead of dissolving into five separate dots.
    if (compact) {
      add(g.parts, closedRound([[-1.5, 56], [1.5, 56], [1.5, 84], [-1.5, 84]], 0.7));
      add(g.parts, circle(0, 89, 5.4));
    } else {
      const spokes = [[-R * 0.86, 57], [-R * 0.5, 65], [0, 58], [R * 0.5, 65], [R * 0.86, 57]];
      for (const [sx, sy] of spokes) {
        const dx = -sx;
        const dy = 88 - sy;
        const l = Math.hypot(dx, dy) || 1;
        const w = 0.72;
        const nx = -dy / l * w;
        const ny = dx / l * w;
        add(g.parts, closedRound([
          [sx + nx, sy + ny], [-nx, 88 + ny], [-nx, 88 - ny], [sx - nx, sy - ny],
        ], 0.4));
      }
      add(g.parts, circle(0, 90, 4.8));
      for (let i = 1; i < 6; i++) {
        const x = -R + i * R * 2 / 6;
        add(g.lines, openLine([[x, 24 + Math.abs(x) * 0.05], [x * 0.22, 83]], false));
      }
      add(g.lines, openLine([[-R * 0.99, cy + 1], [0, cy - 8], [R * 0.99, cy + 1]], true));
    }
    return g;
  }

  function buildSpace(cfg, compact) {
    const g = newCtx(compact);
    // Shuttle stack: external tank, two solid boosters, orbiter.
    add(g.body, closedSmooth([
      [0, 4], [5.2, 8], [7.4, 18], [7.8, 60], [7.2, 86], [4.8, 94], [0, 96],
      [-4.8, 94], [-7.2, 86], [-7.8, 60], [-7.4, 18], [-5.2, 8],
    ]));
    for (const s of [-1, 1]) {
      add(g.parts, closedRound([[s * 12 - 2.6, 24], [s * 12 + 2.6, 24], [s * 12 + 2.6, 94], [s * 12, 97], [s * 12 - 2.6, 94]], 1.8));
    }
    // Orbiter mounted on the tank.
    add(g.parts, closedSmooth([
      [0, 56], [8.6, 66], [16.6, 82], [18.2, 90], [17, 94], [8.4, 96], [0, 95], [-8.4, 96], [-17, 94], [-18.2, 90], [-16.6, 82], [-8.6, 66],
    ]));
    add(g.parts, closedRound([[-4, 55], [4, 55], [5, 70], [-5, 70]], 1.8));
    if (!compact) {
      add(g.glass, closedSmooth([[-3.2, 57], [0, 55.5], [3.2, 57], [3.8, 62], [0, 64], [-3.8, 62]]));
      add(g.lines, openLine([[-13, 86], [0, 89], [13, 86]], false));
      add(g.lines, openLine([[-6, 80], [6, 80]], false));
    }
    return g;
  }

  function buildGround(cfg, compact) {
    const g = newCtx(compact);
    // Airport apron vehicle, a tug/van seen from above.
    add(g.body, closedRound([[-12, 18], [12, 18], [14, 30], [14, 74], [10, 82], [-10, 82], [-14, 74], [-14, 30]], 3.4));
    add(g.parts, closedRound([[-10.6, 34], [10.6, 34], [10.6, 54], [-10.6, 54]], 1.0));
    for (const s of [-1, 1]) {
      add(g.parts, closedRound([[s * 11.4, 22], [s * 15.4, 22], [s * 15.4, 34], [s * 11.4, 34]], 1.6));
      add(g.parts, closedRound([[s * 11.4, 66], [s * 15.4, 66], [s * 15.4, 78], [s * 11.4, 78]], 1.6));
    }
    if (!compact) {
      add(g.glass, closedRound([[-9.4, 45], [9.4, 45], [9.0, 53], [-9.0, 53]], 0.8));
      add(g.lines, openLine([[-12.2, 33], [12.2, 33]], false));
      add(g.lines, openLine([[-12.2, 65], [12.2, 65]], false));
    }
    return g;
  }

  /* ---------------------------------------------------------------- variants */

  function jet(L, span, fw, tip, extra) {
    return baseJet(merge({
      L, span, fw,
      wing: { tip: tipCopy(tip) },
    }, extra || {}));
  }

  function rearJet(L, span, fw, tip, extra) {
    return jet(L, span, fw, tip, merge({
      profile: "ttail", rear: true, rearY: 0.765, podLen: 0.15, podW: 0.058, winEnd: 62,
      wing: { y: 0.45, sweep: 25, tip: tipCopy(tip) },
      tail: { t: true, y: 0.935, span: 0.34, chord: 0.062, tipChord: 0.025, sweep: 30 },
    }, extra || {}));
  }

  function bizJet(L, span, extra) {
    return merge({
      profile: "biz", rear: true, rearY: 0.735, podLen: 0.15, podW: 0.058, winEnd: 58,
      cockpitY: 6.4, winStart: 14,
      wing: { y: 0.46, chord: 0.175, tipChord: 0.052, sweep: 16, tip: TIP.wl, minTip: 4.6 },
      tail: { t: true, y: 0.925, span: 0.36, chord: 0.068, tipChord: 0.028, sweep: 30 },
    }, extra || {});
  }

  function propHigh(L, span, fw, xs, propDia, blades, extra) {
    return jet(L, span, fw, TIP.round, merge({
      profile: "high", power: "turboprop", xs, propDia, blades, podLen: 0.105, podW: 0.05,
      wing: { y: 0.345, chord: 0.155, tipChord: 0.052, sweep: 2.5, tip: TIP.round, minTip: 4.7 },
      tail: { t: true, y: 0.935, span: 0.36, chord: 0.07, tipChord: 0.028, sweep: 26 },
      cockpitY: 7.2, winStart: 13, winEnd: 64,
    }, extra || {}));
  }

  function propLow(L, span, fw, xs, propDia, blades, extra) {
    return jet(L, span, fw, TIP.round, merge({
      profile: "ttail", power: "turboprop", xs, propDia, blades, podLen: 0.105, podW: 0.05,
      wing: { y: 0.42, chord: 0.16, tipChord: 0.054, sweep: 3, tip: TIP.round, minTip: 4.7 },
      tail: { t: true, y: 0.93, span: 0.36, chord: 0.07, tipChord: 0.028, sweep: 24 },
      cockpitY: 6.6, winStart: 13, winEnd: 60,
    }, extra || {}));
  }

  function lightSingle(L, span, fw, opts) {
    const o = opts || {};
    return baseJet(merge({
      L, span, fw,
      profile: "light", power: o.power || "piston", noseProp: true, propDia: o.propDia || 0.22, blades: o.blades || 2,
      winEnd: 46, winStart: 18, cockpitY: o.cockpitY == null ? 9 : o.cockpitY, cockpitScale: 0.84, windowInset: 0.5,
      wing: { y: o.wingY == null ? 0.32 : o.wingY, chord: 0.17, tipChord: 0.064, sweep: 1.5, tip: tipCopy(o.tip || TIP.round), rootInset: 0.55, minTip: 4.7 },
      tail: { t: !!o.tTail, y: o.tTail ? 0.94 : 0.925, span: 0.35, chord: 0.075, tipChord: 0.03, sweep: 15, rootInset: 0.55, minTip: 3.0 },
      xs: o.xs || [0.3], podLen: 0.105, podW: 0.05, podCockpit: true,
    }, o.extra || {}));
  }

  function lightTwin(L, span, fw, xs, propDia, blades, extra) {
    return jet(L, span, fw, TIP.round, merge({
      profile: "light", power: "turboprop", xs, propDia, blades, podLen: 0.105, podW: 0.052,
      wing: { y: 0.34, chord: 0.17, tipChord: 0.064, sweep: 2, tip: TIP.round, minTip: 4.7 },
      tail: { t: false, y: 0.925, span: 0.35, chord: 0.075, tipChord: 0.03, sweep: 16 },
      cockpitY: 8, cockpitScale: 0.84, winStart: 16, winEnd: 48, windowInset: 0.5,
    }, extra || {}));
  }

  /* Flight plans for the local type table. Dimensions are metres. */

  const A = (extra) => merge({ xs: [0.32], podLen: 0.112, podW: 0.043, wing: { y: 0.44, chord: 0.16, tipChord: 0.053, sweep: 25 }, tail: { t: true, y: 0.925, span: 0.36, chord: 0.068, tipChord: 0.026, sweep: 28 } }, extra || {});
  const WIDE = (extra) => merge({ xs: [0.33], podLen: 0.108, podW: 0.044, wing: { y: 0.43, chord: 0.155, tipChord: 0.047, sweep: 31 }, tail: { t: true, y: 0.925, span: 0.34, chord: 0.074, tipChord: 0.026, sweep: 30 } }, extra || {});

  const TYPE_PLAN = {
    // Airbus
    A19N: jet(33.84, 35.8, 3.95, TIP.shark, A()),
    A20N: jet(37.57, 35.8, 3.95, TIP.shark, A()),
    A21N: jet(44.51, 35.8, 3.95, TIP.shark, A()),
    A319: jet(33.84, 34.1, 3.95, TIP.fence, A()),
    A320: jet(37.57, 34.1, 3.95, TIP.fence, A()),
    A321: jet(44.51, 34.1, 3.95, TIP.fence, A()),
    A306: jet(53.3, 44.84, 5.64, TIP.fence, WIDE({ wing: { sweep: 28, chord: 0.155 }, podW: 0.05 })),
    A310: jet(46.66, 43.9, 5.64, TIP.fence, WIDE({ wing: { sweep: 28, chord: 0.158 }, podW: 0.05 })),
    A332: jet(58.82, 60.3, 5.64, TIP.wl, WIDE({ wing: { sweep: 30.5 } })),
    A333: jet(63.69, 60.3, 5.64, TIP.wl, WIDE({ wing: { sweep: 30.5 } })),
    A338: jet(58.82, 64.0, 5.64, TIP.shark, WIDE({ wing: { sweep: 31 }, podW: 0.053, podLen: 0.105 })),
    A339: jet(63.69, 64.0, 5.64, TIP.shark, WIDE({ wing: { sweep: 31 }, podW: 0.053, podLen: 0.105 })),
    A343: jet(63.69, 60.3, 5.64, TIP.wl, WIDE({ xs: [0.3, 0.51], wing: { sweep: 30.5 } })),
    A345: jet(67.93, 63.45, 5.64, TIP.wl, WIDE({ xs: [0.3, 0.51], wing: { sweep: 31 } })),
    A346: jet(75.36, 63.45, 5.64, TIP.wl, WIDE({ xs: [0.3, 0.51], wing: { sweep: 31 } })),
    A359: jet(66.8, 64.75, 5.64, TIP.a350, WIDE({ wing: { sweep: 31.9, chord: 0.16, tipChord: 0.043 }, podW: 0.049 })),
    A35K: jet(73.79, 64.75, 5.64, TIP.a350, WIDE({ wing: { sweep: 31.9, chord: 0.16, tipChord: 0.043 }, podW: 0.05 })),
    A388: jet(72.72, 79.75, 7.14, TIP.round, {
      profile: "jet", xs: [0.25, 0.46], podLen: 0.095, podW: 0.049,
      wing: { y: 0.42, chord: 0.152, tipChord: 0.05, sweep: 33.5, tip: TIP.round, minTip: 4.7 },
      tail: { t: true, y: 0.93, span: 0.3, chord: 0.072, tipChord: 0.026, sweep: 32 },
      cockpitY: 5.2, winEnd: 66, windowInset: 0.6,
    }),
    BCS1: jet(35.0, 35.1, 3.5, TIP.wl, A({ tail: { t: false, y: 0.91, span: 0.34 }, xs: [0.34], podW: 0.053, winEnd: 62 })),
    BCS3: jet(38.7, 35.1, 3.5, TIP.wl, A({ tail: { t: false, y: 0.91, span: 0.34 }, xs: [0.34], podW: 0.053, winEnd: 62 })),
    // Boeing
    B733: jet(33.4, 28.9, 3.76, TIP.small, A({ wing: { y: 0.45, chord: 0.16, tipChord: 0.055 } })),
    B734: jet(36.4, 28.9, 3.76, TIP.small, A({ wing: { y: 0.45, chord: 0.16, tipChord: 0.055 } })),
    B735: jet(31.0, 28.9, 3.76, TIP.small, A({ wing: { y: 0.45, chord: 0.16, tipChord: 0.055 } })),
    B736: jet(31.2, 34.3, 3.76, TIP.wl, A({ wing: { y: 0.45, chord: 0.16, tipChord: 0.052 } })),
    B737: jet(33.6, 34.3, 3.76, TIP.wl, A({ wing: { y: 0.45, chord: 0.16, tipChord: 0.052 } })),
    B738: jet(39.5, 34.3, 3.76, TIP.wl, A({ wing: { y: 0.45, chord: 0.16, tipChord: 0.052 } })),
    B739: jet(42.1, 34.3, 3.76, TIP.wl, A({ wing: { y: 0.45, chord: 0.16, tipChord: 0.052 } })),
    B37M: jet(35.56, 35.92, 3.76, TIP.split, A({ wing: { y: 0.45, chord: 0.16, tipChord: 0.05 }, xs: [0.3], podW: 0.052, podLen: 0.11 })),
    B38M: jet(39.52, 35.92, 3.76, TIP.split, A({ wing: { y: 0.45, chord: 0.16, tipChord: 0.05 }, xs: [0.3], podW: 0.052, podLen: 0.11 })),
    B39M: jet(42.16, 35.92, 3.76, TIP.split, A({ wing: { y: 0.45, chord: 0.16, tipChord: 0.05 }, xs: [0.3], podW: 0.052, podLen: 0.11 })),
    B3XM: jet(43.8, 35.92, 3.76, TIP.split, A({ wing: { y: 0.45, chord: 0.16, tipChord: 0.05 }, xs: [0.3], podW: 0.052, podLen: 0.11 })),
    B742: jet(70.66, 59.64, 6.5, TIP.small, { profile: "jet", hump: 0.13, humpCenter: 14, humpWidth: 8, xs: [0.3, 0.52], podLen: 0.106, podW: 0.043, wing: { y: 0.43, chord: 0.15, tipChord: 0.048, sweep: 33, tip: TIP.small }, tail: { t: true, y: 0.93, span: 0.31, chord: 0.07, tipChord: 0.027, sweep: 32 }, windowInset: 0.76 }),
    B744: jet(70.66, 64.44, 6.5, TIP.wl, { profile: "jet", hump: 0.13, humpCenter: 14, humpWidth: 8, xs: [0.3, 0.52], podLen: 0.106, podW: 0.043, wing: { y: 0.43, chord: 0.15, tipChord: 0.048, sweep: 33, tip: TIP.wlLong }, tail: { t: true, y: 0.93, span: 0.31, chord: 0.07, tipChord: 0.027, sweep: 32 }, windowInset: 0.76 }),
    B748: jet(76.25, 68.4, 6.5, TIP.rake, { profile: "jet", hump: 0.14, humpCenter: 14, humpWidth: 8.5, xs: [0.3, 0.52], podLen: 0.106, podW: 0.043, wing: { y: 0.43, chord: 0.15, tipChord: 0.044, sweep: 33, tip: TIP.rake }, tail: { t: true, y: 0.93, span: 0.31, chord: 0.07, tipChord: 0.027, sweep: 32 }, windowInset: 0.76 }),
    B752: jet(47.32, 38.05, 3.76, TIP.wl, A({ wing: { y: 0.44, chord: 0.15, tipChord: 0.052, sweep: 25 }, podLen: 0.1, podW: 0.05 })),
    B753: jet(54.43, 38.05, 3.76, TIP.wl, A({ wing: { y: 0.44, chord: 0.15, tipChord: 0.052, sweep: 25 }, podLen: 0.1, podW: 0.05 })),
    B762: jet(48.51, 47.57, 5.03, TIP.round, WIDE({ wing: { sweep: 31.5, chord: 0.16 }, podW: 0.05 })),
    B763: jet(54.94, 47.57, 5.03, TIP.round, WIDE({ wing: { sweep: 31.5, chord: 0.16 }, podW: 0.05 })),
    B772: jet(63.73, 60.93, 6.2, TIP.round, WIDE({ wing: { sweep: 31.6, chord: 0.16, tipChord: 0.044 }, podW: 0.054, podLen: 0.105, tail: { span: 0.33, chord: 0.074 } })),
    B77L: jet(63.73, 64.8, 6.2, TIP.rakeLong, WIDE({ wing: { sweep: 31.6, chord: 0.16, tipChord: 0.041 }, podW: 0.054, podLen: 0.105, tail: { span: 0.33, chord: 0.074 } })),
    B773: jet(73.86, 60.93, 6.2, TIP.round, WIDE({ wing: { sweep: 31.6, chord: 0.16, tipChord: 0.044 }, podW: 0.054, podLen: 0.105, tail: { span: 0.33, chord: 0.074 } })),
    B77W: jet(73.86, 64.8, 6.2, TIP.rakeLong, WIDE({ wing: { sweep: 31.6, chord: 0.16, tipChord: 0.041 }, podW: 0.054, podLen: 0.105, tail: { span: 0.33, chord: 0.074 } })),
    B788: jet(56.72, 60.12, 5.77, TIP.rakeLong, WIDE({ wing: { sweep: 32.2, chord: 0.165, tipChord: 0.038 }, podW: 0.052, podLen: 0.105 })),
    B789: jet(62.81, 60.12, 5.77, TIP.rakeLong, WIDE({ wing: { sweep: 32.2, chord: 0.165, tipChord: 0.038 }, podW: 0.052, podLen: 0.105 })),
    B78X: jet(68.28, 60.12, 5.77, TIP.rakeLong, WIDE({ wing: { sweep: 32.2, chord: 0.165, tipChord: 0.038 }, podW: 0.052, podLen: 0.105 })),
    // Bombardier and Embraer
    CRJ2: rearJet(26.77, 21.21, 2.69, TIP.small, { rearY: 0.76 }),
    CRJ7: rearJet(32.3, 23.24, 2.69, TIP.wl, { rearY: 0.765 }),
    CRJ9: rearJet(36.4, 24.85, 2.69, TIP.wl, { rearY: 0.77 }),
    CRJX: rearJet(39.13, 26.18, 2.69, TIP.split, { rearY: 0.775 }),
    E145: rearJet(29.87, 20.04, 2.28, TIP.small, { profile: "ttail", rearY: 0.76, wing: { y: 0.46, chord: 0.165, tipChord: 0.056 }, tail: { span: 0.37, chord: 0.062, y: 0.935 } }),
    E170: jet(29.9, 26.0, 3.01, TIP.round, A({ wing: { y: 0.43, chord: 0.17, tipChord: 0.056, sweep: 23 }, tail: { t: false, y: 0.91, span: 0.35 }, xs: [0.33], podW: 0.053, winEnd: 65 })),
    E75L: jet(31.68, 26.0, 3.01, TIP.round, A({ wing: { y: 0.43, chord: 0.165, tipChord: 0.054, sweep: 23 }, tail: { t: false, y: 0.91, span: 0.35 }, xs: [0.33], podW: 0.052, winEnd: 65 })),
    E190: jet(36.24, 28.72, 3.01, TIP.round, A({ wing: { y: 0.43, chord: 0.16, tipChord: 0.052, sweep: 23 }, tail: { t: false, y: 0.91, span: 0.35 }, xs: [0.33], podW: 0.051, winEnd: 65 })),
    E195: jet(38.65, 28.72, 3.01, TIP.round, A({ wing: { y: 0.43, chord: 0.16, tipChord: 0.052, sweep: 23 }, tail: { t: false, y: 0.91, span: 0.35 }, xs: [0.33], podW: 0.051, winEnd: 65 })),
    E290: jet(36.2, 33.7, 3.01, TIP.rakeSmall, A({ wing: { y: 0.43, chord: 0.165, tipChord: 0.048, sweep: 24 }, tail: { t: false, y: 0.91, span: 0.34 }, xs: [0.32], podW: 0.054, podLen: 0.11, winEnd: 66 })),
    E295: jet(41.5, 33.7, 3.01, TIP.rakeSmall, A({ wing: { y: 0.43, chord: 0.165, tipChord: 0.048, sweep: 24 }, tail: { t: false, y: 0.91, span: 0.34 }, xs: [0.32], podW: 0.054, podLen: 0.11, winEnd: 66 })),
    // Turboprops
    AT72: propHigh(27.17, 27.05, 2.87, [0.38], 0.15, 6, { winEnd: 62 }),
    AT76: propHigh(27.17, 27.05, 2.87, [0.38], 0.15, 6, { winEnd: 62 }),
    DH8D: propHigh(32.83, 28.42, 2.7, [0.405], 0.132, 6, { winEnd: 63 }),
    C172: lightSingle(8.28, 11.0, 1.1, { propDia: 0.23, blades: 2, wingY: 0.32, extra: { struts: true, strutX: 0.56, strutY: 53 } }),
    C182: lightSingle(8.84, 11.0, 1.1, { propDia: 0.22, blades: 2, wingY: 0.32, extra: { struts: true, strutX: 0.56, strutY: 52 } }),
    C208: lightSingle(12.7, 15.87, 1.63, { power: "turboprop", propDia: 0.205, blades: 3, wingY: 0.34, cockpitY: 8.2, extra: { profile: "high", struts: true, strutX: 0.52, strutY: 55, winEnd: 60 } }),
    PC12: lightSingle(14.4, 16.28, 1.52, { power: "turboprop", propDia: 0.185, blades: 5, wingY: 0.42, cockpitY: 7.8, tTail: true, tip: TIP.wl, extra: { profile: "jet", winEnd: 60, xs: [0.3] } }),
    TBM9: lightSingle(10.73, 12.83, 1.4, { power: "turboprop", propDia: 0.214, blades: 5, wingY: 0.43, cockpitY: 9, tip: TIP.wl, extra: { profile: "biz", winEnd: 54 } }),
    BE20: lightTwin(13.44, 16.61, 1.5, [0.31], 0.19, 4, { rear: false, tail: { t: true, y: 0.93, span: 0.36 }, xs: [0.33], propDia: 0.18, winEnd: 55 }),
    B350: lightTwin(14.22, 17.65, 1.5, [0.32], 0.185, 4, { tip: TIP.wl, wing: { tip: TIP.wl }, tail: { t: true, y: 0.93, span: 0.36 }, winEnd: 56 }),
    // Business jets
    C25A: jet(14.5, 15.19, 1.5, TIP.small, bizJet(14.5, 15.19, { wing: { chord: 0.19, tipChord: 0.058, sweep: 12, tip: TIP.small }, tail: { y: 0.915, span: 0.36 }, xs: [0.3] })),
    C56X: jet(16.0, 17.17, 1.6, TIP.small, bizJet(16.0, 17.17, { wing: { chord: 0.19, tipChord: 0.06, sweep: 13, tip: TIP.small }, tail: { y: 0.915, span: 0.36 } })),
    C68A: jet(19.0, 22.05, 1.8, TIP.wl, bizJet(19.0, 22.05, { wing: { chord: 0.185, tipChord: 0.056, sweep: 17, tip: TIP.wl } })),
    GLF6: jet(30.4, 30.4, 2.6, TIP.wl, bizJet(30.4, 30.4, { wing: { y: 0.46, chord: 0.185, tipChord: 0.055, sweep: 28, tip: TIP.wlLong }, tail: { span: 0.36, chord: 0.07, sweep: 32 }, podW: 0.06, podLen: 0.145, winEnd: 62 })),
    GLEX: jet(30.4, 28.7, 2.6, TIP.wl, bizJet(30.4, 28.7, { wing: { y: 0.46, chord: 0.185, tipChord: 0.055, sweep: 27, tip: TIP.wlLong }, tail: { span: 0.36, chord: 0.07, sweep: 32 }, podW: 0.06, podLen: 0.145, winEnd: 62 })),
    E55P: jet(15.67, 15.9, 1.5, TIP.wl, bizJet(15.67, 15.9, { wing: { chord: 0.19, tipChord: 0.058, sweep: 18, tip: TIP.wl }, podW: 0.06, podLen: 0.15 })),
    CL30: jet(20.9, 19.2, 2.0, TIP.wl, bizJet(20.9, 19.2, { wing: { chord: 0.185, tipChord: 0.055, sweep: 25, tip: TIP.wl }, podW: 0.062, podLen: 0.15 })),
    FA7X: jet(19.4, 26.2, 2.3, TIP.wl, bizJet(19.4, 26.2, { wing: { y: 0.48, chord: 0.17, tipChord: 0.05, sweep: 26, tip: TIP.wlLong }, tail: { span: 0.34, y: 0.925 }, podW: 0.058, podLen: 0.145, tailEngine: true, tailEngineY: 0.875, winEnd: 58 })),
    // Military transports and tankers
    C130: propHigh(29.79, 40.41, 4.34, [0.25, 0.52], 0.138, 4, { tail: { t: false, y: 0.925, span: 0.34, chord: 0.072, tipChord: 0.03, sweep: 18 }, wing: { y: 0.34, chord: 0.155, tipChord: 0.056, sweep: 2, tip: TIP.round }, cockpitY: 7.6, winStart: 14, winEnd: 68, profile: "transport" }),
    C17: jet(53.04, 51.81, 5.5, TIP.wl, { profile: "transport", xs: [0.27, 0.49], podLen: 0.108, podW: 0.05, wing: { y: 0.38, chord: 0.155, tipChord: 0.052, sweep: 25, tip: TIP.wl }, tail: { t: true, y: 0.93, span: 0.34, chord: 0.075, tipChord: 0.028, sweep: 30 }, cockpitY: 6.6, winEnd: 66 }),
    C5: jet(75.31, 67.89, 5.8, TIP.small, { profile: "transport", xs: [0.26, 0.48], podLen: 0.095, podW: 0.044, wing: { y: 0.38, chord: 0.15, tipChord: 0.05, sweep: 25, tip: TIP.small }, tail: { t: true, y: 0.935, span: 0.32, chord: 0.072, tipChord: 0.028, sweep: 30 }, cockpitY: 5.6, winEnd: 68 }),
    K35R: jet(41.53, 39.88, 3.66, TIP.small, A({ profile: "jet", xs: [0.3, 0.5], podLen: 0.11, podW: 0.052, wing: { y: 0.42, chord: 0.155, tipChord: 0.05, sweep: 31, tip: TIP.small }, tail: { t: false, y: 0.93, span: 0.32, chord: 0.072, tipChord: 0.03, sweep: 32 }, cockpitY: 6, winEnd: 66 })),
    A400: propHigh(45.1, 42.4, 5.64, [0.26, 0.50], 0.118, 8, { profile: "transport", podLen: 0.112, podW: 0.05, wing: { y: 0.35, chord: 0.155, tipChord: 0.052, sweep: 3, tip: TIP.round }, cockpitY: 6.6, winEnd: 67 }),
    IL76: jet(46.59, 50.5, 4.8, TIP.small, { profile: "transport", xs: [0.26, 0.48], podLen: 0.105, podW: 0.05, wing: { y: 0.37, chord: 0.155, tipChord: 0.05, sweep: 25, tip: TIP.small }, tail: { t: true, y: 0.93, span: 0.33, chord: 0.075, tipChord: 0.028, sweep: 30 }, cockpitY: 6.4, winEnd: 65 }),
    AN12: propHigh(33.74, 38.0, 4.0, [0.25, 0.50], 0.122, 4, { profile: "transport", tail: { t: false, y: 0.925, span: 0.34, chord: 0.072, tipChord: 0.03, sweep: 18 }, wing: { y: 0.36, chord: 0.155, tipChord: 0.054, sweep: 2.5, tip: TIP.round }, cockpitY: 7.2, winEnd: 64 }),
    AN26: propHigh(23.8, 29.2, 4.0, [0.32], 0.148, 4, { profile: "transport", tail: { t: false, y: 0.92, span: 0.34, chord: 0.074, tipChord: 0.03, sweep: 18 }, wing: { y: 0.36, chord: 0.155, tipChord: 0.054, sweep: 2.5, tip: TIP.round }, cockpitY: 7.6, winEnd: 62 }),
    // Regional and rear-engine jets
    MD82: jet(45.1, 32.85, 3.27, TIP.round, { profile: "ttail", rear: true, rearY: 0.735, podLen: 0.145, podW: 0.058, wing: { y: 0.43, chord: 0.155, tipChord: 0.055, sweep: 24, tip: TIP.round }, tail: { t: true, y: 0.94, span: 0.34, chord: 0.064, tipChord: 0.025, sweep: 30 }, cockpitY: 5.6, winEnd: 62 }),
    MD11: jet(61.6, 51.7, 6.0, TIP.wl, { profile: "ttail", xs: [0.32], podLen: 0.1, podW: 0.052, tailEngine: true, tailEngineY: 0.885, wing: { y: 0.43, chord: 0.155, tipChord: 0.047, sweep: 35, tip: TIP.wl }, tail: { t: true, y: 0.935, span: 0.31, chord: 0.072, tipChord: 0.026, sweep: 32 }, cockpitY: 5.4, winEnd: 65 }),
    DC10: jet(55.5, 50.4, 6.02, TIP.round, { profile: "ttail", xs: [0.32], podLen: 0.1, podW: 0.052, tailEngine: true, tailEngineY: 0.885, wing: { y: 0.43, chord: 0.155, tipChord: 0.047, sweep: 35, tip: TIP.round }, tail: { t: true, y: 0.935, span: 0.31, chord: 0.072, tipChord: 0.026, sweep: 32 }, cockpitY: 5.6, winEnd: 64 }),
    L101: jet(54.2, 47.3, 6.0, TIP.round, { profile: "ttail", xs: [0.32], podLen: 0.1, podW: 0.052, tailEngine: true, tailEngineY: 0.885, wing: { y: 0.43, chord: 0.155, tipChord: 0.048, sweep: 35, tip: TIP.round }, tail: { t: true, y: 0.935, span: 0.31, chord: 0.072, tipChord: 0.026, sweep: 32 }, cockpitY: 5.4, winEnd: 64 }),
    B461: jet(26.16, 26.34, 3.2, TIP.small, { profile: "high", xs: [0.28, 0.50], podLen: 0.112, podW: 0.048, wing: { y: 0.36, chord: 0.16, tipChord: 0.056, sweep: 15, tip: TIP.small }, tail: { t: true, y: 0.94, span: 0.34, chord: 0.072, tipChord: 0.028, sweep: 28 }, cockpitY: 6.4, winEnd: 60 }),
    RJ85: jet(28.6, 26.34, 3.2, TIP.small, { profile: "high", xs: [0.28, 0.50], podLen: 0.105, podW: 0.045, wing: { y: 0.36, chord: 0.15, tipChord: 0.052, sweep: 15, tip: TIP.small }, tail: { t: true, y: 0.94, span: 0.34, chord: 0.066, tipChord: 0.026, sweep: 28 }, cockpitY: 6.4, winEnd: 60 }),
    F100: rearJet(35.53, 28.08, 3.24, TIP.small, { profile: "ttail", rearY: 0.755, winEnd: 62 }),
    F70: rearJet(30.91, 28.08, 3.24, TIP.small, { profile: "ttail", rearY: 0.755, winEnd: 62 }),
    F50: propHigh(25.6, 29.0, 2.7, [0.33], 0.142, 6, { tail: { t: false, y: 0.925, span: 0.35, chord: 0.068, tipChord: 0.028, sweep: 15 }, cockpitY: 7, winEnd: 62 }),
    SB20: propLow(27.28, 24.76, 2.4, [0.31], 0.145, 6, { tail: { t: false, y: 0.925, span: 0.35, chord: 0.066, tipChord: 0.027, sweep: 20 } }),
    D328: propHigh(21.11, 20.98, 2.2, [0.46], 0.158, 6, { profile: "ttail", winEnd: 60 }),
    SF34: propLow(19.73, 21.44, 2.2, [0.31], 0.165, 4, { tail: { t: false, y: 0.925, span: 0.35, chord: 0.07, tipChord: 0.028, sweep: 18 }, winEnd: 58 }),
    DHC6: propHigh(15.77, 19.81, 1.9, [0.37], 0.162, 3, { profile: "high", tail: { t: false, y: 0.92, span: 0.36, chord: 0.075, tipChord: 0.03, sweep: 15 }, cockpitY: 8.4, winEnd: 58 }),
    B190: propLow(17.63, 17.67, 1.8, [0.32], 0.15, 4, { profile: "ttail", winEnd: 58 }),
    JS41: propLow(19.25, 18.29, 1.9, [0.32], 0.152, 5, { profile: "ttail", tail: { t: true, y: 0.93, span: 0.35, chord: 0.068, tipChord: 0.028, sweep: 24 }, winEnd: 58 }),
    SU95: jet(29.94, 27.8, 3.2, TIP.round, A({ wing: { y: 0.43, chord: 0.16, tipChord: 0.052, sweep: 27 }, tail: { t: false, y: 0.91, span: 0.35 }, xs: [0.32], podW: 0.052, winEnd: 64 })),
    A148: jet(29.13, 28.91, 3.1, TIP.round, A({ wing: { y: 0.43, chord: 0.161, tipChord: 0.053, sweep: 23 }, tail: { t: false, y: 0.91, span: 0.35 }, xs: [0.32], podW: 0.052, winEnd: 64 })),
  };

  /* ---------------------------------------------------------------- fallbacks */

  const CLASS_PLAN = {
    unknown: jet(37.6, 34.1, 3.6, TIP.plain, { power: "none", lines: false, cockpit: false, windows: false, wing: { y: 0.44, chord: 0.16, tipChord: 0.055, sweep: 25, tip: TIP.plain }, tail: { t: false, y: 0.92, span: 0.35, chord: 0.068, tipChord: 0.026, sweep: 24 } }),
    "heavy-quad": jet(70, 64, 6.2, TIP.wl, WIDE({ xs: [0.3, 0.51], wing: { sweep: 31, chord: 0.158 }, winEnd: 66 })),
    "heavy-twin": jet(63, 61, 6.0, TIP.wl, WIDE()),
    "heavy-trijet": jet(60, 50, 6.0, TIP.wl, { profile: "ttail", xs: [0.32], podLen: 0.1, podW: 0.052, tailEngine: true, wing: { y: 0.43, chord: 0.155, tipChord: 0.047, sweep: 35, tip: TIP.wl }, tail: { t: true, y: 0.935, span: 0.31, chord: 0.072, tipChord: 0.026, sweep: 32 } }),
    "narrow-twin": jet(37.6, 34.1, 3.95, TIP.fence, A()),
    "narrow-quad": jet(28.6, 26.34, 3.2, TIP.small, { profile: "high", xs: [0.28, 0.50], wing: { y: 0.36, chord: 0.15, tipChord: 0.052, sweep: 15, tip: TIP.small }, tail: { t: true, y: 0.94, span: 0.34, chord: 0.066, sweep: 28 } }),
    "narrow-rear": jet(42, 32, 3.2, TIP.round, { profile: "ttail", rear: true, rearY: 0.74, podLen: 0.145, podW: 0.058, wing: { y: 0.43, chord: 0.155, tipChord: 0.055, sweep: 24, tip: TIP.round }, tail: { t: true, y: 0.94, span: 0.34, chord: 0.064, tipChord: 0.025, sweep: 30 } }),
    "narrow-trijet": jet(42, 33, 3.2, TIP.round, { profile: "ttail", rear: true, rearY: 0.75, podLen: 0.14, podW: 0.056, tailEngine: true, tailEngineY: 0.87, wing: { y: 0.43, chord: 0.155, tipChord: 0.055, sweep: 25, tip: TIP.round }, tail: { t: true, y: 0.94, span: 0.34, chord: 0.064, tipChord: 0.025, sweep: 30 } }),
    "regional-rear": rearJet(33, 24, 2.7, TIP.wl, {}),
    "regional-wing": jet(34, 28, 3.0, TIP.round, A({ wing: { y: 0.43, chord: 0.16, tipChord: 0.052, sweep: 23 }, tail: { t: false, y: 0.91, span: 0.35 }, xs: [0.33], podW: 0.051, winEnd: 65 })),
    "turboprop-high": propHigh(27.2, 27.0, 2.87, [0.38], 0.15, 6, {}),
    "turboprop-low": propLow(19.5, 20.5, 2.2, [0.31], 0.16, 4, {}),
    "turboprop-single": lightSingle(12.6, 15.9, 1.6, { power: "turboprop", propDia: 0.2, blades: 4, wingY: 0.34, cockpitY: 8.2 }),
    "bizjet": jet(19, 20, 1.8, TIP.wl, bizJet(19, 20, {})),
    "bizjet-trijet": jet(19.4, 26.2, 2.3, TIP.wl, bizJet(19.4, 26.2, { wing: { y: 0.48, chord: 0.17, tipChord: 0.05, sweep: 26, tip: TIP.wlLong }, tail: { span: 0.34, y: 0.925 }, podW: 0.058, podLen: 0.145, tailEngine: true, tailEngineY: 0.875, winEnd: 58 })),
    "light-single": lightSingle(8.28, 11.0, 1.1, { propDia: 0.23, blades: 2, wingY: 0.32, extra: { struts: true, strutX: 0.56, strutY: 53 } }),
    "light-twin": lightTwin(9.0, 11.8, 1.2, [0.31], 0.235, 3, { power: "piston", tail: { t: false, y: 0.925, span: 0.35, chord: 0.075, tipChord: 0.03, sweep: 16 }, wing: { y: 0.36, chord: 0.165, tipChord: 0.062, sweep: 2, tip: TIP.round }, cockpitY: 8.6 }),
    "military-transport": jet(53.04, 51.81, 5.5, TIP.wl, { profile: "transport", xs: [0.27, 0.49], podLen: 0.108, podW: 0.05, wing: { y: 0.38, chord: 0.155, tipChord: 0.052, sweep: 25, tip: TIP.wl }, tail: { t: true, y: 0.93, span: 0.34, chord: 0.075, tipChord: 0.028, sweep: 30 }, cockpitY: 6.6, winEnd: 66 }),
  };

  /* ---------------------------------------------------------------- registry */

  const SCALES = {
    "heavy-quad": 0.99, "heavy-twin": 1, "heavy-trijet": 0.98, "narrow-twin": 0.94,
    "narrow-quad": 0.9, "regional-rear": 0.89, "narrow-rear": 0.9, "narrow-trijet": 0.9,
    "regional-wing": 0.89, "turboprop-high": 0.92, "turboprop-low": 0.88,
    "turboprop-single": 0.9, "bizjet": 0.88, "bizjet-trijet": 0.88, "light-single": 0.9,
    "light-twin": 0.89, "seaplane": 0.89, "fighter": 0.85, "bomber": 0.96, "flying-wing": 1,
    "heli": 0.93, "gyro": 0.86, "drone-quad": 0.74, "drone-fixed": 0.9, "glider": 0.98,
    "balloon": 0.86, "chute": 0.8, "ultralight": 0.86, "space": 0.94, "ground": 0.7,
    "military-transport": 0.95, unknown: 0.9,
  };

  const CLASS_LABELS = {
    "heavy-quad": "WIDEBODY QUADJET", "heavy-twin": "WIDEBODY TWINJET", "heavy-trijet": "WIDEBODY TRIJET",
    "narrow-twin": "NARROWBODY TWINJET", "narrow-quad": "NARROWBODY QUADJET", "regional-rear": "REGIONAL JET",
    "narrow-rear": "REAR-ENGINE JET", "narrow-trijet": "TRIJET", "regional-wing": "REGIONAL JET",
    "turboprop-high": "TURBOPROP", "turboprop-low": "TURBOPROP", "turboprop-single": "SINGLE TURBOPROP",
    "bizjet": "BUSINESS JET", "bizjet-trijet": "BUSINESS TRIJET", "light-single": "LIGHT SINGLE",
    "light-twin": "LIGHT TWIN", "seaplane": "SEAPLANE", "fighter": "FIGHTER", "bomber": "BOMBER",
    "flying-wing": "FLYING WING", "heli": "ROTORCRAFT", "gyro": "GYROCOPTER", "drone-quad": "MULTIROTOR",
    "drone-fixed": "FIXED-WING UAV", "glider": "GLIDER", "balloon": "BALLOON", "chute": "PARACHUTE",
    "ultralight": "ULTRALIGHT", "space": "SPACE VEHICLE", "ground": "SURFACE VEHICLE",
    "military-transport": "MILITARY TRANSPORT", unknown: "CLASS UNKNOWN",
  };

  // Class ownership for measured type shapes. The runtime classifier remains
  // the source of truth; this table keeps the contact sheet and QA honest.
  const TYPE_KIND = {
    "heavy-quad": ["A343", "A345", "A346", "A388", "B742", "B744", "B748"],
    "heavy-twin": ["A306", "A310", "A332", "A333", "A338", "A339", "A359", "A35K", "B762", "B763", "B772", "B77L", "B773", "B77W", "B788", "B789", "B78X"],
    "heavy-trijet": ["MD11", "DC10", "L101"],
    "narrow-twin": ["A19N", "A20N", "A21N", "A319", "A320", "A321", "BCS1", "BCS3", "B733", "B734", "B735", "B736", "B737", "B738", "B739", "B37M", "B38M", "B39M", "B3XM", "B752", "B753"],
    "narrow-quad": ["B461", "RJ85"],
    "regional-rear": ["CRJ2", "CRJ7", "CRJ9", "CRJX", "E145", "F100", "F70"],
    "narrow-rear": ["MD82"],
    "regional-wing": ["E170", "E75L", "E190", "E195", "E290", "E295", "SU95", "A148"],
    "turboprop-high": ["AT72", "AT76", "DH8D", "D328", "F50", "DHC6"],
    "turboprop-low": ["SF34", "SB20", "B190", "JS41", "BE20", "B350"],
    "turboprop-single": ["C208", "PC12", "TBM9"],
    "bizjet": ["C25A", "C56X", "C68A", "GLF6", "GLEX", "E55P", "CL30"],
    "bizjet-trijet": ["FA7X"],
    "light-single": ["C172", "C182"],
    "light-twin": [],
    "military-transport": ["C130", "C17", "C5", "K35R", "A400", "IL76", "AN12", "AN26"],
  };

  const typeKind = {};
  for (const kind of Object.keys(TYPE_KIND)) {
    for (const code of TYPE_KIND[kind]) typeKind[code] = kind;
  }

  const SHAPES = {};
  const byType = {};
  const dims = {};

  function makeDef(id, label, kind, compactLayers, fullLayers, meta) {
    const full = serialize(fullLayers);
    const compact = serialize(compactLayers);
    return {
      id,
      code: meta && meta.code,
      label,
      kind,
      scale: meta && meta.scale != null ? meta.scale : (SCALES[kind] || 0.92),
      spin: !(meta && meta.spin === false),
      tiers: { compact, full },
      // Compatibility fields for older consumers and checks.
      body: full.body,
      detail: [full.parts, full.lines, full.glass, full.windows].filter(Boolean).join(" "),
    };
  }

  function registerClass(id, build) {
    let full, compact;
    try {
      full = build(false);
      compact = build(true);
    } catch (err) {
      throw new Error(id + ": " + err.message);
    }
    if (!full || !Array.isArray(full.body)) throw new Error(id + ": builder did not return layers: " + JSON.stringify(full && Object.keys(full)));
    SHAPES[id] = makeDef(id, CLASS_LABELS[id], id, compact, full, {
      scale: SCALES[id],
      spin: id !== "balloon" && id !== "chute",
    });
  }

  function registerType(code, cfg) {
    const kind = typeKind[code] || "narrow-twin";
    const full = buildAirliner(cfg, false);
    const compact = buildAirliner(cfg, true);
    SHAPES[code] = makeDef(code, code, kind, compact, full, { code, scale: SCALES[kind] || 0.92 });
    byType[code] = code;
    dims[code] = { length: cfg.L, span: cfg.span };
  }

  for (const id of Object.keys(CLASS_LABELS)) {
    let build;
    if (CLASS_PLAN[id]) {
      const cfg = CLASS_PLAN[id];
      build = compact => buildAirliner(cfg, compact);
    } else {
      switch (id) {
        case "seaplane": build = compact => buildSeaplane({ L: 9, span: 14.6, fw: 1.2 }, compact); break;
        case "fighter": build = compact => buildFighter({ L: 15.6, span: 10.4, fw: 1.65 }, compact); break;
        case "bomber": build = compact => buildBomber({ L: 48.5, span: 56.4, fw: 4.2 }, compact); break;
        case "flying-wing": build = compact => buildFlyingWing({ span: 52.4, L: 21.0 }, compact); break;
        case "heli": build = compact => buildHeli({ span: 11.2, L: 13.2, fw: 2.35 }, compact); break;
        case "gyro": build = compact => buildGyro({ span: 10.5, L: 12.0, fw: 1.5 }, compact); break;
        case "drone-quad": build = compact => buildQuad({}, compact); break;
        case "drone-fixed": build = compact => buildDroneFixed({ span: 20, L: 11, fw: 1.4, propDia: 0.115 }, compact); break;
        case "glider": build = compact => buildGlider({ L: 8.0, span: 18.0, fw: 0.9 }, compact); break;
        case "balloon": build = compact => buildBalloon({}, compact); break;
        case "chute": build = compact => buildChute({}, compact); break;
        case "ultralight": build = compact => buildUltralight({ L: 6.0, span: 9.6 }, compact); break;
        case "space": build = compact => buildSpace({}, compact); break;
        case "ground": build = compact => buildGround({}, compact); break;
        default: build = compact => newCtx(compact);
      }
    }
    registerClass(id, build);
  }

  for (const code of Object.keys(TYPE_PLAN)) registerType(code, TYPE_PLAN[code]);

  root.RADAR_SHAPES = {
    viewBox: VB,
    shapes: SHAPES,
    ids: Object.keys(SHAPES),
    byType,
    dims,
    classLabels: CLASS_LABELS,
    scales: SCALES,
    get(id) {
      return SHAPES[id] || SHAPES.unknown || SHAPES["narrow-twin"];
    },
    has(id) { return !!SHAPES[id]; },
  };
})();
