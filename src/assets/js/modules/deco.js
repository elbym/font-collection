// @ts-check
// Warhammer-Deko: Reinheitssiegel und geflügelte Cyborg-Schädel auf Kacheln und Detailkarten der Schriften mit Tag „Warhammer“,
// sichtbar nur bei aktivem Tag-Filter (html[data-tag=Warhammer], router.js). Das Siegel ist eine Übertragung von
// seal_svg() aus dem Grimdark-Stil von custom-osm-tiles (Wachsklecks, eingedrückter Ring, Pergamentstreifen).
// Nur allgemeine Motive (Siegel, Schädel), keine Embleme aus dem Original.

/** Tag, der die Deko trägt. */
export const DECO_TAG = 'Warhammer';

/** Farben wie poi_badge in styles/grimdark.toml. */
const WAX = '#b3201a';
const PARCHMENT = '#ddd0b3';
const INK = '#2e2a3e';
const STEEL = { hi: '#f4f6f8', mid: '#b4bac2', low: '#5b626d', line: '#22262d', hole: '#121418' };

/** Deterministischer Zufall je Schlüssel (mulberry32 über einen String-Hash), damit jedes Siegel bei jedem Laden gleich aussieht. @param {string} key */
const rng = (key) => {
  let a = [...key].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761), 1779033703) >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    u: (/** @type {number} */ lo, /** @type {number} */ hi) => lo + (hi - lo) * next(),
    i: (/** @type {number} */ lo, /** @type {number} */ hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (/** @type {any[]} */ a) => a[Math.floor(next() * a.length)],
  };
};

/** Farbe c zu t Anteilen Richtung Grau `to` (0 = schwarz, 255 = weiß) mischen, wie hx() in seal_svg(). @param {string} c @param {number} t @param {number} to */
const mix = (c, t, to) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - t) + to * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');

const f = (/** @type {number} */ n) => n.toFixed(2);
const uri = (/** @type {string} */ svg) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

// Schädel ohne Unterkiefer, von vorn, Raster 100 × 130, symmetrisch um x = 50
const OUTLINE =
  'M50 0C36 0 22 5 13 17C6 27 1 39 0 52C0 60 1 68 4 72C6 75 9 76 8 79C5 82 1 84 1.5 88C1 93 3 96 8 100C12 103 17 102 21 105C23 108 23 112 24 119Q36 126 50 125Q64 126 76 119C77 112 77 108 79 105C83 102 88 103 92 100C97 96 99 93 98.5 88C99 84 95 82 92 79C91 76 94 75 96 72C99 68 100 60 100 52C99 39 94 27 87 17C78 5 64 0 50 0Z';
const EYE =
  'M14 72C13 65 18 61 26 60.5C33 60.5 41 63 42 68C43 75 39 81 33 83.5C26 85.5 19 83 16.5 79C15 77 14 75 14 72Z';
const NOSE =
  'M50 83C46 82 44 85 43 91C41 97 41 102 43 105C45 108 48 107 50 104C52 107 55 108 57 105C59 102 59 97 57 91C56 85 54 82 50 83Z';
/** Obere Zahnreihe, linke Hälfte: [links, rechts, oben, unten, 1 = spitz]. */
const TEETH = [
  [23, 25, 115, 120, 0],
  [25, 27, 116, 123, 0],
  [27, 29.5, 117, 124.5, 0],
  [29.5, 34.5, 118, 129, 1],
  [34.5, 41.5, 119, 128, 0],
  [41.5, 50, 118, 130, 0],
];

/** Linke Hälfte samt Spiegelbild an x = 50. @param {string} inner */
const mirror = (inner) => `${inner}<g transform="matrix(-1 0 0 1 100 0)">${inner}</g>`;

/**
 * Plastisch schattierter Schädel als SVG-Inhalt, Licht von oben.
 * @param {{ hi: string, mid: string, low: string, line: string, hole: string }} c Glanz, Grundton, Schatten, Kontur, Höhlen
 */
