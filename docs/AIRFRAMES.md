# Airframe silhouette library

The scope and the aircraft dossier use a local library of top-down aircraft
silhouettes. Each silhouette is an original vector path on a 64 x 64 grid. The
nose points up. The library has 30 classes. It covers airliners, regional jets,
turboprops, business jets, light aircraft, seaplanes, military aircraft,
rotorcraft, drones, gliders, balloons, and surface vehicles.

No external images, icon fonts, or network requests are used.

## Design rules

- One class is one planform. Engine count, wing position, tail type, rotor,
  propeller, floats, and fuselage proportion carry the difference.
- The body is a closed, opaque path filled with a three-stop green gradient.
  The renderer strokes the body first at double width, then fills it. The fill
  covers every interior seam, so wings, nacelles, and stabilizers merge into
  one solid airframe.
- One optional `detail` layer adds structural cues: engine fans, rotor rings,
  wing struts, float lines, and nozzle circles. There are no cabin windows,
  doors, panel lines, or blade crosses.
- The silhouette uses the radar palette. The card and preview use signal green
  on `--surface-2`. Scope contacts use `--text-2` and `--text-1`.
- Small sizes use the body only. The structural detail starts at 30 px. A 20 px
  scope contact shows one clean outline.
- Propellers use a compact spinner cone. The blades are intentionally omitted.
  The wing planform, nacelle, and class label carry the engine type.
- The scope rotates the silhouette to the aircraft track. Balloons and
  parachutes do not rotate.
- The card shows the silhouette nose up. The class label sits beside it.
- The same path renders on canvas, in the dossier, in the traffic preview, and
  in the row list. Vector output stays sharp at every resolution.

## Classes

| ID | Label | Typical types |
| --- | --- | --- |
| `heavy-quad` | Widebody quadjet | A380, A340, 747, Il-96 |
| `heavy-twin` | Widebody twinjet | 777, 787, 767, A330, A350 |
| `heavy-trijet` | Widebody trijet | MD-11, DC-10, L-1011 |
| `narrow-twin` | Narrowbody twinjet | 737, 757, A320 family, A220, C919 |
| `narrow-quad` | Narrowbody quadjet | BAe 146, Avro RJ, 707, DC-8, Il-62 |
| `narrow-rear` | Rear-engine jet | DC-9, MD-80, MD-90, 717, Tu-134 |
| `narrow-trijet` | Trijet | 727, Tu-154, Yak-42 |
| `regional-rear` | Regional jet | CRJ, ERJ-145, Fokker 70/100, ARJ21 |
| `regional-wing` | Regional jet | E-Jet, E190-E2, Superjet |
| `turboprop-high` | Turboprop | ATR, Dash 8, Dornier 328, MA60, An-24 |
| `turboprop-low` | Turboprop | Saab 340, King Air, Jetstream, Metroliner |
| `turboprop-single` | Single turboprop | Caravan, PC-12, PC-6, TBM |
| `bizjet` | Business jet | Citation, Gulfstream, Challenger, Phenom |
| `bizjet-trijet` | Business trijet | Falcon 7X, 8X, 900, 50 |
| `light-single` | Light single | Cessna 150-210, Piper, Cirrus, Diamond |
| `light-twin` | Light twin | Baron, Seneca, DA42, Twin Comanche |
| `seaplane` | Seaplane | Beaver, Otter, PC-6 on floats, Lake, CL-415 |
| `fighter` | Fighter | F-16, F-35, Typhoon, Rafale, MiG-29 |
| `bomber` | Bomber | B-52, B-1, Tu-95, Tu-160 |
| `flying-wing` | Flying wing | B-2, B-21 |
| `heli` | Rotorcraft | R44, Bell 407, H145, S-76, UH-60 |
| `gyro` | Gyrocopter | MTOsport, Cavalon, Calidus |
| `drone-quad` | Multirotor | DJI, Autel, generic category B6 |
| `drone-fixed` | Fixed-wing UAV | MQ-9, RQ-4, TB2 |
| `glider` | Glider | DG, ASW, LS, Duo Discus |
| `balloon` | Balloon | Cameron, Aerostar |
| `chute` | Parachute | Category B3 |
| `ultralight` | Ultralight | P92, CTLS, category B4 |
| `space` | Space vehicle | Shuttle, category B7 |
| `ground` | Surface vehicle | Category C1-C6 |

