# Airplane Radar agent guide

Read this before changing the UI. The full design specification lives in
[`docs/DESIGN.md`](docs/DESIGN.md). These instructions apply to every AI agent
and every contribution.

## Product identity

Airplane Radar is a live ADS-B radar in the browser. A small Python proxy
fetches aircraft positions, airport runways, place names, callsign routes,
network location, and track history. The front end is a single page with no
build step.

The vibe is a **professional aircraft radar console with retro CRT character
and modern chrome**. Calm, precise, data-dense, and confident. It should feel
alive without looking like a game, a terminal parody, or a glassmorphism demo.

Green phosphor belongs to the scope. The surrounding chrome is a layered
near-black instrument panel. Monospace carries data. System sans carries
labels, forms, and help text. Whitespace is part of the interface, not empty
space to fill.

## Owner criteria

Every change must respect these rules:

1. Design each screen size separately. Keep one identity, but make deliberate
   choices for micro, tiny, small, phone, large phone, phone landscape, tablet,
   tablet landscape, laptop, desktop, and wide screens.
2. Pixel-level QA is mandatory. No overlap, clipping, overflow, accidental
   cramming, orphan labels, or controls that disappear at a breakpoint.
3. Use the available space on large screens. Do not center a phone-sized panel
   in a 1920 px window. Use tables, sidebars, preview panes, and whitespace with
   intent.
4. Keep the interface easy to scan and easy to operate. Hierarchy, alignment,
   touch target size, and contrast matter more than decoration.
5. Motion must feel natural and short. It must never delay work, loop for
   attention, or ignore reduced-motion preferences.
6. Aircraft information must come from the existing feed or local static data.
   Do not add API keys, paid services, mandatory accounts, or strict-rate-limit
   dependencies.
7. Prefer one more useful widget over one more permanent panel. Widgets must
   earn their space with live or locally derived data.
8. Re-check every affected size after a change. A desktop fix must not break
   the phone layout, and a phone fix must not waste the desktop layout.

## Non-negotiable design rules

### Color

| Token | Value | Use |
| --- | --- | --- |
| `--scope-bg` | `#000000` | Radar scope |
| `--surface-1` | `#0a0f0a` | App base, bars, panels |
| `--surface-2` | `#121614` | Dialog and card surfaces |
| `--surface-3` | `#1a211c` | Active navigation, raised rows |
| `--border` | `#233026` | Hairlines |
| `--border-strong` | `#35503d` | Strong control borders |
| `--text-1` | `#c9f5c9` | Primary values and headings |
| `--text-2` | `#9adb9a` | Body text |
| `--text-3` | `#6fb36f` | Labels and secondary text |
| `--text-4` | `#4e7a4e` | Separators and disabled text |
| `--signal` | `#00e05a` | Live, selected, interactive |
| `--warn` | `#ffc24b` | Stale, limited, caution |
| `--alert` | `#ff7a7a` | No signal, emergency squawk |

Saturated green is a state and interaction color. Do not use it for large
backgrounds, body copy, or every border. Never use color alone to carry state.

### Type

- Data face: `ui-monospace, "SF Mono", Menlo, Consolas, monospace`.
- UI face: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- Root font size is 100%. Sizes and line heights are rem-based so browser text
  scaling works.
- Base tokens: label 0.6875rem/0.875rem, data 0.875rem/1.125rem,
  value 1rem/1.25rem, title 1.125rem/1.5rem, section 0.6875rem/0.875rem.
- Tiers may raise the tokens. Keep line height proportional.
- Uppercase labels are short. Sentence case is allowed for help text.
- Numbers use tabular figures. Pad bearings to three digits.

### Shape and spacing

- Square corners. Radius 0 to 2 px, never soft cards.
- 1 px hairlines. Dashed hairlines only for secondary structure.
- Spacing rhythm: 4, 8, 12, 16, 20, 24, 28, 32 px.
- Primary touch targets are at least 44 px. Settings inputs and primary
  actions are 48 px.
- Dialogs have a visible border, a clear header, and a footer that never
  covers the scrollable body.
- Avoid nested cards. Use spacing, dividers, and surface shifts first.

### Forbidden