const skull = (c) => {
  const shade = (/** @type {string} */ d, /** @type {number} */ o, /** @type {string} */ col = c.line, blur = 'a') =>
    `<path d="${d}" fill="${col}" fill-opacity="${o}" filter="url(#${blur})"/>`;
  const stroke = (
    /** @type {string} */ d,
    /** @type {string} */ col,
    /** @type {number} */ w,
    /** @type {number} */ o,
  ) =>
    `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const teeth = TEETH.map(([l, r, top, bottom, sharp]) => {
    const m = (l + r) / 2;
    const tip = sharp
      ? `L${r - 0.3} ${bottom - 5}L${m + 0.5} ${bottom}L${l + 0.3} ${bottom - 5}`
      : `L${r - 0.3} ${bottom - 2}Q${m} ${bottom + 1} ${l + 0.3} ${bottom - 2}`;
    return `<path d="M${l} ${top}L${m} ${top - 2}L${r} ${top}${tip}Z" fill="url(#t)" stroke="${c.line}" stroke-width=".7" stroke-linejoin="round"/>`;
  }).join('');
  return (
    `<defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="42" cy="22" r="115"><stop offset="0" stop-color="${c.hi}"/><stop offset=".5" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.low}"/></radialGradient>` +
    `<linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.mid}"/><stop offset=".5" stop-color="${c.hi}"/><stop offset="1" stop-color="${c.mid}"/></linearGradient>` +
    `<linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.hole}"/><stop offset="1" stop-color="${c.low}"/></linearGradient>` +
    `<filter id="a" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.7"/></filter>` +
    `<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=".6"/></filter></defs>` +
    `<path d="${OUTLINE}" fill="url(#g)" stroke="${c.line}" stroke-width=".9" stroke-linejoin="round"/>` +
    mirror(
      // Schläfe
      shade('M11 25C5 40 2 55 5 70L14 66C15 55 17 48 21 42C17 38 13 33 11 25Z', 0.42) +
        stroke('M21 40C16 47 14 55 14.5 63', c.hi, 1.2, 0.8) +
        stroke('M5 50L11 56L7 66M11 56L14 51', c.line, 0.7, 0.45) +
        // Überaugenwulst
        shade('M12 66C14 56 24 54 33 57C39 59 43 60 46 66C38 60 24 57 12 66Z', 0.65, c.line, 'b') +
        shade('M13 57C20 50 32 50 45 60C34 55 23 54 13 57Z', 0.9, c.hi) +
        shade('M27 36C34 40 40 47 44 56C36 52 30 46 27 36Z', 0.22) +
        // Jochbein
        shade('M2 90C7 95 12 96 17 92C22 89 27 92 27 100C22 104 10 104 4 98Z', 0.55) +
        shade('M10 74C11 82 17 87 26 87C20 91 9 90 3 86C5 82 9 79 10 74Z', 0.95, c.hi) +
        shade('M27 96C27 103 25 108 24 115L31 112C30 106 29 101 27 96Z', 0.4) +
        // Augenhöhle
        `<path d="${EYE}" fill="url(#h)" stroke="${c.line}" stroke-width="1.1"/>` +
        shade('M16 70C18 63 30 61 40 68C40 74 36 77 30 76C26 70 20 68 16 70Z', 0.7, c.hole, 'b') +
        stroke('M19 80C25 85 34 84 39 77', c.hi, 1.1, 0.75) +
        stroke('M22 79C27 76 31 79 36 75', c.line, 0.8, 0.7),
    ) +
    shade('M31 11C40 4 59 4 68 11C58 10 43 12 31 22Z', 0.85, c.hi) +
    shade('M42 56L50 66L58 56L54 66L50 70L46 66Z', 0.5, c.line, 'b') +
    shade('M45 70L55 70L56 82L50 80L44 82Z', 0.9, c.hi, 'b') +
    `<path d="${NOSE}" fill="url(#h)" stroke="${c.line}" stroke-width="1"/>` +
    stroke('M50 86L50 102', c.low, 1.3, 0.95) +
    stroke('M41 107Q50 111 59 107', c.hi, 1, 0.7) +
    stroke('M42 69Q50 67 58 69', c.line, 0.6, 0.7) +
    mirror(teeth)
  );
};

