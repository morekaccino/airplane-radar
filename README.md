<p align="center">
  <img src="docs/banner.svg" alt="Airplane Radar" width="100%">
</p>

<p align="center">
  <img alt="Docker" src="https://img.shields.io/badge/docker-ready-2496ED?logo=docker&logoColor=white&labelColor=000000">
  <img alt="Python" src="https://img.shields.io/badge/python-3.12-3776AB?logo=python&logoColor=white&labelColor=000000">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-00ff66?labelColor=000000">
</p>

A live ADS-B radar that runs in the browser. A small Python server fetches aircraft positions, airport runways, place names, callsign routes, network location, and track history. The front end draws a sweep scope on a canvas and renders local 3D airframe models. No build step.

Live at <https://radar.mrkazemi.com/>.

![Airplane Radar scope](docs/screenshot.png)

## Run it

```sh
docker compose up --build
```

Open <http://127.0.0.1:8000>. Stop it with `docker compose down`.

Without Docker:

```sh
python serve.py
```

Python 3.10 or newer. No packages to install.

On first open the app asks for device location. If permission is denied, the server estimates the city or country from the request IP and centers the station on the nearest major airport. JFK is the last-resort default. The app remembers the station and every settings change in the `airplane-radar-settings` cookie. Click SETTINGS to change range, units, sweep speed, poll interval, or station. Click the place name to jump to station settings, or click RANGE to open the range sheet. URL coordinates take priority for that visit and stay out of the cookie:

```text
http://127.0.0.1:8000/?lat=51.4700&lon=-0.4543
```

A selected aircraft is written to the URL with its station and range, so the link reopens the same contact:

```text
http://127.0.0.1:8000/?lat=40.64130&lon=-73.77810&hex=abb007&r=25
```

## What it does

- Draws aircraft in range, with a fading sweep trail and labels.
- Select a track from the scope, the nearest-contact console, or the full traffic list.
- Search traffic by flight, type, registration, hex, or squawk. Filter by air or ground and by altitude band.
- Laptops and desktops get a wide traffic table with a live preview pane, bearing rose, and a compact primary action at every dialog height.
- The main screen keeps a right traffic rail from tablet landscape upward: 3 rows on landscape, 8 on laptops, 10 on desktop, and 14 on wide screens. The scope centers in the space beside the rail.
- Selected aircraft open an adaptive inspector: identity and state, a plain-language situation sentence, three primary readouts, relative radar and nearest airport side by side on roomy cards, altitude profile, callsign route, and `OVERVIEW`, `AIRFRAME`, and `SIGNAL` tabs. Tabs wrap and pin to the top of the scroll region at 200% text.
- 131 original airframe plates resolve from type, category, and model text: 32 class planforms and 99 measured type planforms. The scope, rows, preview, and inspector use the same vector paths. Bodies use an opaque gradient, propellers use a clean spinner cone, and only structural detail appears at larger sizes.
- The inspector `AIRFRAME` tab replaces the plate with a rotating 3D model from a local open-license library: 116 models and 275 ICAO type codes covering Airbus, Boeing, Cirrus, Cessna (including dedicated 150 and 152 models), regional, business, helicopter, military, and Russian aircraft. Models render as a green wireframe mesh over the transparent stage grid; the SVG plate remains the fallback. Models load on demand from `models/` and never call an external service.
- Static airline, type, and registration data ships with the app. No extra API, key, or request for those tables.

The full silhouette set is documented in [`docs/AIRFRAMES.md`](docs/AIRFRAMES.md). Open [`icons/index.html`](icons/index.html) to browse 32 class planforms and 99 measured type planforms at scope and card sizes. Open [`icons/card-icons.html`](icons/card-icons.html) to browse the 40 original card symbols and four engine glyphs. Sources, optical tiers, and research notes are in [`docs/ICONS.md`](docs/ICONS.md).
- Dialog, row, card, and canvas motion use short WAAPI and CSS transitions. Reduced motion is respected.
- Shows distance, altitude, ground speed, vertical rate, squawk, position age, and tracked time.
- Shows runway layouts for nearby airports and optional ground traffic.
- Sets label density to AUTO, ALL, or OFF. Phones keep the nearest and selected labels.
- Pinch the scope or use the RANGE sheet to zoom. Each screen class remembers its own range.
- Asks for device location on first open. Denied or unavailable location falls back to an approximate network location near the nearest major airport. A saved device station refreshes silently when permission stays granted; a network station refreshes from the current IP on each open.
- Keeps station, units, range, sweep, poll interval, layers, labels, and cursor readouts in an `airplane-radar-settings` cookie. Legacy local storage migrates once.
- Caches the static scope layer and caps the canvas backing store near 8.3 megapixels.
- Caches API responses for four seconds and airport data for seven days.
- Serves a `/health` endpoint for container checks.