- Glass panels, frosted blur, and translucent chrome.
- Neon text glow. Glow is limited to the sweep head and selected marker.
- Constant flicker, chromatic aberration, VHS noise, and heavy vignettes.
- More permanent header readouts.
- Another permanent panel on phones.
- Auto-playing motion that is not the sweep, the settings mini scope, or the
  Airframe model turntable.
- Adding a dependency when native CSS or the Web Animations API is enough.

## Responsive model

The tier function is `window.radarTierFor(w, h)` in `index.html`.

| Tier | Width | Key layout |
| --- | --- | --- |
| `micro` | < 300 | Bars, 3 rings, nearest only, no console |
| `tiny` | 300-339 | Bars, 3 rings, one console row, no clock |
| `small` | 340-374 | Bars, 4 rings, one console row, no clock |
| `phone` | 375-429 | Bars, 4 rings, three console rows, full settings |
| `large` | 430-599 | Bars, 4 rings, three console rows |
| `phone-land` | landscape, h <= 500, w <= 1200 | Right rail, full-height scope, settings tabs |
| `tablet` | 600-899 | Corner HUD, bottom console, horizontal settings tabs |
| `tablet-land` | 900-1199 | Right rail (3 rows), settings sidebar |
| `laptop` | 1200-1599 | Right rail (8 rows), wide traffic table, settings sidebar |
| `desktop` | 1600-2199 | Right rail (10 rows), wider table, settings sidebar |
| `wide` | >= 2200 | Right rail (14 rows), widest table and settings |

### HUD

- Two-row header, maximum six items.
- Brand and live status on row one.
- Place, range, track count, and clock on row two.
- Clock is hidden on micro, tiny, and small. Keep RANGE and TRACKS labels
  visible on micro so counts never appear unlabelled.
- On micro the nearest readout shows flight identity and bearing/distance on
  two lines; the traffic button drops its word label but keeps the count.
- Coordinates live in Settings, not the header.
- At 200% text, the meta row wraps on bar tiers and status text may hide on
  tiny and micro while the status dot remains.
- Stale age appears in the status text only when stale.

### Traffic

- Phones and tablet portrait: bottom console, three rows when space allows,
  one row on short screens.
- Phone landscape and tablet landscape: right rail, three rows.
- Laptop: right rail, 8 rows. Desktop: 10 rows. Wide: 14 rows.
- Center the scope inside the space beside the rail; never hide the rail when
  that space exists. Tablet-land keeps its rail down to 900 px wide. Phone-land
  drops the rail only when the band left of it falls under 280 px, including
  400% zoom at 320x256.
- The full traffic dialog is always reachable.
- Desktop table columns: aircraft, distance/altitude, ground speed, vertical
  rate, bearing, squawk. A 320-400 px preview pane shows the focused or hovered
  row, a bearing rose, and a select action. The preview body scrolls inside the
  pane while `SELECT AIRCRAFT` stays visible at the bottom. At short laptop
  heights the preview uses compact spacing so the action and rose stay in view.
- Filters: free text over flight, type, registration, hex, squawk; AIR/GND;
  altitude band. Row order freezes while a row has focus. The focused row
  pauses its own live values.

### Selected aircraft inspector

The selected card is an adaptive aircraft inspector. The overview answers
identity, state, proximity, history, and route without switching tabs. Deeper
reference data lives in two tabs.

Reading order: identity header, situation sentence, three vitals, secondary
line, tabs, tab content, footer.

- Header: operator mark, initials, or neutral glyph, LIVE/STALE/ALERT state,
  hex, flight, type and registration, state chips, refresh, and close. One
  vertical centerline; refresh and close are matching 44 px buttons. No header
  silhouette watermark. Private operators use the neutral glyph, not
  callsign-like initials.
- Situation sentence: one plain-language line built from phase, target
  altitude, distance, bearing, and overhead or CPA projection. Prefix stale
  values with `Last known:`. Print `toward {target}` only when the target lies
  in the direction of travel. Negative barometric altitudes clamp to 0 FT.
- Vitals: altitude with trend arrow, vertical rate, and MCP target; ground
  speed with optional local trend; distance with bearing and closing, opening,
  or steady trend. Units live in the labels.
