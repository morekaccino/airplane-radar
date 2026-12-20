/*
 * Airplane Radar 3D airframe model catalog.
 * Maps contact type/shape resolution to a local glTF model.
 * Works in the browser and in Node tests.
 *
 * Model files carry their own licenses (GPL-2.0, public domain). See
 * models/CREDITS.md and models/licenses/.
 */
(function () {
  "use strict";
  const root = typeof window !== "undefined" ? window : globalThis;

  const FR24 = { credit: "Flightradar24/fr24-3d-models, GPL-2.0, derived from FlightGear/FGMEMBERS" };
  const FAM = { credit: "FlightAirMap-3dmodels glTF2, GPL-2.0, derived from FGMEMBERS" };
  const NASA = { credit: "NASA Airborne Science 3D Models, public domain" };

  const MODELS = {};
  function add(dir, ids, meta) {
    for (const id of ids) {
      MODELS[id] = {
        file: `models/${dir}/${id}.glb`,
        credit: meta.credit,
        license: meta.license,
        source: meta.source,
      };
    }
  }

  add("fr24", [
    "a318", "a319", "a320", "a321", "a332", "a333", "a343", "a346", "a359", "a380",
    "ask21", "atr42", "b736", "b737", "b738", "b739", "b744", "b748", "b752", "b753",
    "b762", "b763", "b764", "b772", "b773", "b788", "b789", "bae146", "beluga",
    "citation", "crj700", "crj900", "cs100", "cs300", "e170", "e190", "heli", "pa28", "q400",
  ], { credit: FR24.credit, license: "GPL-2.0", source: "https://github.com/Flightradar24/fr24-3d-models" });

  add("fam", [
    "sr22", "c182", "c208", "c421", "c550", "pc12", "at75", "b407", "b707", "t134",
    "e145", "crj2", "dr40", "pa18", "pa22", "pa32", "dhc4", "pc21", "ec35", "gazl",
    "md11", "p40",
  ], { credit: FAM.credit, license: "GPL-2.0", source: "https://github.com/Ysurac/FlightAirMap-3dmodels" });

  const FG = {
    credit: "FGMEMBERS (FlightGear), GPL-2.0/3.0, converted to glTF and optimized",
    license: "GPL-2.0", source: "https://github.com/FGMEMBERS",
  };
  add("fg", [
    "il76", "da42", "c337", "tb10", "b206", "ka50", "b350", "mi24", "su27",
    "mig29", "yak130", "mig31", "c172", "tu154", "an24", "yak40", "an12", "an22",
    "c561", "fa50", "g550", "do228", "dh8a", "f100", "f22", "f35", "a400", "c5",
    "b1", "b52", "harrier", "rafale",
    "c150", "c152", "b712", "b722", "l1011", "a300", "d328", "r44", "b430", "as50",
    "be35", "f15", "f16", "f18", "a10", "t38", "pc9", "c750",
  ], FG);

  add("nasa", ["b200", "dhc6", "c130", "g5", "dc8"], {
    credit: NASA.credit, license: "Public domain", source: "https://airbornescience.nasa.gov/content/3D_Models_Gallery",
  });

  // Measured ICAO type designators (the 99 shape codes) and extra GA, Russian,
  // military, and helicopter codes seen in live feeds.
  const TYPE_MODELS = {
    // Airbus
    A19N: "a319", A20N: "a320", A21N: "a321", A318: "a318", A319: "a319", A320: "a320", A321: "a321",
    A3ST: "beluga",
    A306: "a300", A310: "a300", A332: "a332", A333: "a333", A338: "a332", A339: "a333",
    A343: "a343", A345: "a343", A346: "a346", A359: "a359", A35K: "a359", A388: "a380",
    BCS1: "cs100", BCS3: "cs300",
    // Boeing
    B733: "b737", B734: "b737", B735: "b737", B736: "b736", B737: "b737", B738: "b738",
    B739: "b739", B37M: "b738", B38M: "b738", B39M: "b739", B3XM: "b739",
    B742: "b744", B744: "b744", B748: "b748",
    B752: "b752", B753: "b753", B762: "b762", B763: "b763", B764: "b764",
    B772: "b772", B77L: "b772", B773: "b773", B77W: "b773",
    B788: "b788", B789: "b789", B78X: "b789", B707: "b707",
    B712: "b712", B721: "b722", B722: "b722", B727: "b722",
    // Regionals and turboprops
    CRJ1: "crj2", CRJ2: "crj2", CRJ7: "crj700", CRJ9: "crj900", CRJX: "crj900",
    E135: "e145", E145: "e145", E170: "e170", E75L: "e170", E190: "e190", E195: "e190",
    E290: "e190", E295: "e190",
    AT43: "atr42", AT45: "atr42", AT72: "at75", AT75: "at75", AT76: "at75",
    DH8A: "dh8a", DH8B: "dh8a", DH8C: "dh8a", DH8D: "q400",
    F50: "at75", F70: "f100", F100: "f100", SB20: "at75", SF34: "d328",
    D228: "do228", D328: "d328", J328: "d328", E120: "d328", DHC4: "dhc4", DHC6: "dhc6",
    B190: "b200", JS41: "d328", SU95: "e190", A148: "e190",
    // General aviation and business
    SR20: "sr22", SR22: "sr22", S22T: "sr22",
    C150: "c150", C152: "c152", C172: "c172", C177: "c182", C182: "c182", C82R: "c182",
    C206: "c208", C208: "c208", C210: "c421", C310: "c421", C337: "c337", C340: "c421",
    C402: "c421", C414: "c421", C421: "c421",
    C25A: "citation", C25B: "citation", C25C: "citation", C25M: "citation", C510: "citation", C525: "citation",
    C550: "c550", C55B: "c550", C560: "c561", C56X: "c561", C680: "c550", C68A: "c550",
    C700: "c750", C750: "c750",
    GLF3: "g550", GLF4: "g550", GLF5: "g5", GLF6: "g550", GLEX: "g550", GALX: "g550", GL5T: "g550", GL7T: "g550",
    E45: "e145", E45X: "e145", E75S: "e170", E50P: "citation", E55P: "citation", E550: "c750",
    F2TH: "fa50", F900: "fa50", H25B: "c550", LJ35: "c561", LJ45: "c561", LJ60: "c561", LJ75: "c561",
    CL30: "c750", CL35: "c750", CL60: "g550", C604: "g550",
    FA50: "fa50", FA7X: "fa50",
    PC12: "pc12", PC24: "citation", TBM7: "pc12", TBM8: "pc12", TBM9: "pc12",
    BE20: "b200", B200: "b200", B350: "b350", B300: "b350", BE30: "b350",
    BE33: "be35", BE35: "be35", BE36: "be35", BE40: "b350", BE58: "b350", BE9L: "b350", BE99: "b350",
    TB10: "tb10", TB20: "tb10", TB21: "tb10",
    PA18: "pa18", PA22: "pa22", PA28: "pa28", P28A: "pa28", P28B: "pa28", PA32: "pa32",
    P32R: "pa32", PA44: "da42", PA46: "pa32",
    DR40: "dr40", DA40: "dr40", DV20: "dr40", DA42: "da42",
    PC7: "pc9", PC9: "pc9", PC21: "pc21", P40: "p40", P40N: "p40", P51: "p40",
    AT6: "p40", T6: "pc9", T28: "p40",
    // Russian and Eastern
    T134: "t134", TU34: "t134", TU3: "t134",
    TU54: "tu154", TU5: "tu154", T154: "tu154",
    AN24: "an24", AN26: "an24", AN12: "an12", AN22: "an22",
    YK40: "yak40", YK42: "yak40", Y130: "yak130", SU27: "su27", SU30: "su27",
    MG29: "mig29", MG31: "mig31", KA50: "ka50", KA52: "ka50", MI24: "mi24", MI35: "mi24",
    // Military and transport
    C130: "c130", C30J: "c130", C17: "c130", C5: "c5", C5M: "c5", A400: "a400", K35R: "b707",
    F22: "f22", F35: "f35", F35A: "f35", F35B: "f35", F35C: "f35", F16: "f16", F15: "f15", F18: "f18",
    A10: "a10", T38: "t38", B1: "b1", B1B: "b1", B52: "b52", HAR: "harrier", GR9: "harrier", RFAL: "rafale",
    IL76: "il76", DC8: "dc8", DC85: "dc8", DC86: "dc8", DC87: "dc8",
    B461: "bae146", RJ85: "bae146", RJ1H: "bae146", BA46: "bae146",
    MD82: "crj900", MD83: "crj900", MD87: "crj900", MD88: "crj900", MD90: "crj900",
    MD11: "md11", DC10: "md11", L101: "l1011", L1011: "l1011",
    // Rotorcraft and glider
    EC35: "ec35", EC45: "ec35", EC30: "ec35", EC20: "ec35", H135: "ec35",
    B407: "b407", B429: "b430", B430: "b430", B206: "b206", B06: "b206",
    R44: "r44", R22: "r44", R66: "r44", H500: "b407",
    GAZL: "gazl", AS50: "as50", AS55: "as50", AS65: "ec35", ASK2: "ask21",
    // Cirrus, Diamond, and others that fall into classes
    A5: "c182", ULAC: "c182", CH70: "c182",
  };

  // Class fallbacks when the contact type is missing or unmapped.
  const CLASS_MODELS = {
    "heavy-quad": "a380", "heavy-twin": "a333", "heavy-trijet": "md11",
    "narrow-twin": "a320", "narrow-quad": "bae146", "regional-rear": "crj900",
    "narrow-rear": "crj900", "narrow-trijet": "md11", "regional-wing": "e190",
    "turboprop-high": "at75", "turboprop-low": "pc12", "turboprop-single": "pc12",
    "bizjet": "c550", "bizjet-trijet": "citation", "light-single": "c182",
    "light-twin": "c421", "seaplane": "dhc6", "military-transport": "c130",
    "fighter": "f22", "bomber": "b52", "heli": "heli", "gyro": "gazl", "glider": "ask21", "ultralight": "pa18",
  };

  function modelFor(info) {
    const type = String((info && info.type) || "").toUpperCase().trim();
    const shapeRaw = String((info && info.shape) || "").trim();
    const shape = shapeRaw.toUpperCase();
    const shapeKey = shapeRaw.toLowerCase();
    const kind = String((info && info.kind) || "").trim();
    const shapeId = shape ? (TYPE_MODELS[shape] || CLASS_MODELS[shapeKey] || null) : null;
    const kindId = kind ? (CLASS_MODELS[kind] || CLASS_MODELS[kind.toLowerCase()] || null) : null;
    const typeId = type ? (TYPE_MODELS[type] || null) : null;
    let id = shape ? shapeId : (kind ? kindId : typeId);
    if (id && !MODELS[id]) id = null;
    const model = id ? MODELS[id] : null;
    const exact = Boolean(id && ((shape && TYPE_MODELS[shape] === id) || (!shape && !kind && type && TYPE_MODELS[type] === id)));
    return model ? { id, ...model, exact } : null;
  }

  const api = { MODELS, TYPE_MODELS, CLASS_MODELS, modelFor };
  root.RADAR_AIRFRAME_MODELS = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
