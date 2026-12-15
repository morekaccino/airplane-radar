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
| tablet-land | 900-1199 | Right rail | Sidebar 200 px | 10 |
| laptop | 1200-1599 | None | Sidebar 220 px | 12 |
| desktop | 1600-2199 | Right rail 10 rows | Sidebar 240 px | 14 |
| wide | >= 2200 | Right rail 12 rows | Sidebar 260 px | 16 |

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

- Clock is hidden on micro, tiny, and small.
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
- Track path is dashed, with fading fixes and an animated reveal.
- Reduced motion disables pop, ping, pulse, and reveal.

### 5.3 Traffic console

- Bottom console on phones and tablet portrait. Three rows when there is
  room, one row on short screens, none when space is insufficient.
- Right rail on phone landscape, tablet landscape, desktop, and wide.
- 10 rows on desktop, 12 on wide.
- Each row is a DOM option with a 44 px target, flight/type on the left, distance
  and altitude on the right.
- Rows use roving tabindex. Arrow keys move, Enter selects, Escape clears.
- Row order freezes while a row has focus. The focused row pauses its own live
  values. Other rows may update in place.
- A selected aircraft replaces the console with the flight-strip card.

### 5.4 Traffic dialog and wide table

- Phones: full screen, filters, scrollable list, fixed footer.
- Tablet: centered sheet.
- Laptop and larger: wide table with filters and a preview sidebar.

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

### 5.5 Selected aircraft flight strip

The card is a floating flight strip, not a dashboard. One scan answers
identity, phase, trend, proximity, and three primary numbers. Secondary data
lives in drawers.

Reading order: header, vitals, secondary line, status rail, route, drawers,
footer.

Header:

- State dot and word: `LIVE`, `STALE`, or `ALERT`. Hex on the right.
- Callsign, then type and registration. The model lives in the AIRFRAME drawer.
- Chips carry state only: emergency, alert, ident, ground, military, cargo,
  private, limited.
- Refresh countdown and close, each 44 px. Copy and link sit in the footer.
- Sticky at the top of the card.

Status rail:

- Three columns: `PHASE`, `TREND`, `NEAREST`.
- Phase sub: vertical rate, assigned altitude, or runway.
- Trend sub: range rate.
- Nearest sub: airport distance and bearing, final runway, or overhead/CPA
  time. `OVH <1M` is overhead in under one minute.
- Labels 9 px, values 14 px, subs 10 px. No boxes or icons.

Vitals:

- Three large readouts: `DIST`, `ALT`, `GS`.
- Units live in the labels: `DIST NM`, `ALT FT`, `GS KT`.
- Values are pure numbers with tabular figures. `ALT` carries a small trend
  arrow.
- Labels 9 px, values 18 to 21 px depending on tier.

Secondary line:

- Bearing, track, vertical rate, squawk, in one wrapping line.
- Labels 9 px, values 12 px. No boxes.

Route:

- One compact row: origin, arrow, destination, distance on the right.
- Second line: airline and `ADS-B DB`.
- Hidden when unavailable.
- Callsign context, not a live clearance.

Drawers:

- Three full-width rows: `ALTITUDE`, `AIRFRAME`, `DATA`.
- Closed by default. Opening one closes the others.
- Header: icon, uppercase label, summary on the right, chevron. 44 px minimum.
- Open header uses `surface-2` and a 2 px signal edge.
- Panel uses `grid-template-rows: 0fr / 1fr` with visibility. Open 220 ms
  ease-out, close 140 ms ease-in. Body opacity 120 ms in, 80 ms out. Chevron
  160 ms.
- Closed panels are `inert`. Buttons use `aria-expanded` and `aria-controls`.
  If focus is inside a closing panel, it returns to the button.
- New contact closes every drawer without animation and resets card scroll.

ALTITUDE drawer:

- OpenSky 20-minute track when present, local samples otherwise.
- Chart 56 px with area fill, min/max labels, time ticks, current dot, and an
  amber dashed selected-altitude line when in range.
- Meta line: source, span, points, unit, selected altitude.
- Three summary stats: max altitude, span, distance flown.
- Summary when closed: `20 MIN · OPENSKY`, `5 PTS · LOCAL`, `TRACK LIMITED`,
  or `NO HISTORY`. A 48 x 14 px sparkline sits beside the summary when data
  exists.

AIRFRAME drawer:

- Silhouette 64 px, or 56 px on the narrowest card.
- Spec rows: model, class, operator with mark, country with flag, wake,
  engines with two-tone icon, build year and age, category.
- One column below 380 px of card width. Two columns at 380 px and above.
- Values right-aligned, labels left.

DATA drawer:

- Grouped `SOURCE`, `ACCURACY`, `ASSIGNED`.
- Source: source, accuracy, signal, messages, message age, position age, first
  position, route source.
- Accuracy: NIC, RC, NACp, NACv, SIL, SIL type, SDA, GVA, ADS-B version.
- Assigned: QNH, MCP altitude, geometric altitude, selected heading, IAS, TAS,
  Mach.
- Two columns above 300 px, one below.
- Footnote: route source is callsign context, not a clearance.
- Summary when closed: `ADS-B · HIGH · 0s`.

Footer:

- `TRACKED` time, track source, and refresh result.
- Copy summary and copy link, 44 px touch targets.
- Keep the selected contact after it leaves range or stops updating. Show
  STALE and last-known data. Resume on return. Clear only on user action or a
  station change.

Type and color:

- Labels 9 to 12 px by tier, values 12 to 21 px.
- Mono for values and codes, sans for labels.
- Signal green only for live state, open drawer edge, selected altitude, and
  targets. Amber only for stale and limited. Red only for alert.

Responsive behavior:

- Phone: bottom card, `min(66dvh, 560px)`, internal scroll.
- Tablet: 520 px wide, `min(50dvh, 480px)`.
- Laptop no-console: 350 px wide, `min(78dvh, 760px)`.
- Rail: full height from the header to 24 px above the bottom bar, cap 880 px.
- Tablet-land: 320 px overlay.
- Phone-land: 320 px overlay. The closed strip is about 480 px, so it scrolls.
- Desktop rail 360 px. Wide rail 380 px.
- 200% text: card widens to 440 px where space allows. Status rail stacks to
  one column. Vitals stay in three columns. Drawer summaries and sparklines
  hide. Drawer spec and data grids use one column. Identity lines wrap instead
  of truncating.
- Entrance: 200 ms fade and 8 px rise. Card scroll returns to top on a new
  selection. Respect reduced motion for entrance, chevron, and drawer motion.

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
  location.
- Advanced: poll seconds, source chips, attribution.
- Cursor: coordinates, bearing, distance. Hidden on touch.

Behavior:

- Values persist when switching sections.
- Apply validates all sections. The first invalid field switches to its
  section, focuses the field, and marks `aria-invalid`.
- Cancel discards.
- The section title is a focus target on keyboard navigation.
- Section descriptions state the purpose in one line.
- The mini scope shows range, sweep, tracks, and status. It rotates at the
  selected sweep speed and pauses when the sweep is paused. It is hidden at
  200% text, where the summary strip remains.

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

### 6.2 Altitude profile

- Inline SVG, 240x44 viewBox.
- Last 36 local samples, one per poll.
- 10k-style horizontal grid lines, 1.25 px trace, 2.5 px current dot.
- `BUILDING` until two samples exist.
- Accessible label includes sample count and altitude range.
- Samples are local to the session. No request is made.

### 6.3 Refresh ring

- The refresh control is a 44 px icon button beside the close button. Both use
  the same 1 px border, hover surface, focus outline, and box size. The gap is
  4 px.
- A 24 px, 1.25 px progress ring sits inside the button with the countdown
  seconds centered in 9 px mono. Hover or keyboard focus swaps the number for
  a 13 px refresh icon. The ring remains visible.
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
- At 200% text both header buttons cap at 56 px, the ring caps at 32 px, and
  the countdown uses the scaled type size.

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
| Card reveal | 200 ms | n/a | out | fade + 8 px rise |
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
- `route/` from adsbdb, cached six hours for hits, ten minutes for misses.
- `airports/` from OurAirports, cached by the server.
- `place/` from Nominatim.

### Static `data.js`

- `AIRLINES`: ICAO callsign prefix to airline name.
- `TYPES`: ICAO type to [model, wake, engine code].
- `COUNTRIES`: ISO code to country name.
- `REG_PREFIXES`: longest-match registration prefix to ISO.
- `CATEGORIES`: ADS-B emitter category to label.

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

- Local storage: `airplane-radar-settings`.
- Keys: unit, rangeNm, rpm, pollSec, cursor, display, labels, rangeByTier.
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
- A phone gets one primary surface at a time: scope plus console, or scope
  plus flight strip, or a dialog. Never add another permanent panel.

## 11. QA matrix

Minimum layout checks for UI changes:

| Size | What to check |
| --- | --- |
| 280x320 | No horizontal overflow, settings scroll, traffic filters, footer |
| 320x568 | Nav tabs, settings form, card scroll, console row |
| 390x844 | Phone header wrap, console, flight strip, settings aside |
| 768x1024 | Tablet tabs, two-column settings, bottom console |
| 844x390 | Phone landscape rail, short-height dialog, settings tabs |
| 1024x768 | Tablet-land rail, settings sidebar, flight strip |
| 1366x768 | Laptop table, preview, short-height dialog |
| 1920x1080 | Desktop rail, wide table, settings sidebar, preview |
| 2560x1440 | Wide dialog caps, whitespace, table height |
| 200% text | One-column settings, hidden aside, wrapped meta, scroll |
| Reduced motion | No pop, ping, pulse, stagger, dialog transform |

Functional checks:

- Open and close every dialog with mouse, keyboard, and Escape.
- Focus trap and focus restore.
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
- No aircraft photo or live route pair is shown. The available track endpoint
  supplies positions only, and photo/route APIs would add keys or rate limits.
- The static airline and type maps are a curated starter set. Unknown values
  degrade to the feed description or an em dash.
- Canvas performance on very dense feeds is bounded by the static layer,
  capped backing store, and reduced per-plane shadows, but not sprite-atlas
  optimized yet.
- Dynamic Type on iOS is not explicitly opted into with `-apple-system-body`.
  Browser text scaling and rem tokens are the supported path today.