/**
 * Reinheitssiegel als data:-URI, Form je Schlüssel leicht anders (Anzahl Streifen, Wülste, Wachston, Neigung).
 * Wie seal_svg() mit cx = cy = 0, Durchmesser 20, Einheit 1 und 12 Einheiten Pergament.
 * @param {string} key
 */
export function seal(key) {
  const r = rng(key);
  const d = 20,
    u = 1,
    R = d / 2 - 0.4 * u,
    L = 12 * u;
  const out = [];
  const n = r.pick([1, 2, 2, 2, 3]); // ein bis drei Streifen, gefächert
  for (let k = 0; k < n; k++) {
    const side = k - (n - 1) / 2 || r.u(-0.3, 0.3);
    const ang = -side * r.u(4, 11);
    const sw = R * r.u(0.5, 0.7);
    const sl = R * 0.6 + L * r.u(0.7, 1);
    const x0 = side * (sw + 0.6 * u) - sw / 2;
    const teeth = Array.from({ length: 6 }, (_, j) => [x0 + (sw * j) / 5, sl - r.u(0, 2.2) * u]);
    const pts = [[x0, 0], [x0 + sw, 0], ...teeth.reverse()];
    const lines = Array.from({ length: Math.max(0, Math.floor((sl - R * 0.75 - 2.5 * u) / (1.3 * u))) }, (_, j) => {
      const y = R * 0.75 + j * 1.3 * u;
      return `<line x1="${f(x0 + 0.8 * u)}" y1="${f(y)}" x2="${f(x0 + sw * r.u(0.6, 0.85))}" y2="${f(y)}"/>`;
    }).join('');
    out.push(
      `<g transform="rotate(${ang.toFixed(1)})"><polygon points="${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' ')}" fill="${PARCHMENT}" stroke="${mix(PARCHMENT, 0.45, 0)}" stroke-width="${0.35 * u}" stroke-linejoin="round"/><g stroke="${INK}" stroke-width="${0.4 * u}" stroke-opacity="0.75">${lines}</g></g>`,
    );
  }
  const ph = r.u(0, 6.3),
    lobes = r.i(7, 11),
    amp = r.u(0.05, 0.09),
    wob = r.u(0.4, 1.2);
  const rad = (/** @type {number} */ t) => R * (1 - amp + amp * Math.cos(lobes * t + ph + wob * Math.sin(2 * t + ph))); // Wachsrand mit Wülsten
  const blob = Array.from({ length: 72 }, (_, k) => {
    const t = (k * Math.PI) / 36;
    return `${f(rad(t) * Math.cos(t))},${f(rad(t) * Math.sin(t))}`;
  }).join(' ');
  const wax = r.u(0, 1) < 2 / 3 ? mix(WAX, r.u(0, 0.2), 0) : mix(WAX, r.u(0, 0.08), 255); // mal dunkler, mal heller
  const dark = mix(wax, 0.55, 0),
    light = mix(wax, 0.35, 255),
    ri = R * 0.66,
    rot = r.u(-12, 12); // Stempel nicht ganz gerade eingedrückt
  out.push(
    `<polygon points="${blob}" fill="${wax}" stroke="${dark}" stroke-width="${0.4 * u}"/>` +
      `<circle cx="${-0.3 * u}" cy="${-0.3 * u}" r="${f(ri)}" fill="none" stroke="${dark}" stroke-width="${0.6 * u}"/>` +
      `<circle cx="${0.3 * u}" cy="${0.3 * u}" r="${f(ri)}" fill="none" stroke="${light}" stroke-width="${0.5 * u}"/>` +
      `<circle r="${f(ri)}" fill="${mix(wax, 0.2, 0)}"/>` +
      // Schädel als Relief in der Wachsfarbe
      `<g transform="rotate(${rot.toFixed(1)}) scale(${f((R * 1.21) / 130)}) translate(-50 -64)"><path d="${OUTLINE}" transform="translate(3.5 4.5)" fill="${mix(wax, 0.75, 0)}"/>${skull({ hi: mix(wax, 0.42, 255), mid: mix(wax, 0.06, 255), low: mix(wax, 0.32, 0), line: mix(wax, 0.62, 0), hole: mix(wax, 0.8, 0) })}</g>` +
      `<ellipse cx="${f(-R * 0.45)}" cy="${f(-R * 0.5)}" rx="${f(R * 0.28)}" ry="${f(R * 0.14)}" transform="rotate(-35 ${f(-R * 0.45)} ${f(-R * 0.5)})" fill="#fff" fill-opacity="0.45"/>`,
  );
  // viewBox: Siegel oben (Radius 10), Streifen bis ~19 darunter, bei drei Streifen gefächert bis ~±15
  return uri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -11 32 32"><g filter="drop-shadow(0 .6px .5px rgba(0,0,0,.45))">${out.join('')}</g></svg>`,
  );
}

