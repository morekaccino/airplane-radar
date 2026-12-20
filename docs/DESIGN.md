# Airplane Radar design system

This is the detailed design reference for Airplane Radar. Read
[`AGENTS.md`](../AGENTS.md) first. This document records the intent, the
research findings that shaped the interface, the exact system values, and the
QA standard.

## 1. Intent

Airplane Radar should feel like a professional radar console that happens to
live in a browser. It has a CRT scope, but the surrounding interface is a
modern instrument panel, not a retro terminal costume.

The visual character:

- Black scope, layered near-black chrome.
- Green phosphor data, restrained signal green for state and interaction.
- Monospace data. System sans labels and forms.
- Square corners, 1 px hairlines, tick marks, tabular figures.
- Calm motion, short and interruptible.
- Dense enough for enthusiasts, quiet enough for a first-time visitor.

The interface should not feel like:

- A glassmorphism dashboard.
- A neon cyberpunk game.
- A generic admin template with a radar image.
- A phone layout stretched across a desktop.
- A pile of panels with no hierarchy.

## 2. Owner requirements

These are product requirements, not suggestions.

1. Design every screen class separately while keeping one identity.
2. Use the available space on large screens. Wide screens get wide tables,
   sidebars, preview panes, and generous but purposeful whitespace.
3. No overlap, clipping, overflow, accidental cramming, orphan labels, or
   controls that disappear between breakpoints.
4. The interface must be easy to scan and easy to operate. Hierarchy,
   alignment, contrast, and touch targets beat decoration.
5. Motion must feel natural, short, and responsive. Never animate for
   attention.
6. Aircraft information must use the existing feed or local static data. No
   keys, accounts, paid services, or strict-rate-limit dependencies.
7. Every widget must earn its space with live or locally derived data.
8. Re-check every affected screen size after every change.

## 3. Research findings applied

### Motion

- 2025-2026 product motion favors short, purposeful, interruptible transitions.
  Large surfaces use bezier easing, not visible spring overshoot.
- Entrances are longer than exits. Exits are quiet.
- Stagger belongs on first render only, never on periodic refresh.
- Press feedback should be faster than hover feedback.
- Accessibility requires an alternate choreography, not merely a shorter one.
- Native Web Animations API plus CSS is enough. No animation library ships.
- Canvas should animate opacity, transform, and a small number of pings. The
  sweep is the only ambient animation on the scope.

### Settings information architecture

- Windows 11 Settings, macOS System Settings, and GNOME Settings all use one
  active section with a navigation column or tab row.
- Large screens get a left sidebar. Narrow screens get horizontal tabs or
  drill-down.
- One section at a time prevents sparse four-column dashboards.
- Draft values should survive section changes. Apply validates all sections.
- The active section needs a title, one-line description, and a clear selected
  state in the navigation.

### Aircraft metadata

- The live feed already supplies registration, type code, operator string,
  description, year, category, and callsign.
- Airline names can be resolved from the callsign prefix with a local map.
- Type, wake, and engine data can be resolved from a local FAA-derived map.
- Country can be resolved from the registration prefix with longest-prefix
  matching.
- All static data ships in `data.js`. No request is made per selected aircraft.

### Widgets

- A bearing compass is useful only when it shows bearing and track context.
- An altitude profile is useful because it is built from the app's own samples.
- A refresh ring counts down to the next automatic update and doubles as a
  manual refresh button.
- Category, wake, and emergency chips are compact and meaningful.
- A mini scope belongs in settings because it previews range and sweep changes.
- Decorative widgets are forbidden. If it does not show data, it does not ship.

### Aircraft inspector

- Progressive disclosure and Shneiderman's overview-first mantra: keep the
  glance, situation, profile, and route in the default overview. Raw fields go
  behind a collapsed disclosure in the SIGNAL tab.
- Endsley's three situation awareness levels: values for perception, a plain
  situation sentence and trends for comprehension, overhead and CPA estimates
  for projection.
- Proximity compatibility: keep variables used together in the same widget,
  with direct labels and shared scales.
- Preattentive processing: position and length carry quantities; color carries
  state. Shape and text also carry state.
- Adaptive sheets: full-screen modal on compact screens, bottom sheet on
  tablet, docked side inspector on larger screens. Keep the scope visible and
  interactive on docked tiers.

## 4. Visual system

### 4.1 Color

| Token | Value | Role |
| --- | --- | --- |
| `--scope-bg` | `#000000` | Scope background |
| `--surface-1` | `#0a0f0a` | App background, bars, panels |
| `--surface-2` | `#121614` | Dialog and card surfaces |
| `--surface-3` | `#1a211c` | Active nav and raised rows |
| `--border` | `#233026` | Hairline borders |
| `--border-strong` | `#35503d` | Strong control borders |
| `--text-1` | `#c9f5c9` | Primary values, headings |
| `--text-2` | `#9adb9a` | Body text |
| `--text-3` | `#6fb36f` | Labels, secondary text |
| `--text-4` | `#4e7a4e` | Separators, disabled text |
| `--signal` | `#00e05a` | Live, selected, interaction |
| `--warn` | `#ffc24b` | Stale, limited, caution |
| `--alert` | `#ff7a7a` | No signal, emergency |

