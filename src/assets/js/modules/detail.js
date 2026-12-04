// @ts-check
import { BASE, DETAILS, query, state } from '../state.js';
import { esc } from '../utils/html.js';
import { name, transition } from '../utils/viewTransition.js';
import { heroText } from './cards/card1.js';
import { acc, content } from './cards/index.js';
import { cardDeco } from './deco.js';
import { prepare } from './print.js';
import { go, matches } from './router.js'; // ponytail: Zyklus router ↔ detail ist unkritisch, go() läuft erst bei Klicks

/** @type {HTMLDialogElement} */ let detail;
/** @type {HTMLElement} */ let cards;
/** @type {HTMLElement} */ let dots;
/** @type {HTMLElement} */ let vs;

/** Detailkarten einer Row erst bei Bedarf erzeugen (Row ± 1 Bildschirm im Dialog, oder direkt per show()). @param {HTMLElement} row */
function fill(row) {
  if (row.firstChild) return;
  const n = state.nodes[state.rows.indexOf(row)];
  row.innerHTML = Array.from(
    { length: DETAILS },
    (_, c) => `
        <section style="${acc(n)}" class="acc relative bg-white dark:bg-neutral-950 [container-type:size] [content-visibility:auto] snap-start snap-always shrink-0 w-full h-dvh flex flex-col items-center justify-center p-6 text-center text-base sm:text-[1.25rem]">${content(n, c)}${cardDeco(n, c)}</section>`,
  ).join('');
  row.scrollLeft = state.col * row.clientWidth;
}

/** @param {number} c */
const setDot = (c) => {
  state.col = c;
  [...dots.children].forEach((d, k) => d.classList.toggle('!bg-neutral-500', k === c));
  document.querySelector('#prev')?.classList.toggle('invisible', c === 0);
  document.querySelector('#next')?.classList.toggle('invisible', c === DETAILS - 1);
};

/** Aktuell sichtbare Karte (Node i, Detailkarte). */
export const current = () => {
  const row = /** @type {HTMLElement|undefined} */ (
    [...cards.children].filter((r) => !(/** @type {HTMLElement} */ (r).hidden))[
      Math.round(detail.scrollTop / detail.clientHeight)
    ]
  );
  return {
    i: row ? state.rows.indexOf(row) : -1, // -1: keine sichtbare Zeile (z. B. vom Filter ausgeblendet)
    card: /** @type {HTMLElement|undefined} */ (row?.children[Math.round(row.scrollLeft / row.clientWidth)]),
  };
};

/** Ist die Detailansicht offen? */
export const isOpen = () => !!detail?.open;

/** URL der Detailansicht nach dem Scrollen nachziehen (kein neuer History-Eintrag). */
let urlTimer;
const syncUrl = () => {
  clearTimeout(urlTimer);
  urlTimer = setTimeout(() => {
    if (!detail.open) return;
    const n = state.nodes[current().i];
    history.replaceState(null, '', `${BASE}${n.slug}${query({ vs: state.vs })}#${state.col + 1}`);
    document.title = n.pageTitle;
    prepare(n);
    compare();
  }, 150);
};

/** Detailkarten mit Vergleich (0-basiert): Poster A und Specimen. */
const VS_COLS = 2;

/** URL einer Detailansicht von Node a mit Vergleichsschrift b ('' = ohne); bleibt auf der aktuellen Karte, wenn sie vergleichbar ist, sonst Karte 1. @param {string} a @param {string} b */
const vsUrl = (a, b) => `${BASE}${a}${query({ vs: b })}#${state.col < VS_COLS ? state.col + 1 : 1}`;

/**
 * Vergleich (?vs=slug): dieselbe Karte der Schrift B liegt über der sichtbaren Karte (nur Karten 1 und 2), rechts der Trennlinie.
 * B bekommt den Hero von A, damit dieselben Zeichen übereinanderliegen.
 */
let vsKey = '';
function compare() {
  const { i, card } = current();
  const a = state.nodes[i];
  const b = state.nodes.find((n) => n.slug === state.vs);
  document.querySelector('#vs-end')?.toggleAttribute('hidden', !state.vs);
  vs.hidden = !(detail.open && a && b && b !== a && card && state.col < VS_COLS);
  detail.toggleAttribute('data-vs', !!state.vs); // Achsen-Panel aus (in-data-vs:hidden), sonst liegen A und B nicht übereinander
  if (vs.hidden || !a || !b || !card) return;
  const key = `${a.slug}|${b.slug}|${a.heroletter}|${state.col}`;
  if (key !== vsKey) {
    vsKey = key;
    const sec = /** @type {HTMLElement} */ (vs.querySelector('#vs-card'));
    sec.style.cssText = acc(b);
    sec.innerHTML = content({ ...b, heroletter: a.heroletter }, state.col);
    /** @type {HTMLElement} */ (vs.querySelector('#vs-a')).textContent = a.title;
    /** @type {HTMLElement} */ (vs.querySelector('#vs-b')).textContent = b.title;
  }
  vs.style.width = `${card.clientWidth}px`; // wie die Karte (ohne Scrollbalken des Dialogs), sonst rechnen die cqw anders
}

