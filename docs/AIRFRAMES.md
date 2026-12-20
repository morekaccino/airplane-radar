# Airframe plate library

The scope, traffic rows, traffic preview, and aircraft airframe panel share one
library of top-down aircraft plates. Every plate is an original vector drawing
on a 128 x 128 grid, nose up. The library holds 99 measured type planforms for
the ICAO designators in `data.js` and 32 class planforms for fallback
classification, unknown contacts, and non-fixed-wing categories.

No image files, icon fonts, or network requests are used at runtime for the
scope, rows, and preview. The inspector `AIRFRAME` tab adds an optional local
3D model from `models/`.

## 3D airframe stage

`airframe-models.js` maps 275 ICAO type codes and class fallbacks to 116 local
glTF models in `models/fr24`, `models/fam`, `models/nasa`, and `models/fg`.
`airframe-3d.js` loads Three.js from `vendor/airframe-three.min.js` on first
Airframe open, normalizes each model by bounding box (shortest axis up, longest
axis fitted), replaces its materials with a green wireframe mesh over a dark
green fill, and renders a slow turntable with all-angle drag orbit on a
transparent canvas over a plain `--surface-2` stage. The existing SVG plate
renders until the model is ready and remains the
fallback for plate-only classes, missing models, load errors, and WebGL context
loss.

- Rotation: 0.42 rad/s whenever the Airframe tab is visible and the stage is on
  screen. Under `prefers-reduced-motion` the model holds a static view and only
  moves on user drag. Mouse, touch, and pen drags change yaw and pitch through
  all angles, pause spin while pressed, and resume on release. Double-click or
  double-tap resets the view. The canvas uses `touch-action: none`; panel
  scrolling stays available outside the canvas.
- Pausing: rAF stops only when the tab hides, the card closes, the stage leaves
  the viewport, or the page hides.
- Loading and reset: one model request per Airframe open. Closing or reopening
  the panel, changing contact, or clearing selection hides the canvas, clears
  the view, and discards the loaded model. Poll renders during an in-flight
  load do not start a second fetch.
- Mesh style: every model mesh uses a shared translucent dark-green fill,
  faint triangle wireframe, and `#00e05a` crease edges. Textures, operator
  liveries, and lighting-driven paint accents are not used.
- Model credits and licenses: `models/CREDITS.md` and `models/licenses/`.
- Upstream reference copies: `node tools/fetch-models.mjs` writes original
  formats into `models/upstream/` without touching the committed glTF files.
  FGMEMBERS conversions are committed in `models/fg`.

## Geometry

Each measured type is built from its published length and wingspan, then shaped
with family geometry for wing sweep, root and tip chord, tailplane plan, engine
placement, and wing-tip device. The table below shows the family masters and
the visible differences that survive at icon scale.

| Family | Local designators | Planform cues |
| --- | --- | --- |
| A320 family | `A319`, `A320`, `A321`, `A19N`, `A20N`, `A21N` | Length stretch, wingtip fence on ceo, curved sharklet on neo, two underwing engines |
| A220 | `BCS1`, `BCS3` | Long fuselage stretch, conventional tail, underwing engines, winglets |
| 737 family | `B733` to `B3XM` | Classic short span, NG blended winglets, MAX split winglets and larger engines |
| 747 family | `B742`, `B744`, `B748` | Forward upper-deck hump, four engines, winglets on -400, raked tips on -8 |
| 757 / 767 | `B752`, `B753`, `B762`, `B763` | Long narrow twin against widebody twin span and sweep |
| 777 | `B772`, `B77L`, `B773`, `B77W` | Large engines, long stretch, raked tips on -200LR and -300ER |
| 787 | `B788`, `B789`, `B78X` | High aspect ratio, raked tip, length stretch |
| A300 / A310 | `A306`, `A310` | Shorter widebody twin, wingtip fence |
| A330 / A340 | `A332`, `A333`, `A338`, `A339`, `A343`, `A345`, `A346` | Ceo winglet against neo sharklet, quad engines on A340, stretch |
| A350 | `A359`, `A35K` | Large curved sharklets, high sweep, large engines, length stretch |
| A380 | `A388` | Span wider than length, four engines, full-length double deck, large tailplane |
| Trijets | `MD11`, `DC10`, `L101`, `FA7X`, class `heavy-trijet`, `narrow-trijet`, `bizjet-trijet` | Two wing engines plus centre tail engine, T-tail |
| Rear-engine jets | `CRJ2` to `CRJX`, `E145`, `F100`, `F70`, `MD82` | Rear fuselage pods, swept T-tail, short to long stretch |
| E-Jets | `E170`, `E75L`, `E190`, `E195`, `E290`, `E295` | Underwing engines, conventional tail; E2 adds longer span and raked tips |
| ATR / Dash 8 / Dornier | `AT72`, `AT76`, `DH8D`, `D328` | High wing, T-tail, wing-mounted propellers |
| Turboprops | `F50`, `SB20`, `SF34`, `B190`, `JS41`, `BE20`, `B350`, `PC12` | High and low wing, propeller diameter and blade count, T-tail or conventional tail |
| Single turboprops | `C208`, `TBM9` | Nose propeller, high wing with struts on Caravan, low wing on TBM |
| Light singles | `C172`, `C182` | High wing, wing struts, nose propeller, conventional tail |
| Business jets | `C25A`, `C56X`, `C68A`, `GLF6`, `GLEX`, `E55P`, `CL30` | Rear fuselage engines, T-tail, span and sweep family differences |
| Fighters | `F16`, `F22`, `F35`, class `fighter` | Blended wing root, LERX, twin or single fin, twin nozzles, canopy |
| Bombers and flying wings | class `bomber`, `flying-wing` | Four twin engine pods; sawtooth trailing edge and buried engines |
| Military transports | `C130`, `C17`, `C5`, `K35R`, `A400`, `IL76`, `AN12`, `AN26`, class `military-transport` | High wing, four engines, T-tail or conventional tail, propeller or jet |
| Seaplanes | class `seaplane` | Twin floats, float struts, nose propeller |
| Helicopters and gyros | class `heli`, `gyro` | Teardrop cabin, tail boom, rotor disc, skids, fenestron or tail rotor |
| Drones | class `drone-quad`, `drone-fixed` | Four arms and rotors; long straight wing, V-tail, pusher propeller, sensor nose |
| Gliders | class `glider` | Very high aspect ratio, slender fuselage, T-tail, winglets |
| Lighter and other | class `balloon`, `chute`, `ultralight`, `space`, `ground` | Envelope and basket; scalloped canopy and jumper; delta trike; shuttle stack; apron vehicle |

