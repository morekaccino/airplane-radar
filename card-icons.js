/*
 * Airplane Radar aircraft card icon sprite.
 * 43 outline symbols on a 24 x 24 grid. Stroke and color come from
 * currentColor, so the card decides the tone. No external assets.
 */
(function () {
  "use strict";

  const root = typeof window !== "undefined" ? window : globalThis;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const ATTRS =
    'viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';

  const symbol = (id, body) => `<symbol id="${id}" ${ATTRS}>${body}</symbol>`;

  const SPRITE = [
    symbol(
      "ci-dist",
      '<path d="M4.5 15.5A4 4 0 0 1 8.5 19.5"/>' +
        '<path d="M4.5 11.5A8 8 0 0 1 12.5 19.5"/>' +
        '<path d="M4.5 7.5A12 12 0 0 1 16.5 19.5"/>' +
        '<circle cx="4.5" cy="19.5" r="1.3" fill="currentColor" stroke="none"/>'
    ),
    symbol(
      "ci-alt",
      '<path d="M4 17.5h14"/>' +
        '<path d="M4 12.5h10"/>' +
        '<path d="M4 7.5h6"/>'
    ),
    symbol(
      "ci-gs",
      '<path d="M3.5 17a8.5 8.5 0 0 1 17 0"/>' +
        '<path d="M12 17l4.2-5.2"/>' +
        '<circle cx="12" cy="17" r="1.2" fill="currentColor" stroke="none"/>'
    ),
    symbol(
      "ci-vs",
      '<path d="M14 4v16"/>' +
        '<path d="M10.5 7.5 14 4l3.5 3.5"/>' +
        '<path d="M10.5 16.5 14 20l3.5-3.5"/>' +
        '<path d="M4 8h4M4 12h4M4 16h4"/>'
    ),
    symbol(
      "ci-brg",
      '<circle cx="12" cy="12" r="8.5"/>' +
        '<path d="M15.8 8.2 13.2 13.2 8.2 15.8 10.8 10.8Z"/>' +
        '<circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>'
    ),
    symbol(
      "ci-sqk",
      '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/>' +
        '<rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/>' +
        '<rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/>' +
        '<rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>'
    ),
    symbol(
      "ci-trk",
      '<path d="M12 3.5 19 20l-7-4.2L5 20Z"/>'
    ),
    symbol(
      "ci-age",
      '<circle cx="12" cy="12" r="8.5"/>' +
        '<path d="M12 12V6.5"/>' +
        '<path d="M12 12l3.6 3.6"/>' +
        '<path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5" stroke-width="2.4"/>'
    ),
    symbol(
      "ci-phase",
      '<path d="M9 5 12 2.5 15 5"/>' +
        '<path d="M12 8 13 11.8 18.6 14.6 18.6 16.1 13 14.7 13 17.9 15 19.4 15 20 12 19 9 20 9 19.4 11 17.9 11 14.7 5.4 16.1 5.4 14.6 11 11.8Z"/>'
    ),
    symbol(
      "ci-trend",
      '<path d="M3.5 8 8 12l-4.5 4"/>' +
        '<path d="M20.5 8 16 12l4.5 4"/>' +
        '<circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>'
    ),
    symbol(
      "ci-eta",
      '<circle cx="12" cy="12" r="8.5"/>' +
        '<path d="M12 12V7"/>' +
        '<path d="M12 12l3.9 3.9"/>' +
        '<path d="M14 15.5 15.9 15.9 15.5 14"/>'
    ),
    symbol(
      "ci-airport",
      '<rect x="8.5" y="4" width="6" height="16" rx="1"/>' +
        '<path d="M8.5 8h6M8.5 16h6"/>' +
        '<path d="M14.5 12.5h2"/>' +
        '<rect x="16.5" y="9.5" width="4" height="6" rx="1"/>'
    ),
    symbol(
      "ci-runway",
      '<rect x="9" y="3.5" width="6" height="17" rx="1"/>' +
        '<path d="M9 8h6M9 16h6"/>' +
        '<path d="M12 10.5v1.5M12 13.5v1.5"/>'
    ),
    symbol(
      "ci-route",
      '<path d="M5.8 18.2 18.2 5.8" stroke-dasharray="2.4 2.6"/>' +
        '<circle cx="5" cy="19" r="1.6" fill="currentColor" stroke="none"/>' +
        '<circle cx="19" cy="5" r="1.6" fill="currentColor" stroke="none"/>'
    ),
    symbol(
      "ci-origin",
      '<circle cx="6" cy="18" r="2"/>' +
        '<path d="M7.5 16.5 18.5 5.5"/>' +
        '<path d="M13 5.5h5.5V11"/>'
    ),
    symbol(
      "ci-destination",
      '<path d="M5 5 14.5 14.5"/>' +
        '<path d="M9.5 14.5h5V9.5"/>' +
        '<circle cx="18" cy="18" r="2.5"/>'
    ),
    symbol(
      "ci-operator",
      '<rect x="5.5" y="3.5" width="13" height="17" rx="1"/>' +
        '<path d="M9 20.5v-3.5h6v3.5"/>' +
        '<circle cx="9.5" cy="8" r="1" fill="currentColor" stroke="none"/>' +
        '<circle cx="14.5" cy="8" r="1" fill="currentColor" stroke="none"/>' +
        '<circle cx="9.5" cy="12" r="1" fill="currentColor" stroke="none"/>' +
        '<circle cx="14.5" cy="12" r="1" fill="currentColor" stroke="none"/>'
    ),
    symbol(
      "ci-country",
      '<path d="M6 21V3.5"/>' +
        '<path d="M6 4h12l-3.2 4.2L18 12.4H6Z"/>'
    ),
    symbol(
      "ci-wake",
      '<path d="M4 7.5c2.5-1.4 5-1.4 7.5 0s5 1.4 7.5 0"/>' +
        '<path d="M4 12c2.5-1.4 5-1.4 7.5 0s5 1.4 7.5 0"/>' +
        '<path d="M4 16.5c2.5-1.4 5-1.4 7.5 0s5 1.4 7.5 0"/>'
    ),
    symbol(
      "ci-engine",
      '<circle cx="12" cy="12" r="8.5"/>' +
        '<circle cx="12" cy="12" r="2.4"/>' +
        '<path d="M18 6 13.7 10.3M18 18 13.7 13.7M6 18 10.3 13.7M6 6 10.3 10.3"/>'
    ),
    symbol(
      "ci-built",
      '<rect x="4" y="5.5" width="16" height="15" rx="1"/>' +
        '<path d="M4 10h16"/>' +
        '<path d="M8 3v5M16 3v5"/>' +
        '<circle cx="9" cy="14" r="1" fill="currentColor" stroke="none"/>' +
        '<circle cx="15" cy="14" r="1" fill="currentColor" stroke="none"/>' +
        '<circle cx="9" cy="17.5" r="1" fill="currentColor" stroke="none"/>' +
        '<circle cx="15" cy="17.5" r="1" fill="currentColor" stroke="none"/>'
    ),
    symbol(
      "ci-hex",
      '<rect x="7" y="7" width="10" height="10" rx="1"/>' +
        '<path d="M9.5 3.5v3.5M14.5 3.5v3.5M9.5 17v3.5M14.5 17v3.5"/>' +
        '<path d="M3.5 9.5H7M3.5 14.5H7M17 9.5h3.5M17 14.5h3.5"/>'
    ),
    symbol(
      "ci-category",
      '<path d="M4 4h8l8 8-8 8H4Z"/>' +
        '<circle cx="8" cy="8.5" r="1.3" fill="currentColor" stroke="none"/>'
    ),
    symbol(
      "ci-signal",
      '<path d="M4.5 20v-4.5M9 20v-8M13.5 20V8.5M18 20V4.5"/>'
    ),
    symbol(
      "ci-accuracy",
      '<circle cx="12" cy="12" r="7.5"/>' +
        '<path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>' +
        '<circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/>'
    ),
    symbol(
      "ci-source",
      '<path d="M12 11.5v9.5"/>' +
        '<path d="M8.5 21h7"/>' +
        '<circle cx="12" cy="9.5" r="1.7" fill="currentColor" stroke="none"/>' +
        '<path d="M8 8a6 6 0 0 1 8 0"/>' +
        '<path d="M5.5 5.5a10 10 0 0 1 13 0"/>'
    ),
    symbol(
      "ci-alert",
      '<path d="M12 3.5 21 20H3Z"/>' +
        '<path d="M12 9v5"/>' +
        '<circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/>'
    ),
    symbol(
      "ci-ground",
      '<path d="M12 3.5 13 7.1 18 9.7 18 11.1 13 9.8 13 12.7 14.8 14.1 14.8 15.5 12 14.6 9.2 15.5 9.2 14.1 11 12.7 11 9.8 6 11.1 6 9.7 11 7.1Z"/>' +
        '<path d="M3.5 18.5h17"/>'
    ),
    symbol(
      "ci-ident",
      '<path d="M3.5 12h3.6l2.2-5.5 3.4 11 2.4-7.5 1.5 2h3.9"/>'
    ),
    symbol(
      "ci-military",
      '<path d="M12 3.5 19.5 6v5.5c0 4.4-3.1 7.7-7.5 9-4.4-1.3-7.5-4.6-7.5-9V6Z"/>' +
        '<path d="M9 12.5 12 9.5l3 3"/>'
    ),
    symbol(
      "ci-cargo",
      '<path d="M3.5 7.5h17v13h-17Z"/>' +
        '<path d="M3.5 7.5 6 3.5h12l2.5 4"/>' +
        '<path d="M12 3.5v17"/>'
    ),
    symbol(
      "ci-stale",
      '<path d="M7 4h10M7 20h10"/>' +
        '<path d="M8.5 4v2.6c0 2.1 3.5 3.4 3.5 5.4s-3.5 3.3-3.5 5.4V20"/>' +
        '<path d="M15.5 4v2.6c0 2.1-3.5 3.4-3.5 5.4s3.5 3.3 3.5 5.4V20"/>'
    ),
    symbol(
      "ci-live",
      '<circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>' +
        '<circle cx="12" cy="12" r="5.4"/>' +
        '<circle cx="12" cy="12" r="8.6"/>'
    ),
    symbol(
      "ci-copy",
      '<rect x="8.5" y="8.5" width="11" height="11" rx="1"/>' +
        '<path d="M6 15.5H4.5V4.5h11V6"/>'
    ),
    symbol(
      "ci-share",
      '<path d="M9.5 14.5 14.5 9.5"/>' +
        '<path d="M10.5 7.5l1.4-1.4a3.5 3.5 0 0 1 5 5l-1.4 1.4"/>' +
        '<path d="M13.5 16.5l-1.4 1.4a3.5 3.5 0 0 1-5-5l1.4-1.4"/>'
    ),
    symbol(
      "ci-pin",
      '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z"/>' +
        '<circle cx="12" cy="10" r="2.6"/>'
    ),
    symbol(
      "ci-info",
      '<circle cx="12" cy="12" r="8.5"/>' +
        '<path d="M12 11v6"/>' +
        '<circle cx="12" cy="7.6" r="1" fill="currentColor" stroke="none"/>'
    ),
    symbol(
      "ci-chevron",
      '<path d="M6.5 9.5 12 15l5.5-5.5"/>'
    ),
    symbol(
      "ci-clock",
      '<circle cx="12" cy="12" r="8.5"/>' +
        '<path d="M12 7v5.2l3.4 2"/>' +
        '<circle cx="12" cy="12" r=".9" fill="currentColor" stroke="none"/>'
    ),
    symbol(
      "ci-search",
      '<circle cx="10.5" cy="10.5" r="6.5"/>' +
        '<path d="M15.4 15.4 21 21"/>'
    ),
    symbol(
      "ci-filter",
      '<path d="M3.5 4.5h17l-7 8v6.5l-3 1.5v-8Z"/>'
    ),
    symbol(
      "ci-close",
      '<path d="M6 6l12 12M18 6 6 18"/>'
    ),
    symbol(
      "ci-refresh",
      '<path d="M4.5 9.5a8 8 0 0 1 13.8-3"/>' +
        '<path d="M21 4v6h-6"/>' +
        '<path d="M19.5 14.5a8 8 0 0 1-13.8 3"/>' +
        '<path d="M3 20v-6h6"/>'
    ),
  ].join("");

  const NAMES = Array.from(
    SPRITE.matchAll(/<symbol id="([^"]+)"/g),
    (match) => match[1]
  );

  function mount() {
    const doc = root.document;
    if (!doc || !doc.body || doc.getElementById("cardIconSprite")) return;
    if (typeof root.DOMParser !== "function") return;

    const parsed = new root.DOMParser().parseFromString(
      `<svg xmlns="${SVG_NS}">${SPRITE}</svg>`,
      "image/svg+xml"
    );
    if (parsed.getElementsByTagName("parsererror").length) return;

    const svg = doc.createElementNS(SVG_NS, "svg");
    svg.setAttribute("id", "cardIconSprite");
    svg.setAttribute("class", "svg-defs");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");

    const source = parsed.documentElement;
    for (const child of Array.from(source.childNodes)) {
      svg.appendChild(doc.importNode(child, true));
    }
    doc.body.appendChild(svg);
  }

  if (root.document) {
    if (root.document.body) {
      mount();
    } else {
      root.document.addEventListener("DOMContentLoaded", mount, { once: true });
    }
  }

  root.RADAR_CARD_ICONS = { names: NAMES, sprite: SPRITE };
})();
