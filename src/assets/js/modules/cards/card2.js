// @ts-check
// Karte 2: Specimen Poster. Proportionale Schriften als Doppelseite (Vorbild: Schriftmuster-Broschüren),
// Mono-Schriften als Code-Ansicht mit Zeilennummern und Syntaxfarben; beide mit Pangramm-Wasserfall.
import { esc } from '../../utils/html.js';
import { MUSTER } from '../print.js'; // ponytail: Zyklus print ↔ card2 ist unkritisch, MUSTER wird erst beim Rendern gelesen
import { keep } from './card1.js';

/** @typedef {import('../../state.js').Node} Node */

export const PANGRAM = 'Victor jagt zwölf Boxkämpfer quer über den großen Sylter Deich.';
/** @type {Record<number, string>} */
export const NAME = {
  100: 'Thin',
  200: 'ExtraLight',
  300: 'Light',
  400: 'Regular',
  500: 'Medium',
  600: 'SemiBold',
  700: 'Bold',
  800: 'ExtraBold',
  900: 'Black',
};
// Tailwind-Klassen vollständig ausgeschrieben (Scan per @source)
/** @type {Record<number, string>} */
export const WEIGHT = {
  100: 'font-thin',
  200: 'font-extralight',
  300: 'font-light',
  400: 'font-normal',
  500: 'font-medium',
  600: 'font-semibold',
  700: 'font-bold',
  800: 'font-extrabold',
  900: 'font-black',
};

/** Pangramm mit Auszeichnungen: „zwölf" fett, „Boxkämpfer" kursiv – nur wenn die Schrift diese Schnitte hat (sonst entstünde synthetischer Fettdruck/Schrägstellung). @param {import('../../state.js').Node} n */
const pangram = (n) => {
  let p = PANGRAM;
  if (n.weights.some((w) => w.weight >= 600)) p = p.replace('zwölf', '<span class="font-bold">zwölf</span>');
  if (n.weights.some((w) => w.italic)) p = p.replace('Boxkämpfer', '<span class="italic">Boxkämpfer</span>');
  return p;
};

/**
 * Wasserfall: Pangramm in zwei Größen (Klassen je Zeile, vollständig ausgeschrieben).
 * @param {Node} n @param {string[]} sizes
 */
const waterfall = (n, sizes) => sizes.map((s) => `<p class="${s} leading-[1.2]">${pangram(n)}</p>`).join('');

const SITE = 'Font Collection elbym';
// Kleine Texte (Kopfzeilen, Legenden): nie unter 11px
const SMALL = 'text-[length:max(11px,min(1.3cqw,2.2cqh))]';

/**
 * Kopfzeile wie im Schriftmuster: Linie, darunter drei Spalten. Feste Höhe (`height`), auch wenn z. B. die Autoren umbrechen:
 * sonst rutscht alles darunter und im Vergleich liegen A und B nicht übereinander.
 * @param {string[]} cols @param {string} [height]
 */
const head = (cols, height = 'h-[2lh]') =>
  `<div class="box-content ${height} shrink-0 grid grid-cols-3 gap-[2cqw] border-t border-current pt-[.6em] ${SMALL} leading-snug">${cols.map((c) => `<p class="line-clamp-2">${esc(c)}</p>`).join('')}</div>`;

/** Fußzeile mit Seitenzahl. @param {string} left @param {number} page */
const foot = (left, page) =>
  `<div class="mt-auto flex justify-between ${SMALL} opacity-60"><span>${esc(left)}</span><span>${page}</span></div>`;

/** Bis zu drei Schnitte (leichtester, mittlerer, schwerster; Kursive zuletzt). @param {Node} n */
/** Schnitte sortiert: aufrecht vor kursiv, dann nach Gewicht. @param {Node} n */
const sorted = (n) => [...n.weights].sort((a, b) => Number(a.italic) - Number(b.italic) || a.weight - b.weight);
const picks = (n) => {
  const ws = sorted(n);
  return [...new Set([ws[0], ws[Math.floor((ws.length - 1) / 2)], ws.at(-1)])];
};
const cls = (/** @type {Node['weights'][number]} */ w) => `${WEIGHT[w.weight]} ${w.italic ? 'italic' : ''}`;
const label = (/** @type {Node['weights'][number]} */ w) => NAME[w.weight] + (w.italic ? ' Italic' : '');

/**
 * Wasserfall der Schnitte: eine Zeile pro Gewicht, der Kursivschnitt rechts daneben (halbiert die Zeilenzahl).
 * Die Liste ist ein eigener Größen-Container und füllt den Platz, der auf der Karte übrig bleibt: Die Schriftgröße teilt
 * dessen Höhe auf die Zeilen auf, höchstens so groß, dass Label und beide Wörter in die Breite passen. Sie hängt von der
 * Anzahl ab und steht deshalb inline.
 * @param {Node} n @param {string} caption @param {string} [box] zusätzliche Klassen des Containers
 */