- Secondary line: track, squawk, phase.
- Tabs: `OVERVIEW`, `AIRFRAME`, `SIGNAL`. One panel visible at a time. Arrow
  keys, Home, and End move between tabs. New contact returns to OVERVIEW.
  On docked and tablet cards the relative radar and nearest airport share a
  row; at 200% text the tabs pin to the top of the scroll region, wrap across
  rows, and switching tabs scrolls the active panel below them.
- The scroll region fades its lower edge while more content remains below.
- OVERVIEW:
  - Relative radar: home centre, selected aircraft at scaled bearing and
    distance, accuracy halo only when RC is reported, two-minute track vector,
    projected CPA marker, runway-oriented airport glyph, range or scale chip,
    `RC` meta when known, and a legend for BASE, AIRPORT, 2 MIN, and CPA. Stale
    uses dashed amber halo only when RC is known; alert uses red. Scale zooms
    in for close contacts and expands for out-of-range
    contacts. Unknown type uses `CLASS UNKNOWN` and `TYPE UNKNOWN`, never a
    guessed silhouette name. Private operators use a glyph, not callsign
    initials.
  - Nearest airport: code, name, distance, bearing, runway diagram rotated to
    the best runway heading, `FINAL 04L` or `RWY 04L/22R` chip, `EST.`
    overhead or CPA when relevant. Hide chip and runway when airport data is
    unavailable.
  - Vertical profile: altitude uses the OpenSky track when available, local
    samples otherwise. Speed and distance layers use local samples and stay
    disabled until two samples exist; a visible note explains disabled layers.
    Interactive crosshair on pointer or touch drag, Arrow keys, Home/End, and
    a screen reader announcement; Escape hides hover. Hover persists across
    polls. `DATA TABLE` exposes the active series with `aria-expanded`.
    Selected altitude uses a neutral dashed line and `MCP` label, with an
    edge label and arrow when out of domain. Current value has a direct label,
    hidden at 200% text. Plot left margin adapts to measured axis label width.
  - Route: origin and destination codes with cities, airline, great-circle
    progress, remaining and total distance. Hide on 404. Show a pending line
    while loading and a limited note on 429. Label route data as callsign
    context, not a clearance.
- AIRFRAME tab: 3D airframe stage with local glTF models and SVG class
  silhouette fallback, planform grid, corner ticks, and class and type-code
  caption. Green wireframe mesh over dark fill on a transparent canvas. Drag
  orbits yaw and pitch; double-click or double-tap resets. Auto-turntable runs
  while the tab is visible and the stage is on screen, and stops under reduced
  motion. Identity block: full-width model row, then full-width operator row
  with 38 px logo or glyph, operator name, and country with flag. Engineering
  grid: wake, engines with two-tone icon, build year and age, category. Omit
  missing fields; duplicate wake, engine, and registration rows are gone.
- SIGNAL tab: source and ADS-B version, accuracy verdict, signal strength with
  five-bar meter, position age, message age, message count. Plain accuracy
  sentence derives from RC or NIC. Accuracy chips omit missing values. Onboard
  selections group QNH, MCP altitude, geometric altitude, selected heading,
  IAS, TAS, and Mach, hidden when empty. Field definitions and technical fields
  are separate collapsed disclosures. `SIL TYPE` formats `PER HOUR` or
  `PER SAMPLE`.
- Header carries a 2 px state rail in signal, warn, or alert color. Sentence
  uses the loaded place name and labels overhead and CPA as projected.
- Footer: sticky below the scroll region. Tracked time, track source, refresh
  result, copy summary, copy link. Toast appears in footer flow as a live
  region and never covers content. Route chip reads `GREAT-CIRCLE EST.` and
  keeps the footnote caveat once. Radar meta omits airport code because the
  airport widget directly below names it.
- Keep the selected contact after it leaves range or stops updating. Show
  STALE, keep the last data, and resume updates if it returns. Clear only on
  user action or a station change.
- Modes follow tier: micro through large and phone-land use a full-screen modal
  with scrim, inert background, focus trap, and focus restore; tablet uses a
  bottom-anchored modal sheet up to 680 px; tablet-land (400 px), laptop
  (420 px), desktop (540 px), and wide (620 px) use a non-modal docked right
  inspector. Phone-land at 600 px or wider uses a two-column layout: sticky
  situation column and scrolling tab content. Narrower landscape viewports,
  including 400% zoom at 320x256, use one full-screen column.
