/*
 * Static aircraft reference data.
 * Airline names derived from OpenFlights airlines.dat (ODbL 1.0).
 * Type designators and wake/engine data derived from the FAA Aircraft
 * Characteristics Database and FAA Order JO 7360.1K (US public domain).
 * Registration prefixes derived from AviationShop/aircraft-registration-prefixes
 * (CC0 1.0). No network access is used.
 */
(() => {
  "use strict";

  // ICAO callsign prefix -> airline name.
  const AIRLINES = {
    AAL: "American Airlines", UAL: "United Airlines", DAL: "Delta Air Lines",
    SWA: "Southwest Airlines", JBU: "JetBlue", ASA: "Alaska Airlines",
    NKS: "Spirit Airlines", FFT: "Frontier Airlines", ACA: "Air Canada",
    WJA: "WestJet", BAW: "British Airways", VIR: "Virgin Atlantic",
    EZY: "easyJet", EXS: "Jet2", RYR: "Ryanair", EIN: "Aer Lingus",
    KLM: "KLM", AFR: "Air France", DLH: "Lufthansa", IBE: "Iberia",
    VLG: "Vueling", ITY: "ITA Airways", IRA: "Iran Air", SWR: "Swiss", SAS: "Scandinavian Airlines",
    NAX: "Norwegian", FIN: "Finnair", WZZ: "Wizz Air", LOT: "LOT Polish Airlines",
    THY: "Turkish Airlines", UAE: "Emirates", ETD: "Etihad Airways",
    QTR: "Qatar Airways", SVA: "Saudia", RAM: "Royal Air Maroc",
    ETH: "Ethiopian Airlines", KQA: "Kenya Airways", SAA: "South African Airways",
    SIA: "Singapore Airlines", CPA: "Cathay Pacific", CAL: "China Airlines",
    EVA: "EVA Air", CCA: "Air China", CES: "China Eastern", CSN: "China Southern",
    CHH: "Hainan Airlines", CXA: "XiamenAir", JAL: "Japan Airlines",
    ANA: "All Nippon Airways", KAL: "Korean Air", AAR: "Asiana Airlines",
    AIC: "Air India", IGO: "IndiGo", THA: "Thai Airways", MAS: "Malaysia Airlines",
    AXM: "AirAsia", PAL: "Philippine Airlines", HVN: "Vietnam Airlines",
    VJC: "VietJet Air", QFA: "Qantas", JST: "Jetstar", VOZ: "Virgin Australia",
    ANZ: "Air New Zealand", AMX: "Aeromexico", VOI: "Volaris",
    TAM: "LATAM Brasil", GLO: "GOL", AZU: "Azul", AVA: "Avianca",
    FDX: "FedEx Express", UPS: "UPS Airlines", GTI: "Atlas Air",
    CLX: "Cargolux", BOX: "AeroLogic", SKW: "SkyWest", RPA: "Republic Airways",
    EDV: "Endeavor Air", ENY: "Envoy Air", JIA: "PSA Airlines",
    AWI: "Air Wisconsin", QXE: "Horizon Air", GJS: "GoJet Airlines",
  };

  // ICAO type designator -> [model, wake category, engine code].
  // Engine code: L/M/H landplane, S seaplane, A amphibian + count + J/T/P/E.
  const TYPES = {
    A19N: ["Airbus A319neo", "M", "L2J"], A20N: ["Airbus A320neo", "M", "L2J"],
    A21N: ["Airbus A321neo", "M", "L2J"], A319: ["Airbus A319", "M", "L2J"],
    A320: ["Airbus A320", "M", "L2J"], A321: ["Airbus A321", "M", "L2J"],
    A306: ["Airbus A300-600", "H", "L2J"], A310: ["Airbus A310", "H", "L2J"],
    A332: ["Airbus A330-200", "H", "L2J"], A333: ["Airbus A330-300", "H", "L2J"],
    A338: ["Airbus A330-800", "H", "L2J"], A339: ["Airbus A330-900", "H", "L2J"],
    A343: ["Airbus A340-300", "H", "L4J"], A345: ["Airbus A340-500", "H", "L4J"],
    A346: ["Airbus A340-600", "H", "L4J"], A359: ["Airbus A350-900", "H", "L2J"],
    A35K: ["Airbus A350-1000", "H", "L2J"], A388: ["Airbus A380-800", "J", "L4J"],
    BCS1: ["Airbus A220-100", "M", "L2J"], BCS3: ["Airbus A220-300", "M", "L2J"],
    B733: ["Boeing 737-300", "M", "L2J"], B734: ["Boeing 737-400", "M", "L2J"],
    B735: ["Boeing 737-500", "M", "L2J"], B736: ["Boeing 737-600", "M", "L2J"],
    B737: ["Boeing 737-700", "M", "L2J"], B738: ["Boeing 737-800", "M", "L2J"],
    B739: ["Boeing 737-900", "M", "L2J"], B37M: ["Boeing 737 MAX 7", "M", "L2J"],
    B38M: ["Boeing 737 MAX 8", "M", "L2J"], B39M: ["Boeing 737 MAX 9", "M", "L2J"],
    B3XM: ["Boeing 737 MAX 10", "M", "L2J"], B742: ["Boeing 747-200", "H", "L4J"],
    B744: ["Boeing 747-400", "H", "L4J"], B748: ["Boeing 747-8", "H", "L4J"],
    B752: ["Boeing 757-200", "M", "L2J"], B753: ["Boeing 757-300", "M", "L2J"],
    B762: ["Boeing 767-200", "H", "L2J"], B763: ["Boeing 767-300", "H", "L2J"],
    B772: ["Boeing 777-200", "H", "L2J"], B77L: ["Boeing 777-200LR", "H", "L2J"],
    B773: ["Boeing 777-300", "H", "L2J"], B77W: ["Boeing 777-300ER", "H", "L2J"],
    B788: ["Boeing 787-8", "H", "L2J"], B789: ["Boeing 787-9", "H", "L2J"],
    B78X: ["Boeing 787-10", "H", "L2J"], CRJ2: ["Bombardier CRJ-200", "M", "L2J"],
    CRJ7: ["Bombardier CRJ-700", "M", "L2J"], CRJ9: ["Bombardier CRJ-900", "M", "L2J"],
    CRJX: ["Bombardier CRJ-1000", "M", "L2J"], E145: ["Embraer ERJ-145", "M", "L2J"],
    E170: ["Embraer E170", "M", "L2J"], E75L: ["Embraer E175", "M", "L2J"],
    E190: ["Embraer E190", "M", "L2J"], E195: ["Embraer E195", "M", "L2J"],
    E290: ["Embraer E190-E2", "M", "L2J"], E295: ["Embraer E195-E2", "M", "L2J"],
    AT72: ["ATR 72", "M", "L2T"], AT76: ["ATR 72-600", "M", "L2T"],
    DH8D: ["Bombardier Dash 8-400", "M", "L2T"], C172: ["Cessna 172 Skyhawk", "L", "L1P"],
    C182: ["Cessna 182 Skylane", "L", "L1P"], C208: ["Cessna 208 Caravan", "L", "L1T"],
    PC12: ["Pilatus PC-12", "L", "L1T"], TBM9: ["Daher TBM 900", "L", "L1T"],
    BE20: ["Beechcraft King Air 200", "L", "L2T"], B350: ["Beechcraft King Air 350", "L", "L2T"],
    C25A: ["Cessna Citation CJ2", "L", "L2J"], C56X: ["Cessna Citation Excel", "M", "L2J"],
    C68A: ["Cessna Citation Latitude", "M", "L2J"], GLF6: ["Gulfstream G650", "M", "L2J"],
    GLEX: ["Bombardier Global 6000", "M", "L2J"], E55P: ["Embraer Phenom 300", "M", "L2J"],
    CL30: ["Bombardier Challenger 300", "M", "L2J"], FA7X: ["Dassault Falcon 7X", "M", "L3J"],
    C130: ["Lockheed C-130 Hercules", "M", "L4T"], C17: ["Boeing C-17 Globemaster", "H", "L4J"],
    C5: ["Lockheed C-5 Galaxy", "H", "L4J"], K35R: ["Boeing KC-135 Stratotanker", "H", "L4J"],
    A400: ["Airbus A400M", "H", "L4T"], IL76: ["Ilyushin Il-76", "H", "L4J"],
    AN12: ["Antonov An-12", "M", "L4T"], AN26: ["Antonov An-26", "M", "L2T"],
    SU95: ["Sukhoi Superjet 100", "M", "L2J"], A148: ["Antonov An-148", "M", "L2J"],
    MD82: ["McDonnell Douglas MD-82", "M", "L2J"], MD11: ["McDonnell Douglas MD-11", "H", "L3J"],
    DC10: ["McDonnell Douglas DC-10", "H", "L3J"], L101: ["Lockheed L-1011 TriStar", "H", "L3J"],
    B461: ["BAe 146-100", "M", "L4J"], RJ85: ["Avro RJ85", "M", "L4J"],
    F100: ["Fokker 100", "M", "L2J"], F70: ["Fokker 70", "M", "L2J"],
    F50: ["Fokker 50", "M", "L2T"], SB20: ["Saab 2000", "M", "L2T"],
    D328: ["Dornier 328", "M", "L2T"], SF34: ["Saab 340", "M", "L2T"],
    DHC6: ["De Havilland Twin Otter", "L", "L2T"], B190: ["Beechcraft 1900", "M", "L2T"],
    JS41: ["BAe Jetstream 41", "M", "L2T"],
  };

  const COUNTRIES = {
    US: "United States", CA: "Canada", MX: "Mexico", BR: "Brazil",
    AR: "Argentina", CL: "Chile", CO: "Colombia", PE: "Peru",
    GB: "United Kingdom", IE: "Ireland", FR: "France", DE: "Germany",
    ES: "Spain", PT: "Portugal", IT: "Italy", NL: "Netherlands",
    BE: "Belgium", LU: "Luxembourg", CH: "Switzerland", AT: "Austria",
    DK: "Denmark", SE: "Sweden", NO: "Norway", FI: "Finland",
    IS: "Iceland", PL: "Poland", CZ: "Czechia", SK: "Slovakia",
    HU: "Hungary", RO: "Romania", BG: "Bulgaria", GR: "Greece",
    TR: "Türkiye", RU: "Russia", UA: "Ukraine", IR: "Iran", AE: "United Arab Emirates",
    QA: "Qatar", SA: "Saudi Arabia", IL: "Israel", EG: "Egypt",
    MA: "Morocco", ZA: "South Africa", ET: "Ethiopia", KE: "Kenya",
    IN: "India", PK: "Pakistan", BD: "Bangladesh", LK: "Sri Lanka",
    CN: "China", HK: "Hong Kong", MO: "Macao", TW: "Taiwan",
    JP: "Japan", KR: "South Korea", SG: "Singapore", MY: "Malaysia",
    ID: "Indonesia", TH: "Thailand", VN: "Vietnam", PH: "Philippines",
    AU: "Australia", NZ: "New Zealand", BM: "Bermuda",
  };

  // Longest match wins. Ordered by descending length.
  const REG_PREFIXES = [
    ["B-H", "HK"], ["B-M", "MO"], ["B-", "TW"], ["VP-B", "BM"],
    ["XA", "MX"], ["PP", "BR"], ["PR", "BR"], ["PT", "BR"], ["LV", "AR"],
    ["CC", "CL"], ["HK", "CO"], ["OB", "PE"], ["EI", "IE"], ["EC", "ES"],
    ["CS", "PT"], ["PH", "NL"], ["OO", "BE"], ["LX", "LU"], ["HB", "CH"],
    ["OE", "AT"], ["OY", "DK"], ["SE", "SE"], ["LN", "NO"], ["OH", "FI"],
    ["TF", "IS"], ["SP", "PL"], ["OK", "CZ"], ["OM", "SK"], ["HA", "HU"],
    ["YR", "RO"], ["LZ", "BG"], ["SX", "GR"], ["TC", "TR"], ["RA", "RU"],
    ["UR", "UA"], ["EP", "IR"], ["A6", "AE"], ["A7", "QA"], ["HZ", "SA"], ["4X", "IL"],
    ["SU", "EG"], ["CN", "MA"], ["ZS", "ZA"], ["ET", "ET"], ["5Y", "KE"],
    ["VT", "IN"], ["AP", "PK"], ["S2", "BD"], ["4R", "LK"], ["B", "CN"],
    ["JA", "JP"], ["HL", "KR"], ["9V", "SG"], ["9M", "MY"], ["PK", "ID"],
    ["HS", "TH"], ["VN", "VN"], ["RP", "PH"], ["VH", "AU"], ["ZK", "NZ"],
    ["N", "US"], ["C", "CA"], ["G", "GB"], ["F", "FR"], ["D", "DE"],
    ["I", "IT"],
  ];

  const CATEGORIES = {
    A1: "LIGHT", A2: "SMALL", A3: "LARGE", A4: "HIGH VORTEX", A5: "HEAVY",
    A6: "HIGH PERFORMANCE", A7: "ROTORCRAFT", B1: "GLIDER", B2: "LIGHTER THAN AIR",
    B3: "PARACHUTIST", B4: "ULTRALIGHT", B6: "UAV", B7: "SPACE VEHICLE",
    C1: "SURFACE EMERGENCY", C2: "SURFACE SERVICE", C3: "POINT OBSTACLE",
    C4: "CLUSTER OBSTACLE", C5: "LINE OBSTACLE", C6: "SURFACE UNKNOWN",
  };

  window.RADAR_DATA = { AIRLINES, TYPES, COUNTRIES, REG_PREFIXES, CATEGORIES };
})();