## Classification order

`RADAR_ICONS.classFor()` resolves one class in this order:

1. Float equipment. The FAA engine code starts with `S` or `A`, or the model
   text contains `SEAPLANE`, `FLOATPLANE`, `AMPHIBIAN`, or `ON FLOATS`.
2. Non-fixed-wing emitter categories: B1 glider, B2 balloon, B3 parachute,
   B7 space vehicle, C1-C6 surface vehicle.
3. ICAO type designator families. Examples: `A388`, `B744`, `CRJ9`, `E75L`,
   `C172`, `R44`, `MQ9`.
4. Model text families. Examples: `BOEING 737`, `AIRBUS A320`, `KING AIR`,
   `CITATION`, `ROBINSON`.
5. Remaining emitter categories. A7 rotorcraft, B6 drone, B4 ultralight.
6. Local FAA-derived engine data: count, power type, and wake category.
7. Emitter category fallback.
8. Generic narrowbody twinjet.

The classifier caches results by type code, category, and model text.

## Sizes

| Surface | Size | Detail |
| --- | --- | --- |
| Scope | 24 px x tier scale x class scale | Structural detail above 32 px |
| Traffic row | 22 px | Body only |
| Dossier, desktop and wide rail | 96 px | Body and structural detail |
| Dossier, phone | 84 px, 64 px on micro/tiny/small | Body and structural detail |
| Dossier, tablet-land 130 px rail | 46 px | Body and structural detail |
| Dossier, phone-land rail | 40 px | Body and structural detail |
| Traffic preview, laptop | 104 px | Body and structural detail |
| Traffic preview, desktop | 112 px | Body and structural detail |
| Traffic preview, wide | 120 px | Body and structural detail |
| Icon files | 512 px viewBox render | Body and structural detail |

Class scale keeps a light single smaller than a widebody. The range is 0.78 to
1.0. The scope label gap follows the silhouette half-width, so a widebody label
does not touch the wingtip.

## Files

- `icons/aircraft-shapes.js` - shape definitions and path builders. Shared by
  the browser and the generator. Exposes `window.RADAR_SHAPES`.
- `aircraft-icons.js` - classifier, canvas renderer, SVG markup, Path2D cache.
  Exposes `window.RADAR_ICONS`.
- `icons/*.svg` - one standalone file per class.
- `icons/manifest.json` - ID, label, file, viewBox, scale, spin, samples.
- `icons/index.html` - visual contact sheet and scope simulation.
- `tools/build-icons.cjs` - writes the SVG files, manifest, and contact sheet.
- `tools/check-icons.cjs` - validates shapes, generated files, and classifier
  cases.

Regenerate and validate the assets after a shape change:

```powershell
node tools/build-icons.cjs
node tools/check-icons.cjs
```

## Add a class

1. Add a definition in `icons/aircraft-shapes.js`. Build the body from
   `fuselage()`, `wing()`, `stadium()`, `thickLine()`, `rotorCross()`, or
   `spinner()`. Keep the nose at the top center.
2. Add an optional `detail` layer for structural cues only. Do not add cabin
   windows, doors, panel lines, or blade crosses.
3. Set `scale` so the class reads at the correct relative size. Set `spin` to
   false for balloons and parachutes.
4. Add a `SAMPLES` entry in `tools/build-icons.cjs`.
5. Add the type family to `TYPE_RULES` or `DESC_RULES` in
   `aircraft-icons.js`.
6. Regenerate the files and open `icons/index.html`.
7. Check the 20 px, 28 px, 40 px, and 80 px rows. Check the scope simulation.
8. Check the dossier at phone, tablet, and desktop widths. Check that the
   gradient fill hides every interior seam and that the spinner merges with
   the nose or nacelle.

## Licensing

The silhouettes are original work for this project. They use only simple
geometric primitives and hand-set control points. No third-party icon set,
photo, or trademark is copied. The aircraft names and type codes are factual
references.