const cuts = (n, caption, box = '') => {
  const weights = [...new Set(n.weights.map((x) => x.weight))].sort((x, y) => x - y);
  const italics = n.weights.some((x) => x.italic);
  // ponytail: Breite geschätzt (Label + 1–2 × „Boxkämpfer“ ≈ 18 bzw. 10 em), Mono und sehr breite Schriften schneidet overflow ab
  const size = `--fs:min(${(80 / weights.length).toFixed(2)}cqh,${italics ? 5.5 : 10}cqw)`;
  const word = esc(keep(n, 'Boxkämpfer'));
  const cell = (/** @type {number} */ wt, /** @type {boolean} */ it) =>
    n.weights.some((x) => x.weight === wt && x.italic === it)
      ? `<span class="${WEIGHT[wt]} ${it ? 'italic' : ''}">${word}</span>`
      : '<span></span>';
  return `
          <p class="${SMALL} opacity-60">${caption} ${n.weights.length} ${n.weights.length === 1 ? 'Schnitt' : 'Schnitte'}</p>
          <div class="flex-1 min-h-0 overflow-hidden [container-type:size] ${box}">
            <div style="${size}" class="text-[length:var(--fs)] grid ${italics ? 'grid-cols-[auto_auto_1fr]' : 'grid-cols-[auto_1fr]'} items-baseline gap-x-[.8em] leading-[1.15] whitespace-nowrap overflow-hidden">${weights
              .map(
                (wt) =>
                  `<span class="text-[length:max(11px,.45em)] opacity-60">${NAME[wt]}</span>${cell(wt, false)}${italics ? cell(wt, true) : ''}`,
              )
              .join('')}</div>
          </div>`;
};

/** Proportionale Schriften: Doppelseite (links Formen und Schnitte, rechts Wasserfall und Fließtext in drei Größen; der Zeichensatz steht auf Poster A). @param {Node} n */
const spread = (n) => {
  const meta = [n.author, n.year].filter(Boolean).join(', ');
  const ws = picks(n);
  const text = `${PANGRAM.toUpperCase()} ${MUSTER.join(' ')} ${PANGRAM} ${MUSTER.join(' ')}`;
  const cols = [
    ['Vorspann', 'text-[length:min(1.9cqw,3cqh)]'],
    ['Lauftext', 'text-[length:min(1.35cqw,2.2cqh)]'],
    ['Fußnote', 'text-[length:max(10px,min(1cqw,1.6cqh))]'],
  ];
  return `
      <div class="${n.family} p-[max(5cqw,3.75rem)_5cqw_5cqw] w-full h-full grid grid-cols-1 sm:grid-cols-2 gap-x-[6cqw] overflow-hidden text-left">
        <div class="flex flex-col gap-[3cqh] min-h-0">
          ${head([n.title, n.tags?.[0] ?? 'Schrift', meta])}
          <p class="border-y border-current/30 py-[.1em] shrink-0 text-[length:min(18cqw,14cqh)] sm:text-[length:min(9cqw,18cqh)] leading-none whitespace-nowrap overflow-hidden">${esc(keep(n, 'Rrjtfaßy'))}</p>
          <div class="grid grid-cols-3 gap-[2cqw]">${ws
            .map(
              (w, i) => `
            <div class="min-w-0 overflow-hidden">
              <p class="${SMALL} opacity-60 truncate">${'①②③'[i]} ${label(w)}</p>
              <p class="${cls(w)} text-[length:min(9cqw,8cqh)] sm:text-[length:min(6cqw,12cqh)] leading-tight">${esc(keep(n, 'ajft'))}</p>
            </div>`,
            )
            .join('')}
          </div>
          <div class="-mt-[1.5cqh] flex-1 min-h-0 flex flex-col gap-[1cqh]">${cuts(n, '④')}</div>
          <div class="sm:hidden">${waterfall(n, [
            'text-[length:min(7cqw,4.5cqh)] h-[3lh] line-clamp-3',
            'text-[length:min(4.5cqw,3cqh)] h-[2lh] line-clamp-2',
          ])}</div>
          <p class="sm:hidden flex-1 min-h-0 overflow-hidden text-[length:max(11px,3.6cqw)] leading-[1.35]">${esc(text)}</p>
          ${foot(SITE, 2)}
        </div>
        <div class="hidden sm:flex flex-col gap-[3cqh] min-h-0">
          <div class="shrink min-h-0 overflow-hidden border-t border-current pt-[1cqh]">${waterfall(n, [
            'text-[length:min(3.6cqw,6cqh)] h-[3lh] line-clamp-3',
            'text-[length:min(2.4cqw,4cqh)] h-[2lh] line-clamp-2',
          ])}</div>
          ${head(
            cols.map(([l]) => l),
            'h-[1lh]',
          )}
          <div class="grid grid-cols-3 gap-[2cqw] flex-1 min-h-0">${cols
            .map(([, size]) => `<p class="${size} leading-[1.3] overflow-hidden">${esc(text)}</p>`)
            .join('')}
          </div>
          <p class="text-[length:min(9cqw,17cqh)] leading-none text-right"><span class="text-transparent [-webkit-text-stroke:.015em_var(--color-neutral-950)] dark:[-webkit-text-stroke:.015em_var(--color-white)]">${esc(keep(n, '&?'))}</span><span class="text-[color:var(--accent-ui)]">${esc(keep(n, '?'))}</span></p>
          ${foot('Specimen', 3)}
        </div>
      </div>`;
};