/** Seiten tauschen: B wird Node, A Vergleichsschrift. */
const swap = () => {
  const a = state.nodes[current().i];
  if (state.vs && a) go(vsUrl(state.vs, a.slug));
};

/**
 * Detailansicht auf Node i / Detailkarte c stellen (ohne Animation).
 * @param {number} i
 * @param {number} c
 */
export function show(i, c) {
  if (!detail.open) detail.showModal();
  const row = state.rows[i];
  // Hero kann sich seit dem Erzeugen geändert haben (Raster-Animation): veraltete Karten verwerfen, fill() baut sie neu
  const hero = row.querySelector('[data-vt="hero"]');
  if (hero && hero.textContent !== heroText(state.nodes[i])) row.replaceChildren();
  fill(row);
  detail.scrollTop = row.offsetTop;
  for (const r of cards.children) r.scrollLeft = c * r.clientWidth;
  setDot(c);
  prepare(state.nodes[i]);
  compare();
}

/**
 * Öffnet Node i / Detailkarte c, optional mit Kachel→Karte-Übergang.
 * @param {number} i
 * @param {number} c
 * @param {boolean} animate
 */
export function openAnim(i, c, animate) {
  if (!animate) return show(i, c);
  const tile = state.tiles[i];
  /** @type {HTMLElement} */ let card;
  name(tile, true);
  transition('open', () => {
    name(tile, false);
    show(i, c);
    card = /** @type {HTMLElement} */ (state.rows[i].children[c]);
    name(card, true);
  }).then(() => name(card, false));
}

/** Schließt die Detailansicht mit Karte→Kachel-Übergang. */
export function closeAnim() {
  const { i, card } = current();
  const tile = state.tiles[i];
  name(card, true);
  transition('close', () => {
    name(card, false);
    detail.close();
    tile.scrollIntoView({ block: 'nearest' });
    name(tile, true);
  }).then(() => name(tile, false));
}