## How it fits together

```text
Browser (canvas + HUD + traffic console)
        |
        | /api /track /route /airports /place /locate
        v
serve.py (standard library)
        |
        +-- adsb.fi          aircraft positions
        +-- OpenSky          track history
        +-- adsbdb           callsign route
        +-- OurAirports      airport and runway data
        +-- Nominatim        place name
        +-- ipwho.is         approximate network location
        +-- ipapi.co         backup network location
```

The server exists because the data sources do not allow direct browser calls. It also keeps upstream rate limits and CORS out of the front end. Static requests are limited to an explicit allowlist of front-end assets, directory listings are disabled, and every response carries security headers, gzip compression for text assets, and ETag revalidation.

## Screen sizes

The interface has ten width classes plus a landscape variant. Each class sets its own HUD density, spacing, type scale, and canvas detail.

| Class | Width | Layout |
| --- | --- | --- |
| `micro` | under 300 px | top and bottom bars, three rings, nearest card only |
| `tiny` | 300–339 px | bars, three rings, one-row traffic console |
| `small` | 340–374 px | bars, four rings, one-row traffic console, clock hidden |
| `phone` | 375–429 px | bars, four rings, three-row traffic console, clock shown |
| `large` | 430–599 px | bars, four rings, three-row traffic console, roomiest phone spacing |
| `tablet` | 600–899 px | top corners, bottom traffic console, five rings, airport codes |
| `tablet-land` | 900–1199 px | four corners, right rail 3 rows, five rings, sidebar settings |
| `laptop` | 1200–1599 px | four corners, right rail 8 rows, wide traffic table, sidebar settings |
| `desktop` | 1600–2199 px | four corners, right rail 10 rows, wider table and preview, sidebar settings |
| `wide` | 2200 px and up | four corners, right rail 14 rows, widest table and settings, larger type and icons |

A landscape phone (height 500 px or less) uses `phone-land`: the HUD moves into two side rails, the scope takes the full height, the traffic console sits in the right rail, and settings use horizontal section tabs with a two-column form.

On touch screens, primary controls are at least 44 px tall. A tap selects a contact within 40 px. The nearest-contact console and the full traffic list give every aircraft a DOM row, keyboard access, and a reliable tap target. Row order freezes while a row has focus, and the focused row pauses its own live values. Phone labels are limited to the nearest and selected tracks. Hover cursor data is hidden. Settings open full screen on phones, as a compact sheet with horizontal section tabs on tablets, and with a left section sidebar on laptops and desktops. Full-screen settings use horizontal section tabs, with a compact live mini scope below the form on portrait phones 340 px and wider; the RANGE sheet is compact at every size.

The large-screen settings pane includes a live mini scope with range, sweep, track count, and status; the dialog fits its content and keeps Cancel and Apply right-aligned and compact. The selected-aircraft card is a tabbed inspector: header identity and state, a plain-language situation sentence, three large readouts, a secondary telemetry line, then `OVERVIEW`, `AIRFRAME`, and `SIGNAL`. On docked and tablet cards the relative radar and nearest airport sit side by side. The refresh button sits beside the close button, polls the feed immediately, and restarts the countdown. Primary actions use an outlined signal treatment instead of a solid green fill.

Text and line height use rem units, so the HUD and dialogs respond to the browser text size. At 200% text, the contact card widens where space allows, tabs move to the top of the scroll region and wrap, vitals stack, radar and data grids become one column, and the meta row wraps. Dialogs scroll rather than clip, and the scroll edge fades when more content is below. `prefers-reduced-motion` stops sweep, path, panel, and airframe turntable animation.

The chrome uses a green-tinted neutral palette. Saturated green marks only live state, selection, and interaction; the scope keeps the full CRT treatment. The nearest card, traffic console, and error states use text and shape, not color alone.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `RADAR_HOST` | `127.0.0.1` | Bind address. Compose sets `0.0.0.0`. |
| `RADAR_PORT` | `8000` | Port inside the container. |

The container runs as a non-root user with a read-only filesystem. `/tmp` is a named volume so airport data survives restarts.

