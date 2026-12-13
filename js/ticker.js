/**
 * ticker.js — neon strip that scrolls from right to left without end
 * - Copies the text once, so the second copy follows the first with no gap
 * - The movement itself is CSS (css/sections.css, "TICKER")
 * - Every second or so, letters in one or two visible phrases scramble, like the headings
 * - A click, tap, Enter or Space on the strip pauses everything and starts it again
 * - Without JS, or with reduced motion, the text stands still
 * Edit the text: index.html, "TICKER" · Edit the speed: --nn-dur-ticker in css/tokens.css
 * Edit how often it scrambles: CONFIG below · Edit the characters: CONFIG in js/glitch.js
 */
import { between, pick, playGlitch, preloadGlyphs, splitLetters } from './glitch.js';

/* ===== CONFIG ===== */
const CONFIG = {
  gapMs: [700, 1600], // EDIT: shortest and longest pause between scrambles. Keep above 600 so one ends before the next
  pairChance: 0.5,    // EDIT: chance that two phrases scramble together (0 to 1)
};

/* ===== HELPERS ===== */

/**
 * Check if any part of an element is on screen.
 * @param {HTMLElement} el
 * @returns {boolean}
 */
function isOnScreen(el) {
  const box = el.getBoundingClientRect();
  return box.right > 0 && box.left < innerWidth && box.bottom > 0 && box.top < innerHeight;
}

/**
 * Scramble one or two visible phrases at random, again and again. Rests while the strip is paused.
 * @param {HTMLElement} ticker - the .nn-ticker element
 * @param {HTMLElement[]} phrases - phrases with split letters, from both copies
 * @returns {void}
 */
function startScramble(ticker, phrases) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let lastPicked = []; // phrases from last time, skipped so no phrase flashes twice in a row

  /**
   * Wait a random time, scramble, repeat.
   * @returns {void}
   */
  function scheduleNext() {
    setTimeout(() => {
      if (!document.hidden && !reducedMotion.matches && !ticker.classList.contains('is-paused')) {
        const choices = phrases.filter((phrase) => !lastPicked.includes(phrase) && isOnScreen(phrase));
        const picked = new Set(choices.length ? [pick(choices)] : []);
        if (choices.length && Math.random() < CONFIG.pairChance) picked.add(pick(choices));
        lastPicked = [...picked];
        lastPicked.forEach((phrase) => playGlitch(phrase, 'scramble'));
      }
      scheduleNext();
    }, between(CONFIG.gapMs));
  }
  scheduleNext();
}

/* ===== COMPONENT ===== */

/**
 * Start the strip.
 * @param {HTMLElement} ticker - the .nn-ticker element
 * @returns {void}
 */
export function initTicker(ticker) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const group = ticker.querySelector('.nn-ticker__group');
  const phrases = [...group.querySelectorAll('span:not(.nn-ticker__mark)')];

  // Screen readers get the text once, as whole phrases. Both moving copies are split into letters and hidden
  const plain = document.createElement('p');
  plain.className = 'sr-only';
  plain.textContent = phrases.map((phrase) => phrase.textContent).join(', ');
  ticker.prepend(plain);

  phrases.forEach((phrase) => splitLetters(phrase));
  group.setAttribute('aria-hidden', 'true');
  const copy = group.cloneNode(true);
  group.after(copy);

  // Invisible button over the whole strip. Text that moves by itself needs a way to stop it
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'nn-ticker__toggle';
  toggle.title = 'Pause or play';
  toggle.setAttribute('aria-label', 'Pause the moving sign');
  toggle.setAttribute('aria-pressed', 'false');
  toggle.addEventListener('click', () => {
    const paused = ticker.classList.toggle('is-paused');
    toggle.setAttribute('aria-pressed', String(paused));
  });
  ticker.append(toggle);

  ticker.classList.add('is-moving');

  preloadGlyphs();
  startScramble(ticker, [...ticker.querySelectorAll('.nn-ticker__group > span:not(.nn-ticker__mark)')]);
}