Rules:

- Signal green is not a background color.
- Do not use signal green for large borders or paragraph text.
- One accent per view is enough.
- `--text-4` is never used for small labels. Use `--text-3` or brighter.
- State uses text, shape, and color together.

### 4.2 Type

Font stacks:

```css
--font-data: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
--font-ui: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
  "Helvetica Neue", Arial, sans-serif;
```

Base tokens (root 16 px, rem-based):

| Token | Base | Line height | Use |
| --- | --- | --- | --- |
| `--label-fs` | 0.6875rem (11 px) | 0.875rem | Uppercase labels, chips |
| `--data-fs` | 0.875rem (14 px) | 1.125rem | Data rows, stats |
| `--value-fs` | 1rem (16 px) | 1.25rem | Primary values |
| `--title-fs` | 1.125rem (18 px) | 1.5rem | Titles, dialog headings |
| `--body-fs` | 1rem (16 px) | 1.5rem | Body copy |
| `--section-fs` | 0.6875rem (11 px) | 0.875rem | Section labels |

Tier scaling raises data, value, title, and label tokens. Tablet and larger
increase the label to 12 px and data to 15-17 px. Wide increases title to 24 px.
Line heights scale with them. Root font size stays 100%, so browser text
scaling changes rem tokens without a second scale system.

Numbers use `font-variant-numeric: tabular-nums`. Bearings are zero-padded.
Long values use ellipsis, not wrapping, inside data rows.

### 4.3 Spacing and shape

- Rhythm: 4, 8, 12, 16, 20, 24, 28, 32 px.
- Edges: 10-32 px depending on tier.
- Row height: 44 px minimum compact, 48 px for settings and table rows.
- Primary touch target: 44 px minimum.
- Settings inputs and primary actions: 48 px.
- Radii: 0-2 px. Buttons and dialogs are square.
- Borders: 1 px. Dashed rules only for secondary structure.
- Icons: 18-20 px, 1.8-2 px stroke, square line caps where practical.

### 4.4 Surfaces

- Scope: pure black.
- App bars: surface 1.
- Panels and dialogs: surface 2.
- Cards inside dialogs: surface 1 with a 1 px border.
- Active navigation: surface 3 with a signal inset bar.
- Shadows are not used as decoration. The interface is flat and layered.

## 5. Responsive architecture

`window.radarTierFor(w, h)` is the single source of tier truth.

| Tier | Range | Console | Settings | Labels |
| --- | --- | --- | --- | --- |
| micro | < 300 | None | Full-screen tabs | Nearest only |
| tiny | 300-339 | 1 row bottom | Full-screen tabs | Nearest only |
| small | 340-374 | 1 row bottom | Full-screen tabs | Nearest only |
| phone | 375-429 | 3 rows bottom | Full-screen tabs | Nearest only |
| large | 430-599 | 3 rows bottom | Full-screen tabs | Nearest only |
| phone-land | landscape h <= 500 | Right rail | Full-screen tabs | Nearest only |
| tablet | 600-899 | Bottom console | Horizontal tabs | 8 |
| tablet-land | 900-1199 | Right rail 3 rows | Sidebar 200 px | 10 |
| laptop | 1200-1599 | Right rail 8 rows | Sidebar 220 px | 12 |
| desktop | 1600-2199 | Right rail 10 rows | Sidebar 240 px | 14 |
| wide | >= 2200 | Right rail 14 rows | Sidebar 260 px | 16 |

The scope centers inside the area left of the rail. Tablet-land keeps its rail
from 900 px wide, laptop adds 8 rows, and wide uses a 400 px rail.

Settings dialog widths: tablet 700, tablet-land 940, laptop 1000, desktop 1120,
wide 1400 px.

Traffic dialog widths: laptop 1040, desktop 1180, wide 1440 px. Table preview
widths: 320, 350, 400 px.

### 5.1 HUD

The header is two rows and capped at six items:

1. Brand.
2. Live status.
3. Place.
4. Range.
5. Track count.
6. Clock.

Rules:

- Clock is hidden on micro, tiny, and small. RANGE and TRACKS labels stay
  visible on micro so counts never appear unlabelled.
- On micro, the nearest readout shows the flight identity and bearing/distance
  on two lines; the traffic button keeps its icon and count without the word.
- Coordinates are not a header item. They live in Settings and quick readouts.
- The fix age is not a permanent header item. It appears only when stale.
- The header is a bar on phones and corner text on tablets and larger.
- The bottom bar has nearest contact and actions on phones. With a traffic
  console, the nearest card is hidden.
- At 200% text, the meta row wraps on bar tiers. Tiny and micro may hide the
  status word and keep the status dot. Never let the title clip controls.

### 5.2 Scope

- Static rings, spokes, cardinal labels, airport runways, and airport labels
  are cached in an offscreen canvas. Rebuild only when size, tier, home,
  range, unit, or airport data changes.
- Backing store is capped near 8.3 megapixels. Very large displays render at
  a lower DPR instead of allocating unlimited pixels.