Span and length use one uniform scale per icon, so the planform ratio matches
the type. Propellers, floats, and rotor discs are included in the fit bounds.
Relative scope sizing still comes from the class scale (`RADAR_SHAPES.scales`).

## Resolution order

`RADAR_ICONS.resolve(contact)` returns `{ kind, shape, label, code }`.
`RADAR_ICONS.classFor(contact)` stays available and returns `kind` (the label
key). Resolution runs in this order:

1. Resolve the class `kind` first, using float equipment, emitter category,
   exact type rules, model text, and local FAA-derived engine data.
2. If the kind is `unknown`, use the neutral `unknown` planform. No type code or
   engine count is guessed.
3. Use the exact ICAO type shape when its recorded class kind matches the
   resolved kind.
4. Try a matching family pattern in `FAMILY_SHAPES` whose class kind also
   matches.
5. Use the class planform for the resolved `kind`.
6. Fall back to `unknown` if no class planform exists.

Unknown contacts keep the label `CLASS UNKNOWN` and draw the neutral
`unknown` planform. `labelFor("unknown")` never names a guessed class. Float
equipment and emitter categories B1-B7 and C1-C6 override a broadcast type
code, so an A320 miscoded as C2 draws the ground vehicle and an aircraft
reported on floats draws the seaplane.

## Optical tiers

| Tier | CSS px | Construction | Layers |
| --- | --- | --- | --- |
| Compact | below 28 | Redrawn small-size master: wider wing tips, shorter minimum chords, larger pods, simple propeller blades | `body`, `parts` |
| Structural | 28 to 63 | Measured full-size planform | `body`, `parts` |
| Technical | 64 and up | Full plate with restrained technical marks | `body`, `parts`, `glass`, `lines`, `windows` |

Breakpoints live in `RADAR_ICONS.compactPx` and `RADAR_ICONS.platePx`.
`RADAR_ICONS.tierFor(sizePx)` chooses a tier. `RADAR_ICONS.markup(id, level)`
accepts `0`/`compact`, `1`/`structural`, or `2`/`plate`.

### Layers

- **body**: one closed path for fuselage, wings, tailplanes, canards, strakes,
  and booms. Drawn stroke-first then filled so overlapping parts merge into one
  contour.
- **parts**: filled, outlined pieces that sit over the body: engine nacelles,
  propellers, rotor blades and hubs, floats, struts, fins, pylons, skids, and
  vehicles or boosters.
- **glass**: intake faces and canopy or cockpit glazing. Low-opacity accent fill
  with a thin secondary keyline.
- **lines**: control-surface hinge lines, tailplane lines, propeller and rotor
  discs, spinner rings, hull centreline, and chord marks. Never carries meaning
  on its own.
- **windows**: two cabin-window rails drawn as a dashed stroke.

CSS in `index.html` sets `vector-effect: non-scaling-stroke` and pixel stroke
widths, so keylines stay crisp at every rendered size. Canvas drawing uses the
same widths in CSS pixels converted through the current scale. Linework never
appears below 64 px. `icons/index.html` includes a rendered-size ladder and a
static scope simulation.

## Class planforms

Use `RADAR_ICONS.labelFor(kind)` for display labels.

