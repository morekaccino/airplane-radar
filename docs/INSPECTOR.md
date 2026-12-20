# Aircraft Inspector: design and engineering guide

This document is the teaching reference for the selected-aircraft inspector in
`index.html`. It records the information model, widget contracts, interaction
rules, accessibility requirements, and the reasoning behind decisions. Read
`DESIGN.md` first for the global visual system and `AGENTS.md` for the hard
rules.

## 1. North star

The inspector is an instrument panel, not a data sheet.

A first-time user should answer five questions within one viewport or one
scroll:

1. What aircraft is this?
2. Where is it relative to base?
3. What is it doing now?
4. What will it do next?
5. Is the data trustworthy?

An enthusiast should be able to explain every derived value without leaving
the panel.

Design principles:

- **Glance first, teach on demand.** Overview answers common questions. Tabs
  and collapsed disclosures hold reference data.
- **Truth over polish.** Never invent a class, accuracy ring, or estimate.
  Label projections and unknowns.
- **Instruments, not dashboards.** Every visual encodes live or locally derived
  data. Remove decoration that does not carry meaning.
- **Calm by default, unmistakable in alert.** Reserve red and amber for state,
  following flight deck color conventions.
- **Accessible by construction.** Keyboard, touch, 200% text, forced colors,
  reduced motion, and screen readers are release criteria.

## 2. Reading order and anatomy

```
Identity header: state rail, logo or glyph, flight, type/reg, chips, refresh, close
Situation sentence: plain-language summary with base place name and projections
Vitals: altitude + target, ground speed + trend, distance + bearing + closure
Secondary line: track, squawk, phase
Tabs: OVERVIEW | AIRFRAME | SIGNAL
OVERVIEW
  Situation: relative radar widget + nearest airport widget
  Vertical profile: layer controls, chart, stats, table, source meta
  Route: origin/destination, progress, remaining, caveat
AIRFRAME
  3D airframe stage with SVG plate fallback, tags, spec list, footnote
SIGNAL
  Source and signal summary, accuracy sentence and chips, onboard selections,
  field definitions disclosure, technical fields disclosure
Sticky footer: tracked meta, copy summary, copy link, toast in flow
```

The header and footer stay fixed. Only `.ci-scroll` scrolls. Tabs stick to the
top of the scroll region.

## 3. Research basis

- **Shneiderman, The Eyes Have It (1996):** overview first, details on demand.
  Overview carries identity, situation, profile, and route. Raw fields move
  into a disclosure.
- **Endsley, situation awareness (1995):** values support perception, the
  sentence and trends support comprehension, overhead and CPA estimates support
  projection.
- **Wickens and Carswell, proximity compatibility (1995):** variables used
  together sit together. Altitude, vertical rate, and target stay together;
  distance, bearing, and closure stay together.
- **Cleveland and McGill, graphical perception:** position along a common
  scale is decoded most accurately. Use one y-axis per layer. Avoid dual-axis
  overlays, area bubbles, and gauges. Direct labels reduce visual lookup.
- **Tufte, sparklines:** word-sized graphics stay attached to the number they
  explain. Do not add sparklines that duplicate a visible chart.
- **FAA AC 25-11B and 14 CFR 25.1322:** red, amber, and yellow are reserved for
  warning and caution. Color never carries state alone. The MCP target line is
  neutral because a target is a reference, not caution.
- **WAI-ARIA APG Dialog and Tabs patterns:** initial focus inside semantic
  content, contained tab order, focus restored to the opener, roving tabindex
  for tabs.
- **Microsoft Inclusive Design:** solve for exclusion, extend to everyone.
  Add plain-language definitions, visible explanations for disabled controls,
  and forced-colors support.
- **Material 3 motion:** short spatial transitions, asymmetric enter and exit,
  and reduced-motion equivalents.
- **Flighty / Apple Design Award:** glanceable status and graceful degradation.
  Keep the obvious obvious and make failure states trustworthy.

## 4. Color and state discipline

- `--signal` green: live state, selection, interactive focus, current data.
- `--warn` amber: stale data, limited upstream, route lookup limit, warnings.
- `--alert` red: emergency squawk, alert state.
- `--text-2` neutral dashed line: MCP target reference, not an alert.
- Header state rail: 2 px top line in signal, warn, or alert color. Always
  paired with the state word and dot color.
- Stale: state word, amber dot, header rail, sentence prefix `Last known:`,
  radar dashed amber halo when RC is known, radar amber marker.
- Alert: state word, red rail, alert chip and squawk color, red radar marker
  and CPA marker.

Contrast: `--text-3` passes 4.5:1 on both surfaces. `--text-4` is for disabled
controls only.