- Outer ring has 5-degree ticks, with 30-degree majors.
- Sweep uses a conic gradient tail. The beam is the only continuous animation
  on the scope.
- Contacts stay hidden until the sweep beam clears the whole icon footprint.
  They then fade in over 80 ms and decay with the sweep.
- New contacts get a 620 ms scale pop and one short ping at their first paint.
  Limit concurrent pings to 3.
- Beam hits brighten a contact briefly.
- Selected contact has a slow halo pulse. Nearest contact has a dashed ring.
- Hover over a contact on desktop shows a dashed ring.
- The selected track path is a solid line with an animated reveal from the
  aircraft. Reduced motion disables pop, ping, pulse, and reveal.
- On bar tiers and tablet portrait the scope centers in the band above the
  bottom console, not in the full height between the bars.

### 5.3 Traffic console

- Bottom console on phones and tablet portrait. Three rows when there is
  room, one row on short screens, none when space is insufficient.
- Right rail on phone landscape, tablet landscape, laptop, desktop, and wide:
  3, 3, 8, 10, and 14 rows. The scope reserves the rail width instead of
  hiding the rail when the gutter is narrow. Phone-land drops the rail only
  when the remaining scope band would fall under 280 px (400% zoom at
  320x256).
- Each row is a DOM option with a 44 px target, flight/type on the left, distance
  and altitude on the right. Tablet-land hides the row icon and squawk suffix
  so flight, type, registration, distance, and altitude stay legible at 170 px.
- Rows use roving tabindex. Arrow keys move, Enter selects, Escape clears.
- Row order freezes while a row has focus. The focused row pauses its own live
  values. Other rows may update in place.
- A selected aircraft replaces the console with the tabbed inspector.

### 5.4 Traffic dialog and wide table

- Phones: full screen, filters, scrollable list, fixed footer.
- Tablet: centered sheet.
- Laptop and larger: wide table with filters and a preview sidebar. The preview
  body scrolls inside its pane; `SELECT AIRCRAFT` stays visible at the bottom.
  Short laptop heights tighten the preview spacing and shrink the bearing rose.

Desktop table columns:

| Column | Content |
| --- | --- |
| Aircraft | Flight, type, registration |
| Dist / Alt | Compass distance, altitude |
| GS | Ground speed |
| V/S | Vertical rate |
| BRG | Three-digit bearing |
| SQK | Squawk, alert color for emergency |

The preview pane shows flight, type, operator, distance, altitude, GS, VS, BRG,
SQK, a bearing rose, identity context, first seen, and Select. It updates on
focus and pointer hover. It never adds a request.

Filters search flight, type, registration, hex, and squawk. AIR/GND and altitude
bands are independent. An empty filtered list says `NO MATCHING AIRCRAFT`.
When data is limited or unavailable, use `TRAFFIC UNAVAILABLE`, not
`NO AIRCRAFT IN RANGE`.

### 5.5 Selected aircraft inspector

The card is an adaptive aircraft inspector, not a data sheet. One scan answers
five questions in order: what is it, where is it, what is it doing, what
happens next, and what are the reference details.

Reading order: identity header, situation sentence, primary vitals, secondary
line, tabs, tab panel, footer.

Design research applied:

- Shneiderman's visual information-seeking mantra: overview first, details on
  demand. Overview carries the glance layer, situation, profile, and route.
  Raw fields live inside the SIGNAL tab disclosure.
- Endsley's situation awareness levels: values support perception, the
  situation sentence and trends support comprehension, overhead and CPA
  estimates support projection.
- Proximity compatibility: altitude, vertical rate, and MCP target stay
  together; distance, bearing, and closing trend stay together; route and
  progress stay together.
- Preattentive processing: 2D position and length carry quantities. Color is
  reserved for state. Charts, range rings, and route tracks use direct labels.
- Competitor patterns: Flightradar24 route progress and tabbed detail,
  ForeFlight chart layer selection, FlightAware uncertainty markers, and
  ADS-B Exchange raw technical fields.

Identity header:

- Operator mark, initials, or neutral glyph tile, LIVE/STALE/ALERT state, a
  2 px state rail, hex, flight, type and registration, state chips, refresh,
  and close. One vertical centerline; refresh and close are matching 44 px
  buttons with matched 18 px glyphs. No header silhouette watermark. Private
  operators use the neutral aircraft glyph, not callsign-like initials.
- Callsign 24-26 px mono. Model and registration 12 px uppercase sans.
- No silhouette watermark in the header; the full airframe plate lives in the
  Airframe stage.

Situation sentence:

- One plain-language line built deterministically from phase, vertical rate,
  target altitude, distance, bearing, loaded place name, closing rate, and
  projected overhead or CPA.
- Stale values prefix `Last known:`. Never invent values for missing fields.

Vitals:

- Three primary readouts: altitude, ground speed, distance. Units live in the
  labels. Values are mono tabular figures, 24-32 px by card width.
- Altitude subline: trend arrow, vertical rate, MCP target when it differs by
  more than 300 ft. Ground speed subline: local speed trend when two samples
  span at least five seconds. Distance subline: compass bearing, closing,
  opening, or steady trend.
