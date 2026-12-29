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
const BONE = { hi: '#fbf3df', mid: PARCHMENT, low: '#96825f', line: '#3d2a1c', hole: '#2a1610' };
const STEEL = { hi: '#f1e6d0', mid: '#aeb2b9', low: '#555b66', line: '#272a30', hole: '#1b1e23' };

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

/** Totenkopf im Raster 100 × 108, von vorn: Hirnschädel mit Oberkiefer, Unterkiefer, Augenhöhlen, Nasenöffnung. */
const CRANIUM =
  'M50 3C24 3 8 20 8 43c0 9 2 14 6 19 2 3 1 6 0 9 2 5 7 6 13 6 3 2 3 5 5 7 6 3 30 3 36 0 2-2 2-5 5-7 6 0 11-1 13-6-1-3-2-6 0-9 4-5 6-10 6-19C92 20 76 3 50 3z';
const JAW =
  'M20 70c1 7 3 10 6 13 2 9 5 14 11 19 5 4 21 4 26 0 6-5 9-10 11-19 3-3 5-6 6-13l-8 6c-1 8-4 12-8 13H36c-4-1-7-5-8-13z';
const EYE = 'M19 48c1-6 8-8 15-6 6 2 12 3 12 9 0 8-6 14-14 14s-14-7-13-17z';
const NOSE = 'M50 58c-2 5-8 11-7 15 1 3 5 2 7-1 2 3 6 4 7 1 1-4-5-10-7-15z';

/** Zahnreihe: je Zahn [x, Breite, Höhe]; `dir` 1 wächst nach unten, -1 nach oben. @param {number} y @param {number[][]} row @param {number} dir @param {string} fill @param {string} line */
const teeth = (y, row, dir, fill, line) =>
  row
    .map(([x, w, h]) => {
      const m = x + w / 2;
      return `<path d="M${x} ${y}h${w}l${-w * 0.08} ${dir * h * 0.75}Q${m} ${y + dir * h * 1.2} ${f(x + w * 0.08)} ${f(y + dir * h * 0.75)}z" fill="${fill}" stroke="${line}" stroke-width=".7" stroke-linejoin="round"/>`;
    })
    .join('');
const UPPER = [
  [31.5, 4.4, 6],
  [35.9, 4.6, 8],
  [40.5, 4.6, 7.5],
  [45.1, 4.9, 8.5],
  [50, 4.9, 8.5],
  [54.9, 4.6, 7.5],
  [59.5, 4.6, 8],
  [64.1, 4.4, 6],
];
const LOWER = [
  [34.5, 4.6, 5.5],
  [39.1, 4.4, 7],
  [43.5, 3.3, 6],
  [46.8, 3.2, 6],
  [50, 3.2, 6],
  [53.2, 3.3, 6],
  [56.5, 4.4, 7],
  [60.9, 4.6, 5.5],
];

/**
 * Plastisch schattierter Schädel als SVG-Inhalt, Licht von oben links.
 * @param {{ hi: string, mid: string, low: string, line: string, hole: string }} c Glanz, Grundton, Schatten, Kontur, Höhlen
 */
const skull = (c) => {
  const shade = (/** @type {string} */ d, /** @type {number} */ o, /** @type {string} */ col = c.line) =>
    `<path d="${d}" fill="${col}" fill-opacity="${o}" filter="url(#s)"/>`;
  const stroke = (
    /** @type {string} */ d,
    /** @type {string} */ col,
    /** @type {number} */ w,
    /** @type {number} */ o,
  ) =>
    `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eye = `<path d="${EYE}" fill="url(#h)" stroke="${c.line}" stroke-width="1.2"/>${stroke('M20 57c4 8 16 11 23 2', c.hi, 1.3, 0.8)}`;
  const mirror = (/** @type {string} */ inner) => `${inner}<g transform="matrix(-1 0 0 1 100 0)">${inner}</g>`;
  return (
    `<defs><radialGradient id="b" gradientUnits="userSpaceOnUse" cx="36" cy="24" r="84"><stop offset="0" stop-color="${c.hi}"/><stop offset=".45" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.low}"/></radialGradient>` +
    `<radialGradient id="h" cx=".5" cy=".65" r=".7"><stop offset="0" stop-color="#000"/><stop offset=".55" stop-color="${c.hole}"/><stop offset="1" stop-color="${c.low}"/></radialGradient>` +
    `<filter id="s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.8"/></filter></defs>` +
    `<path d="${JAW}" fill="url(#b)" stroke="${c.line}" stroke-width="1.2" stroke-linejoin="round"/>` +
    `<path d="M29 76h42v18c-8 4-34 4-42 0z" fill="${c.hole}"/>` +
    shade('M38 97c6 3 18 3 24 0-3 7-21 7-24 0z', 0.3, c.hi) +
    `<path d="${CRANIUM}" fill="url(#b)" stroke="${c.line}" stroke-width="1.2" stroke-linejoin="round"/>` +
    // Schläfen, Wangengruben und Schatten unter dem Jochbein
    mirror(
      shade('M13 31c-4 10-3 22 4 29 2-9 4-13 0-29z', 0.4) +
        shade('M15 68c7-1 12 1 15 10-7-2-12-4-15-10z', 0.55) +
        shade('M17 44c4-9 18-9 29 1-10-3-20-4-29-1z', 0.45) +
        shade('M15 62c3 5 9 6 14 4-3 5-10 5-14-4z', 0.75, c.hi),
    ) +
    shade('M24 18c6-9 22-11 30-7-12 1-20 5-27 14z', 0.75, c.hi) +
    mirror(eye + stroke('M17 45c4-7 17-8 30 2', c.hi, 1.8, 0.75)) +
    `<path d="${NOSE}" fill="url(#h)" stroke="${c.line}" stroke-width="1"/>` +
    stroke('M50 60v11', c.low, 1, 0.9) +
    teeth(79, UPPER, 1, c.hi, c.line) +
    teeth(94.5, LOWER, -1, c.mid, c.line) +
    // Risse und Nähte
    stroke('M62 5l-3 8 5 6-4 7 2 5M59 26l-5 4', c.line, 0.9, 0.8) +
    stroke('M14 36l6 3 1 5 5 2', c.line, 0.7, 0.6) +
    stroke('M46 52c2 2 6 2 8 0M37 75l2-4M63 75l-2-4', c.line, 0.8, 0.55)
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
      `<circle r="${f(ri)}" fill="${mix(wax, 0.15, 0)}"/>` +
      // Schädel hell statt Wachs auf Wachs, sonst unlesbar (wie in Grimdark)
      `<g transform="rotate(${rot.toFixed(1)}) scale(${f((d * 0.56) / 100)}) translate(-50 -54)"><path d="${CRANIUM}${JAW}" transform="translate(4 5)" fill="${dark}"/>${skull(BONE)}</g>` +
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
<defs><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9ccd2"/><stop offset=".45" stop-color="#7d828c"/><stop offset=".55" stop-color="#5a5f68"/><stop offset="1" stop-color="#a7abb3"/></linearGradient></defs>
<ellipse cx="61.5" cy="62.5" rx="54" ry="51" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="5"/>
<ellipse cx="60" cy="60" rx="54" ry="51" fill="none" stroke="url(#r)" stroke-width="4.5"/>
<ellipse cx="59.3" cy="59.3" rx="54" ry="51" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>
<g transform="translate(60 60) rotate(-8) scale(.83) translate(-50 -54)">
<path d="${CRANIUM}${JAW}" transform="translate(3 4)" fill="#000" fill-opacity=".35"/>
${skull(STEEL)}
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