| ID | Label | Typical types |
| --- | --- | --- |
| `heavy-quad` | WIDEBODY QUADJET | A380, A340, 747, Il-96 |
| `heavy-twin` | WIDEBODY TWINJET | 777, 787, 767, A330, A350 |
| `heavy-trijet` | WIDEBODY TRIJET | MD-11, DC-10, L-1011 |
| `narrow-twin` | NARROWBODY TWINJET | 737, 757, A320 family, A220, C919 |
| `narrow-quad` | NARROWBODY QUADJET | BAe 146, Avro RJ, 707, DC-8, Il-62 |
| `regional-rear` | REGIONAL JET | CRJ, ERJ-145, Fokker 70/100 |
| `narrow-rear` | REAR-ENGINE JET | DC-9, MD-80, MD-90, 717, Tu-134 |
| `narrow-trijet` | TRIJET | 727, Tu-154, Yak-42 |
| `regional-wing` | REGIONAL JET | E-Jet, E190-E2, Superjet |
| `turboprop-high` | TURBOPROP | ATR, Dash 8, Dornier 328, MA60, An-24 |
| `turboprop-low` | TURBOPROP | Saab 340, King Air, Jetstream, Metroliner |
| `turboprop-single` | SINGLE TURBOPROP | Caravan, PC-12, TBM |
| `bizjet` | BUSINESS JET | Citation, Gulfstream, Challenger, Phenom |
| `bizjet-trijet` | BUSINESS TRIJET | Falcon 7X, 8X, 900, 50 |
| `light-single` | LIGHT SINGLE | Cessna 150-210, Piper, Cirrus, Diamond |
| `light-twin` | LIGHT TWIN | Baron, Seneca, DA42, Twin Comanche |
| `seaplane` | SEAPLANE | Beaver, Otter, PC-6 on floats, Lake |
| `fighter` | FIGHTER | F-16, F-35, Typhoon, Rafale, MiG-29 |
| `bomber` | BOMBER | B-52, B-1, Tu-95, Tu-160 |
| `flying-wing` | FLYING WING | B-2, B-21 |
| `military-transport` | MILITARY TRANSPORT | C-17, C-5, KC-135, C-130, A400M, Il-76 |
| `heli` | ROTORCRAFT | R44, Bell 407, H145, S-76, UH-60 |
| `gyro` | GYROCOPTER | MTOsport, Cavalon, Calidus |
| `drone-quad` | MULTIROTOR | DJI, Autel, generic category B6 |
| `drone-fixed` | FIXED-WING UAV | MQ-9, RQ-4, TB2 |
| `glider` | GLIDER | DG, ASW, LS, Duo Discus |
| `balloon` | BALLOON | Cameron, Aerostar |
| `chute` | PARACHUTE | Category B3 |
| `ultralight` | ULTRALIGHT | P92, CTLS, category B4 |
| `space` | SPACE VEHICLE | Shuttle, category B7 |
| `ground` | SURFACE VEHICLE | Category C1-C6 |
| `unknown` | CLASS UNKNOWN | Neutral planform for unknown or unclassified contacts |

## Files

- `icons/aircraft-shapes.js`: geometry builders, planform data for 99 types and
  32 classes, `RADAR_SHAPES` registry.
- `aircraft-icons.js`: classifier, resolver, tier selection, canvas renderer,
  SVG markup, Path2D cache.
- `icons/*.svg`: 32 class planforms.
- `icons/types/*.svg`: 99 measured type planforms.
- `icons/manifest.json`: ID, code, label, kind, file, viewBox, scale, spin, and
  sample data.
- `icons/index.html`: filterable contact sheet, size ladder, scope simulation.
- `icons/card-icons.html`: 40 card symbols and four engine glyphs.
- `tools/build-icons.cjs`: writes the SVGs, manifest, and contact sheets.
- `tools/check-icons.cjs`: validates geometry, proportions, stretch order,
  unknown and category-override resolution, markup tiers, generated files,
  sprite IDs, and engine glyphs.

Regenerate and validate:

```powershell
node tools/build-icons.cjs
node tools/check-icons.cjs
```

## Add or change a planform

1. Edit the family helper or `TYPE_PLAN` entry in `icons/aircraft-shapes.js`.
   Dimensions are metres: length, span, and fuselage width.
2. Keep the nose up and symmetric. Wing-tip, sweep, length, and engine changes
   should follow published type data, not visual guesswork.
3. Add the code to `TYPE_KIND` so the class label stays correct.
4. Add a family fallback in `FAMILY_SHAPES` in `aircraft-icons.js` when a live
   code family is well known.
5. Run the build and check commands.
6. Review the card in `icons/index.html` at 20, 28, 48, and 68 px, then inspect
   the scope simulation and the live app surfaces.

## Known limits

- The view is orthographic top-down. Dihedral, wing flex, landing gear, and
  vertical fin height do not change the planform.
- Class fallbacks share a representative planform. Engine count, wake class,
  and geometry decide the class; exact model differences need an exact entry.
- Propeller phase, engine fan faces, and link-like technical strokes are
  illustrative, not maintenance data.
- No formal human recognition study has been run. The contact sheet is the
  review surface for a small recognition check; report any ambiguous pair.
