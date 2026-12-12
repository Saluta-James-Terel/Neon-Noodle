/**
 * sign-glitch.js — plays a random glitch on the neon sign every few seconds
 * - Picks one of six types, never the same one twice in a row
 * - Off for prefers-reduced-motion, and paused while the tab is hidden
 * Edit how often: CONFIG below · Edit strength and length: CONFIG in js/glitch.js
 * Edit how each type looks: "GLITCH" in css/sections.css
 */
import { between, pick, playGlitch, preloadGlyphs } from './glitch.js';

/* ===== CONFIG ===== */
const CONFIG = {
  // EDIT: remove a name to turn that glitch off, or repeat a name to see it more often
  types: ['slice', 'tear', 'split', 'roll', 'jolt', 'scramble'],
  opening: 'tear',     // EDIT: the glitch played right after the loader
  gapMs: [2200, 5200], // EDIT: shortest and longest pause between glitches (keep above 1000)
  bothLines: 0.5,      // EDIT: chance that both lines glitch together (0 to 1)
};

/* ===== COMPONENT ===== */

/**
 * Start the random glitches. Call once the loader is done.
 * @param {HTMLElement} sign - the .nn-sign heading
 * @returns {void}
 */
export function initSignGlitch(sign) {
  const lines = [...sign.querySelectorAll('.nn-sign__line')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let lastType = '';

  /**
   * Play one burst.
   * @param {string} type - a name from CONFIG.types
   * @param {HTMLElement[]} targets - the lines to hit
   * @returns {void}
   */
  function play(type, targets) {
    const direction = pick([-1, 1]);
    // The second line follows a beat later
    targets.forEach((line, i) => playGlitch(line, type, { direction, delay: i * 90 }));
    lastType = type;
  }

  /**
   * Wait a random time, play a random glitch, repeat.
   * @returns {void}
   */
  function scheduleNext() {
    setTimeout(() => {
      if (!reducedMotion.matches && !document.hidden) {
        const others = CONFIG.types.filter((type) => type !== lastType);
        // With only one type left in CONFIG, repeating it is fine
        play(pick(others.length ? others : CONFIG.types), Math.random() < CONFIG.bothLines ? lines : [pick(lines)]);
      }
      scheduleNext();
    }, between(CONFIG.gapMs));
  }

  if (!reducedMotion.matches) {
    preloadGlyphs();
    play(CONFIG.opening, lines);
  }
  scheduleNext();
}