const CODE = `// Fibonacci mit Zwischenspeicher
const cache = new Map([[0, 0], [1, 1]]);

export function fib(n) {
  if (n < 0) throw new Error('Ungültig: ' + n);
  if (cache.has(n)) return cache.get(n);
  const r = fib(n - 1) + fib(n - 2);
  cache.set(n, r);
  return r;
}

/* 0O 1lI| {}[]() => != === <= >= */
for (let i = 0; i <= 10; i++) {
  console.log(\`fib(\${i}) = \${fib(i)}\`);
}`;

// ponytail: Mini-Highlighter nur für das feste CODE-Beispiel oben (kein mehrzeiliger Kommentar, keine Regex-Literale)
const TOKEN =
  /(\/\/.*|\/\*.*?\*\/)|('[^']*'|`[^`]*`|"[^"]*")|\b(const|let|new|export|function|if|for|return|throw)\b|\b(\d+)\b/g;

/**
 * Eine Codezeile escapen und Kommentare, Strings, Schlüsselwörter, Zahlen in Spans mit `classes[k]` setzen.
 * @param {string} line
 * @param {string[]} classes Klassen für [Kommentar, String, Schlüsselwort, Zahl]
 */
export const highlight = (line, classes) => {
  let out = '';
  let last = 0;
  for (const m of line.matchAll(TOKEN)) {
    const k = m.slice(1).findIndex((g) => g !== undefined);
    out += `${esc(line.slice(last, m.index))}<span class="${classes[k]}">${esc(m[0])}</span>`;
    last = /** @type {number} */ (m.index) + m[0].length;
  }
  return out + esc(line.slice(last));
};

/** Mono-Schriften: Code-Ansicht plus Verwechslungs- und Ligaturproben. @param {Node} n */
const code = (n) => {
  const meta = [n.author, n.year].filter(Boolean).join(', ');
  // Kommentare kursiv nur mit echtem Kursivschnitt (sonst synthetisch schräg)
  const comment = `opacity-50 ${n.weights.some((w) => w.italic) ? 'italic' : ''}`;
  const classes = [
    comment,
    'text-emerald-700 dark:text-emerald-400',
    'text-[color:var(--accent-ui)]',
    'text-sky-700 dark:text-sky-400',
  ];
  const lines = CODE.split('\n')
    .map(
      (l, i) =>
        `<span class="text-right opacity-35 select-none">${i + 1}</span><span>${highlight(l, classes) || ' '}</span>`,
    )
    .join('');
  return `
      <div class="${n.family} p-[max(5cqw,3.75rem)_5cqw_5cqw] w-full h-full flex flex-col gap-[3cqh] overflow-hidden text-left">
        ${head([n.title, 'Monospace', meta])}
        <div class="grid grid-cols-1 sm:grid-cols-[3fr_2fr] gap-[3cqh_4cqw] flex-1 min-h-0 max-sm:content-start">
          <pre class="${n.family} rounded-xl bg-neutral-100 dark:bg-neutral-900 p-[1.2em] overflow-hidden text-[length:min(2.5cqw,2.2cqh)] sm:text-[length:min(1.7cqw,2.2cqh)] leading-[1.5] grid grid-cols-[auto_1fr] content-start gap-x-[1.5em] whitespace-pre">${lines}</pre>
          <div class="flex flex-col gap-[2.5cqh] min-h-0">
            <p class="${SMALL} opacity-60">① Verwechslungsgefahr</p>
            <p class="text-[length:min(9cqw,4.5cqh)] sm:text-[length:min(4.5cqw,8cqh)] leading-none tracking-[.08em]">${esc(keep(n, '0O 1lI|'))}</p>
            <p class="${SMALL} opacity-60">② Operatoren</p>
            <p class="text-[length:min(7cqw,4.5cqh)] sm:text-[length:min(2.4cqw,4.5cqh)] leading-tight">${esc(keep(n, '=> != === <= >= -> :: && || /* */'))}</p>
            <div class="flex-1 min-h-0 overflow-hidden flex flex-col gap-[1cqh]">${cuts(n, '③', 'max-sm:flex-none max-sm:h-[23cqh]')}</div>
          </div>
        </div>
        <div class="hidden sm:block">${waterfall(n, ['text-[length:min(5cqw,3.2cqh)] sm:text-[length:min(2.1cqw,4cqh)]', 'text-[length:min(3.6cqw,2.4cqh)] sm:text-[length:min(1.4cqw,2.6cqh)]'])}</div>
        ${foot(SITE, 2)}
      </div>`;
};

/** Karte 2: Specimen Poster (Mono-Schriften als Code-Ansicht). @param {Node} n */
export const card2 = (n) => (n.category === 'Monospace' ? code(n) : spread(n));