## 5. Widget contracts

### Identity header

- One centerline: logo tile (44 px), copy block, and action cluster all share
  the same vertical center. Header padding is 12 px block and `--ci-pad`
  inline. No silhouette watermark; the airplane motif belongs to the Airframe
  stage and radar marker.
- Operator logo from local `operator-logos.js` when available.
- Fallback: initials from real operator words. Private or unknown operators
  use the neutral aircraft glyph, never callsign-like strings such as `N12`.
- Callsign, type and registration, state chips only.
- Refresh and close are matching 44 px buttons with 4 px gap and centered
  18 px glyphs (ring 28 px for refresh). Both share hover, focus, and border
  treatment. The ring counts down to the next poll; accessible name includes
  the flight and busy state.
- At 200% text the action cluster aligns to the start of the wrapped copy
  block.

### Situation sentence

- Deterministic, no network, no model.
- Uses phase, vertical rate, target, distance, bearing, place name, closure,
  and CPA. Names a target altitude only when it lies in the direction of
  travel. Negative barometric altitudes clamp to 0 FT before display.
- Place name comes from `#placeName` when loaded: `1.6 NM NE of Queens`.
  Falls back to no suffix when unavailable.
- Overhead and CPA are labeled `projected`.
- Stale values prefix `Last known:` and switch to lowercase after the colon.

### Vitals

- Units live in labels. Numbers use tabular figures.
- Keep number and unit together with a non-breaking space so wrapping never
  orphans `KT`, `FT`, or `NM`.
- Altitude: trend arrow, vertical rate, MCP target when more than 300 ft away.
- Ground speed: local trend only when two samples span five seconds.
- Distance: compass and bearing, closing, opening, or steady trend.

### Relative radar

- Scale: starts at selected range, zooms in for contacts closer than 25% of
  range, expands for contacts outside range, and floors at 1.5 NM (range >= 3).
- Range chip shows `RANGE` only when scale equals range. Otherwise `SCALE`.
- Accuracy halo: draw only when RC is known. Radius is proportional to
  containment radius. When RC exceeds view scale, clamp the ring, mark it
  dashed, and show `RC > scale`.
- Never draw an accuracy halo for unknown RC. The selection pulse is not an
  accuracy ring.
- Track vector: two-minute dead reckoning from current ground speed and track.
- CPA marker: projected closest approach point within view and within 60 min.
  Hidden when not applicable, including its legend item.
- Nearest airport: runway-oriented glyph when runway heading is known, diamond
  otherwise. Far airport clamps to the outer ring and uses dashed styling.
- Meta shows `BRG`, `TRK`, and `RC` when known. Airport code stays in the
  nearest airport widget directly below; aria-label still names it.
- Legend lists `BASE`, `AIRPORT`, `2 MIN`, and `CPA` when shown. Legend hides
  at 200% text; aria-label carries all values.
- ARIA label lists scale, aircraft position relative to place name, airport,
  containment radius with overflow note, CPA, and state.

### Nearest airport

- Code, name, distance, bearing, runway drawing rotated to landing heading.
- Chip: `FINAL 04L` when aligned, `RWY 04L/22R` when nearby but not aligned,
  `NO RUNWAY` when runway data is missing. Route chip reads `GREAT-CIRCLE EST.`
  and the footnote carries the callsign context caveat once.
- Subline adds threshold distance when aligned, or `EST. OVERHEAD` / `EST. CPA`
  when within 60 minutes.
- Missing airport: hide chip and runway, show one empty message and aria label.

### Vertical profile

- Altitude source: OpenSky track when at least two valid points, else local
  samples. Speed and distance layers use local samples only.
- Disabled layers show a visible note explaining the requirement. Title alone
  is not enough.
- Plot uses measured CSS pixels. Left margin measures the widest y-axis label
  so 200% text never overlaps the plot. X-axis uses the same offset.
- Mid label hides when plot width is under 190 px.
- Domain floors: 1000 ft altitude, 20 kt speed, 0.5 NM distance.
- Grid: middle horizontal line and vertical thirds.
- Selected altitude: neutral dashed line and direct `MCP` label when in range.
  Outside domain, pin an edge label with up or down arrow.
- Current value: direct label beside the latest point. Hidden at 200% text
  where the stats stack and the axis carries the value.
- Hover persists across poll refreshes by index. Touch scrubs only after
  pointerdown; vertical scroll does not open the tooltip.
- Keyboard: arrows, Home, End; Escape hides hover without closing inspector;
  live region announces time and value. Table is the non-visual source.
- Empty states explain what the app is waiting for. Never show dashes in the
  stats without a message.