const METAL = 'fill="url(#m)" stroke="#22262d" stroke-width=".9" stroke-linejoin="round"';

/** Linke Schwinge: gerade Federn, fächerförmig von WING_ROOT zu den Spitzen. */
const WING_ROOT = [30, 30];
const WING_TIPS = [
  [-116, -2],
  [-112, 17],
  [-103, 36],
  [-90, 53],
  [-74, 68],
  [-56, 82],
  [-36, 93],
  [-15, 102],
];
const feather = (/** @type {number[]} */ [tx, ty]) => {
  const [x, y] = WING_ROOT;
  const l = Math.hypot(tx - x, ty - y),
    ux = (tx - x) / l,
    uy = (ty - y) / l;
  // Punkt im Abstand d von der Wurzel, w quer zur Feder (w > 0: Unterseite)
  const p = (/** @type {number} */ d, /** @type {number} */ w) => `${f(x + ux * d + uy * w)} ${f(y + uy * d - ux * w)}`;
  return (
    `<path d="M${p(20, -3)}L${p(l - 7, -8)}L${p(l, -3)}L${p(l, 3)}L${p(l - 7, 8)}L${p(20, 3)}Z" fill="#cfd4da" stroke="#22262d" stroke-width="1.6"/>` +
    `<path d="M${p(20, 0)}L${p(l, 0)}L${p(l, 3)}L${p(l - 7, 8)}L${p(20, 3)}Z" fill="#7b828d"/>`
  );
};
const WING =
  [...WING_TIPS].reverse().map(feather).join('') +
  '<path d="M16 2L-32 10L-122 -18L-102 6L-32 30L16 34Z" fill="url(#m)" stroke="#22262d" stroke-width="1.6"/>' +
  '<path d="M14 9L-32 17L-110 -9" fill="none" stroke="#f4f6f8" stroke-width="3"/>' +
  '<path d="M14 25L-32 23L-100 1" fill="none" stroke="#3d434d" stroke-width="1.6"/>';

const cable = (/** @type {string} */ d) =>
  `<path d="${d}" fill="none" stroke="#1b1e23" stroke-width="6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#8b929c" stroke-width="4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#1b1e23" stroke-width="4.5" stroke-dasharray=".8 2.4"/>`;
const rivet = (/** @type {number[]} */ [x, y]) =>
  `<circle cx="${f(x)}" cy="${f(y)}" r="1.4" fill="#f4f6f8" stroke="#22262d" stroke-width=".6"/>`;
/** Zahnrad hinter dem Schädel. */
const COG =
  `<g transform="translate(50 56)">` +
  Array.from(
    { length: 16 },
    (_, k) => `<rect x="-6" y="-77" width="12" height="13" rx="1.5" transform="rotate(${k * 22.5})" ${METAL}/>`,
  ).join('') +
  `<circle r="66" ${METAL}/><circle r="58" fill="#343941" stroke="#22262d" stroke-width="1.5"/></g>`;
