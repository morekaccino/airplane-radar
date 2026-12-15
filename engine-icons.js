/*
 * Airplane Radar two-tone engine glyphs. 24 x 24 grid, original artwork.
 * J = turbofan, T = turboprop, P = piston radial, E = electric motor.
 * Colors follow the card palette through --engine-bright and --engine-dark.
 */
(function () {
  "use strict";
  const root = typeof window !== "undefined" ? window : globalThis;
  const BRIGHT = "var(--engine-bright, #70e08c)";
  const DARK = "var(--engine-dark, #0f3d21)";
  const OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">';
  const CLOSE = "</svg>";

  function repeated(markup, count, cx, cy) {
    let out = markup;
    for (let i = 1; i < count; i++) {
      out += `<g transform="rotate(${(360 / count * i).toFixed(2)} ${cx} ${cy})">${markup}</g>`;
    }
    return out;
  }

  // Turbofan: nacelle ring, seven swept wide-chord blades, spinner.
  const fanBlade = `<path d="M11.2 9.8C11.4 7.5 12 5.7 13.3 4.1c.2 1.6 1.2 2.6 2.6 3.1.1 1.6-.6 3.1-2 4.2-1 .8-2.3 1-3.4.6z" fill="${BRIGHT}"/>`;
  const J = OPEN +
    `<circle cx="12" cy="12" r="10" fill="${BRIGHT}"/>` +
    `<circle cx="12" cy="12" r="8.1" fill="${DARK}"/>` +
    repeated(fanBlade, 7, 12, 12) +
    `<circle cx="12" cy="12" r="2.7" fill="${BRIGHT}"/>` +
    `<circle cx="12" cy="12" r="1.15" fill="${DARK}"/>` +
    CLOSE;

  // Turboprop: four broad scimitar blades around a spinner.
  const paddle = `<path d="M11.5 9.4c-.2-3 .6-5.6 2.7-7.7 1.8 1.5 2.2 4 1.5 6.5-.6 2.1-2 3.6-3.9 4.1-.7-.6-.8-1.6-.3-2.9z" fill="${BRIGHT}"/>`;
  const T = OPEN +
    repeated(paddle, 4, 12, 12) +
    `<circle cx="12" cy="12" r="3.3" fill="${BRIGHT}"/>` +
    `<circle cx="12" cy="12" r="1.6" fill="${DARK}"/>` +
    `<circle cx="12" cy="12" r=".62" fill="${BRIGHT}"/>` +
    CLOSE;

  // Piston: five-cylinder radial with fin cuts and a crankcase.
  const cylinder = `<g>` +
    `<rect x="9.6" y="1.1" width="4.8" height="6.3" rx="1.7" fill="${BRIGHT}"/>` +
    `<rect x="9.6" y="2.9" width="4.8" height=".9" fill="${DARK}"/>` +
    `<rect x="9.6" y="5" width="4.8" height=".9" fill="${DARK}"/>` +
    `</g>`;
  const P = OPEN +
    repeated(cylinder, 5, 12, 12) +
    `<circle cx="12" cy="12" r="6.5" fill="${DARK}"/>` +
    `<circle cx="12" cy="12" r="5.7" fill="${BRIGHT}"/>` +
    `<circle cx="12" cy="12" r="3.1" fill="${DARK}"/>` +
    `<circle cx="12" cy="12" r="1.5" fill="${BRIGHT}"/>` +
    CLOSE;

  // Electric: segmented stator ring and a bolt.
  const E = OPEN +
    `<path fill-rule="evenodd" fill="${BRIGHT}" d="M12 1.7a10.3 10.3 0 1 1 0 20.6 10.3 10.3 0 0 1 0-20.6zm0 2.1a8.2 8.2 0 1 0 0 16.4 8.2 8.2 0 0 0 0-16.4z"/>` +
    `<g fill="${DARK}">` +
    `<rect x="10.9" y="1.2" width="2.2" height="3.6" transform="rotate(45 12 12)"/>` +
    `<rect x="10.9" y="1.2" width="2.2" height="3.6" transform="rotate(135 12 12)"/>` +
    `<rect x="10.9" y="1.2" width="2.2" height="3.6" transform="rotate(225 12 12)"/>` +
    `<rect x="10.9" y="1.2" width="2.2" height="3.6" transform="rotate(315 12 12)"/>` +
    `</g>` +
    `<path d="M13.4 5.9 7.5 13h3.7l-.7 5.1 6-7.4h-3.7z" fill="${BRIGHT}"/>` +
    CLOSE;

  root.RADAR_ENGINE_ICONS = { J, T, P, E };
})();
