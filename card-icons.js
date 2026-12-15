/*
 * Airplane Radar card icon sprite. 40 original symbols on a 24 x 24 grid.
 * 1.8 px stroke, round caps and joins, currentColor only.
 * No third-party icon set. Drawn for this project.
 */
(function () {
  "use strict";
  const root = typeof window !== "undefined" ? window : globalThis;

  const DOT = '<circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none"/>';
  const PLANE = '<path d="M12 3.2c.86 0 1.38 1.18 1.5 2.92l.1 2.86 5.2 3.02v1.42l-5.2-1.62v2.86l1.56 1.14v1.34L12 16.1l-3.16 1.34v-1.34l1.56-1.14v-2.86L5.2 13.72V12.3l5.2-3.02.1-2.86C10.62 4.38 11.14 3.2 12 3.2Z"/>';

  const SYMBOLS = {
    "ci-dist": // radar: open rings, sweep, centre contact
      '<path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7.5a4.5 4.5 0 1 0 4.5 4.5"/><path d="M12 12l6.2-6.2"/>' + DOT,
    "ci-alt": // altitude: climb arrow over a level datum
      '<path d="M12 16.5V5"/><path d="M7.4 9.6 12 5l4.6 4.6"/><path d="M4 19h16"/>',
    "ci-gs": // ground speed: airspeed dial
      '<path d="M3.8 16.4a9 9 0 1 1 16.4 0"/><path d="M12 15.2l4.4-5.4"/><circle cx="12" cy="15.2" r="1.4" fill="currentColor" stroke="none"/>',
    "ci-vs": // vertical rate: paired up and down arrows
      '<path d="M8 17V5"/><path d="M4.7 8.3 8 5l3.3 3.3"/><path d="M16 7v12"/><path d="M12.7 15.7 16 19l3.3-3.3"/>',
    "ci-brg": // bearing: compass card and needle
      '<circle cx="12" cy="12" r="9"/><path d="M15.8 8.2l-2.3 5.3-5.3 2.3 2.3-5.3z"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/>',
    "ci-sqk": // squawk: four-digit code
      '<rect x="4.2" y="4.2" width="6.2" height="6.2" rx="1.2"/><rect x="13.6" y="4.2" width="6.2" height="6.2" rx="1.2"/><rect x="4.2" y="13.6" width="6.2" height="6.2" rx="1.2"/><rect x="13.6" y="13.6" width="6.2" height="6.2" rx="1.2"/>',
    "ci-trk": // track: heading arrow
      '<path d="M12 3.4 19 20l-7-3.6L5 20z"/><path d="M12 8.4V14"/>',
    "ci-age": // age: clock
      '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.2V12l3.3 2"/>',
    "ci-phase": // phase: aircraft in climb attitude
      '<g transform="rotate(32 12 12)">' + PLANE + '</g>',
    "ci-trend": // closing trend: arrows toward each other
      '<path d="M3.4 12h6.4"/><path d="M6.8 8.8 10 12l-3.2 3.2"/><path d="M20.6 12h-6.4"/><path d="M17.2 8.8 14 12l3.2 3.2"/>',
    "ci-eta": // ETA: clock with an outbound arrival arrow
      '<path d="M13 18.8a7.6 7.6 0 1 1 5.3-5.3"/><path d="M11 7.6v3.9l2.6 1.7"/><path d="M15.1 15.1l5.3 5.3"/><path d="M20.4 16.2v4.2h-4.2"/>',
    "ci-airport": // airport: control tower
      '<path d="M9.4 8.4h5.2l1.3-3.8H8.1z"/><path d="M12 4.6V3"/><path d="M9.9 6.7h4.2"/><path d="M10.7 8.4 10 18.6h4l-.7-10.2"/><path d="M5.6 20.6h12.8"/>',
    "ci-runway": // runway: converging edges and centreline
      '<path d="M8.4 3.6 3.8 20.4"/><path d="M15.6 3.6l4.6 16.8"/><path d="M12 5v2.6"/><path d="M12 10.6v2.8"/><path d="M12 16.6v2.4"/>',
    "ci-route": // route: two waypoints and a filed course
      '<circle cx="5.4" cy="18.6" r="2.2"/><circle cx="18.6" cy="5.4" r="2.2"/><path d="M7.6 18.6h5.2a3 3 0 0 0 3-3V9.8a2.2 2.2 0 0 1 2.2-2.2"/>',
    "ci-operator": // operator: hangar
      '<path d="M4 20v-7a8 8 0 0 1 16 0v7"/><path d="M8.6 20v-5.2a3.4 3.4 0 0 1 6.8 0V20"/><path d="M3 20h18"/>',
    "ci-country": // country: flag
      '<path d="M6 21V4"/><path d="M6 5h12l-2.6 4L18 13H6"/>',
    "ci-wake": // wake turbulence: curling slipstream lines
      '<path d="M3.4 7.8h9.4c1.7 0 2.7-.9 2.7-2.2 0-1.2-1-2.1-2.3-2.1-1 0-1.9.6-2.1 1.6"/><path d="M3.4 12.2h13.8c1.9 0 3.3 1 3.3 2.6 0 1.4-1.2 2.5-2.8 2.5-1.3 0-2.3-.7-2.6-1.9"/><path d="M5.2 16.6h5.4c1.4 0 2.4.8 2.4 2 0 1.1-.9 2-2.1 2-1 0-1.8-.5-2.1-1.4"/>',
    "ci-engine": // engine: fan face with five swept blades
      '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="2.3"/>' +
      '<path d="M12 9.7 11 4.9c.66-.25 1.34-.25 2 0z"/>' +
      '<path d="M12 9.7 11 4.9c.66-.25 1.34-.25 2 0z" transform="rotate(72 12 12)"/>' +
      '<path d="M12 9.7 11 4.9c.66-.25 1.34-.25 2 0z" transform="rotate(144 12 12)"/>' +
      '<path d="M12 9.7 11 4.9c.66-.25 1.34-.25 2 0z" transform="rotate(216 12 12)"/>' +
      '<path d="M12 9.7 11 4.9c.66-.25 1.34-.25 2 0z" transform="rotate(288 12 12)"/>',
    "ci-built": // built: calendar
      '<rect x="4" y="5.4" width="16" height="15" rx="1.8"/><path d="M8.2 3.4v4"/><path d="M15.8 3.4v4"/><path d="M4 10.6h16"/>',
    "ci-hex": // hex: transponder address
      '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z"/><path d="M12 9.1 14.7 12 12 14.9 9.3 12z" fill="currentColor" stroke="none"/>',
    "ci-category": // category: tag
      '<path d="M4.2 5.6v5.2l8.4 8.4a1.7 1.7 0 0 0 2.4 0l4-4a1.7 1.7 0 0 0 0-2.4l-8.4-8.4H5.4a1.2 1.2 0 0 0-1.2 1.2z"/><circle cx="8.2" cy="8.2" r="1.2" fill="currentColor" stroke="none"/>',
    "ci-signal": // signal: strength bars
      '<path d="M4.6 20v-3.4"/><path d="M9.5 20V13"/><path d="M14.5 20V9"/><path d="M19.4 20V4"/>',
    "ci-accuracy": // accuracy: target reticle
      '<circle cx="12" cy="12" r="6.4"/><path d="M12 2.6V6"/><path d="M12 18v3.4"/><path d="M2.6 12H6"/><path d="M18 12h3.4"/>' + DOT,
    "ci-source": // source: broadcast mast
      '<circle cx="12" cy="9" r="1.6" fill="currentColor" stroke="none"/><path d="M8.5 6.6a5 5 0 0 1 7 0"/><path d="M5.6 4a9.2 9.2 0 0 1 12.8 0"/><path d="M12 10.4V20"/><path d="M8.4 20 12 10.4l3.6 9.6"/>',
    "ci-alert": // alert: caution triangle
      '<path d="M10.3 4.5 3.1 17.2a2 2 0 0 0 1.7 3h14.4a2 2 0 0 0 1.7-3L13.7 4.5a2 2 0 0 0-3.4 0z"/><path d="M12 9.4v4.3"/><path d="M12 17.1h.01" stroke-width="2.3"/>',
    "ci-ground": // ground: aircraft on the apron
      '<g transform="scale(.86) translate(1.95 1.2)">' + PLANE + '</g><path d="M4 20.6h16"/>',
    "ci-ident": // ident: transponder pulse
      '<path d="M3.2 12.2h4.1l2.2-6.2 3.6 12 2.2-5.8h5.5"/>',
    "ci-military": // military: shield and chevron
      '<path d="M12 3 19.4 6v5.4c0 4.4-2.9 7.8-7.4 9.6-4.5-1.8-7.4-5.2-7.4-9.6V6z"/><path d="M8.8 11.2 12 14.4l3.2-3.2"/>',
    "ci-cargo": // cargo: freight crate
      '<path d="M4 7.6 12 3.2l8 4.4v8.8L12 20.8l-8-4.4z"/><path d="M4 7.6 12 12l8-4.4"/><path d="M12 12v8.8"/><path d="M8 5.4l8 4.4"/>',
    "ci-stale": // stale: hourglass
      '<path d="M6.6 3.6h10.8"/><path d="M6.6 20.4h10.8"/><path d="M7.8 3.6v2.9c0 2.4 3 3.8 4.2 5.5 1.2-1.7 4.2-3.1 4.2-5.5V3.6"/><path d="M7.8 20.4v-2.9c0-2.4 3-3.8 4.2-5.5 1.2 1.7 4.2 3.1 4.2 5.5v2.9"/>',
    "ci-live": // live: broadcast waves
      DOT + '<path d="M8.4 8.4a5.1 5.1 0 0 0 0 7.2"/><path d="M15.6 8.4a5.1 5.1 0 0 1 0 7.2"/><path d="M5.3 5.3a9.5 9.5 0 0 0 0 13.4"/><path d="M18.7 5.3a9.5 9.5 0 0 1 0 13.4"/>',
    "ci-copy": // copy: two sheets
      '<rect x="8.2" y="8.2" width="11.8" height="11.8" rx="1.8"/><path d="M15.8 8.2V6a1.8 1.8 0 0 0-1.8-1.8H6A1.8 1.8 0 0 0 4.2 6v8a1.8 1.8 0 0 0 1.8 1.8h2.2"/>',
    "ci-share": // share: chain link
      '<path d="M10.3 13.7 7.8 16.2a3.4 3.4 0 0 1-4.8-4.8l2.9-2.9a3.4 3.4 0 0 1 4.8 0"/><path d="M13.7 10.3l2.5-2.5a3.4 3.4 0 0 1 4.8 4.8l-2.9 2.9a3.4 3.4 0 0 1-4.8 0"/><path d="M9.7 14.3l4.6-4.6"/>',
    "ci-pin": // pin: location marker
      '<path d="M12 21c1.8-1.5 7-6 7-11.2A7 7 0 0 0 5 9.8C5 15 10.2 19.5 12 21z"/><circle cx="12" cy="9.8" r="2.5"/>',
    "ci-info": // info
      '<circle cx="12" cy="12" r="8.8"/><path d="M12 11.2v5.2"/><path d="M12 7.6h.01" stroke-width="2.3"/>',
    "ci-chevron": // disclosure
      '<path d="M6.4 9.4 12 15l5.6-5.6"/>',
    "ci-search": // search
      '<circle cx="10.6" cy="10.6" r="6.4"/><path d="M20 20l-4.8-4.8"/>',
    "ci-filter": // filter
      '<path d="M4 5.2h16l-6.1 7.2v5.8l-3.8 1.6v-7.4z"/>',
    "ci-close": // close
      '<path d="M6.2 6.2 17.8 17.8"/><path d="M17.8 6.2 6.2 17.8"/>',
    "ci-refresh": // refresh
      '<path d="M20 4.6v5h-5"/><path d="M19.5 9.6A8 8 0 1 0 20 12"/>',
  };

  const NAMES = Object.keys(SYMBOLS);
  const symbol = (id, inner) => `<symbol id="${id}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${inner}</symbol>`;
  const SPRITE = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">` +
    `\n  <!-- Airplane Radar card icon sprite: 40 original symbols, 24x24, 1.8 stroke, round caps. -->` +
    NAMES.map(id => `\n  ${symbol(id, SYMBOLS[id])}`).join("") +
    `\n</svg>`;

  function mount(doc) {
    if (!doc || !doc.body || doc.getElementById("cardIconSprite")) return;
    const template = doc.createElement("template");
    template.innerHTML = SPRITE;
    const svg = template.content.firstElementChild;
    if (!svg) return;
    svg.id = "cardIconSprite";
    svg.classList.add("svg-defs");
    doc.body.appendChild(svg);
  }

  if (root.document) {
    if (root.document.body) mount(root.document);
    else root.document.addEventListener("DOMContentLoaded", () => mount(root.document), { once: true });
  }
  root.RADAR_CARD_ICONS = { names: NAMES, sprite: SPRITE, symbols: SYMBOLS };
})();