- Secondary line: track, squawk, phase. Squawk alert color uses emergency
  state only.

Tabs:

- `OVERVIEW`, `AIRFRAME`, `SIGNAL`, each 44 px tall with an icon and uppercase
  label. Sticky at the top of the scroll region.
- ARIA tablist with roving tabindex. Arrow keys, Home, and End move focus and
  activate the tab. Tab panels use `aria-labelledby`.
- A new contact resets the tab to OVERVIEW, chart layer to ALT, closes the data
  table and technical disclosure, resets the airframe stage view and model, and
  resets scroll.

OVERVIEW tab:

- Relative radar widget: 200 px SVG square in two-column layouts; horizontal
  layout on single-column cards with a 140-190 px stage. Concentric range
  rings, cross axes, bearing line, selected aircraft at true bearing and scaled
  distance, class silhouette rotated to track, two-minute velocity vector,
  runway-oriented airport glyph, and home marker. Accuracy halo draws only when
  containment radius is reported, scales to the data, and clamps with a dashed
  ring when it exceeds view scale. A projected CPA marker appears when closing
  within 60 minutes. Range chip shows current range, or scale when zoomed in
  for a close contact or expanded for an out-of-range contact. Radar meta shows
  `BRG`, `TRK`, and `RC` when known. A legend names BASE, AIRPORT, 2 MIN, and
  CPA. Stale uses dashed amber halo only when RC is known and an amber marker.
  Alert uses red. Pulse is disabled under reduced motion.
- Nearest airport widget: code, name, distance, bearing, and runway schematic
  rotated to the best runway heading. Chip shows `FINAL 04L` when aligned,
  `RWY 04L/22R` when nearby but not aligned, or `NO RUNWAY`. Missing airport
  data hides the chip and runway and shows one empty-state message. Subline
  shows threshold distance when aligned, or compact overhead and CPA context.
- Vertical profile section: header shows span and source; layer group `ALT`,
  `SPD`, `DIST` with `aria-pressed`. Speed and distance layers use local
  samples and stay disabled until two points exist; a visible note explains
  disabled layers. Chart height 148 px, 132 px on phone landscape, 184 px on
  wide, 170 px at 200% text.
  - Altitude uses OpenSky track when available, local samples otherwise.
  - SVG plot uses measured CSS pixels. Area fill, line, current dot with direct
    current-value label, mid and third grid lines, neutral dashed
    selected-altitude line with direct `MCP` label when in range. When MCP is
    outside the domain, an edge label shows direction. Current-value label
    hides at 200% text.
  - Plot left margin measures the widest y-axis label, so 200% text never
    overlaps the plot. The x-axis uses the same left offset.
  - Pointer drag and touch drag show a crosshair, hover dot, and tooltip with
    time offset and value. Hover persists across poll refreshes. Arrow keys,
    Home, and End scrub and announce the value through a live region. Escape
    hides hover without closing the inspector. Blur hides hover.
  - Empty states: `LOADING TRACK HISTORY`, `TRACK LIMITED · NO LOCAL SAMPLES
    YET`, `NO TRACK HISTORY`, `BUILDING PROFILE · 1 SAMPLE`, or local sample
    prompt.
  - Stats row adapts to layer: MAX/SPAN/TRACK, PEAK/LATEST/SPAN, or
    FARTHEST/LATEST/SPAN. At 200% text the stats stack to one column.
  - Meta line: source, span, point count, unit, MCP altitude. `DATA TABLE`
    toggles a scrollable table with `aria-expanded`; unavailable profiles
    disable the button.
- Route section: origin and destination IATA when available, city names,
  airline, great-circle progress rail with plane marker, percent, remaining
  distance, total distance. Chip reads `GREAT-CIRCLE EST.`; footnote carries
  callsign context caveat once. Progress uses spherical along-track projection
  with a distance-ratio fallback off the route arc, exact rail movement, and a
  one-decimal percent capped at 99.9% until the destination. Hide on 404.
  Pending line while loading; amber limited line on 429; visible failure line on
  lookup error.

AIRFRAME tab:

- 3D airframe stage: bordered inset surface with planform grid, corner ticks,
  rotating local glTF model rendered as a green wireframe mesh over a dark
  green fill on a transparent canvas, and caption with class left and type code
  right. The SVG plate shows until the model loads and remains the fallback for
  plate-only classes, missing models, load errors, and WebGL context loss.
- Motion: slow turntable at 0.42 rad/s while the Airframe tab is visible,
  motion is allowed, and the stage is on screen. It stops under
  `prefers-reduced-motion`, when the tab hides, when the stage leaves the
  viewport, or when the page hides. Mouse, touch, and pen drags orbit yaw and
  pitch through all angles, pause spin while pressed, and resume on release.
  Double-click or double-tap resets the view. The canvas uses
  `touch-action: none`; panel scrolling stays available outside the canvas.
- Loading and reset: the Three.js bundle loads on first Airframe open and model
  files fetch from `models/` on demand. Closing or reopening, changing contact,
  or clearing selection discards the loaded model and view. WebGL context loss
  restores the model and falls back to the plate while unavailable.
