// @ts-check
// Warhammer-Deko: Reinheitssiegel und Totenkopf-Medaillons auf Kacheln und Detailkarten der Schriften mit Tag „Warhammer“,
// sichtbar nur bei aktivem Tag-Filter (html[data-tag=Warhammer], router.js). Das Siegel ist eine Übertragung von
// seal_svg() aus dem Grimdark-Stil von custom-osm-tiles (Wachsklecks, eingedrückter Ring, Pergamentstreifen).
// Nur allgemeine Motive (Siegel, Schädel), keine Embleme aus dem Original.

/** Tag, der die Deko trägt. */
export const DECO_TAG = 'Warhammer';

/** Farben wie poi_badge in styles/grimdark.toml. */
const WAX = '#b3201a';
const PARCHMENT = '#ddd0b3';
const INK = '#2e2a3e';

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

/** Totenkopf im 100er-Raster: Schädel, Augenhöhlen, Nase (Löcher per evenodd, für das Symbol im Siegel). */
const SKULL_HEAD =
  'M50 10C27 10 16 27 17 45c1 10 5 15 9 18l2 9c1 5 5 7 10 7l2 7c1 3 4 4 10 4s9-1 10-4l2-7c5 0 9-2 10-7l2-9c4-3 8-8 9-18C84 27 73 10 50 10z';
const SKULL_EYES = [
  'M27 47c1-7 9-9 15-5 3 3 2 11-3 14-6 2-13-2-12-9z',
  'M73 47c-1-7-9-9-15-5-3 3-2 11 3 14 6 2 13-2 12-9z',
];
const SKULL_NOSE = 'M50 58l-5 10c2 2 4 1 5-1 1 2 3 3 5 1z';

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
    g = d * 0.5,
    ri = R * 0.66,
    rot = r.u(-12, 12); // Stempel nicht ganz gerade eingedrückt
  const glyph = (/** @type {number} */ dx, /** @type {string} */ c) =>
    `<g transform="translate(${f(dx)},${f(dx)}) rotate(${rot.toFixed(1)}) translate(${-g / 2},${-g / 2}) scale(${g / 100})"><path fill-rule="evenodd" fill="${c}" d="${SKULL_HEAD}${SKULL_EYES.join('')}${SKULL_NOSE}"/></g>`;
  out.push(
    `<polygon points="${blob}" fill="${wax}" stroke="${dark}" stroke-width="${0.4 * u}"/>` +
      `<circle cx="${-0.3 * u}" cy="${-0.3 * u}" r="${f(ri)}" fill="none" stroke="${dark}" stroke-width="${0.6 * u}"/>` +
      `<circle cx="${0.3 * u}" cy="${0.3 * u}" r="${f(ri)}" fill="none" stroke="${light}" stroke-width="${0.5 * u}"/>` +
      `<circle r="${f(ri)}" fill="${mix(wax, 0.15, 0)}"/>` +
      glyph(0.6 * u, mix(wax, 0.75, 0)) +
      glyph(0, PARCHMENT) + // Symbol hell statt Wachs auf Wachs, sonst unlesbar (wie in Grimdark)
      `<ellipse cx="${f(-R * 0.45)}" cy="${f(-R * 0.5)}" rx="${f(R * 0.28)}" ry="${f(R * 0.14)}" transform="rotate(-35 ${f(-R * 0.45)} ${f(-R * 0.5)})" fill="#fff" fill-opacity="0.45"/>`,
  );
  // viewBox: Siegel oben (Radius 10), Streifen bis ~19 darunter, bei drei Streifen gefächert bis ~±15
  return uri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -11 32 32"><g filter="drop-shadow(0 .6px .5px rgba(0,0,0,.45))">${out.join('')}</g></svg>`,
  );
}

/** Totenkopf im Stahlring (Medaillon), metallisch schattiert mit warmem Licht von oben links. */
export const SKULL = uri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<defs>
<radialGradient id="b" cx=".38" cy=".25" r=".85"><stop offset="0" stop-color="#ecd7b4"/><stop offset=".25" stop-color="#c4c3c3"/><stop offset=".65" stop-color="#8c929d"/><stop offset="1" stop-color="#4a4f58"/></radialGradient>
<radialGradient id="e" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#5b616b"/><stop offset="1" stop-color="#1f2227"/></radialGradient>
<linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9ccd2"/><stop offset=".45" stop-color="#7d828c"/><stop offset=".55" stop-color="#5a5f68"/><stop offset="1" stop-color="#a7abb3"/></linearGradient>
</defs>
<ellipse cx="61.5" cy="62.5" rx="54" ry="51" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="5"/>
<ellipse cx="60" cy="60" rx="54" ry="51" fill="none" stroke="url(#r)" stroke-width="4.5"/>
<ellipse cx="59.3" cy="59.3" rx="54" ry="51" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>
<g transform="translate(12 10) rotate(-8 48 50) scale(.96)">
<path d="${SKULL_HEAD}" transform="translate(2.5 3)" fill="#000" fill-opacity=".35"/>
<path d="${SKULL_HEAD}" fill="url(#b)" stroke="#3b3f46" stroke-width=".8"/>
${SKULL_EYES.map((p) => `<path d="${p}" fill="url(#e)"/>`).join('')}
<path d="${SKULL_NOSE}" fill="#2a2d33"/>
<path d="M30 40c4-6 10-7 14-4" fill="none" stroke="#f3e2c4" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>
<path d="M36 22c6-5 16-6 22-4" fill="none" stroke="#fff3dc" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
<g stroke="#33373d" stroke-width="1.1" stroke-linecap="round"><path d="M38 80c8 2 16 2 24 0"/><path d="M43 74v12M47 75v13M50 75v14M53 75v13M57 74v12"/></g>
</g>
</svg>`,
);

/** Deko-Ebene einer Kachel (nur Schriften mit DECO_TAG; Siegel oben rechts, Medaillon oben links). @param {import('../state.js').Node} n */
export const tileDeco = (n) =>
  n.tags?.includes(DECO_TAG)
    ? `<span aria-hidden="true" class="pointer-events-none absolute inset-0 hidden [html[data-tag=Warhammer]_&]:block">
        <img alt="" src="${SKULL}" class="absolute left-[5cqw] top-[5cqw] w-[22cqw] opacity-90">
        <img alt="" src="${seal(n.slug)}" class="absolute right-[2cqw] top-[1cqw] w-[30cqw] rotate-6">
      </span>`
    : '';

/** Deko-Ebene einer Detailkarte (Siegel links oben, Medaillon rechts unten; je Karte ein eigenes Siegel). @param {import('../state.js').Node} n @param {number} c */
export const cardDeco = (n, c) =>
  n.tags?.includes(DECO_TAG)
    ? `<span aria-hidden="true" class="pointer-events-none absolute inset-0 hidden [html[data-tag=Warhammer]_&]:block print:!hidden">
        <img alt="" src="${seal(`${n.slug}-${c}`)}" class="absolute left-[3cqw] top-0 w-[max(4.5rem,min(12cqw,16cqh))] -rotate-6">
        <img alt="" src="${SKULL}" class="absolute bottom-[3cqh] right-[3cqw] w-[max(3.5rem,min(11cqw,14cqh))] opacity-90">
      </span>`
    : '';