/** Cyborg-Teile vor dem Schädel: genietete Platte, Antenne, Augmetik-Auge mit Leitung. */
const AUGMETICS =
  `<path d="M58 1C73 3 85 13 92 27L96 42L76 47L70 34L57 29Z" ${METAL}/>` +
  '<path d="M62 8L84 26M60 24L72 27L80 41" fill="none" stroke="#22262d" stroke-width="1"/>' +
  [
    [62, 5],
    [75, 9],
    [86, 21],
    [91, 38],
    [78, 43],
    [60, 25],
  ]
    .map(rivet)
    .join('') +
  '<path d="M90 24L112 -6" stroke="#22262d" stroke-width="3.5"/><path d="M90 24L112 -6" stroke="#aab0b9" stroke-width="1.8"/>' +
  '<circle cx="112" cy="-6" r="3" fill="url(#l)" stroke="#22262d"/>' +
  `<circle cx="72" cy="72" r="17" ${METAL}/><circle cx="72" cy="72" r="11.5" fill="#1b1e23" stroke="#e7eaee" stroke-width=".8"/><circle cx="72" cy="72" r="7" fill="url(#l)"/>` +
  Array.from({ length: 6 }, (_, k) =>
    rivet([72 + 14.2 * Math.cos((k * Math.PI) / 3), 72 + 14.2 * Math.sin((k * Math.PI) / 3)]),
  ).join('') +
  '<path d="M87 76C96 80 100 90 96 98" fill="none" stroke="#22262d" stroke-width="4.5"/><path d="M87 76C96 80 100 90 96 98" fill="none" stroke="#aab0b9" stroke-width="2.5"/>';

/** Geflügelter Cyborg-Schädel in Silber. */
export const SKULL = uri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-126 -24 352 186">` +
    '<defs><linearGradient id="m" gradientUnits="userSpaceOnUse" x1="-60" y1="0" x2="40" y2="110"><stop offset="0" stop-color="#d8dce1"/><stop offset=".45" stop-color="#8a919c"/><stop offset=".6" stop-color="#6a717c"/><stop offset="1" stop-color="#aab0b9"/></linearGradient>' +
    '<radialGradient id="l" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffd7c4"/><stop offset=".3" stop-color="#ff3b22"/><stop offset="1" stop-color="#4a0500"/></radialGradient></defs>' +
    '<g filter="drop-shadow(0 2px 2px rgba(0,0,0,.45))">' +
    mirror(WING) +
    COG +
    cable('M18 100C0 112 6 138 26 142') +
    cable('M82 100C102 114 92 138 74 142') +
    cable('M26 108C20 124 30 134 40 148') +
    skull(STEEL) +
    AUGMETICS +
    '</g></svg>',
);

/** Deko-Ebene einer Kachel (nur Schriften mit DECO_TAG; Siegel oben rechts, Medaillon oben links). @param {import('../state.js').Node} n */
export const tileDeco = (n) =>
  n.tags?.includes(DECO_TAG)
    ? `<span aria-hidden="true" class="pointer-events-none absolute inset-0 hidden [html[data-tag=Warhammer]_&]:block">
        <img alt="" src="${SKULL}" class="absolute left-[2cqw] top-[2cqw] w-[42cqw]">
        <img alt="" src="${seal(n.slug)}" class="absolute right-[2cqw] top-[1cqw] w-[30cqw] rotate-6">
      </span>`
    : '';

/** Deko-Ebene einer Detailkarte (Siegel links oben, Flügelschädel rechts unten; je Karte ein eigenes Siegel). @param {import('../state.js').Node} n @param {number} c */
export const cardDeco = (n, c) =>
  n.tags?.includes(DECO_TAG)
    ? `<span aria-hidden="true" class="pointer-events-none absolute inset-0 hidden [html[data-tag=Warhammer]_&]:block print:!hidden">
        <img alt="" src="${seal(`${n.slug}-${c}`)}" class="absolute left-[3cqw] top-0 w-[max(4.5rem,min(12cqw,16cqh))] -rotate-6">
        <img alt="" src="${SKULL}" class="absolute bottom-[2cqh] right-[2cqw] w-[max(7rem,min(22cqw,28cqh))]">
      </span>`
    : '';