/** Vollbild-Detailansicht: leere Rows als Platzhalter, Karten lazy, Punkt-Indikator, Spalten-Sync. @param {Document} [root] */
export function init(root = document) {
  const d = root.querySelector('#detail');
  const c = root.querySelector('#cards');
  const dt = root.querySelector('#dots');
  if (!d || !c || !dt) return;
  detail = /** @type {HTMLDialogElement} */ (d);
  cards = /** @type {HTMLElement} */ (c);
  dots = /** @type {HTMLElement} */ (dt);
  vs = /** @type {HTMLElement} */ (root.querySelector('#vs'));

  // leere Rows (h-dvh-Platzhalter, damit Snap/offsetTop stimmen) in einem Rutsch einfügen
  cards.innerHTML = state.nodes
    .map(
      () => `
      <div class="row h-dvh flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory snap-start snap-always overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"></div>`,
    )
    .join('');
  state.rows = /** @type {HTMLElement[]} */ ([...cards.children]);

  const lazy = new IntersectionObserver(
    (es) => es.forEach((e) => e.isIntersecting && fill(/** @type {HTMLElement} */ (e.target))),
    { root: detail, rootMargin: '100% 0px' },
  );
  // Rows weit außerhalb wieder leeren (Platzhalter h-dvh bleibt), sonst wächst der Speicher beim Durchblättern (iOS)
  const unload = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting && detail.open) /** @type {HTMLElement} */ (e.target).replaceChildren();
      }),
    { root: detail, rootMargin: '300% 0px' },
  );
  for (const row of cards.children) {
    lazy.observe(row);
    unload.observe(row);
  }

  // Punkte: eine Anzeige für die aktuelle Detailkarte
  dots.innerHTML = '<i class="size-2 rounded-full bg-neutral-500/40 transition"></i>'.repeat(DETAILS);
  setDot(0);

  // Gleiche Detailkarte in allen Nodes: sobald ein Row ausgescrollt ist, ziehen die anderen nach
  // ponytail: Debounce statt scrollend (Safari < 26 kennt es nicht)
  let syncTimer;
  cards.addEventListener(
    'scroll',
    (e) => {
      const row = /** @type {HTMLElement} */ (e.target);
      if (!row.firstChild) return; // geleerte Row: scrollLeft springt auf 0, das darf die Spalte nicht zurücksetzen
      setDot(Math.round(row.scrollLeft / row.clientWidth));
      syncUrl();
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        for (const r of cards.children) if (r !== row) r.scrollLeft = row.scrollLeft;
      }, 100);
    },
    true,
  );
  detail.addEventListener('scroll', syncUrl);
  // Vergleich: beim Scrollen aus (die Karte darunter bewegt sich), syncUrl() blendet ihn danach wieder ein
  for (const el of [cards, detail]) el.addEventListener('scroll', () => (vs.hidden = true), true);

  // Trennlinie: Ziehen verschiebt, Antippen (Wert unverändert) tauscht die Seiten
  const range = /** @type {HTMLInputElement} */ (vs.querySelector('#vs-range'));
  let down = 0;
  range.addEventListener('input', () => vs.style.setProperty('--split', range.value));
  range.addEventListener('pointerdown', () => (down = +range.value));
  range.addEventListener('click', () => Math.abs(+range.value - down) < 0.01 && swap());

  // Auswahl der Vergleichsschrift: eigene Trefferliste (Name, Autor, Tags wie die Top-Bar; <datalist> zeigte z. B. auf iOS nichts).
  // Leeres Feld: die Alternativen aus der meta.yaml, soweit in der Sammlung. Titel in der jeweiligen Schrift, darum max. 20.
  const input = /** @type {HTMLInputElement} */ (root.querySelector('#vs-input'));
  const pick = /** @type {HTMLElement} */ (root.querySelector('#vs-pick'));
  const hits = /** @type {HTMLElement} */ (root.querySelector('#vs-hits'));
  const list = () => {
    const a = state.nodes[current().i];
    const q = input.value.trim().toLowerCase();
    const found = q
      ? state.nodes.filter((n) => n !== a && matches(n, q))
      : (a?.alternatives ?? []).flatMap((t) => state.nodes.filter((n) => n.title.toLowerCase() === t.toLowerCase()));
    hits.innerHTML = found
      .slice(0, 20)
      .map(
        (n) =>
          `<li><button data-slug="${esc(n.slug)}" class="${n.family} w-full truncate rounded-lg px-3 py-2 text-left text-lg hover:bg-neutral-500/15 focus-visible:bg-neutral-500/15">${esc(n.title)}</button></li>`,
      )
      .join('');
  };
  /** @param {string|undefined} slug */
  const choose = (slug) => {
    const a = state.nodes[current().i];
    if (!slug || !a) return;
    pick.hidePopover();
    go(vsUrl(a.slug, slug));
  };
  pick.addEventListener('toggle', (e) => {
    if (/** @type {ToggleEvent} */ (e).newState !== 'open') return;
    input.value = '';
    list();
    input.focus();
  });
  input.addEventListener('input', list);
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault(); // sonst klickt derselbe Tastendruck nach dem Schließen den fokussierten Knopf (×)
    choose(hits.querySelector('button')?.dataset.slug); // Enter = erster Treffer
  });
  hits.addEventListener('click', (e) =>
    choose(/** @type {HTMLElement|null} */ (/** @type {Element} */ (e.target).closest('[data-slug]'))?.dataset.slug),
  );
  root.querySelector('#vs-end')?.addEventListener('click', () => {
    pick.hidePopover();
    const a = state.nodes[current().i];
    if (a) go(`${BASE}${a.slug}${query()}#${state.col + 1}`);
  });
  addEventListener('beforeprint', () => detail.open && prepare(state.nodes[current().i]));

  // Navigation per Pfeil-Buttons und Tastatur: ←/h →/l = Detailkarte, ↑/k ↓/j = Node
  /** @param {number} d */
  const stepCol = (d) => {
    const row = state.rows[current().i];
    const col = Math.max(0, Math.min(DETAILS - 1, Math.round(row.scrollLeft / row.clientWidth) + d));
    row.scrollTo({ left: col * row.clientWidth, behavior: 'smooth' });
  };
  /** @param {number} d */
  const stepRow = (d) => {
    const rows = /** @type {HTMLElement[]} */ ([...cards.children]).filter((r) => !r.hidden);
    const k = Math.max(0, Math.min(rows.length - 1, rows.indexOf(state.rows[current().i]) + d));
    detail.scrollTo({ top: rows[k].offsetTop, behavior: 'smooth' });
  };
  root.querySelector('#prev')?.addEventListener('click', () => stepCol(-1));
  root.querySelector('#next')?.addEventListener('click', () => stepCol(1));
  detail.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const field = /** @type {Element} */ (e.target).closest('input,textarea,select');
    // x tauscht auch, wenn ein Schieberegler (Trennlinie, Achse) den Fokus hat; Pfeile bleiben beim Regler
    if (k === 'x' && (!field || field.matches('[type=range]'))) return swap();
    if (field) return;
    const move = {
      arrowleft: () => stepCol(-1),
      h: () => stepCol(-1),
      arrowright: () => stepCol(1),
      l: () => stepCol(1),
      arrowup: () => stepRow(-1),
      k: () => stepRow(-1),
      arrowdown: () => stepRow(1),
      j: () => stepRow(1),
    }[k];
    if (!move) return;
    e.preventDefault();
    move();
  });
}