- Reset card scroll, active tab, chart layer, table, technical disclosure, and
  airframe 3D view and model when the contact changes. Never clip the close
  button.
- At 200% text, widen docked and sheet cards where space allows, stack vitals,
  radar, chart stats, and data grids to one column, move tabs to the top of the
  scroll region and wrap them, and wrap identity lines. No horizontal page or
  card scrolling.

### Settings

The settings panel follows operating-system settings patterns:

- One active section at a time. Draft values survive section switches.
- Settings dialogs fit their content height on laptop and larger. Footer
  actions align right at a compact width; primary actions use an outlined
  signal treatment, never a solid green fill.
- Laptop and larger: left sidebar, active item has a signal bar, icon, label,
  and chevron. The sidebar footer shows station and local time.
- Tablet 600-899: horizontal tabs.
- Phones and phone landscape: full screen with horizontal tabs.
- Content widths: tablet 700, tablet-land 940, laptop 1000, desktop 1120,
  wide 1400 px.
- Pane header uses the section name and one-line description.
- Radar pane includes live summary, range presets, range, sweep, pause.
- Display pane includes airports, ground traffic, label density, airport state.
- Station pane includes a live summary, latitude, longitude, geolocation, and
  a station source hint for network or shared-link stations.
- Advanced pane includes polling, source chips, and data attribution.
- Cursor pane includes the three pointer readouts. Hide it on touch.
- Apply validates all sections and switches to the section that owns the first
  error. Cancel discards.
- The large-screen pane includes a live mini scope. On phones it becomes a
  compact horizontal widget below the form. Hide it at 200% text.

### Labels and airports

- Label budget by tier: tablet 8, tablet-land 10, laptop 12, desktop 14,
  wide 16. Phones show nearest and selected only.
- Label density setting: AUTO, ALL, OFF.
- Labels follow their contact's paint. Selected and nearest labels reappear
  when the sweep clears the icon.
- Airport labels are capped separately: tablet 5, tablet-land 6, laptop 8,
  desktop 10, wide 12.
- Label placement must avoid HUD zones, airport codes, and other labels.

## Motion system

Use CSS transitions for hover and press. Use the Web Animations API for
anything toggled by `hidden` or rebuilt by JavaScript. Do not add an animation
library.

Tokens in `:root`:

- `--ease-out: cubic-bezier(.16, 1, .3, 1)`
- `--ease-in: cubic-bezier(.4, 0, 1, 1)`
- `--ease-spring: cubic-bezier(.34, 1.4, .64, 1)`
- `--dur-hover: 120ms`, `--dur-press: 80ms`, `--dur-enter: 220ms`,
  `--dur-exit: 140ms`.

Behavior:

- Dialog entrance: opacity 0 to 1, translate up 10-18 px, scale .985 to 1.
  Sheet 260 ms, full 220 ms.
- Dialog exit: opacity to 0, scale .99, 140 ms.
- Scrim: 200 ms opacity in.
- Row entrance: 180 ms, 16 ms stagger, cap 6 delays and 24 animated rows.
- Card reveal: 200 ms 8 px rise and .985 to 1 scale, keeping opacity at 1.
  Radar pulse is subtle and removed under reduced motion. Airframe turntable
  stops under reduced motion; drag orbit remains available.
- Hover: background, border, color. Press: scale .985, 80 ms.
- Sweep paint: a contact stays hidden until the beam clears its whole icon
  footprint. It then fades in over 80 ms and decays until the next sweep.
- Aircraft entry: 620 ms scale pop with a short ping at the first paint. Limit
  concurrent pings to 3.
- Beam hit: 120 ms brightness emphasis.
- Selected and nearest markers pulse slowly and subtly.
- Settings mini scope rotates once per sweep period.
- `prefers-reduced-motion` removes pop, ping, pulse, stagger, dialog
  transform, and airframe auto-turntable. Keep opacity feedback under 100 ms.

## Accessibility

- Every icon-only control has an accessible name.
- Dialogs use `role="dialog"`, `aria-modal`, a focus trap, Escape to close, and
  focus restoration.
- Background HUD and scope are `inert` while a dialog is open.
- Lists use roving tabindex. Arrow keys navigate. Enter selects. Escape clears.
- Live regions announce selection, data state, and loading changes. Do not
  announce values every frame.