### Route

- Show only when origin and destination exist.
- Origin and destination use IATA when present, else ICAO, with city names.
- Progress uses spherical along-track projection. Off-track positions before
  origin or past destination fall back to the along-route distance ratio instead
  of pinning at 0% or 100%. The rail and marker use the exact fraction. Percent
  shows one decimal and caps at 99.9 while any distance remains; 100 only at the
  destination. Values refresh with every feed poll and manual refresh.
- Pending state while loading and a failure line on lookup error. Amber limited
  note on 429. Hidden on 404 or no callsign key.
- Note states great-circle estimate and callsign context, not a clearance.

### Airframe

- 3D airframe stage with planform grid, corner ticks, rotating local glTF
  model rendered as a green wireframe mesh over a dark green fill, and caption
  with class left and `TYPE` code right. The canvas is transparent so the stage
  grid shows through. The SVG plate shows until the model is ready and stays
  as the fallback for plate-only classes, missing models, or WebGL errors.
- Model resolution: resolved planform shape code or alias (measured ICAO type
  codes map directly), class representative when the contact resolves to a
  class, raw ICAO type code only when no shape or kind is available, then SVG
  plate. The manifest covers 116 models and 275 type codes, including Airbus,
  Boeing, Cirrus, Cessna 150/152/172, regional, business, helicopter, military,
  and Russian types.
- Mesh styling: original textures and materials are replaced at load time
  with a shared translucent dark-green fill, faint triangle wireframe, and
  `#00e05a` crease edges matching the radar palette. No operator liveries or
  image accents.
- Motion: slow turntable whenever the Airframe tab is visible and motion is
  allowed. Under `prefers-reduced-motion`, the model renders a static view and
  only moves on user drag. Mouse, touch, and pen drags orbit yaw and pitch
  through all angles, pause spin while pressed, and resume on release.
  Double-click or double-tap resets the view. The canvas uses
  `touch-action: none` so vertical finger drags rotate the model; panel scrolling
  stays available outside the canvas. Loops pause only when the tab hides, the
  card closes, the stage leaves the viewport, or the page hides.
- Reset: closing and reopening the detail panel, changing contact, or clearing
  selection discards the loaded model and view. The canvas hides immediately;
  the SVG plate shows until the new model loads from a fresh single request.
- Loading: the Three.js bundle (`vendor/airframe-three.min.js`) loads on first
  Airframe open. Model files fetch from `models/` on demand; no network call
  happens at page load or on each poll. WebGL context loss restores the model
  and falls back to the plate while unavailable.
- Registration stays in the header; wake and engines stay in the engineering
  grid. No duplicate stage tags.
- Identity block: full-width model row, then full-width operator row. Operator
  row has a 38 px logo, monogram, or neutral glyph tile; label, operator name
  in UI sans that wraps naturally, and country line with 16 px flag. Missing
  operator shows neutral glyph and `OPERATOR NOT REPORTED` or `PRIVATE OWNER`.
- Engineering grid: wake, engines with two-tone icon, built year and age,
  category. Labels above values, all left aligned. Two columns on narrow
  cards, four columns at 440 px and above, one column at 200% text. Missing
  facts hide their tile; all missing hides the grid.
- Registration appears once, in the header.
- Unknown type: `CLASS UNKNOWN` and `TYPE UNKNOWN`, neutral `unknown` airframe
  plate. Never guess `NARROWBODY TWINJET`.

### Signal

- Source and version, verdict, five-bar RSSI meter, position age, message age,
  message count.
- Plain sentence translates RC or NIC: `Reported position within 0.1 NM · NIC
  8.` RC below 0.1 NM reads `<0.1 NM`; zero or missing RC falls back to NIC or
  the missing message. Chips omit zero RC. The old explanatory paragraph is
  removed; the definitions disclosure owns term definitions.
- Accuracy chips omit missing values. `SIL TYPE` formats `PER HOUR` and
  `PER SAMPLE` with spaces.
- Onboard selections hide when empty.
- Field definitions disclosure explains MCP, CPA, NIC/RC, NACp/NACv,
  SIL/SDA/GVA, and OPENSKY/LOCAL. Closed by default, reset on new contact.
- Technical fields disclosure holds raw source and accuracy fields.

### Footer

- Outside the scroll region. Always visible.
- Meta: refresh result, tracked age, track source.
- Copy summary and copy link are 44 px buttons. Visible text when card is at
  least 440 px wide.
- Toast lives in footer flow above the footer bar and shrinks the scroll area
  for its lifetime. It never covers content.

## 6. State matrix

