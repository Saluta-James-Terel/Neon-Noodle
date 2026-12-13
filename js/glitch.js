/**
 * glitch.js — shared glitch tools for the neon sign, section headings, photo captions and neon strip
 * - splitLetters(): wraps each letter in a span, needed by "scramble"
 * - playGlitch(): plays one burst on one .nn-glitch element
 * - hideLetters() + typeIn(): scrambles a text in letter by letter, as if it is being typed
 * The look of each type is in css/sections.css, "GLITCH"
 * Used by: main.js, sign-glitch.js, heading-glitch.js, gallery.js, ticker.js
 */

/* ===== CONFIG ===== */
const CONFIG = {
  push: [0.7, 1.4],          // EDIT: weakest and strongest movement
  length: [0.7, 1.3],        // EDIT: shortest and longest burst (multiplies --nn-dur-glitch)
  glyphs: 'ネオンヌドル麺#%&', // EDIT: stand-in characters for scramble
  glyphMs: 110,              // EDIT: how long each stand-in shows
  glyphSwaps: 4,             // EDIT: how many stand-ins each letter runs through
  lettersPerGlyph: 5,        // EDIT: scramble about 1 letter in every 5 (lower = more letters)
  typeMs: 55,                // EDIT: typing speed, time per letter
  typeMaxMs: 1300,           // EDIT: longest time for one text; long ones type faster to fit
  typeTrail: 3,              // EDIT: how many letters are still scrambling behind the typing point
};

/* ===== HELPERS ===== */

/**
 * Random number inside a range.
 * @param {number[]} range - [min, max]
 * @returns {number}
 */
export const between = ([min, max]) => min + Math.random() * (max - min);

/**
 * Pick a random item from a list.
 * @template T
 * @param {T[]} list
 * @returns {T}
 */
export const pick = (list) => list[Math.floor(Math.random() * list.length)];

/**
 * Wrap every letter of an element in its own span.
 * @param {HTMLElement} el - element holding plain text
 * @param {string} [extraClass] - extra class for each letter
 * @returns {HTMLElement[]} the letter spans, in reading order
 */
export function splitLetters(el, extraClass = '') {
  const letters = [...el.textContent].map((letter) => {
    const span = document.createElement('span');
    span.className = `nn-glitch__char ${extraClass}`.trim();
    span.textContent = letter;
    return span;
  });
  el.replaceChildren(...letters);
  return letters;
}

/**
 * Load the Japanese part of the display font early, so scramble never shows a fallback font.
 * @returns {void}
 */
export function preloadGlyphs() {
  document.fonts.load('1em "Dela Gothic One"', CONFIG.glyphs).catch(() => {});
}

/* ===== GLITCHES ===== */

/**
 * Swap a few letters for stand-in characters, then restore them.
 * @param {HTMLElement} el - a .nn-glitch element with split letters
 * @returns {void}
 */
function scramble(el) {
  const letters = [...el.querySelectorAll('.nn-glitch__char')].filter((letter) => letter.textContent.trim());
  if (!letters.length) return;
  const amount = Math.max(2, Math.round(letters.length / CONFIG.lettersPerGlyph));
  const targets = new Set(Array.from({ length: amount }, () => pick(letters)));
  let swapsLeft = CONFIG.glyphSwaps;

  /**
   * Show the next stand-in, or clean up when all swaps are done.
   * @returns {void}
   */
  function swap() {
    for (const letter of targets) {
      if (swapsLeft) letter.dataset.glyph = pick([...CONFIG.glyphs]);
      else delete letter.dataset.glyph;
    }
    if (swapsLeft--) setTimeout(swap, CONFIG.glyphMs);
  }
  swap();
}

/**
 * Copy the text's current line breaks into data-text, which the glitch copies are drawn from.
 * @param {HTMLElement} el - a .nn-glitch element with split letters
 * @returns {void}
 */
function matchLines(el) {
  let text = '';
  let lineTop = null;
  for (const letter of el.querySelectorAll('.nn-glitch__char')) {
    if (letter.textContent.trim()) {
      const top = letter.offsetTop;
      if (lineTop !== null && top > lineTop) text = `${text.trimEnd()}\n`;
      lineTop = top;
    }
    text += letter.textContent;
  }
  if (text) el.dataset.text = text;
}

/**
 * Play one burst with random strength and length.
 * @param {HTMLElement} el - a .nn-glitch element
 * @param {string} type - slice, tear, split, roll, jolt or scramble
 * @param {object} [options]
 * @param {number} [options.direction] - 1 or -1, which way it moves first
 * @param {number} [options.delay] - wait before it starts, in ms
 * @param {number} [options.strength] - multiplies the movement, e.g. 2 = twice as far
 * @returns {void}
 */
export function playGlitch(el, type, { direction = pick([-1, 1]), delay = 0, strength = 1 } = {}) {
  if (type === 'scramble') {
    scramble(el);
    return;
  }
  matchLines(el);
  el.style.setProperty('--glitch-push', (between(CONFIG.push) * direction * strength).toFixed(2));
  el.style.setProperty('--glitch-length', between(CONFIG.length).toFixed(2));
  el.style.setProperty('--glitch-delay', `${delay}ms`);
  el.dataset.glitch = type;
}

/* ===== TYPING ===== */

/**
 * Hide all letters, ready for typeIn(). They keep their space, so nothing moves later.
 * @param {HTMLElement} el - a .nn-glitch element with split letters
 * @returns {void}
 */
export function hideLetters(el) {
  for (const letter of el.querySelectorAll('.nn-glitch__char')) letter.classList.add('is-untyped');
}

/**
 * Type the letters in from left to right. Each one runs through stand-in characters before it locks.
 * @param {HTMLElement} el - a .nn-glitch element prepared with hideLetters()
 * @returns {Promise<void>} resolves when the full text is showing
 */
export function typeIn(el) {
  const letters = [...el.querySelectorAll('.nn-glitch__char')];
  const stepMs = Math.min(CONFIG.typeMs, CONFIG.typeMaxMs / letters.length);

  return new Promise((resolve) => {
    let head = 0; // letters before this point have been typed

    /**
     * Move the typing point one letter forward.
     * @returns {void}
     */
    function step() {
      head++;
      letters.slice(0, head).forEach((letter, i) => {
        letter.classList.remove('is-untyped');
        const scrambling = i >= head - CONFIG.typeTrail && letter.textContent.trim();
        if (scrambling) letter.dataset.glyph = pick([...CONFIG.glyphs]);
        else delete letter.dataset.glyph;
      });
      // Run past the end so the last letters can lock too
      if (head < letters.length + CONFIG.typeTrail) setTimeout(step, stepMs);
      else resolve();
    }
    step();
  });
}

// Burst over: put the element back to normal (one listener for the whole page)
document.addEventListener('animationend', (event) => {
  if (!event.animationName.startsWith('nn-glitch')) return;
  delete event.target.closest('.nn-glitch')?.dataset.glitch;
});
