/**
 * loader.js — intro that lights the sign letter by letter, then reveals the landing
 * - Only runs if the <head> script in index.html added "is-loading" to <html>
 * - Waits for the sign font; any click, key or scroll skips it
 * - Plays once per visit (sessionStorage "nn-intro")
 * Edit timings: CONFIG below · Edit the text: index.html
 */

/* ===== CONFIG ===== */
const CONFIG = {
  minMs: 1800,            // EDIT: shortest time the loader shows
  maxMs: 3500,            // EDIT: stop waiting for the font after this (keep under the 5s failsafe in index.html)
  holdMs: 200,            // EDIT: pause on 100% before the reveal
  waitAt: 0.9,            // counter holds here until the font is ready
  storageKey: 'nn-intro', // also read in index.html
};

const root = document.documentElement;

/* ===== LOADER ===== */

/**
 * Run the intro, if this page view should have one.
 * @param {HTMLElement} landing - the .nn-landing section
 * @param {HTMLElement[]} letters - the sign's letter spans
 * @param {() => void} onDone - called once the landing is showing (right away if there is no intro)
 * @returns {void}
 */
export function runLoader(landing, letters, onDone) {
  if (!root.classList.contains('is-loading')) return onDone();

  const count = landing.querySelector('.nn-loader__count');
  const start = performance.now();
  const listeners = new AbortController();
  let fontReady = false;
  let doneAt = 0;
  let finished = false;

  // A failed font still counts as ready: the fallback font is fine
  document.fonts.load('1em "Dela Gothic One"')
    .catch(() => {})
    .then(() => { fontReady = true; });

  /**
   * Reveal the landing and remember that the intro was seen.
   * @returns {void}
   */
  function finish() {
    if (finished) return; // a skip and the next frame can both land here
    finished = true;
    listeners.abort();
    root.classList.remove('is-loading');
    try { sessionStorage.setItem(CONFIG.storageKey, 'seen'); } catch { /* storage blocked: it replays next time */ }
    onDone();
  }

  /**
   * Update the counter and light letters to match the progress.
   * @param {number} now - current time from requestAnimationFrame
   * @returns {void}
   */
  function tick(now) {
    // Already skipped, or revealed by the failsafe in index.html
    if (!root.classList.contains('is-loading')) return finish();

    const elapsed = now - start;
    const canFinish = fontReady || elapsed > CONFIG.maxMs;
    const progress = Math.max(0, Math.min(elapsed / CONFIG.minMs, canFinish ? 1 : CONFIG.waitAt));

    count.textContent = `${String(Math.floor(progress * 100)).padStart(3, '0')}%`;
    letters.forEach((letter, i) => letter.classList.toggle('is-lit', progress >= (i + 1) / letters.length));

    if (progress === 1) doneAt ||= now;
    if (doneAt && now - doneAt >= CONFIG.holdMs) return finish();
    requestAnimationFrame(tick);
  }

  // Skip on any click, tap, key or scroll
  addEventListener('pointerdown', finish, { signal: listeners.signal });
  addEventListener('keydown', finish, { signal: listeners.signal });
  addEventListener('scroll', finish, { signal: listeners.signal });
  requestAnimationFrame(tick);
}