| State | Visual | Text | Data |
| --- | --- | --- | --- |
| Live | Signal rail/dot, green radar marker | `LIVE` | Fresh feed |
| Stale | Amber rail/dot, dashed amber halo only if RC known, amber marker | `STALE`, sentence prefix `Last known:` | Last values kept |
| Alert | Red rail/dot, red marker and CPA | `ALERT`, emergency chip and squawk | Feed values kept |
| Limited feed | Amber chip | `LIMITED`, limited route note | Stale data kept |
| Track unavailable | Empty chart | `NO HISTORY` or `BUILDING PROFILE` | Local layers disabled with note |
| Track limited | Amber note | `TRACK LIMITED` | Local samples if present |
| Route loading | Pending line | `LOOKING UP CALLSIGN ROUTE` | Section hidden |
| Route 404 | Hidden | none | none |
| Route 429 | Amber line | `ROUTE LOOKUP LIMITED` | Section hidden |
| Unknown type | Neutral `unknown` plate | `CLASS UNKNOWN` / `TYPE UNKNOWN` | No guessed fields |
| Missing airport | No chip or runway | `NO AIRPORT DATA` | No invented code |
| Out of range | Expanded scale | `SCALE x NM` | Selection still shown |

## 7. Accessibility map

- Docked inspector: `<article tabindex="-1" aria-label="...">`, programmatic
  focus on open, no trap.
- Full and sheet modes: `role="dialog"`, `aria-modal="true"`, scrim, inert HUD
  and main, focus trap including container focus, Escape closes, focus returns
  to opener when still visible, else list row or traffic button.
- Tabs: `role="tablist"`, `aria-orientation="horizontal"`, roving tabindex.
  Left/Right/Up/Down move; Home/End jump. Panels use `tabpanel`,
  `aria-labelledby`, `tabindex="0"`.
- Chart: focusable `role="img"` with summary label, arrow-key scrub, live
  announcement, and full data table toggle.
- Live regions: selection text, inspector state changes only, chart scrub on
  keyboard, copy toast.
- Targets: 44 px minimum for buttons, tabs, layer controls, table toggle,
  summary rows. Close never clips.
- 200% text: single-column vitals, chart stats, radar, grids; tabs move to the
  top of the scroll region, wrap, and pin there; switching tabs scrolls the
  active panel directly below them; chart margins adapt; no horizontal scroll.
  The scroll region fades its lower edge while more content remains below.
- 400% zoom: 1280x1024 becomes 320x256 CSS pixels; phone-land under 600 px
  falls back to single-column full-screen scroll with phone-land typography.
- Forced colors: borders CanvasText, surfaces Canvas, active states Highlight,
  chart/radar strokes CanvasText, series fill Highlight, focus Highlight.
- Reduced motion: no radar pulse, airframe auto-turntable, tab/panel/card
  animations, or toast animation. Opacity feedback stays short.

## 8. Responsive modes

| Tier | Mode | Key rules |
| --- | --- | --- |
| micro, tiny, small, phone, large | full modal | Full screen, single column, sticky tabs/footer |
| phone-land >= 600 px wide | full modal | Two-column scroll, sticky left situation, footer full width |
| phone-land under 600 px wide (400% zoom) | full modal | Single column scroll, no horizontal overflow |
| tablet | sheet | Bottom sheet, up to 680 px, 88dvh, focus trap |
| tablet-land | dock | 400 px right inspector |
| laptop | dock | 420 px |
| desktop | dock | 540 px |
| wide | dock | 620 px |

Container queries:

- `ci` (card): logo hides under 300 px card width; two-column situation grid
  at 440 px and above; engineering facts use four columns at 440 px content
  width and one column at 200% text.
- `rw` (radar widget): row layout at 251 px content width and above; below
  that the stage caps at 132 px and the meta row wraps.
- `apt` (airport widget): stacked compact layout under 231 px content width.

## 9. Spacing, alignment, and typography

- Spacing uses a 4 px rhythm. Inspector gutters use `--ci-pad`: 16 px mobile,
  20 px tablet-land and laptop, 22 px tablet sheet, 28 px wide.
- Header, Now block, panels, and footer share the same horizontal gutter.
  Dividers span full bleed.
- Vertical rhythm: Header 12 px block; Now 16 px block; panel top 20 px;
  section gap 20 px; section head margin-bottom 12 px; widget padding 16 px;
  footer 8 px block.
- Type roles: label 11/16 uppercase, data 13-14/18 mono tabular, value 14-16,
  title 24-26, helper 12/18. Chart axes and direct labels use 11 px.
- All engineering values and operator identity text are left aligned. Right
  alignment is limited to numeric table cells and paired route endpoints.