- Contrast: use `--text-3` or brighter for 10-11 px text. Never use `--text-4`
  for small copy. Amber and red are reserved for state.
- Test at 200% text, 400% zoom, and forced colors. Layouts may collapse to one
  column, hide the settings aside, and scroll. They must not clip.
- Respect reduced motion in CSS and in canvas code.
- Do not put essential state in color alone.

## Data and licensing

Live data comes from the existing server routes:

- `api/` from adsb.fi.
- `track/` from OpenSky. Cache track data. A 404 means `NO HISTORY`.
- `route/` from adsbdb. Cache hits for six hours, misses for ten minutes, and
  429 for one minute. One request per callsign selection, never per poll or per
  row.
- `airports/` from OurAirports.
- `place/` from Nominatim.
- `locate` from ipwho.is, with ipapi.co as backup. Cache per IP for one day.
  Center the station on the nearest large airport within 120 NM, then the
  nearest medium airport within 40 NM.
- First open asks for device location. Denied or unavailable location uses
  `locate`. A saved device station refreshes silently while permission stays
  granted. A saved network station refreshes from the current IP on each open.
  URL coordinates win for the visit and stay out of the cookie.

Static metadata is in `data.js`:

- Airline names derived from OpenFlights airlines.dat, ODbL 1.0.
- Type, wake, and engine data derived from the FAA Aircraft Characteristics
  Database and FAA Order JO 7360.1K, US public domain.
- Registration prefixes derived from AviationShop aircraft-registration-prefixes,
  CC0 1.0.
- ICAO emitter categories are a static map.
- Airframe plates, engine glyphs, and card icons are original work for
  this project. See `docs/ICONS.md` and `docs/AIRFRAMES.md`.

Callsign route data comes from adsbdb. It is callsign context, not a live
clearance. Flight-route data is the work of David Taylor and Jim Mason; do not
redistribute it as a database. Cache it in server memory only.

Units follow the range unit: `NM` uses feet, knots, and feet per minute; `KM`
uses meters, km/h, and meters per second; `MI` uses feet, mph, and feet per
minute.

Do not add services that require an API key, account, payment, or strict
per-user rate limit. Do not add a new request per poll, per row, or per feed
refresh. The callsign route is the only per-selection lookup, and it is cached
by the server. Use the existing feed fields (`r`, `t`, `desc`, `ownOp`, `year`,
`category`) and the static tables.

Handle upstream limits gracefully:

- 429: show LIMITED, respect Retry-After, keep stale data visible.
- Empty feed: show TRAFFIC UNAVAILABLE, not NO AIRCRAFT, when data is not live.
- Track 404: show NO HISTORY.
- Track 429: show TRACK LIMITED and keep the local altitude samples.
- No aircraft: show NO AIRCRAFT IN RANGE.

## Implementation map

- `index.html`: all CSS, markup, canvas drawing, state, and interactions.
- `data.js`: static aircraft reference tables.
- `card-metrics.js`: pure phase, trend, CPA, airport, age, source, profile,
  route progress, and history series helpers.
- `airframe-models.js`: local glTF catalog, type aliases, and resolved-class
  mapping for the 3D stage.
- `airframe-3d.js`: on-demand Three.js loader, wireframe mesh styling,
  turntable, drag orbit, WebGL fallback, and reduced-motion behavior.
- `vendor/airframe-three.min.js`: local Three.js and glTF loader bundle.
- `models/`: local open-license aircraft models.
- `models/CREDITS.md`: per-model sources, changes, and licenses.
- `models/licenses/`: GPL license texts.
- `flags.js`: Twemoji country flag sprites drawn through the green filter.
- `operator-logos.js`: airline marks loaded on first selection.
- `card-icons.js`: 40-symbol original card icon sprite.
- `engine-icons.js`: four two-tone engine glyphs.
- `icons/aircraft-shapes.js`: class and measured type planforms.
- `aircraft-icons.js`: classifier, shape resolver, canvas renderer, and SVG
  markup.
- `tools/build-icons.cjs`, `tools/check-icons.cjs`: generate and validate
  icon SVGs, manifest, contact sheets, sprite IDs, and engine glyphs.
- `tools/fetch-models.mjs`: fetch upstream model reference copies into
  `models/upstream/`.
