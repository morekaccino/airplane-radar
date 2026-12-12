# Card icons

The aircraft card uses a 40-symbol SVG sprite from two MIT/ISC libraries.
The sprite is mounted by `card-icons.js` and rendered through `<use>`.

- Grid: 24 x 24.
- Stroke: 1.8 px.
- Caps and joins: round.
- Color: `currentColor`.
- No external requests at runtime.

## Sources

### Tabler Icons 3.57.0

- Repository: <https://github.com/tabler/tabler-icons>
- License: MIT. Copyright (c) 2020-2026 Pawel Kuna.
- Used for 35 of 40 symbols.
- License text: [`../licenses/tabler-LICENSE.txt`](../licenses/tabler-LICENSE.txt)

### Lucide Icons 1.91.0

- Repository: <https://github.com/lucide-icons/lucide>
- License: ISC. Copyright (c) 2026 Lucide Icons and Contributors.
- Used for 5 symbols: `arrow-up-from-line`, `gauge`, `chevrons-right-left`, `signal`, `info`.
- License text: [`../licenses/lucide-LICENSE.txt`](../licenses/lucide-LICENSE.txt)

Tabler is the base because it covers radar, tower, dialpad, propeller, road,
broadcast, hourglass, and the UI tail in one geometry. Lucide covers altitude,
ground speed, trend, signal, and info where Tabler is weaker or missing. Both
use a 24 grid and 2 px design stroke; the delivered sprite normalizes the
stroke to 1.8 for the card scale.

## Symbols

| ID | Concept | Source | License |
| --- | --- | --- | --- |
| `ci-dist` | distance / radar | Tabler `radar-2` | MIT |
| `ci-alt` | altitude | Lucide `arrow-up-from-line` | ISC |
| `ci-gs` | ground speed | Lucide `gauge` | ISC |
| `ci-vs` | vertical rate | Tabler `arrows-up-down` | MIT |
| `ci-brg` | bearing / compass | Tabler `compass` | MIT |
| `ci-sqk` | squawk / keypad | Tabler `dialpad` | MIT |
| `ci-trk` | track / heading | Tabler `navigation` | MIT |
| `ci-age` | age / clock | Tabler `clock` | MIT |
| `ci-phase` | phase | Tabler `plane` | MIT |
| `ci-trend` | trend (converging) | Lucide `chevrons-right-left` | ISC |
| `ci-eta` | ETA / arrival time | Tabler `clock-up` | MIT |
| `ci-airport` | airport / control tower | Tabler `tower` | MIT |
| `ci-runway` | runway | Tabler `road` | MIT |
| `ci-route` | route | Tabler `route-2` | MIT |
| `ci-operator` | operator / building | Tabler `building` | MIT |
| `ci-country` | country / flag | Tabler `flag` | MIT |
| `ci-wake` | wake turbulence | Tabler `wind` | MIT |
| `ci-engine` | engine / propeller | Tabler `propeller` | MIT |
| `ci-built` | build year | Tabler `calendar` | MIT |
| `ci-hex` | hex / chip | Tabler `cpu` | MIT |
| `ci-category` | category / tag | Tabler `tag` | MIT |
| `ci-signal` | signal | Lucide `signal` | ISC |
| `ci-accuracy` | accuracy / target | Tabler `crosshair` | MIT |
| `ci-source` | source / antenna | Tabler `building-broadcast-tower` | MIT |
| `ci-alert` | alert | Tabler `alert-triangle` | MIT |
| `ci-ground` | ground / taxi | Tabler `plane-inflight` | MIT |
| `ci-ident` | ident | Tabler `activity` | MIT |
| `ci-military` | military | Tabler `shield` | MIT |
| `ci-cargo` | cargo | Tabler `package` | MIT |
| `ci-stale` | stale / limited | Tabler `hourglass` | MIT |
| `ci-live` | live | Tabler `broadcast` | MIT |
| `ci-copy` | copy | Tabler `copy` | MIT |
| `ci-share` | share / link | Tabler `link` | MIT |
| `ci-pin` | pin / location | Tabler `map-pin` | MIT |
| `ci-info` | info | Lucide `info` | ISC |
| `ci-chevron` | chevron / disclosure | Tabler `chevron-down` | MIT |
| `ci-search` | search | Tabler `search` | MIT |
| `ci-filter` | filter | Tabler `filter` | MIT |
| `ci-close` | close | Tabler `x` | MIT |
| `ci-refresh` | refresh | Tabler `refresh` | MIT |

## Use

- Scope markers and the aircraft card use the same `ci-*` ids.
- The status, vitals, and details text carry meaning. Icons are supporting.
- Icon-only buttons have accessible names.
- `icons/card-icons.html` is the contact sheet. Open it from the repository so
  `../card-icons.js` resolves.
