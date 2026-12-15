/*
 * Airplane Radar airframe classifier and renderer.
 * Maps ADS-B type designators, emitter categories, model text, and wake
 * data to one silhouette in icons/aircraft-shapes.js.
 * No network access. No external assets.
 */
(function () {
  "use strict";
  const root = typeof window !== "undefined" ? window : globalThis;
  const LIB = root.RADAR_SHAPES;
  if (!LIB) return;

  const REF = root.RADAR_DATA || {};
  const TYPES = REF.TYPES || {};

  const CATEGORY_CLASS = {
    A1: "light-single", A2: "narrow-twin", A3: "narrow-twin",
    A4: "narrow-twin", A5: "heavy-twin", A6: "fighter",
    A7: "heli", B1: "glider", B2: "balloon", B3: "chute",
    B4: "ultralight", B6: "drone-quad", B7: "space",
    C1: "ground", C2: "ground", C3: "ground", C4: "ground",
    C5: "ground", C6: "ground",
  };

  // Type designators that override the emitter category.
  const TYPE_RULES = [
    // Flying wings and bombers.
    [/^(B2|B21|B2A)$/, "flying-wing"],
    [/^(B52|B1|B1B|TU95|TU160|TU22|TU16|H6)$/, "bomber"],

    // Fighters and trainers.
    [/^(F16|F15|F18|F22|F35|F117|EFA|EF20|RFAL|RFL|SU2[7-9]|SU3[0-9]|SU57|MIG2[9]|MIG3[0-9]|JAS3[0-9]|GR4|TOR|HAWK|A10|AV8|F4|MIR2|MIR3|M2000|J10|J20|JF17|FC1|T38|L39|PC21|T6|AT6)$/, "fighter"],

    // Widebody quads.
    [/^(A388|A38[0-9]|A34[0-9]|B74[0-9]|B74S|B74R|IL96)$/, "heavy-quad"],

    // Widebody trijets.
    [/^(MD11|DC10|L101|MD10)$/, "heavy-trijet"],

    // Widebody twins.
    [/^(A30[0-9]|A31[0-9]|A33[0-9]|A35[0-9A-Z]|B76[0-9]|B77[0-9A-Z]|B78[0-9A-Z])$/, "heavy-twin"],

    // Narrowbody quads.
    [/^(B46[0-9]|BA46|B146|B70[0-9]|B720|DC8|IL62|RJ[0-9]{2}|AVRO)$/, "narrow-quad"],

    // Narrowbody twins.
    [/^(A31[89]|A32[0-9]|A19N|A20N|A21N|B73[0-9]|B37M|B38M|B39M|B3XM|B75[0-9]|BCS[0-9]|C919)$/, "narrow-twin"],

    // Regional rear-engine jets.
    [/^(CRJ[0-9X]|E13[0-9]|E14[0-9]|F70|F100|F28|ARJ|AJ27|C909)$/, "regional-rear"],

    // Narrowbody rear-engine jets and trijets.
    [/^(DC9|MD8[0-9]|MD9[0-9]|B71[0-9]|T134)$/, "narrow-rear"],
    [/^(B72[12]|B72|T154|YK42)$/, "narrow-trijet"],
    [/^(E17[0-9]|E75[0-9A-Z]|E19[0-9]|E29[0-9]|SU95|SSJ|A148)$/, "regional-wing"],

    // Business jets.
    [/^(FA7X|FA8X|F900|FA50)$/, "bizjet-trijet"],
    [/^(C25[0-9A-Z]|C5[0-9]{2}|C56[0-9A-Z]|C68[0-9A-Z]|C6[0-9]{2}|C7[0-9]{2}|GLF[0-9]|GLEX|GALX|G[12][0-9]{2}|G[3-8][0-9]{2}|E50P|E55P|E545|E550|EA50|CL[0-9]{2}|BD[0-9]{2}|LJ[0-9]{2}|H25[0-9A-Z]|HA4T|HDJT|PC24|PRM1|FA[0-9]{2}|F2TH)$/, "bizjet"],

    // Turboprops.
    [/^(AT[47][0-9]|DH8[0-9A-Z]|DHC6|DHC7|D328|C212|Y12|M28|MA60|MA6|AN24|AN30|L410|D228|Y7)$/, "turboprop-high"],
    [/^(SF34|SB20|F50|B190|J41|BE9[0-9]|BE20|B200|B300|B350|C90|SW3|SW4|N24|N26|MU2|PA31T)$/, "turboprop-low"],
    [/^(C208|PC6|PC12|TBM[0-9]|KODI|M600|PA46T)$/, "turboprop-single"],

    // Light twins.
    [/^(BE5[5-8]|BE60|BE76|B58|BE18|C3[0-9]{2}|C4[0-9]{2}|PA3[0149]|PA44|DA42|DA62|P337|T337|AC50)$/, "light-twin"],

    // Light singles.
    [/^(C1[5-9][0-9]|C20[6-9]|C21[0-9]|C72[A-Z]|C77[A-Z]|C82[A-Z]|P28[0-9A-Z]|PA2[0-9]|PA32|PA38|SR2[0-9]|DA20|DA40|M20|BE3[356]|A36|P210|AN2)$/, "light-single"],

    // Rotorcraft and gyrocopters.
    [/^(MTO|MTO3|CA22|GYRO|ELA|AUTO|CAVALON|CALIDUS)$/, "gyro"],
    [/^(R22|R44|R66|B06T?|B407|B429|B412|B430|AS50|AS55|AS65|H125|H130|H135|H145|H160|EC2[0-9]|EC3[0-9]|EC4[0-9]|EC5[0-9]|EC6[0-9]|H60|UH60|S70|S76|S92|AW09|AW109|AW119|AW139|AW169|AW189|A109|A119|A139|A169|A189|MD5[0-9]|NOTR|NH90|EH10|CH47|CH53|MI8|MI17|MI24|KA52|LYNX|W3|W30)$/, "heli"],

    // Drones.
    [/^(PHAN|MAVI|DJI|ANAFI|EVO)$/, "drone-quad"],
    [/^(MQ[0-9]|RQ[0-9]|TB2|BAY|HERON|PRED|REAP|GLHK)$/, "drone-fixed"],

    // Gliders, balloons, spacecraft.
    [/^(DG[0-9]|ASW|ASK|LS[0-9]|VENT|DUO|DISC|PEGA|JANT|STD|GLID|NIMB|ARCU|PILA|GROB|G1[0-9])$/, "glider"],
    [/^(BAL|BB|CAMERON|AEROSTAR)$/, "balloon"],
    [/^(SHUT|STS|SOYUZ|FALCON9|SPACE)$/, "space"],

    // Military transports and tankers.
    [/^(C5|C5M|C17|C130|C130J|C141|K35R|KC10|KC46|KC135|A400|IL76|IL78|AN12|AN26|AN32|AN72|AN124|AN225|E3TF|E3CF|E6|E8|P8|C40|C32|C37|CN35|C160|C295|C27J|C23)$/, "military-transport"],

    // Floatplanes and amphibians.
    [/^(DHC2|DHC3|DHC5|LA4|CL2T)$/, "seaplane"],
  ];

  const DESC_RULES = [
    [/\b(A380|A340|747|IL-?96)\b/, "heavy-quad"],
    [/\b(777|787|767|A330|A350|A300|A310)\b/, "heavy-twin"],
    [/\b(MD-?11|DC-?10|L-?1011)\b/, "heavy-trijet"],
    [/\b(737|757|A318|A319|A320|A321|A220|C919)\b/, "narrow-twin"],
    [/\b(BAE ?146|AVRO RJ|707|DC-?8|IL-?62)\b/, "narrow-quad"],
    [/\b(727|TU-?154|YAK-?42)\b/, "narrow-trijet"],
    [/\b(MD-?8[0-9]|MD-?90|DC-?9|717|TU-?134)\b/, "narrow-rear"],
    [/\b(CRJ|ERJ-?1[0-9]{2}|FOKKER|ARJ ?21|C909)\b/, "regional-rear"],
    [/\b(E-?1[79][05]|E-?19[05]|E-?29[05]|EMBRAER 1[79][05]|EMBRAER 19[05]|EMBRAER 29[05]|SUPERJET|SSJ)\b/, "regional-wing"],
    [/\b(ATR|DASH ?8|DORNIER 328|MA60|AN-?24|AN-?30|LET ?410|L-?410|DORNIER 228|Y-?7)\b/, "turboprop-high"],
    [/\b(KING AIR|SAAB 340|JETSTREAM|METROLINER|BEECH 1900)\b/, "turboprop-low"],
    [/\b(CARAVAN|PC-?12|PC-?6|TBM|KODIAK|M600)\b/, "turboprop-single"],
    [/\b(CITATION|GULFSTREAM|CHALLENGER|GLOBAL|FALCON|PHENOM|LEARJET|HAWKER|PRAETOR)\b/, "bizjet"],
    [/\b(BARON|SENECA|DUCHESS|TWIN COMMANDER|NAVAJO|SEMINOLE|DA42|DA62)\b/, "light-twin"],
    [/\b(CESSNA 1[5-9][0-9][A-Z]?|CESSNA 2[0-1][0-9][A-Z]?|PIPER|CIRRUS|DIAMOND DA40|MOONEY|BONANZA)\b/, "light-single"],
    [/\b(ROBINSON|BELL 2|BELL 4|AIRBUS H1|EUROCOPTER|SIKORSKY|AUGUSTA|LEONARDO)\b/, "heli"],
    [/\b(HELICOPTER|ROTORCRAFT|AUTOGYRO)\b/, "heli"],
    [/\b(GLIDER|SAILPLANE|ASK|LS8|DG-?[0-9]+)\b/, "glider"],
    [/\b(BALLOON|AIRSHIP)\b/, "balloon"],
    [/\b(DRONE|QUADCOPTER|MULTIROTOR|UAV)\b/, "drone-quad"],
    [/\b(HERCULES|GLOBEMASTER|GALAXY|C-?130|C-?17|A400M|IL-?76|IL-?78|AN-?12|AN-?26|AN-?124|KC-?135|KC-?10|P-?8)\b/, "military-transport"],
    [/\b(F-?16|F-?15|F-?18|F-?22|F-?35|TYPHOON|RAFALE|GRIPEN|MIRAGE)\b/, "fighter"],
    [/\b(B-?2|B-?21)\b/, "flying-wing"],
    [/\b(B-?52|B-?1B)\b/, "bomber"],
    [/\b(SEAPLANE|FLOAT ?PLANE|AMPHIBIAN|ON FLOATS)\b/, "seaplane"],
  ];

  const cache = new Map();

  function typeCode(ac) {
    return String((ac && (ac.t || ac.type)) || "").toUpperCase().trim();
  }

  function categoryCode(ac) {
    return String((ac && ac.category) || "").toUpperCase().trim();
  }

  function infoFor(code) {
    return code ? TYPES[code] || null : null;
  }

  function matchRules(code, rules) {
    for (const [re, id] of rules) {
      if (re.test(code)) return id;
    }
    return "";
  }

  function classify(ac) {
    const code = typeCode(ac);
    const cat = categoryCode(ac);
    const desc = String((ac && (ac.desc || ac.model)) || "").toUpperCase();
    const info = infoFor(code);
    const engine = info ? String(info[2] || "") : "";

    // Float equipment is unambiguous when the FAA engine code says so.
    if (/^[SA]/.test(engine) && !/HELI|ROTOR/.test(desc)) return "seaplane";
    if (/SEAPLANE|FLOAT ?PLANE|AMPHIBIAN|ON FLOATS/.test(desc) && !/HELI|ROTOR/.test(desc)) return "seaplane";

    // Non-fixed-wing categories always win over a type-designator pattern.
    if (cat === "B1") return "glider";
    if (cat === "B2") return "balloon";
    if (cat === "B3") return "chute";
    if (cat === "B7") return "space";
    if (/^C[1-6]$/.test(cat)) return "ground";

    let id = matchRules(code, TYPE_RULES);
    if (id) return id;

    id = matchRules(desc, DESC_RULES);
    if (id) return id;

    if (cat === "B3") return "chute";
    if (cat === "B2") return "balloon";
    if (cat === "B1") return "glider";
    if (cat === "B7") return "space";
    if (cat === "A7") {
      return /GYRO|AUTOGYRO/.test(desc) ? "gyro" : "heli";
    }
    if (cat === "B6") {
      return /QUAD|MULTI|DJI|MAVIC|PHANTOM|INSPIRE|MATRICE|AUTEL|EVO/.test(desc)
        ? "drone-quad" : "drone-fixed";
    }
    if (cat === "B4") return "ultralight";
    if (/^C[1-6]$/.test(cat)) return "ground";

    // Engine count, wake, and class from the local FAA-derived table.
    const m = /^([LMH])(\d)([JTPE])$/.exec(engine);
    if (m) {
      const count = Number(m[2]);
      const power = m[3];
      const wake = info[1] || "";
      const big = wake === "H" || wake === "J";
      if (power === "J") {
        if (count >= 4) return big ? "heavy-quad" : "narrow-quad";
        if (count === 3) return "heavy-trijet";
        if (count === 2) return big ? "heavy-twin" : (wake === "L" ? "bizjet" : "narrow-twin");
        return "bizjet";
      }
      if (power === "T") return count === 1 ? "turboprop-single" : "turboprop-low";
      if (power === "P") return count === 1 ? "light-single" : "light-twin";
      if (power === "E") return "ultralight";
    }

    if (CATEGORY_CLASS[cat]) return CATEGORY_CLASS[cat];
    if (info) {
      const wake = info[1] || "";
      if (wake === "J" || wake === "H") return "heavy-twin";
      if (wake === "M") return "narrow-twin";
      return "light-single";
    }
    return "unknown";
  }

  function classFor(ac) {
    const code = typeCode(ac);
    const cat = categoryCode(ac);
    const desc = String((ac && (ac.desc || ac.model)) || "");
    const key = `${code}|${cat}|${desc}`;
    const hit = cache.get(key);
    if (hit) return hit;
    const id = classify(ac);
    cache.set(key, id);
    return id;
  }

  function get(id) {
    return LIB.get(id);
  }

  function labelFor(id) {
    if (id === "unknown") return "CLASS UNKNOWN";
    return get(id).label;
  }

  const paths = new Map();
  let canPath = false;
  try {
    if (typeof Path2D !== "undefined") {
      new Path2D("M0 0");
      canPath = true;
    }
  } catch (err) {
    canPath = false;
  }

  function pathFor(d) {
    if (!canPath) return null;
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  }

  function strokeLayer(ctx, d, scale, width, alpha, color) {
    if (!d) return;
    const path = pathFor(d);
    if (!path) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width / scale;
    ctx.stroke(path);
    ctx.restore();
  }

  function draw(ctx, id, sizePx, opts) {
    const def = get(id);
    const o = opts || {};
    const scale = Math.max(0.01, sizePx / LIB.viewBox);
    const body = pathFor(def.body);
    if (!body) return false;
    const stroke = o.stroke || "#9adb9a";
    const fill = o.fill || "#102b18";
    const outline = o.lineWidth == null ? 1 : o.lineWidth;
    ctx.save();
    // Paths live on a 0..viewBox grid. Center the airframe on the current
    // origin so scope rings and rotation share the same center.
    ctx.scale(scale, scale);
    ctx.translate(-LIB.viewBox / 2, -LIB.viewBox / 2);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    // Stroke first at double width, then fill over the inner half. The fill
    // covers every interior seam, so overlapping wings, nacelles, and
    // stabilizers read as one solid airframe.
    ctx.strokeStyle = stroke;
    ctx.lineWidth = (outline * 2) / scale;
    ctx.stroke(body);
    ctx.fillStyle = fill;
    ctx.fill(body);
    if (sizePx >= (o.detailAt == null ? 30 : o.detailAt)) {
      strokeLayer(ctx, def.detail, scale,
        o.detailWidth == null ? 0.8 : o.detailWidth,
        o.detailAlpha == null ? 0.62 : o.detailAlpha,
        o.detailStroke || "#6fb36f");
    }
    ctx.restore();
    return true;
  }

  function markup(id, level) {
    const def = get(id);
    const lvl = level == null ? 2 : level;
    let out = `<path class="shape-body" d="${def.body}"/>`;
    if (lvl >= 1) out += `<path class="shape-mid" d="${def.detail || ""}"/>`;
    return out;
  }

  root.RADAR_ICONS = { classFor, labelFor, get, draw, markup, canPath };
})();
