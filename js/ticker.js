/**
 * ticker.js — neon strip that scrolls from right to left without end
 * - Copies the text once, so the second copy follows the first with no gap
 * - The movement itself is CSS (css/sections.css, "TICKER")
 * - A click, tap, Enter or Space on the strip pauses it and starts it again
 * - Without JS, or with reduced motion, the text stands still
 * Edit the text: index.html, "TICKER" · Edit the speed: --nn-dur-ticker in css/tokens.css
 */

/* ===== COMPONENT ===== */

/**
 * Start the strip.
 * @param {HTMLElement} ticker - the .nn-ticker element
 * @returns {void}
 */
export function initTicker(ticker) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const group = ticker.querySelector('.nn-ticker__group');
  const copy = group.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true'); // screen readers get the text once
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
}