- Unknown aircraft: when no type, category, or description matches local data,
  show `CLASS UNKNOWN` and `TYPE UNKNOWN` with the neutral `unknown` plate.
  Never label an unknown aircraft as a narrowbody twinjet.
- Identity block: full-width model row, then full-width operator row with a
  38 px logo, monogram, or glyph tile; label, wrapping operator name in UI
  sans, and country line with flag. Missing operator shows neutral glyph and
  muted `OPERATOR NOT REPORTED` or `PRIVATE OWNER`. Registration stays in the
  header only.
- Engineering grid: wake, engines with two-tone icon, built year and age,
  category. Labels above values, left aligned. Two columns narrow, four at
  440 px and above, one at 200% text. Missing facts hide their tile; all
  missing hides the grid.
- Footnote: local FAA reference tables and the local open-license 3D model
  library.

SIGNAL tab:

- Summary card: source with ADS-B version, accuracy verdict colored by level,
  signal value with five-bar meter, position age, message age, message count.
- Accuracy chips omit missing values: NIC, RC, NACP, NACV, SIL, SIL type
  formatted `PER HOUR` or `PER SAMPLE`, SDA, GVA, ADS-B version. Empty state
  names missing accuracy fields.
- Plain accuracy sentence translates RC or NIC: `Reported position within
  0.1 NM · NIC 8.` Falls back to NIC or missing message.
- Onboard selections group hides when empty: QNH, MCP altitude, geometric
  altitude, selected heading, IAS, TAS, Mach.
- Field definitions disclosure is collapsed by default and explains MCP, CPA,
  NIC/RC, NACp/NACv, SIL/SDA/GVA, and OPENSKY/LOCAL.
- Technical fields disclosure is collapsed by default. Source group: source,
  route source, accuracy, ADS-B version, first position. Accuracy group: raw
  NIC, RC, NACP, NACV, SIL, SIL type, SDA, GVA. Footnote explains dashes.

Footer:

- Footer sits below the scroll region, so tracked time, copy summary, and copy
  link stay visible while the inspector body scrolls. Copy summary and copy
  link are 44 px targets with icon and visible text when card is at least 440 px
  wide.
- Toast is a live region in footer flow above the footer bar. It shrinks the
  scroll area briefly instead of covering content.
- Keep selected contact after it leaves range or stops updating; show STALE,
  keep last data, resume on return. Clear only on user action or station
  change.

Responsive behavior:

- `full` mode: micro, tiny, small, phone, large, phone-land. Full-screen modal
  sheet, safe-area padding, scrim, `role="dialog"`, `aria-modal`, inert HUD and
  scope, focus trap, Escape and scrim dismissal, focus restoration.
  - Phone landscape: two-column scroll region. Left column is sticky situation
    (identity is in header above): sentence, vitals, secondary line. Right
    column holds tabs and panels. Footer spans both columns.
- `sheet` mode: tablet 600-899. Bottom-anchored modal, width up to 680 px,
  height up to 88dvh and 900 px. Scrim, inert background, focus trap, focus
  restoration. Situation grid becomes two columns at container width 440 px or
  more.
- `dock` mode: tablet-land 400 px, laptop 420 px, desktop 540 px, wide 620 px.
  Non-modal fixed right inspector below header, capped at 920 px and never
  covering the bottom bar. No scrim or focus trap. Background stays
  interactive. Card is inert while a settings, traffic, or range dialog is
  open.
- Widths adapt via container queries: identity logo hides below 300 px card
  width; situation grid and panels stack below 440 px; the radar widget caps
  its stage at 132 px in narrow two-column cards and the airport widget wraps
  its runway below the copy; engineering facts use one column at 200% text.
- 200% text: docked card widens to 560 px, sheet to 760 px. Vitals, radar
  widget, chart stats, and grids stack to one column, identity wraps, tabs move
  to the top of the scroll region and wrap to multiple rows, switching tabs
  scrolls the active panel directly below them, chart height grows to 170 px,
  chart margins follow measured label widths, and no horizontal page or card
  scroll appears.
- The scroll region fades its lower edge while more content remains below.
- Entrance: 200 ms 8 px rise and .985 to 1 scale with opacity kept at 1, so a
  stalled animation frame never leaves the inspector invisible. Reduced motion
  removes radar pulse, airframe auto-turntable, chevron transition, and card
  transform.

### 5.6 Settings dialog

One section active at a time:

```
+--------------------------------------------------+
| SETTINGS                                    [x]  |
+-------------+------------------------------------+
| RADAR     > | RADAR                              |
| DISPLAY   > | Range, sweep speed, scope scale.   |
| STATION   > | [ live summary ]                   |
| ADVANCED  > | [ range ] [ presets ]              |
| CURSOR    > | [ sweep ] [ pause ]                |
|             |                                    |
| STATION     |             [ live mini scope ]     |
| Queens 14:57|                                    |
+-------------+------------------------------------+
| error                          CANCEL   APPLY     |
+--------------------------------------------------+
```

Modes:

