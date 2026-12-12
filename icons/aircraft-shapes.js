/*
 * Airplane Radar airframe shape library.
 * Original top-down silhouettes drawn on a 64 x 64 grid, nose up.
 * Each shape has an opaque gradient body plus an optional mid layer for
 * engines, propellers, floats, and rotors. The same paths feed the canvas
 * scope, the SVG cards, and the standalone icon files in this folder.
 * No external assets.
 */
(function () {
  "use strict";
  const root = typeof window !== "undefined" ? window : globalThis;
  const CX = 32;

  const n = (v) => Math.round(v * 100) / 100;

  function fuselage(fw, noseY, tailY, taper) {
    const t = taper == null ? 0.55 : taper;
    return `M ${CX} ${n(noseY)} ` +
      `C ${n(CX + fw * t)} ${n(noseY + 1.6)}, ${n(CX + fw)} ${n(noseY + 5)}, ${n(CX + fw)} ${n(noseY + 9.5)} ` +
      `L ${n(CX + fw)} ${n(tailY - 7)} ` +
      `C ${n(CX + fw)} ${n(tailY - 3)}, ${n(CX + fw * 0.58)} ${n(tailY - 0.6)}, ${CX} ${n(tailY - 0.2)} ` +
      `C ${n(CX - fw * 0.58)} ${n(tailY - 0.6)}, ${n(CX - fw)} ${n(tailY - 3)}, ${n(CX - fw)} ${n(tailY - 7)} ` +
      `L ${n(CX - fw)} ${n(noseY + 9.5)} ` +
      `C ${n(CX - fw)} ${n(noseY + 5)}, ${n(CX - fw * t)} ${n(noseY + 1.6)}, ${CX} ${n(noseY)} Z`;
  }

  function wingHalf(o, sign) {
    const span = o.span;
    const half = span / 2;
    const tip = o.tip == null ? 0.9 : o.tip;
    const rootX = o.inset == null ? 1 : o.inset;
    const leTip = o.rootY + o.sweep;
    const teTip = leTip + o.tipChord;
    const x = (v) => n(CX + sign * v);
    if (sign > 0) {
      return `M ${x(rootX)} ${n(o.rootY)} ` +
        `L ${x(half - tip)} ${n(leTip)} ` +
        `Q ${x(half)} ${n(leTip)} ${x(half)} ${n(leTip + tip)} ` +
        `L ${x(half)} ${n(teTip - tip)} ` +
        `Q ${x(half)} ${n(teTip)} ${x(half - tip)} ${n(teTip)} ` +
        `L ${x(rootX)} ${n(o.rootY + o.rootChord)} Z`;
    }
    // Reverse the left wing so both wings use the same winding. With an
    // opaque nonzero fill, opposing windings would punch a hole at the root.
    return `M ${x(rootX)} ${n(o.rootY + o.rootChord)} ` +
      `L ${x(half - tip)} ${n(teTip)} ` +
      `Q ${x(half)} ${n(teTip)} ${x(half)} ${n(teTip - tip)} ` +
      `L ${x(half)} ${n(leTip + tip)} ` +
      `Q ${x(half)} ${n(leTip)} ${x(half - tip)} ${n(leTip)} ` +
      `L ${x(rootX)} ${n(o.rootY)} Z`;
  }

  function wing(o) {
    return `${wingHalf(o, 1)} ${wingHalf(o, -1)}`;
  }

  function stadium(x, y, w, h) {
    const r = Math.min(w, h) / 2;
    const l = x - w / 2;
    const t = y - h / 2;
    return `M ${n(l + r)} ${n(t)} L ${n(l + w - r)} ${n(t)} ` +
      `A ${n(r)} ${n(r)} 0 0 1 ${n(l + w)} ${n(t + r)} ` +
      `L ${n(l + w)} ${n(t + h - r)} ` +
      `A ${n(r)} ${n(r)} 0 0 1 ${n(l + w - r)} ${n(t + h)} ` +
      `L ${n(l + r)} ${n(t + h)} ` +
      `A ${n(r)} ${n(r)} 0 0 1 ${n(l)} ${n(t + h - r)} ` +
      `L ${n(l)} ${n(t + r)} ` +
      `A ${n(r)} ${n(r)} 0 0 1 ${n(l + r)} ${n(t)} Z`;
  }

  function circlePath(cx, cy, r) {
    return `M ${n(cx - r)} ${n(cy)} ` +
      `A ${n(r)} ${n(r)} 0 1 1 ${n(cx + r)} ${n(cy)} ` +
      `A ${n(r)} ${n(r)} 0 1 1 ${n(cx - r)} ${n(cy)} Z`;
  }

  function thickLine(x1, y1, x2, y2, w) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * (w / 2);
    const ny = (dx / len) * (w / 2);
    const pts = [
      [x1 + nx, y1 + ny],
      [x2 + nx, y2 + ny],
      [x2 - nx, y2 - ny],
      [x1 - nx, y1 - ny],
    ];
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      area += a[0] * b[1] - b[0] * a[1];
    }
    if (area < 0) pts.reverse();
    return `M ${n(pts[0][0])} ${n(pts[0][1])} ` +
      `L ${n(pts[1][0])} ${n(pts[1][1])} ` +
      `L ${n(pts[2][0])} ${n(pts[2][1])} ` +
      `L ${n(pts[3][0])} ${n(pts[3][1])} Z`;
  }

  function enginePos(o, xAbs) {
    const half = o.span / 2;
    const inset = o.inset == null ? 1 : o.inset;
    const t = Math.min(1, Math.max(0, (xAbs - inset) / Math.max(0.01, half - inset)));
    return o.rootY + o.sweep * t;
  }

  function jetPods(o, xs, w, h) {
    let out = "";
    for (const x of xs) {
      out += `${stadium(CX - x, enginePos(o, x) - h * 0.2, w, h)} `;
      out += `${stadium(CX + x, enginePos(o, x) - h * 0.2, w, h)} `;
    }
    return out;
  }

  function fans(o, xs, w, h) {
    let out = "";
    for (const x of xs) {
      const cy = enginePos(o, x) - h * 0.2;
      out += `${circlePath(CX - x, cy - h * 0.3, w * 0.26)} `;
      out += `${circlePath(CX + x, cy - h * 0.3, w * 0.26)} `;
    }
    return out;
  }

  function rotorCross(cx, cy, span, bladeW) {
    const half = span / 2;
    return `${thickLine(cx - half, cy, cx + half, cy, bladeW)} ` +
      `${thickLine(cx, cy - half, cx, cy + half, bladeW)} ` +
      `${circlePath(cx, cy, bladeW * 1.35)}`;
  }

  function spinner(cx, cy, r, dir) {
    const s = dir == null ? 1 : dir;
    const tip = cy - s * r;
    const base = cy + s * r * 0.75;
    const half = r * 0.6;
    return `M ${n(cx)} ${n(tip)} ` +
      `C ${n(cx + r * 0.55)} ${n(cy - s * r * 0.2)}, ${n(cx + r * 0.65)} ${n(cy + s * r * 0.4)}, ${n(cx + half)} ${n(base)} ` +
      `L ${n(cx - half)} ${n(base)} ` +
      `C ${n(cx - r * 0.65)} ${n(cy + s * r * 0.4)}, ${n(cx - r * 0.55)} ${n(cy - s * r * 0.2)}, ${n(cx)} ${n(tip)} Z`;
  }

  const SHAPES = {};

  function add(shape) {
    SHAPES[shape.id] = shape;
  }

  // Widebody quadjet: A380, 747, A340.
  {
    const w = { span: 59, inset: 3.6, rootY: 27.5, rootChord: 13, tipChord: 4, sweep: 10 };
    const body = `${fuselage(4.3, 5.6, 60, 0.95)} ${wing(w)} ` +
      `${wing({ span: 23, inset: 2.6, rootY: 50, rootChord: 5.4, tipChord: 2.1, sweep: 3.4 })} ` +
      `${jetPods(w, [9.6, 18.4], 5.2, 10)}` +
      `${stadium(CX, 55.4, 3.2, 6.6)}`;
    const detail = fans(w, [9.6, 18.4], 5.2, 10);
    add({ id: "heavy-quad", label: "WIDEBODY QUADJET", scale: 1, spin: true, body, detail });
  }

  // Widebody twinjet: 777, 787, A330, A350.
  {
    const w = { span: 55, inset: 3.4, rootY: 28, rootChord: 12.4, tipChord: 4, sweep: 9.6 };
    const body = `${fuselage(4, 5.4, 60, 0.9)} ${wing(w)} ` +
      `${wing({ span: 21, inset: 2.4, rootY: 50.4, rootChord: 5, tipChord: 2, sweep: 3.2 })} ` +
      `${jetPods(w, [13.2], 6.4, 11.4)}`;
    const detail = fans(w, [13.2], 6.4, 11.4);
    add({ id: "heavy-twin", label: "WIDEBODY TWINJET", scale: 1, spin: true, body, detail });
  }

  // Widebody trijet: MD-11, DC-10, L-1011.
  {
    const w = { span: 51, inset: 3.2, rootY: 28.4, rootChord: 11.6, tipChord: 3.6, sweep: 8.6 };
    const body = `${fuselage(3.8, 5.4, 60, 0.9)} ${wing(w)} ` +
      `${wing({ span: 19, inset: 2.2, rootY: 50.4, rootChord: 4.6, tipChord: 1.9, sweep: 3 })} ` +
      `${jetPods(w, [11.8], 5.1, 9.6)} ${stadium(CX, 45.6, 4.6, 11.4)}`;
    const detail = `${fans(w, [11.8], 5.1, 9.6)} ${circlePath(CX, 42.2, 1.25)}`;
    add({ id: "heavy-trijet", label: "WIDEBODY TRIJET", scale: 0.99, spin: true, body, detail });
  }

  // Narrowbody twinjet: 737, A320, 757, A220.
  {
    const w = { span: 46, inset: 2.5, rootY: 28.6, rootChord: 10.4, tipChord: 3, sweep: 7.4 };
    const body = `${fuselage(2.55, 5.2, 60, 0.7)} ${wing(w)} ` +
      `${wing({ span: 16.5, inset: 1.9, rootY: 51.6, rootChord: 4.2, tipChord: 1.7, sweep: 2.6 })} ` +
      `${jetPods(w, [10], 4.4, 8.2)}`;
    const detail = fans(w, [10], 4.4, 8.2);
    add({ id: "narrow-twin", label: "NARROWBODY TWINJET", scale: 0.94, spin: true, body, detail });
  }

  // Narrowbody quadjet: BAe 146 / Avro RJ.
  {
    const w = { span: 43, inset: 2.4, rootY: 28.8, rootChord: 9.6, tipChord: 2.8, sweep: 5.4 };
    const body = `${fuselage(2.45, 5.4, 60, 0.72)} ${wing(w)} ` +
      `${wing({ span: 15, inset: 1.8, rootY: 52, rootChord: 3.8, tipChord: 1.5, sweep: 2.4 })} ` +
      `${jetPods(w, [7.8, 14.2], 3.1, 5.8)}`;
    const detail = fans(w, [7.8, 14.2], 3.1, 5.8);
    add({ id: "narrow-quad", label: "NARROWBODY QUADJET", scale: 0.9, spin: true, body, detail });
  }

  // Regional jet with rear engines: CRJ, ERJ, Fokker.
  {
    const w = { span: 42, inset: 2.2, rootY: 29.4, rootChord: 9, tipChord: 2.8, sweep: 7 };
    const tail = { span: 18, inset: 1.6, rootY: 52.8, rootChord: 2.8, tipChord: 1.2, sweep: 1.6 };
    const body = `${fuselage(2.3, 5.4, 59.4, 0.62)} ${wing(w)} ` +
      `${wing(tail)} ${stadium(CX - 4.5, 43.8, 3.6, 8)} ${stadium(CX + 4.5, 43.8, 3.6, 8)} ` +
      `${thickLine(CX, 49.4, CX, 59.2, 1.5)}`;
    const detail = `${circlePath(CX - 4.5, 41.2, 1.1)} ${circlePath(CX + 4.5, 41.2, 1.1)}`;
    add({ id: "regional-rear", label: "REGIONAL JET", scale: 0.89, spin: true, body, detail });
  }

  // Narrowbody with rear engines: DC-9, MD-80, 717.
  {
    const w = { span: 42.5, inset: 2.4, rootY: 29.2, rootChord: 9.8, tipChord: 2.9, sweep: 7.4 };
    const tail = { span: 18.5, inset: 1.6, rootY: 53.4, rootChord: 2.9, tipChord: 1.3, sweep: 1.6 };
    const body = `${fuselage(2.55, 5.2, 60, 0.7)} ${wing(w)} ` +
      `${wing(tail)} ${stadium(CX - 4.9, 44.2, 3.7, 8.4)} ${stadium(CX + 4.9, 44.2, 3.7, 8.4)} ` +
      `${thickLine(CX, 49.6, CX, 59.4, 1.5)}`;
    const detail = `${circlePath(CX - 4.9, 41.4, 1.15)} ${circlePath(CX + 4.9, 41.4, 1.15)}`;
    add({ id: "narrow-rear", label: "REAR-ENGINE JET", scale: 0.91, spin: true, body, detail });
  }

  // Narrowbody trijet: 727, Tu-154, Yak-42.
  {
    const w = { span: 42, inset: 2.4, rootY: 29.2, rootChord: 10, tipChord: 2.8, sweep: 8.2 };
    const tail = { span: 18, inset: 1.6, rootY: 52.8, rootChord: 2.9, tipChord: 1.2, sweep: 1.6 };
    const body = `${fuselage(2.5, 5.2, 60, 0.7)} ${wing(w)} ` +
      `${wing(tail)} ${stadium(CX - 4.9, 44.4, 3.4, 8)} ${stadium(CX + 4.9, 44.4, 3.4, 8)} ` +
      `${stadium(CX, 46.4, 3.4, 8.6)} ${thickLine(CX, 50.2, CX, 59.4, 1.5)}`;
    const detail = circlePath(CX, 43, 1.1);
    add({ id: "narrow-trijet", label: "TRIJET", scale: 0.91, spin: true, body, detail });
  }

  // Regional jet with underwing engines: E-Jet, SSJ.
  {
    const w = { span: 43.5, inset: 2.3, rootY: 29, rootChord: 9.2, tipChord: 2.9, sweep: 6.6 };
    const body = `${fuselage(2.4, 5.2, 59.6, 0.66)} ${wing(w)} ` +
      `${wing({ span: 17.5, inset: 1.8, rootY: 51.8, rootChord: 3.8, tipChord: 1.6, sweep: 2.4 })} ` +
      `${jetPods(w, [9.6], 4, 7.4)}`;
    const detail = fans(w, [9.6], 4, 7.4);
    add({ id: "regional-wing", label: "REGIONAL JET", scale: 0.9, spin: true, body, detail });
  }

  // High-wing turboprop: ATR, Dash 8, Dornier 328.
  {
    const w = { span: 50, inset: 2.5, rootY: 28.2, rootChord: 7.8, tipChord: 2.4, sweep: 1.8 };
    const body = `${fuselage(2.7, 6, 60, 0.7)} ${wing(w)} ` +
      `${wing({ span: 20, inset: 1.8, rootY: 51.8, rootChord: 3.4, tipChord: 1.5, sweep: 1.4 })} ` +
      `${stadium(CX - 11.5, 26.4, 3.4, 7.4)} ${stadium(CX + 11.5, 26.4, 3.4, 7.4)} ` +
      `${spinner(CX - 11.5, 21.8, 1.9)} ${spinner(CX + 11.5, 21.8, 1.9)} ` +
      `${thickLine(CX, 50.2, CX, 59.4, 1.4)}`;
    const detail = "";
    add({ id: "turboprop-high", label: "TURBOPROP", scale: 0.92, spin: true, body, detail });
  }

  // Low-wing turboprop: Saab 340, Beech 1900, King Air, Jetstream.
  {
    const w = { span: 46, inset: 2.5, rootY: 30, rootChord: 7.6, tipChord: 2.4, sweep: 2 };
    const body = `${fuselage(2.55, 6, 60, 0.7)} ${wing(w)} ` +
      `${wing({ span: 17, inset: 1.8, rootY: 52, rootChord: 3.4, tipChord: 1.4, sweep: 1.6 })} ` +
      `${stadium(CX - 9.4, 27.8, 3.1, 6.6)} ${stadium(CX + 9.4, 27.8, 3.1, 6.6)} ` +
      `${spinner(CX - 9.4, 23.4, 1.7)} ${spinner(CX + 9.4, 23.4, 1.7)} ` +
      `${thickLine(CX, 50.6, CX, 59.4, 1.4)}`;
    const detail = "";
    add({ id: "turboprop-low", label: "TURBOPROP", scale: 0.9, spin: true, body, detail });
  }

  // Single turboprop: Caravan, PC-12, TBM.
  {
    const w = { span: 52, inset: 3.0, rootY: 24.5, rootChord: 9, tipChord: 3.2, sweep: 0.6 };
    const body = `${fuselage(3.2, 12, 56, 0.95)} ${wing(w)} ` +
      `${wing({ span: 18.5, inset: 2, rootY: 48.5, rootChord: 3.6, tipChord: 1.8, sweep: 1 })} ` +
      `${spinner(CX, 11, 2.1)} ` +
      `${thickLine(CX, 47, CX, 55.6, 1.4)}`;
    const detail = `M ${CX - 3} 36 L ${CX - 10} 26 M ${CX + 3} 36 L ${CX + 10} 26`;
    add({ id: "turboprop-single", label: "SINGLE TURBOPROP", scale: 0.91, spin: true, body, detail });
  }

  // Business jet with rear engines and T-tail.
  {
    const w = { span: 39, inset: 2.2, rootY: 29.4, rootChord: 8.4, tipChord: 2.8, sweep: 9 };
    const body = `${fuselage(2.4, 5.4, 59.4, 0.68)} ${wing(w)} ` +
      `${wing({ span: 16, inset: 1.6, rootY: 52.8, rootChord: 2.8, tipChord: 1.2, sweep: 1.6 })} ` +
      `${stadium(CX - 4.6, 43.4, 3.6, 8)} ${stadium(CX + 4.6, 43.4, 3.6, 8)} ` +
      `${thickLine(CX, 48.8, CX, 59.2, 1.4)}`;
    const detail = `${circlePath(CX - 4.6, 40.6, 1.15)} ${circlePath(CX + 4.6, 40.6, 1.15)}`;
    add({ id: "bizjet", label: "BUSINESS JET", scale: 0.87, spin: true, body, detail });
  }

  // Business trijet: Falcon 7X/8X/900.
  {
    const w = { span: 38, inset: 2.2, rootY: 29.6, rootChord: 8.2, tipChord: 2.7, sweep: 8.6 };
    const body = `${fuselage(2.35, 5.6, 59.4, 0.68)} ${wing(w)} ` +
      `${wing({ span: 15, inset: 1.6, rootY: 52.6, rootChord: 2.8, tipChord: 1.2, sweep: 1.6 })} ` +
      `${stadium(CX - 4.8, 44, 3.2, 7.4)} ${stadium(CX + 4.8, 44, 3.2, 7.4)} ` +
      `${stadium(CX, 46.6, 3.4, 8.6)} ${thickLine(CX, 50, CX, 59.2, 1.4)}`;
    const detail = circlePath(CX, 43.2, 1.1);
    add({ id: "bizjet-trijet", label: "BUSINESS TRIJET", scale: 0.87, spin: true, body, detail });
  }

  // Light single: Cessna, Piper, Cirrus.
  {
    const w = { span: 50, inset: 2.8, rootY: 25.5, rootChord: 10, tipChord: 3.6, sweep: 1.0 };
    const body = `${fuselage(2.8, 12, 56, 0.95)} ${wing(w)} ` +
      `${wing({ span: 18, inset: 1.9, rootY: 48.5, rootChord: 3.6, tipChord: 1.8, sweep: 1.2 })} ` +
      `${spinner(CX, 11, 2.0)} ${thickLine(CX, 47, CX, 55.6, 1.4)}`;
    const detail = `M ${CX - 2.8} 36 L ${CX - 9.5} 27.5 M ${CX + 2.8} 36 L ${CX + 9.5} 27.5`;
    add({ id: "light-single", label: "LIGHT SINGLE", scale: 0.9, spin: true, body, detail });
  }

  // Light twin: Baron, Seneca, DA42.
  {
    const w = { span: 48, inset: 2.7, rootY: 26.5, rootChord: 9.5, tipChord: 3.2, sweep: 1.2 };
    const body = `${fuselage(2.7, 12, 55, 0.95)} ${wing(w)} ` +
      `${wing({ span: 17, inset: 1.8, rootY: 48, rootChord: 3.4, tipChord: 1.6, sweep: 1.2 })} ` +
      `${stadium(CX - 9.5, 25.6, 3.2, 6.2)} ${stadium(CX + 9.5, 25.6, 3.2, 6.2)} ` +
      `${spinner(CX - 9.5, 22.6, 1.7)} ${spinner(CX + 9.5, 22.6, 1.7)} ` +
      `${thickLine(CX, 47, CX, 54.6, 1.4)}`;
    const detail = "";
    add({ id: "light-twin", label: "LIGHT TWIN", scale: 0.9, spin: true, body, detail });
  }

  // Floatplane: light single on two floats.
  {
    const w = { span: 50, inset: 2.8, rootY: 25.5, rootChord: 10, tipChord: 3.6, sweep: 1.0 };
    const body = `${fuselage(2.8, 12, 56, 0.95)} ${wing(w)} ` +
      `${wing({ span: 18, inset: 1.9, rootY: 48.5, rootChord: 3.6, tipChord: 1.8, sweep: 1.2 })} ` +
      `${stadium(CX - 8, 38, 3.8, 30)} ${stadium(CX + 8, 38, 3.8, 30)} ` +
      `${spinner(CX, 11, 2.0)} ${thickLine(CX, 47, CX, 55.6, 1.4)}`;
    const detail = "";
    add({ id: "seaplane", label: "SEAPLANE", scale: 0.9, spin: true, body, detail });
  }

  // Fighter: delta or cropped delta with twin tails.
  {
    const w = { span: 31, inset: 2, rootY: 30, rootChord: 14, tipChord: 2.4, sweep: 12, tip: 0.5 };
    const body = `${fuselage(2.05, 4.4, 58, 0.32)} ${wing(w)} ` +
      `${wing({ span: 13, inset: 1.4, rootY: 48.6, rootChord: 4.4, tipChord: 1.4, sweep: 4.2, tip: 0.4 })} ` +
      `${thickLine(CX - 3.4, 47, CX - 4.6, 56.6, 1.5)} ${thickLine(CX + 3.4, 47, CX + 4.6, 56.6, 1.5)} ` +
      `${stadium(CX, 54.6, 4.2, 5.2)}`;
    const detail = "";
    add({ id: "fighter", label: "FIGHTER", scale: 0.87, spin: true, body, detail });
  }

  // Strategic bomber: B-52, B-1, Tu-95.
  {
    const w = { span: 55, inset: 3.2, rootY: 27.4, rootChord: 11, tipChord: 3, sweep: 10.4 };
    const body = `${fuselage(3.2, 5, 60, 0.8)} ${wing(w)} ` +
      `${wing({ span: 18, inset: 2, rootY: 51.4, rootChord: 4, tipChord: 1.6, sweep: 3 })} ` +
      `${jetPods(w, [8, 15.8], 3.4, 6.8)} ${stadium(CX, 55, 2.4, 5.6)}`;
    const detail = fans(w, [8, 15.8], 3.4, 6.8);
    add({ id: "bomber", label: "BOMBER", scale: 0.95, spin: true, body, detail });
  }

  // Flying wing: B-2, B-21.
  {
    const body = `M ${CX} 5 ` +
      `C 36 7, 38 14, 41 22 L 61 39 L 61 43 L 45 50 L 36 58 L 28 58 L 19 50 L 3 43 L 3 39 L 23 22 ` +
      `C 26 14, 28 7, ${CX} 5 Z`;
    const detail = "";
    add({ id: "flying-wing", label: "FLYING WING", scale: 0.98, spin: true, body, detail });
  }

  // Helicopter: single main rotor, tail boom, tail rotor.
  {
    const pod = `M ${CX} 16 C 38.2 18.2, 39.6 25, 38.2 33.6 ` +
      `C 37 41, 34.4 44.6, ${CX} 45.2 C 29.6 44.6, 27 41, 25.8 33.6 ` +
      `C 24.4 25, 25.8 18.2, ${CX} 16 Z`;
    const body = `${pod} ${thickLine(CX, 42, CX, 57.6, 2.6)} ` +
      `${thickLine(26.6, 55.6, 37.4, 55.6, 2)} ${thickLine(CX, 53.2, CX, 60.4, 2)} ` +
      `${rotorCross(CX, 26, 58, 2.1)} ` +
      `${thickLine(29.4, 58, 34.6, 58, 1.2)} ${thickLine(CX, 56.8, CX, 59.4, 1.2)}`;
    const detail = circlePath(CX, 58, 3.4);
    add({ id: "heli", label: "ROTORCRAFT", scale: 0.93, spin: true, body, detail });
  }

  // Gyrocopter: free rotor and pusher propeller.
  {
    const pod = `M ${CX} 17 C 37.4 19, 38.6 24.6, 37.4 32 ` +
      `C 36.4 38.4, 34 41.4, ${CX} 42 C 30 41.4, 27.6 38.4, 26.6 32 ` +
      `C 25.4 24.6, 26.6 19, ${CX} 17 Z`;
    const body = `${pod} ${thickLine(CX, 39, CX, 56.6, 1.9)} ` +
      `${thickLine(25.8, 54, 38.2, 54, 2.4)} ${rotorCross(CX, 24.4, 52, 1.9)} ` +
      `${spinner(CX, 45.4, 1.7, -1)} ${thickLine(28, 57.4, 36, 57.4, 1.4)}`;
    const detail = "";
    add({ id: "gyro", label: "GYROCOPTER", scale: 0.9, spin: true, body, detail });
  }

  // Multirotor: quadcopter.
  {
    const arms = `${thickLine(32, 32, 14, 14, 2.2)} ${thickLine(32, 32, 50, 14, 2.2)} ` +
      `${thickLine(32, 32, 14, 50, 2.2)} ${thickLine(32, 32, 50, 50, 2.2)}`;
    const rotors = [circlePath(14, 14, 6.4), circlePath(50, 14, 6.4), circlePath(14, 50, 6.4), circlePath(50, 50, 6.4)].join(" ");
    const body = `${arms} ${rotors} ${stadium(CX, 32, 11, 9)}`;
    const detail = "";
    add({ id: "drone-quad", label: "MULTIROTOR", scale: 0.78, spin: true, body, detail });
  }

  // Fixed-wing UAV: MQ-9 class.
  {
    const w = { span: 54, inset: 2, rootY: 25.6, rootChord: 5.2, tipChord: 1.8, sweep: 2.4 };
    const body = `${fuselage(2.1, 12, 57, 0.5)} ${wing(w)} ` +
      `${thickLine(CX, 49.4, 26.4, 58, 1.5)} ${thickLine(CX, 49.4, 37.6, 58, 1.5)} ` +
      `${thickLine(CX, 53, CX, 58.4, 1.2)} ${spinner(CX, 58.4, 1.6, -1)}`;
    const detail = circlePath(CX, 15.4, 2.7);
    add({ id: "drone-fixed", label: "FIXED-WING UAV", scale: 0.93, spin: true, body, detail });
  }

  // Sailplane: very high aspect ratio, T-tail.
  {
    const w = { span: 62, inset: 1.8, rootY: 25, rootChord: 5, tipChord: 1.6, sweep: 2.6, tip: 0.5 };
    const body = `${fuselage(1.9, 5, 59.6, 0.5)} ${wing(w)} ` +
      `${wing({ span: 19, inset: 1.3, rootY: 53.4, rootChord: 2.2, tipChord: 1, sweep: 1.2, tip: 0.4 })} ` +
      `${thickLine(CX, 50.4, CX, 59.2, 1.2)}`;
    const detail = "";
    add({ id: "glider", label: "GLIDER", scale: 0.95, spin: true, body, detail });
  }

  // Hot-air balloon.
  {
    const body = `M ${CX} 5 C 42.6 5, 47.4 13.4, 47.4 22.6 ` +
      `C 47.4 32.6, 39.4 37.6, ${CX} 40 C 24.6 37.6, 16.6 32.6, 16.6 22.6 ` +
      `C 16.6 13.4, 21.4 5, ${CX} 5 Z ` +
      `M 27 49 L 37 49 L 37 57 L 27 57 Z ` +
      `${thickLine(26, 39.6, 28.6, 49, 1)} ${thickLine(38, 39.6, 35.4, 49, 1)} ` +
      `${thickLine(CX, 40, CX, 49, 1)}`;
    const detail = "";
    add({ id: "balloon", label: "BALLOON", scale: 0.86, spin: false, body, detail });
  }

  // Parachute.
  {
    const body = `M ${CX} 5 C 45.8 5, 55.4 15, 55.4 27.4 ` +
      `C 47 23.2, 39.4 21.4, ${CX} 21.4 C 24.6 21.4, 17 23.2, 8.6 27.4 ` +
      `C 8.6 15, 18.2 5, ${CX} 5 Z ` +
      `${thickLine(10.8, 26.4, 30.4, 49.4, 1)} ${thickLine(23.8, 21.8, 31.2, 49.4, 1)} ` +
      `${thickLine(40.2, 21.8, 32.8, 49.4, 1)} ${thickLine(53.2, 26.4, 33.6, 49.4, 1)} ` +
      `${circlePath(CX, 53, 3.2)}`;
    const detail = "";
    add({ id: "chute", label: "PARACHUTE", scale: 0.8, spin: false, body, detail });
  }

  // Ultralight: open frame, high wing, pusher propeller.
  {
    const w = { span: 48, inset: 2, rootY: 25.6, rootChord: 5.6, tipChord: 2, sweep: 0.8 };
    const body = `${wing(w)} ${stadium(CX, 32.4, 6.4, 11.4)} ` +
      `${thickLine(CX, 38, CX, 55.4, 1.7)} ` +
      `${wing({ span: 16, inset: 1.4, rootY: 52.4, rootChord: 3, tipChord: 1.2, sweep: 1 })} ` +
      `${spinner(CX, 49.4, 1.7, -1)} ${thickLine(28, 57, 36, 57, 1.3)}`;
    const detail = `M 22 29 L 9 35 M 42 29 L 55 35`;
    add({ id: "ultralight", label: "ULTRALIGHT", scale: 0.88, spin: true, body, detail });
  }

  // Space vehicle: shuttle-like lifting body.
  {
    const body = `M ${CX} 3 C 34.2 5, 35 10, 35 17 L 35 31 L 52 43 L 58 50 L 58 56 L 43 59 L 21 59 L 6 56 L 6 50 L 12 43 L 29 31 L 29 17 ` +
      `C 29 10, 29.8 5, ${CX} 3 Z`;
    const detail = `${circlePath(26, 57.4, 2.2)} ${circlePath(38, 57.4, 2.2)}`;
    add({ id: "space", label: "SPACE VEHICLE", scale: 0.94, spin: true, body, detail });
  }

  // Surface service vehicle.
  {
    const body = `${stadium(CX, 32, 15, 30)} ${stadium(CX, 23, 12, 8)}`;
    const detail = "";
    add({ id: "ground", label: "SURFACE VEHICLE", scale: 0.72, spin: true, body, detail });
  }

  root.RADAR_SHAPES = {
    viewBox: 64,
    shapes: SHAPES,
    ids: Object.keys(SHAPES),
    get(id) { return SHAPES[id] || SHAPES["narrow-twin"]; },
  };
})();