- Every control aligns to a 44 px minimum target.

## 10. Motion

| Element | Duration | Rule |
| --- | --- | --- |
| Card reveal | 200 ms | 8 px rise and .985 to 1 scale, opacity stays 1 |
| Tab panel | 160 ms | 0.75 to 1 opacity plus 4 px rise; scroll resets |
| Chart layer | 120 ms | 0.85 to 1 opacity; hover preserved |
| Toast | 140 ms | 4 px drop from above and fade |
| Radar pulse | 3.2 s | live only, disabled under reduced motion |
| Airframe turntable | continuous | 0.42 rad/s while visible; static under reduced motion; drag orbit stays available |
| Disclosure chevron | 160 ms | rotate |

Never animate opacity from 0 with unlimited fill on the card. A stalled first
frame would leave the panel invisible.

## 11. Performance and engineering rules

- Cache accuracy chips by field signature.
- Skip chart geometry when overview is hidden; recompute when tab opens.
- Do not rebuild SVG when only a countdown changes.
- Keep hover index across poll refreshes.
- Route requests happen once per callsign selection, cached by server.
- Static metadata only from local files. No new network dependency.
- No new dependency for charts, animation, or the optional local 3D stage. The
  Three.js runtime and models are vendored locally and load only on demand.
- Every text node update goes through `setText` so identical values avoid DOM
  churn.

Target budget:

- JS during poll refresh under 4 ms on a mid-range laptop.
- No long task over 50 ms from the inspector during a ten-minute session.
- Zero layout shift inside the inspector at rest.
- Stable DOM node count across polls.

## 12. Rejected ideas

- **Generic 3D aircraft models:** misleading when not type-accurate. Use only
  the curated local model library with SVG plate fallback.
- **Photos or operator APIs:** require external services, keys, or rate limits.
- **Dual-axis altitude and speed chart:** hurts graphical perception. Layers
  are clearer.
- **Gauges and donut charts:** area and angle decode less accurately than
  length and position. Numeric vitals plus lines and bars are better.
- **More permanent panels:** every widget must earn space and fit the compact
  scope.
- **Amber MCP target:** conflicts with alert color semantics.
- **Callsign initials in logo tile:** looks like a code. Use neutral glyph for
  private aircraft.
- **Header silhouette watermark:** repeats the Airframe stage and radar
  marker, and breaks header alignment. Removed.
- **Right-aligned identity table in Airframe:** wrapping legal names became
  ragged and detached from logo and flag. Replaced with stacked identity
  blocks and left-aligned engineering tiles.
- **Repeated data:** airport code in radar meta, callsign context chip, wake
  and engine stage tags, registration spec row, and accuracy paragraph were
  removed in favor of the owning component.

## 13. Teaching exercises

1. **Information hierarchy:** ask a junior to answer “descending or climbing,
   and will it pass overhead?” without scrolling. Measure time and where the eye
   lands first.
2. **Trust review:** give them a contact with unknown type and no RC. Find every
   place the UI could imply certainty. Compare with the contract above.
3. **Color audit:** list every amber element. Classify each as warning, caution,
   or reference. Remove reference uses from amber.
4. **Keyboard run:** close the inspector, reopen from traffic with keyboard,
   switch tabs, scrub the chart, open data table, open both disclosures, copy
   summary, close with Escape. No pointer allowed.
5. **Reflow test:** 280x320 at 200% text. Identify the primary action and read
   the vitals. No horizontal scroll allowed.
6. **Copy rewrite:** rewrite the situation sentence for a ground taxi aircraft
   and a stale aircraft. Match tone: short, calm, operational.
7. **Widget contract:** design a new widget using only existing feed fields.
   Write its title, empty state, aria label, reduced-motion behavior, and when
   it should hide.

## 14. Definition of Done

- Contract followed for every touched widget.
- States checked: live, stale, alert, limited, missing airport, unknown type,
  out-of-range, route 200/404/429, track 200/404/429, no samples, one sample.
- Sizes checked: 280x320, 320x568, 390x844, 430x932, 768x1024, 844x390,
  900x700, 1024x768, 1366x768, 1600x900, 1920x1080, 2560x1440.
- 200% text, 400% zoom, forced colors, reduced motion.
- Keyboard focus trap, scroll reset, focus restore.
- `node --check` on main script, `data.js`, `card-metrics.js`,
  `aircraft-icons.js`.
- Unit tests and route tests pass. `git diff --check` clean.
- `docs/DESIGN.md`, `AGENTS.md`, `docs/INSPECTOR.md`, and
  `docs/screenshot.png` updated when the visual reference changes.