- Phone and phone landscape: full screen, horizontal tabs, no sidebar.
- Tablet: sheet, horizontal tabs, two-column form.
- Tablet landscape and larger: grid dialog with a left sidebar. The sidebar
  has icons, labels, chevrons, active signal bar, and a station/time footer.
- Sidebar widths: 200, 220, 240, 260 px.

Sections:

- Radar: live summary, range, presets, sweep RPM, pause sweep.
- Display: airports, ground traffic, label density, airport status.
- Station: live place/local/position summary, latitude, longitude, device
  location, and a network or shared-link source hint when applicable.
- Advanced: poll seconds, source chips, attribution.
- Cursor: coordinates, bearing, distance. Hidden on touch.

Behavior:

- Values persist when switching sections.
- The `airplane-radar-settings` cookie stores preferences and station. First
  open asks for device location, then falls back to a network guess near the
  nearest major airport. Apply saves manual station changes.
- Apply validates all sections. The first invalid field switches to its
  section, focuses the field, and marks `aria-invalid`.
- Cancel discards.
- The section title is a focus target on keyboard navigation.
- Section descriptions state the purpose in one line.
- The mini scope shows range, sweep, tracks, and status. It rotates at the
  selected sweep speed and pauses when the sweep is paused. It is hidden at
  200% text, where the summary strip remains.
- Laptop and larger dialogs fit their content height up to the viewport cap.
  The footer keeps Cancel and Apply right-aligned at a compact width. Primary
  buttons use a dark surface, a signal border, and a signal label instead of a
  solid green fill. Help text uses sentence case.

### 5.7 Range sheet

- Compact centered dialog at all sizes.
- Current range, minus/plus, presets, pinch hint on touch.
- Presets in the current unit: 5, 10, 25, 50, 100 NM equivalents.
- Changes commit immediately with a short debounce.
- Range is remembered per tier in `rangeByTier`.
- Pinch uses two canvas touches. A tap still selects.

## 6. Component details

### 6.1 Bearing rose

- 180 px desktop preview, hidden below 1200 px and on short viewports.
- Circle, crosshair, N/E/S/W letters, signal needle.
- Needle points to bearing. Track context is shown as text.
- `aria-hidden`; the bearing is available as text.

### 6.2 Vertical profile

- Inline SVG sized to the measured element pixels; height 148 px, 132 px on
  phone landscape, 184 px on wide, 170 px at 200% text.
- Layers: altitude (OpenSky track when present, local samples otherwise),
  ground speed and distance (local samples only, disabled until two samples
  exist). Points cap at 96.
- Grid lines, base line, area fill, trace, current dot, and crosshair sit on the
  plot. Selected altitude uses a neutral dashed line with an `MCP` label and an
  edge arrow when out of domain. The direct current label hides at 200% text.
- Pointer or touch drag shows the crosshair and tooltip; Arrow keys, Home, and
  End scrub; Escape hides hover; hover persists across polls.
- Empty states and a visible note explain unavailable series. `DATA TABLE`
  toggles a scrollable table with `aria-expanded`; unavailable profiles disable
  it.
- Accessible label summarizes the active series. Plot left margin adapts to the
  measured axis label width.

### 6.3 Refresh ring

- The refresh control is a 44 px icon button beside the close button. Both use
  the same 1 px border, hover surface, focus outline, and box size. The gap is
  4 px.
- A 28 px, 1.25 px progress ring sits inside the button with the countdown
  seconds centered in 0.625 rem mono. Hover or keyboard focus swaps the number
  for an 18 px refresh icon. The ring remains visible.
- The ring fills over the current poll delay. It reaches full and holds while
  the next feed request runs. The next response restarts it from empty.
- Clicking polls the feed immediately with a cache bypass, restarts the
  countdown, and updates the selected card.
- Busy spins the refresh icon for one full 600 ms turn. A longer request
  repeats the turn without a snap. The current turn always finishes before the
  icon hides.
- Results appear briefly in the meta line: UPDATED, NO NEW DATA, LIMITED,
  REFRESH FAILED.
- A scheduled refresh more than 5 seconds late uses the warning color.
- The FIX statistic still shows position age. Color is not the only signal.
- Reduced motion removes the ring fill animation and the icon spin.
- The countdown uses rem type; button and ring sizes stay fixed in pixels.

### 6.4 Chips

- Country, category, wake, emergency.
- 10 px mono, 1 px border, surface 1, square.
- Emergency squawk uses alert color and text: HIJACK 7500, RADIO 7600,
  EMERGENCY 7700.
- Maximum four chips. Do not let them push the close button.

### 6.5 Mini scope

- 110-230 px depending on placement.
- Three rings, crosshair spokes, static blips, one sweep wedge.
- Rotates once per sweep period.
- Pauses with the sweep setting.
- Shows range, sweep, tracks, status. On phones 340 px and wider it sits
  below the form as a two-column widget. The 200% text layout hides it.

### 6.6 Status

- Green dot and LIVE when current.
- Amber ring and STALE when older than 15 seconds.
- Amber LIMITED on 429.
- Red dashed ring and NO SIGNAL on failure.
- Status changes are announced once, not every second.
- Background status is visible but not loud.

