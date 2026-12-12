/**
 * gallery.js — row of five photo frames with a caption that scrambles in below
 * - Frames fade up in random order, with random gaps (the fade itself is js/reveal.js)
 * - Hover, tap or keyboard focus on a frame types its caption in. The last caption stays
 * - Caption text comes from data-title and data-note on each frame in index.html
 * - With reduced motion the caption simply appears
 * Edit typing speed and characters: CONFIG in js/glitch.js
 */
import { between, hideLetters, splitLetters, typeIn } from './glitch.js';

/* ===== CONFIG ===== */
const CONFIG = {
  gapMs: [90, 420], // EDIT: shortest and longest wait between one frame and the next
};

/* ===== COMPONENT ===== */

/**
 * Wire up the gallery.
 * @param {HTMLElement} gallery - the .nn-gallery section
 * @returns {void}
 */
export function initGallery(gallery) {
  const frames = [...gallery.querySelectorAll('.nn-gallery__frame')];
  const items = [...gallery.querySelectorAll('.nn-gallery__item')];
  const hint = gallery.querySelector('.nn-gallery__hint');
  const spoken = gallery.querySelector('.nn-gallery__spoken');
  const title = gallery.querySelector('.nn-gallery__title');
  const note = gallery.querySelector('.nn-gallery__note');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // Shuffle the frames, then add up random waits, so order and rhythm differ on every visit
  let delay = 0;
  for (const item of [...items].sort(() => Math.random() - 0.5)) {
    item.style.transitionDelay = `${Math.round(delay)}ms`;
    delay += between(CONFIG.gapMs);
  }

  /**
   * Show a text, scrambled in letter by letter.
   * New letters replace the old ones, so a caption that is still typing is dropped.
   * @param {HTMLElement} el - a .nn-glitch element
   * @param {string} text
   * @returns {void}
   */
  function write(el, text) {
    el.textContent = text;
    if (reducedMotion.matches) return;
    splitLetters(el);
    hideLetters(el);
    typeIn(el);
  }

  /**
   * Make one frame the active one and write its caption.
   * @param {HTMLElement} frame
   * @returns {void}
   */
  function select(frame) {
    if (frame.getAttribute('aria-pressed') === 'true') return;
    for (const other of frames) other.setAttribute('aria-pressed', String(other === frame));
    hint.hidden = true;
    spoken.textContent = `${frame.dataset.title}. ${frame.dataset.note}`; // plain text for screen readers
    write(title, frame.dataset.title);
    write(note, frame.dataset.note);
  }

  for (const frame of frames) {
    for (const type of ['pointerenter', 'focus', 'click']) frame.addEventListener(type, () => select(frame));
  }
}
