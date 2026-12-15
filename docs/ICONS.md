# Icon system

Airplane Radar uses three original icon families. No third-party icon set ships in
the browser.

| Family | File | Grid | Use |
| --- | --- | --- | --- |
| Airframe plates | `icons/aircraft-shapes.js`, `aircraft-icons.js` | 128 x 128 | Scope contacts, rows, previews, airframe panels |
| Engine glyphs | `engine-icons.js` | 24 x 24 | Engine type beside the spec value |
| Card symbols | `card-icons.js` | 24 x 24 | Labels, chips, buttons, vitals |

The airframe library has its own specification in [`AIRFRAMES.md`](AIRFRAMES.md).
Open [`../icons/index.html`](../icons/index.html) for every airframe and
[`../icons/card-icons.html`](../icons/card-icons.html) for the card symbols and
engine glyphs.

## Airframe icons

Each airframe is a top-down technical plate with two optical constructions:

- **Compact**, below 28 px: closed silhouette and essential parts redrawn with
  wider tips, larger engines, and no fine linework.
- **Structural**, 28 to 63 px: measured planform with engines, propellers,
  rotors, floats, and struts.
- **Technical**, 64 px and up: adds intake faces, control-surface lines,
  propeller discs, rotor discs, glazing, and window rails.

All art is original. Paths use the radar palette, `currentColor` for the keyline,
and no livery, logos, text, blur, or drop shadows. Scope contacts draw through
`RADAR_ICONS.draw()`. HTML surfaces render `RADAR_ICONS.markup(id, level)`.
`RADAR_ICONS.resolve(contact)` returns both the class label key (`kind`) and the
measured drawing (`shape`). Unknown contacts draw the neutral `unknown` plate
and keep the label `CLASS UNKNOWN`.

### Integration

Load these scripts before the main inline script:

```html
<script src="engine-icons.js"></script>
<script src="data.js"></script>
<script src="icons/aircraft-shapes.js"></script>
<script src="aircraft-icons.js"></script>
<script src="card-icons.js"></script>
```

- Keep contact class label and drawing shape separate:
  `const r = RADAR_ICONS.resolve(ac); c.kind = r.kind; c.shape = r.shape;`
- Airframe SVGs use `viewBox="0 0 128 128"`.
- Paint an SVG with `svg.innerHTML = RADAR_ICONS.markup(shape, level)`.
  Use level `0` or `"compact"` under 28 px, `1` or `"structural"` under
  64 px, and `2` or `"plate"` at 64 px and above.
- Draw scope contacts with
  `RADAR_ICONS.draw(ctx, shape, sizePx, { fill, partsFill, stroke, lineWidth })`.
- Style the five layers: `.shape-body`, `.shape-parts`, `.shape-glass`,
  `.shape-lines`, `.shape-windows`. Widths are CSS pixels with
  `vector-effect: non-scaling-stroke`.
- Replace `const ENGINE_ICONS = { ... }` with
  `const ENGINE_ICONS = window.RADAR_ENGINE_ICONS || {}`.

## Engine glyphs

The four engine types use one two-tone family in `engine-icons.js`. Colors read
`--engine-bright` (fallback `#70e08c`) and `--engine-dark` (fallback `#0f3d21`).

| Key | Label | Form |
| --- | --- | --- |
| `J` | JET | Turbofan face: nacelle ring, seven swept blades, spinner |
| `T` | TURBOPROP | Four broad scimitar propeller blades and spinner |
| `P` | PISTON | Five-cylinder radial with fin cuts, crankcase, and hub |
| `E` | ELECTRIC | Segmented stator ring and bolt |

Each glyph is tested at 16, 24, and 48 px. The text label `2 x JET` always sits
beside the icon, so the glyph never carries engine count or type alone.

## Card symbols

`card-icons.js` mounts a 40-symbol sprite. All symbols use a 24 x 24 grid,
1.8 px stroke, round caps and joins, and `currentColor`. Symbol IDs did not
change, so existing markup needs no edits.