## 7. Motion specification

| Element | In | Out | Easing | Notes |
| --- | --- | --- | --- | --- |
| Sheet dialog | 260 ms | 140 ms | out / in | fade + 18 px rise + .985 scale |
| Full dialog | 220 ms | 140 ms | out / in | fade + 10 px rise + .985 scale |
| Scrim | 200 ms | immediate | out | opacity |
| Row entrance | 180 ms | n/a | out | 16 ms stagger, max 6 delays |
| Animated rows | first 24 | n/a | out | prevents jank in long lists |
| Card reveal | 200 ms | n/a | out | 8 px rise + .985 to 1 scale |
| Hover | 120 ms | 180 ms | out | color, border, background |
| Press | 80 ms | 160 ms | spring | scale .985 |
| Plane pop | 620 ms | n/a | easeOutBack | scale .55 to 1, at first paint |
| Contact ping | 620 ms | n/a | out | max 3 concurrent, at first paint |
| Blip fade-in | 80 ms | sweep | linear | only after the beam clears the icon |
| Beam hit | 120 ms | n/a | linear | line width / glow |
| Mini sweep | 60 / RPM s | n/a | linear | pauses with sweep |

Rules:

- Exit is always shorter than entrance.
- No overshoot larger than 3% on large surfaces.
- No stagger on periodic refresh.
- Animate only opacity and transform-like properties.
- Reduced motion: remove transforms, scales, pings, pulses, and stagger. Keep
  short opacity feedback.

## 8. Accessibility

- 44 px targets, 48 px settings inputs and primary actions.
- Visible focus ring, 2 px signal, 2 px offset.
- Dialogs: role, modal, focus trap, Escape, focus restore, inert background.
- Lists: roving tabindex, Arrow keys, Home/End, Enter/Space, Escape.
- `aria-current` on active settings section.
- `aria-live` for selection, status changes, and loading. Never per frame.
- `aria-label` on icon controls, preview, profile, and refresh ring.
- Reduced motion honored in CSS and canvas.
- 200% text: meta wraps, settings aside hides, settings groups become one
  column, field pairs stack. Dialogs scroll. Nothing clips.
- Color is never the only state signal.

## 9. Data model

### Live

- `api/` from adsb.fi, polled every 10 seconds by default.
- `track/` from OpenSky, cached 120 seconds.
- `route/` from adsbdb, cached six hours for hits, ten minutes for misses, and
  one minute for 429.
- `airports/` from OurAirports, cached by the server with a seven-day disk
  cache.
- `place/` from Nominatim, cached per coordinate for one day.
- `locate` from ipwho.is, with ipapi.co as backup. Cache per IP for one day,
  failures for 120 seconds, and snap the station to the nearest large airport
  within 120 NM, then the nearest medium airport within 40 NM. No IP address is
  stored on disk.

### Static `data.js`

- `AIRLINES`: ICAO callsign prefix to airline name.
- `TYPES`: ICAO type to [model, wake, engine code].
- `COUNTRIES`: ISO code to country name.
- `REG_PREFIXES`: longest-match registration prefix to ISO.
- `CATEGORIES`: ADS-B emitter category to label.

### Static assets

- `flags.js`: Twemoji country flag sprites under CC-BY 4.0, drawn through the
  two-tone green filter.
- `operator-logos.js`: airline marks loaded on first selection and tinted to
  the app palette; trademarks of their owners.
- `airframe-models.js`, `models/`: 116 local glTF models mapped from 275 ICAO
  type codes and 24 class fallbacks, with per-model credits in
  `models/CREDITS.md` and license texts in `models/licenses/`.
- `vendor/airframe-three.min.js`: local Three.js and glTF loader bundle under
  the MIT license, loaded on first Airframe open.

### Static silhouettes

- `icons/aircraft-shapes.js`: original top-down vector plates on a 128 x 128
  grid. It holds 32 class planforms and 99 measured ICAO type planforms. Each
  shape has a compact optical master and a full technical master with body,
  parts, glass, lines, and window layers.
- `aircraft-icons.js`: classifier, shape resolver, tier selection, canvas
  renderer, SVG markup, and Path2D cache.
- `icons/*.svg`, `icons/types/*.svg`, `icons/manifest.json`, `icons/index.html`:
  generated library, metadata, and contact sheet. Regenerate with
  `node tools/build-icons.cjs`. Validate with `node tools/check-icons.cjs`.
- The classifier order is float equipment, non-fixed-wing category, type
  family, model text, remaining category, engine/wake data, generic fallback.
  See [`AIRFRAMES.md`](AIRFRAMES.md) for the full class table.

Derivation:

1. Airline: first three callsign characters, uppercase.
2. Type: `t` uppercase.
3. Country: registration prefix, longest match first.
4. Operator: feed `ownOp`, then airline, then PRIVATE when callsign equals
   registration.
5. Engines: engine code such as `L2J` means landplane, 2 engines, jet. The
   kind selects the label and the two-tone icon.
