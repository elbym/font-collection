// @ts-check
// Einstiegspunkt: Schriften kommen aus dem 11ty-CMS (fonts.json), danach starten die Feature-Module.
import { state } from './state.js';
import { init as initGrid } from './modules/grid.js';
import { init as initDetail } from './modules/detail.js';
import { init as initAxes } from './modules/axes.js';
import { init as initRouter } from './modules/router.js';

// Hell/Dunkel-Umschalter: Wahl in localStorage.theme (Inline-Skript in index.html setzt sie beim Laden);
// entspricht sie wieder dem System, wird sie gelöscht und die Seite folgt wieder dem System.
document.querySelector('#theme')?.addEventListener('click', () => {
  const html = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const next = (html.dataset.theme ?? system) === 'dark' ? 'light' : 'dark';
  if (next === system) delete html.dataset.theme;
  else html.dataset.theme = next;
  try {
    if (next === system) localStorage.removeItem('theme');
    else localStorage.theme = next;
  } catch {
    // ponytail: ohne Speicher (privater Modus) gilt die Wahl nur bis zum Neuladen
  }
});

// Über-Dialog: Knopf in der Top-Bar, ? öffnet und schließt (auch über der Detailansicht), Klick auf den Rand daneben schließt
const about = /** @type {HTMLDialogElement} */ (document.querySelector('#about'));
const toggleAbout = () => (about.open ? about.close() : about.showModal());
document.querySelector('#about-open')?.addEventListener('click', toggleAbout);
document.querySelector('#about-close')?.addEventListener('click', () => about.close());
about.addEventListener('click', (e) => e.target === about && about.close());
addEventListener('keydown', (e) => {
  if (e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/** @type {Element} */ (e.target).closest('input:not([type=range]),textarea,select')) return; // ? in Suchfeld/Text tippen
  e.preventDefault();
  toggleAbout();
});

state.nodes = await (await fetch('fonts.json')).json();

// Reihenfolge: Router zuletzt, er liest die URL und braucht Raster und Detailansicht.
initGrid();
initDetail();
initAxes();
initRouter();
delete document.documentElement.dataset.direct; // Dialog ist jetzt offen, Raster darf darunter sichtbar sein