- `docs/ICONS.md`: icon system, research notes, and licensing.
- `docs/AIRFRAMES.md`: planform library and optical tiers.
- `tests/card-metrics.test.cjs`: unit tests for the metrics module.
- `tests/airframe-models.test.cjs`: model catalog and class-override tests.
- `tests/ui-contract.test.cjs`: UI source contract tests for reduced motion,
  cookie persistence, location flow, inspector layout, and assets.
- `tests/test_static.py`: static allowlist, security headers, compression, and
  ETag tests.
- `tests/test_locate.py`: network location parsing, airport snap, and cache
  tests.
- `tests/test_route.py`: callsign validation, route parsing, and cache tests.
- `tz.js`: timezone lookup.
- `serve.py`: static server and upstream proxy. Static responses are limited to
  an allowlist of front-end assets, deny source files, private paths, and
  directory listings, send security headers, compress text with gzip, and
  support ETag revalidation. `operator-logos.js` loads on first selection.
- `docs/DESIGN.md`: full design system and QA checklist.
- `docs/INSPECTOR.md`: inspector anatomy, widget contracts, state matrix,
  accessibility map, motion, teaching exercises, and Definition of Done.
- `docs/screenshot.png`: desktop reference screenshot.
- `docs/banner.svg`, `docs/logo.svg`, `logo.png`, `favicon.svg`: repository
  and share image assets.
- `.github/workflows/ci.yml`: Python compile and tests, Node tests, icon
  contract check, `/health` smoke test, and Docker build.

Useful IDs and functions:

- `#scope` canvas, `drawScope()`, `buildBase()`, `manifest` of contacts.
- `#hud`, `#trafficConsole`, `#contactCard`, `#settingsDialog`,
  `#trafficDialog`, `#rangeDialog`.
- `#consoleList`, `#trafficSheetList`, `#trafficPreview`.
- `TIERS`, `radarTierFor()`, `applyTier()`, `measure()`,
  `updateConsoleLayout()`.
- `renderTraffic()`, `renderList()`, `renderContactCard()`,
  `renderTrafficPreview()`, `renderRoute()`, `ensureRoute()`.
- `showSettingsSection()`, `openPanel()`, `applySettings()`, `initStation()`.
- Settings cookie: `airplane-radar-settings` (all preferences plus station
  source `geo`, `ip`, or `manual`). Legacy local storage migrates once.
- Share URL params: `lat`, `lon`, `hex`, `r`.

## Required QA

Before claiming a UI change is complete:

1. Run `node --check` on the extracted main script, `data.js`,
   `card-metrics.js`, and `aircraft-icons.js`. Run
   `python -m unittest discover -s tests -p "test_*.py"`,
   `node --test tests/card-metrics.test.cjs tests/airframe-models.test.cjs tests/ui-contract.test.cjs`,
   and `node tools/check-icons.cjs`.
2. Run `git diff --check`. Keep `.html`, `.css`, and `.md` files LF.
3. Test at 280x320, 320x568, 390x844, 768x1024, 844x390, 900x700,
   1024x768, 1366x768, 1600x900, 1920x1080, and 2560x1440 when the change
   affects layout.
4. Test keyboard focus, selection, Escape, dialog trap, and focus restore.
5. Test 200% text and the short-landscape layout.
6. Check document scroll width, dialog scroll, card scroll, and label overlap.
7. Test the inspector: route 200, 404, and 429 fallbacks; tab click and
   keyboard navigation; chart layers, crosshair keyboard scrub, and data table;
   modal focus trap, Escape, scrim, and focus restore; docked non-modal
   behavior; missing fields, stale, alert, and out-of-range states; airframe
   and signal tabs; copy summary and link; unit switch; selected altitude line;
   reduced motion.
8. Take a screenshot at desktop size and update `docs/screenshot.png` if the
   main view changed.
9. Confirm the local server is healthy at `/health`.

Chromium emulation is the normal verification environment. Physical iOS and
Android devices, Safari, Firefox, and real screen readers remain a separate
manual gap. State that gap plainly in the final report.

## Tone of the UI copy

Short, calm, operational. Uppercase labels, no exclamation marks, no chatbot
voice, no marketing copy. When data is missing, say what is missing and what
the app is doing. When an action fails, name the field and the valid range.