| ID | Concept | Drawing |
| --- | --- | --- |
| `ci-dist` | Distance | Open radar rings, sweep, centre contact |
| `ci-alt` | Altitude | Climb arrow over a level datum |
| `ci-gs` | Ground speed | Airspeed dial with needle and hub |
| `ci-vs` | Vertical rate | Paired up and down arrows |
| `ci-brg` | Bearing | Compass card and diamond needle |
| `ci-sqk` | Squawk | Four rounded code cells |
| `ci-trk` | Track | Heading arrow with centre line |
| `ci-age` | Age | Clock face and two hands |
| `ci-phase` | Phase | Aircraft in climb attitude |
| `ci-trend` | Trend | Two arrows pointing toward each other |
| `ci-eta` | ETA | Clock with open rim and diagonal arrow |
| `ci-airport` | Airport | Control tower with cab, mast, and base |
| `ci-runway` | Runway | Converging edges and centreline |
| `ci-route` | Route | Two waypoints joined by a right-angle course |
| `ci-operator` | Operator | Arched hangar with open bay |
| `ci-country` | Country | Pole and notched flag |
| `ci-wake` | Wake turbulence | Three curling slipstream lines |
| `ci-engine` | Engine | Fan ring, hub, and five swept blades |
| `ci-built` | Build year | Calendar with two tabs |
| `ci-hex` | Hex address | Hexagon with centre mark |
| `ci-category` | Category | Tag with punched hole |
| `ci-signal` | Signal | Four ascending bars |
| `ci-accuracy` | Accuracy | Target reticle with centre dot |
| `ci-source` | Source | Broadcast mast and two wave fronts |
| `ci-alert` | Alert | Caution triangle with exclamation mark |
| `ci-ground` | Ground | Aircraft above an apron line |
| `ci-ident` | Ident | Transponder pulse trace |
| `ci-military` | Military | Shield with chevron |
| `ci-cargo` | Cargo | Freight crate with top tape |
| `ci-stale` | Stale | Hourglass |
| `ci-live` | Live | Centre dot with two broadcast waves per side |
| `ci-copy` | Copy | Two offset sheets |
| `ci-share` | Link | Open chain link and connector |
| `ci-pin` | Location | Map pin with ring |
| `ci-info` | Info | Ring with stem and dot |
| `ci-chevron` | Disclosure | Downward chevron |
| `ci-search` | Search | Lens and handle |
| `ci-filter` | Filter | Funnel |
| `ci-close` | Close | Diagonal cross |
| `ci-refresh` | Refresh | Open ring and corner arrowhead |

Every icon-only control carries its own accessible name. Card symbols are
supporting marks beside text, so they are `aria-hidden`.

## Research basis

The design method follows published icon and display research. No study
prescribes an aircraft silhouette style, so the papers constrain the process
rather than the finished drawing.

- **Collaud, Reppa, Defayes, McDougall, Henchoz, and Sonderegger (2022),**
  "Design standards for icons: The independent role of aesthetics, visual
  complexity and concreteness in icon design and icon understanding,"
  *Displays* 74, 102290. Concreteness, complexity, and aesthetics each affect
  understanding. This is why form accuracy comes first and detail is rationed.
- **Shao, Che, and Lu (2023),** "Research on visual size and visual alignment
  optimization of icon set design," *Displays* 80, 102571. Visual size and
  alignment need per-glyph tuning. This led to optical compact masters and
  per-family scale rather than uniform downscaling.
- **Friedman-Berg, Allendoerfer, and Deshmukh (2010),** "Developing Target
  Symbicons for the Future Terminal Air Traffic Control Environment," *Proceedings
  of the Human Factors and Ergonomics Society Annual Meeting* 54(1). Target
  symbols in controller displays must stay legible under load and be tested with
  operators. The review sheet keeps labels visible beside every contact.
- **Ngo, Vu, Thorpe, Battiste, and Strybel (2012),** "Intuitiveness of Symbol
  Features for Air Traffic Management," *Proceedings of the Human Factors and
  Ergonomics Society Annual Meeting* 56(1). Symbol features need intuitive,
  conventional meaning. The card set extends familiar radar concepts (sweep,
  reticle, compass, pulse) instead of inventing new metaphors.
- **Schroder and Ziefle (2006),** "Icon design on small screens: Effects of
  miniaturization on speed and accuracy in visual search." Miniaturization costs
  search speed and accuracy. Compact shapes are therefore drawn and checked at
  their real sizes: 16, 20, 22, and 24 px.
- **Krause et al. (2016),** "The Unreasonable Effectiveness of Noisy Data for
  Fine-Grained Recognition." Fine-grained aircraft distinctions depend on
  localized part cues. Engines, wing tips, tailplanes, and rotors appear only
  once the rendered size can resolve them.

## Verification

Run these commands after changing any icon:

```powershell
node tools/build-icons.cjs
node tools/check-icons.cjs
```

`check-icons.cjs` validates path tokens, closed filled subpaths, viewBox bounds,
centring, compact-tier layer rules, span and length proportions and stretch
order for measured types, all local type resolutions, category-override and
unknown-contact handling, classifier cases, sprite IDs, generated SVG files,
and contact sheet credits.

Manual checks still cover the parts automation cannot judge:

- Recognition at 16-24 px on scope contacts while rotated.
- No merged wing, tail, or engine shapes at compact size.
- No detached or floating engine pods at structural size.
- Clear differences among confusable neighbours: A320 against 737, A330 against
  A350, 767 against 787, CRJ against E-Jet, ATR against Dash 8.
- Readability on the scope, traffic rows, previews, and airframe panel at every
  UI tier and at 200% text.

## Sources and licensing

All airframe plates, engine glyphs, and card symbols are original work for
Airplane Radar. Type dimensions and planform facts come from published
manufacturer specifications and public aircraft references; they are used for
proportion only. No manufacturer drawing, photograph, third-party icon, or
trademark artwork is traced or redistributed. Aircraft names and ICAO type codes
are factual references.

The earlier Tabler Icons (MIT) and Lucide Icons (ISC) sprite has been replaced in
full. Their license files are removed from the repository.
