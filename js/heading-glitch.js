/**
 * heading-glitch.js — gives every h2 and h3 a tear and scramble, like the neon sign
 * - A heading types itself in, scrambled, the first time it scrolls into view
 * - Once typed, it gets a first glitch, and glitches again on hover
 * - Every second or two, one or two random visible (typed) headings glitch by themselves
 * - Off for prefers-reduced-motion. Screen readers always get the plain text
 * Edit strength and characters: CONFIG in js/glitch.js
 */
import { between, hideLetters, pick, playGlitch, preloadGlyphs, splitLetters, typeIn } from './glitch.js';

/* ===== CONFIG ===== */
const CONFIG = {
  headings: ':is(h2, h3):not(.sr-only, .nn-footer__title)', // EDIT: which headings get the effect (footer titles are small labels, so they stay still)
  together: true,           // EDIT: true = tear and scramble at once, false = one of them at random
  smallStrength: 2,         // EDIT: tear strength on h3. Small text needs a bigger push to be noticed
  enterDelayMs: 150,        // EDIT: wait before typing starts, so a menu row can fade in first
  afterTypingMs: 350,       // EDIT: pause between the end of the typing and the first glitch
  gapMs: [900, 2400],       // EDIT: shortest and longest pause between random glitches. Lower = more often
  pairChance: 0.3,          // EDIT: chance that two headings glitch together (0 to 1)
  restMs: 1200,             // shortest time between two glitches on one heading (keeps flashing low)
};

/* ===== HELPERS ===== */

/**
 * Split a heading into a hidden plain copy (screen readers) and a visual copy that can glitch.
 * Child elements, like the Japanese names, are left alone.
 * @param {HTMLElement} heading
 * @returns {HTMLElement|null} the visual copy, or null if the heading has no text of its own
 */
function prepare(heading) {
  const textNode = [...heading.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
  if (!textNode) return null;
  const text = textNode.textContent.trim();

  const plain = document.createElement('span');
  plain.className = 'sr-only';
  plain.textContent = text;

  const visual = document.createElement('span');
  visual.className = 'nn-glitch';
  visual.dataset.text = text;
  visual.setAttribute('aria-hidden', 'true');
  const letters = document.createElement('span');
  letters.className = 'nn-glitch__text';
  letters.textContent = text;
  splitLetters(letters);
  visual.append(letters);

  textNode.replaceWith(plain, ' ', visual);
  return visual;
}

/* ===== COMPONENT ===== */

/**
 * Set up the effect on every heading on the page.
 * @returns {void}
 */
export function initHeadingGlitch() {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) return;

  const visible = new Set();     // headings on screen now
  const started = new WeakSet(); // headings that have begun typing
  const typed = new WeakSet();   // headings that are fully typed and may glitch
  const lastPlayed = new WeakMap();
  let lastPicked = [];           // headings chosen by the last random glitch

  /**
   * Tear and scramble a heading, unless this heading just had one.
   * @param {HTMLElement} el - a prepared .nn-glitch element
   * @returns {void}
   */
  function play(el) {
    const now = performance.now();
    if (!typed.has(el)) return; // a glitch would show the full text too early
    if (reducedMotion.matches || now - (lastPlayed.get(el) ?? -Infinity) < CONFIG.restMs) return;
    lastPlayed.set(el, now);

    const types = CONFIG.together ? ['tear', 'scramble'] : [pick(['tear', 'scramble'])];
    const strength = el.closest('h3') ? CONFIG.smallStrength : 1;
    for (const type of types) playGlitch(el, type, { strength });
  }

  /**
   * Type a heading in, then let it glitch like the others.
   * @param {HTMLElement} el - a prepared .nn-glitch element
   * @returns {Promise<void>}
   */
  async function enter(el) {
    await typeIn(el);
    typed.add(el);
    setTimeout(() => play(el), CONFIG.afterTypingMs);
  }

  /**
   * Wait a random time, glitch one or two visible headings, repeat.
   * @returns {void}
   */
  function scheduleNext() {
    setTimeout(() => {
      if (!document.hidden) {
        // Skip the headings from last time, unless there is nothing else on screen
        const ready = [...visible].filter((el) => typed.has(el));
        const fresh = ready.filter((el) => !lastPicked.includes(el));
        const choices = fresh.length ? fresh : ready;
        const amount = Math.random() < CONFIG.pairChance ? 2 : 1;
        lastPicked = choices.sort(() => Math.random() - 0.5).slice(0, amount);
        lastPicked.forEach(play);
      }
      scheduleNext();
    }, between(CONFIG.gapMs));
  }

  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) {
        visible.delete(target);
        continue;
      }
      visible.add(target);
      if (started.has(target)) continue;
      started.add(target);
      setTimeout(() => enter(target), CONFIG.enterDelayMs);
    }
  }, { threshold: 0.5, rootMargin: '0px 0px -12% 0px' }); // same bottom edge as reveal.js

  for (const heading of document.querySelectorAll(CONFIG.headings)) {
    const el = prepare(heading);
    if (!el) continue;
    hideLetters(el);
    observer.observe(el);
    // In the bowl list, hovering anywhere on the row counts
    (heading.closest('li') ?? heading).addEventListener('pointerenter', () => play(el));
  }
  preloadGlyphs();
  scheduleNext();
}