## Development

```sh
python serve.py
```

Edit `index.html`, `serve.py`, the front-end modules (`card-metrics.js`, `aircraft-icons.js`, `airframe-models.js`, `airframe-3d.js`), or the static data files, then reload. With Python 3.12 and Node 22, run the checks from CI:

```sh
python -m unittest discover -s tests -p "test_*.py"
node --test tests/card-metrics.test.cjs tests/airframe-models.test.cjs tests/ui-contract.test.cjs
node tools/check-icons.cjs
```

CI runs these tests, the icon contract check, a `/health` smoke test, and the Docker build on every push and pull request.

## Design system

Read [`AGENTS.md`](AGENTS.md) before changing the interface. The full specification, including color tokens, responsive tiers, motion, data sources, accessibility, and the QA matrix, lives in [`docs/DESIGN.md`](docs/DESIGN.md).

## Data

Aircraft positions come from [adsb.fi](https://opendata.adsb.fi). Track history comes from the [OpenSky Network](https://opensky-network.org). Callsign routes come from [adsbdb](https://www.adsbdb.com). Airport and runway data comes from [OurAirports](https://ourairports.com/data/). Place names come from [OpenStreetMap](https://www.openstreetmap.org/copyright) through Nominatim.

When device location is denied or unavailable, `/locate` estimates the approximate network location from the request IP through [ipwho.is](https://ipwho.is) with [ipapi.co](https://ipapi.co) as backup. Both are keyless. The server caches the result per IP for one day and snaps the station to the nearest large airport within 120 NM, then the nearest medium airport within 40 NM. No IP address is stored on disk.

Callsign routes are callsign-level context, not a live clearance. They can be stale or wrong for a given day. The format is cached in memory for six hours and is not redistributed as a database. adsbdb credits the flight-route data to David Taylor, Edinburgh, and Jim Mason, Glasgow; it may not be copied or incorporated into another database without their permission.

Airline names are derived from [OpenFlights airlines.dat](https://openflights.org/data.php) under the ODbL. Type, wake, and engine data are derived from the FAA Aircraft Characteristics Database and FAA Order JO 7360.1K, both public domain. Registration prefixes are derived from the CC0 [aircraft-registration-prefixes](https://github.com/AviationShop/aircraft-registration-prefixes) dataset. These tables ship in `data.js`; the app never calls another service for them.

Country flags come from [Twemoji](https://github.com/twitter/twemoji) under CC-BY 4.0. They ship in `flags.js` and render in a two-tone green filter, so no flag request is made per aircraft.

Airline icons come from [AirlineIcons](https://github.com/jack-jw/AirlineIcons). Additional airline marks come from [static-airlines](https://github.com/milzer-tech/static-airlines) and the [airline-logos dataset](https://github.com/sexym0nk3y/airline-logos) for Iran Air. They ship in `operator-logos.js`, which loads on the first aircraft selection and tints every mark to the app's green palette. Carriers with no square mark use a three-letter monogram. Airline names and marks remain trademarks of their owners and are used for identification only. The icon sources state no license; treat the marks as trademarks and get permission before commercial redistribution.

Airframe plates, engine glyphs, and the 40-symbol card sprite are original work for this project. The card sprite uses a 24 grid, 1.8 px stroke, and `currentColor`; it replaces the earlier Tabler and Lucide imports. Details, optical tiers, and research notes are in [`docs/ICONS.md`](docs/ICONS.md) and [`docs/AIRFRAMES.md`](docs/AIRFRAMES.md).

3D airframe models come from open-license sources: [Flightradar24/fr24-3d-models](https://github.com/Flightradar24/fr24-3d-models) (GPL-2.0), [Ysurac/FlightAirMap-3dmodels](https://github.com/Ysurac/FlightAirMap-3dmodels) (GPL-2.0, derived from FGMEMBERS), [NASA Airborne Science 3D Models](https://airbornescience.nasa.gov/content/3D_Models_Gallery) (public domain), and converted packages from [FGMEMBERS](https://github.com/FGMEMBERS) (GPL-2.0/GPL-3.0). Per-model sources, changes, and license files are in [`models/CREDITS.md`](models/CREDITS.md) and `models/licenses/`. Three.js is vendored under the MIT license in `vendor/`.

ADS-B coverage is best effort. Do not use this for navigation.
## License

MIT for the application code. See [LICENSE](LICENSE). Bundled 3D models keep their own open licenses listed in `models/CREDITS.md`.
