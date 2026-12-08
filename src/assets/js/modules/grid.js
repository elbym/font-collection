// @ts-check
import { BASE, query, state } from '../state.js';
import { esc } from '../utils/html.js';
import { heroText } from './cards/card1.js';
import { acc, tile } from './cards/index.js';
import { tileDeco } from './deco.js';
import { current, isOpen } from './detail.js';
import { go } from './router.js';

/** Rasterübersicht: Kacheln aus `state.nodes`, Klick öffnet die Detailansicht, Hover schaltet Schnitte durch. @param {Document} [root] */
export function init(root = document) {
  const grid = root.querySelector('#grid');
  if (!grid) return;

  // Kacheln in einem Rutsch einfügen
  grid.innerHTML = state.nodes
    .map(
      (n, i) => `
      <a href="${n.slug}/" data-i="${i}" style="${acc(n)}" aria-label="${n.title.replace(/"/g, '&quot;')}" title="${n.title.replace(/"/g, '&quot;')}"
        class="acc relative scroll-mt-24 sm:scroll-mt-12 [container-type:inline-size] [content-visibility:auto] aspect-square rounded-2xl bg-white dark:bg-neutral-900 hover:brightness-95 active:scale-95 transition-transform">
        <div class="${n.family}-s h-full flex items-center justify-center text-[color:var(--accent-ui)]">${tile(n)}<span data-txt class="hidden"></span></div>
        ${tileDeco(n)}
        <span class="absolute inset-x-3 bottom-2 truncate text-left font-sans text-sm text-neutral-600 dark:text-neutral-300">${esc(n.title)}</span>
      </a>`,
    )
    .join('');
  state.tiles = /** @type {HTMLElement[]} */ ([...grid.children]);

  // Eigener Vorschautext: ersetzt in allen Kacheln die Heroletter (html[data-text] blendet sie aus), Größe nach Textlänge
  const text = /** @type {HTMLInputElement|null} */ (root.querySelector('#text'));
  text?.addEventListener('input', () => {
    const v = text.value.trim();
    const len = [...v].length;
    const size =
      len <= 2
        ? 'text-[32cqw]'
        : len <= 4
          ? 'text-[20cqw]'
          : len <= 8
            ? 'text-[12cqw]'
            : len <= 16
              ? 'text-[9cqw]'
              : 'text-[7cqw]';
    document.documentElement.toggleAttribute('data-text', !!v);
    for (const t of state.tiles) {
      const span = /** @type {HTMLElement} */ (t.querySelector('[data-txt]'));
      span.textContent = v;
      span.className = `hidden [html[data-text]_&]:line-clamp-4 w-full px-[6cqw] pb-[8cqw] text-center leading-tight break-words ${size}`;
    }
  });

  // Hover (nur Maus): Schnitte der Schrift in der Kachel durchschalten
  /** @type {HTMLElement|null} */
  let hoverTile = null;
  /** @type {ReturnType<typeof setInterval>|undefined} */
  let hoverTimer;
  const hoverStop = () => {
    clearInterval(hoverTimer);
    if (hoverTile) /** @type {HTMLElement} */ (hoverTile.firstElementChild).style.cssText = '';
    hoverTile = null;
  };
  grid.addEventListener('pointerover', (e) => {
    const ev = /** @type {PointerEvent} */ (e);
    const tile =
      ev.pointerType === 'mouse'
        ? /** @type {HTMLElement|null} */ (/** @type {Element} */ (ev.target).closest('[data-i]'))
        : null;
    if (tile === hoverTile) return;
    hoverStop();
    const all = tile && state.nodes[Number(tile.dataset.i)].weights;
    if (!tile || !all || all.length < 2) return;
    // erst alle Normal-Schnitte (dünn → fett), dann alle Italic-Schnitte
    const ws = [...all].sort((a, b) => Number(a.italic) - Number(b.italic) || a.weight - b.weight);
    hoverTile = tile;
    let k = 0;
    const step = () => {
      const w = ws[k++ % ws.length];
      /** @type {HTMLElement} */ (tile.firstElementChild).style.cssText =
        `font-weight:${w.weight};font-style:${w.italic ? 'italic' : 'normal'}`;
    };
    step();
    hoverTimer = setInterval(step, 300);
  });
  // Übersicht fertig geladen: Hover-Schnitte (Latin-Subsets) nacheinander vorladen, damit sie sofort bereitstehen
  const preload = async () => {
    for (const n of state.nodes) {
      await Promise.all(
        (n.weights || []).map((w) =>
          document.fonts.load(`${w.italic ? 'italic ' : ''}${w.weight} 1em ${n.family}-s`).catch(() => {}),
        ),
      );
      await new Promise((r) => (window.requestIdleCallback || setTimeout)(r)); // ponytail: sequenziell im Leerlauf, damit die Übersicht nicht ruckelt
    }
  };
  if (matchMedia('(hover:hover)').matches) {
    // Smartphone: kein Hover, nicht vorladen
    if (document.readyState === 'complete') preload();
    else addEventListener('load', preload, { once: true });
  }

  // Das Raster lebt: alle 1,2 s bekommt eine zufällige sichtbare Kachel (Heroletter mit zwei Zeichen) eine neue Buchstabenkombination, sie bleibt stehen
  {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)'); // live geprüft, nicht nur beim Laden
    const visible = new Set();
    const io = new IntersectionObserver((es) =>
      es.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target))),
    );
    grid.querySelectorAll('[data-i]').forEach((t) => io.observe(t));
    const pick = (/** @type {string} */ set, /** @type {import('../state.js').Node} */ n) => {
      const ok = [...set].filter((c) => !n.glyphs || n.glyphs.includes(/** @type {number} */ (c.codePointAt(0))));
      return ok[Math.floor(Math.random() * ok.length)] ?? '';
    };
    // Überblendung eines Zeichens (Kachel und Poster A): 450 ms aus (leicht nach oben), Zeichen tauschen, 450 ms ein; nur ein Zeichen pro Wechsel
    const flip = async (/** @type {HTMLElement} */ span, /** @type {string} */ to) => {
      const cur = [...(span.textContent ?? '')];
      const at = cur.findIndex((c, k) => c !== to[k]);
      if (at < 0) return;
      span.dataset.busy = '1'; // keine zweite Animation auf demselben Hero, solange diese läuft
      span.innerHTML = cur.map((c) => `<i class="inline-block not-italic">${esc(c)}</i>`).join('');
      const el = span.children[at];
      const fade = (/** @type {boolean} */ out) =>
        el.animate(
          {
            opacity: out ? [1, 0] : [0, 1],
            transform: out ? ['none', 'translateY(-.05em)'] : ['translateY(.05em)', 'none'],
          },
          { duration: 450, easing: out ? 'ease-in' : 'ease-out', fill: 'forwards' },
        ).finished;
      try {
        await fade(true);
        el.textContent = to[at];
        await fade(false);
      } catch {
        // Animation abgebrochen (Element ersetzt) – Endzustand unten setzen
      } finally {
        delete span.dataset.busy;
        span.textContent = to; // DOM und Modell (n.heroletter) stimmen am Ende immer überein
      }
    };
    let tick = 0;
    setInterval(() => {
      if (document.hidden || reduce.matches || document.documentElement.hasAttribute('data-text')) return; // eigener Text: Hero ist ausgeblendet
      /** @type {Element|null|undefined} */ let t;
      /** @type {HTMLElement|null|undefined} */ let span;
      let i;
      if (isOpen()) {
        // Detailansicht: nur wenn Poster A (Karte 1) sichtbar ist, dessen Hero wechselt mit
        const c = current();
        i = c.i;
        if (!c.card || c.card.previousElementSibling || state.vs || tick++ % 3) return; // große Karte: nur jeder 3. Tick (3,6 s); im Vergleich steht der Hero still
        span = c.card.querySelector('[data-vt="hero"]');
        t = state.tiles[i];
      } else {
        t = [...visible][Math.floor(Math.random() * visible.size)];
        i = Number(/** @type {HTMLElement|undefined} */ (t)?.dataset.i);
        span = t?.querySelector('[data-vt="hero"]');
      }
      const n = state.nodes[i];
      const shown = n && [...heroText(n)]; // wie angezeigt (null-sicher, ohne fehlende Glyphen)
      if (!n || !t || !span || span.dataset.busy || t === hoverTile || shown?.length !== 2) return; // ponytail: nur 2-Zeichen-Hero, damit die Größe passt
      const U = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const L = 'abcdefghijklmnopqrstuvwxyz';
      // pro Wechsel nur ein Zeichen (zufällig das erste oder zweite), immer ein anderes als vorher
      const [a, b] = shown;
      const next = Math.random() < 0.5 ? pick(U.replace(a, ''), n) + b : a + pick(L.replace(b, ''), n);
      if (next.length !== 2) return;
      n.heroletter = next; // gilt für Kachel und Poster A
      flip(span, next);
      const tileHero = t.querySelector('[data-vt="hero"]');
      if (tileHero && tileHero !== span && !(/** @type {HTMLElement} */ (tileHero).dataset.busy))
        tileHero.textContent = next; // Kachel hinter dem Dialog nachziehen (Morph beim Schließen)
    }, 1200);
  }

  grid.addEventListener('pointerleave', hoverStop);
  grid.addEventListener('click', hoverStop, true); // vor dem Öffnen beenden

  grid.addEventListener('click', (e) => {
    // Kacheln sind echte Links (für Crawler, Mittelklick); normaler Klick läuft über den Router
    const ev = /** @type {MouseEvent} */ (e);
    const tile = /** @type {HTMLElement|null} */ (/** @type {Element} */ (ev.target).closest('[data-i]'));
    if (!tile || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
    ev.preventDefault();
    const n = state.nodes[Number(tile.dataset.i)];
    const span = tile.querySelector('[data-vt="hero"]');
    if (span) span.textContent = heroText(n); // Morph-Übergang zu Poster A braucht den aktuellen Hero (auch mitten in der Animation)
    go(`${BASE}${n.slug}${query()}#1`);
  });
}