6. Emergency: feed `emergency`, `alert`, and `spi`, then 7500, 7600, 7700.
7. Phase, trend, and CPA: derived from altitude, vertical rate, ground speed,
   track, and local distance samples.
8. Altitude profile: OpenSky track altitude when present, local samples
   otherwise. Cap the plotted points at 96.
9. Nearest airport and runway: local OurAirports runways. Alignment requires
   15 degrees or less and 15 NM or less to the threshold.
10. Position age and tracked time: `fixAt` and `firstSeen`. `firstSeen` is page
    session time, so the card labels it `TRACKED`.

Licenses:

- OpenFlights airlines.dat, ODbL 1.0.
- FAA ACD and FAA Order JO 7360.1K, US public domain.
- AviationShop registration prefixes, CC0 1.0.
- Twemoji country flags, CC-BY 4.0.
- AirlineIcons airline marks, trademarks of their owners, used for
  identification only.
- static-airlines marks and the airline-logos dataset Iran Air mark,
  trademarks of their owners. The icon sources state no license.
- OpenStreetMap place data, ODbL.
- OurAirports, public domain.
- adsbdb callsign routes, used through the public API. Flight-route data is the
  work of David Taylor, Edinburgh, and Jim Mason, Glasgow. It is not
  redistributed as a database.
- Airframe plates, engine glyphs, and card symbols are original vector work
  for this project. See [`ICONS.md`](ICONS.md) and [`AIRFRAMES.md`](AIRFRAMES.md).

### State

- Settings cookie: `airplane-radar-settings`, with one-year Max-Age, `/` path,
  SameSite Lax, and Secure on HTTPS.
- Keys: `unit`, `rangeNm`, `rpm`, `pollSec`, `cursor`, `display`, `labels`,
  `rangeByTier`, and optional `station` (`lat`, `lon`, `source`: `geo`, `ip`,
  or `manual`). Legacy local storage migrates once and is removed.
- Runtime station sources: `shared` (URL), `default`, `geo`, `ip`, `manual`.
- Share URLs: `?lat=&lon=&hex=&r=`.
- Selecting writes the current aircraft and station. Clearing removes `hex`
  and `r` but keeps the station.

## 10. Whitespace and large-screen rules

- Large screens use width for tables and sidebars, not oversized type.
- Settings content has a max useful width. Extra dialog width goes to the
  preview/sidebar and margins, not stretched inputs.
- Do not let a dialog become a phone layout in the middle of a 1920 px window.
  If a panel has room for a table, use a table. If it has room for a preview,
  use a preview.
- Empty space is allowed around a focused group, but not inside a control row.
- At 200% text, prefer stacking and scrolling over shrinking.
- A phone gets one primary surface at a time: scope plus console, or the
  full-screen aircraft inspector, or a dialog. Never add another permanent
  panel.

## 11. QA matrix

Minimum layout checks for UI changes:

| Size | What to check |
| --- | --- |
| 280x320 | No horizontal overflow, settings scroll, traffic filters, footer |
| 320x568 | Nav tabs, settings form, card scroll, console row |
| 390x844 | Phone header wrap, console, full-screen inspector, settings aside |
| 768x1024 | Tablet tabs, two-column settings, bottom console, inspector sheet |
| 844x390 | Phone landscape rail, two-column inspector, settings tabs |
| 1024x768 | Tablet-land rail (170 px), settings sidebar, docked 400 px inspector |
| 1366x768 | Laptop rail (8 rows), table preview select visible, compact settings, docked 420 px inspector |
| 1920x1080 | Desktop rail, two-column overview, sidebar settings, preview, 540 px inspector |
| 2560x1440 | Wide rail (14 rows, 400 px), dialog caps, 620 px inspector |
| 200% text | Tabs pinned and wrapped at top of inspector scroll, one-column settings and panels, no clip |
| Reduced motion | No pop, ping, pulse, stagger, dialog transform |

Functional checks:

- Open and close every dialog with mouse, keyboard, and Escape.
- Focus trap and focus restore. Inspector tabs, chart scrub, data table,
  airframe stage, and signal disclosure.
- Settings section switch with mouse and arrow keys.
- Apply validation from a different section.
- Search, AIR/GND, altitude filter, clear filters.
- Row order freeze and focused-row pause.
- Range stepper, presets, pinch, per-tier memory.
- Share URL restore and clear.
- Missing history, limited feed, empty feed.
- No console errors after load.

## 12. Known limitations

- Verification is Chromium emulation. Physical iOS and Android, Safari,
  Firefox, and real screen readers remain manual gaps.
- No aircraft photo is shown. Track history comes from the OpenSky track
  endpoint, which supplies positions only; photo APIs would add keys or rate
  limits. Route pairs come from adsbdb callsign lookup as context, not a live
  clearance.
- The static airline and type maps are a curated starter set. Unknown values
  degrade to the feed description or an em dash.
- Canvas performance on very dense feeds is bounded by the static layer,
  capped backing store, and reduced per-plane shadows, but not sprite-atlas
  optimized yet.
- Dynamic Type on iOS is not explicitly opted into with `-apple-system-body`.
  Browser text scaling and rem tokens are the supported path today.
