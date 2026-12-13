/**
 * house-rules.js — four cards that fan out, then flip as you scroll
 * 1. The section scrolls into view: the cards are dealt from one stack into a fan (once)
 * 2. More scroll: the section stays put and the cards flip one by one. Scrolling back flips them back
 * - Classes set here, styled in css/sections.css "HOUSE RULES":
 *   is-live (effect on) · is-dealt (fan is open) · is-flipped (on a card: text side up)
 * - Without JS, or with reduced motion, the fan is open with the text side up
 * Edit the text: index.html, "HOUSE RULES" · Edit how long the section stays put: --hold in css/sections.css
 */

/* ===== CONFIG ===== */
const CONFIG = {
  dealAt: 0.5,              // EDIT: deal when the section's top edge is this far down the screen (0 = top, 1 = bottom)
  flipAt: [0.2, 0.36, 0.52, 0.68], // EDIT: when each card flips, as a share of the time the section stays put (0 to 1)
};

/* ===== COMPONENT ===== */

/**
 * Wire up the cards.
 * @param {HTMLElement} section - the .nn-rules section
 * @returns {void}
 */
export function initHouseRules(section) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const stage = section.querySelector('.nn-rules__stage');
  const cards = [...section.querySelectorAll('.nn-rule')];
  let pinTop = 0; // where the stage sticks, in px from the top of the screen

  /**
   * Match the cards to the current scroll position.
   * @returns {void}
   */
  function update() {
    const { top, height } = section.getBoundingClientRect();
    if (top < innerHeight * CONFIG.dealAt) section.classList.add('is-dealt');

    const progress = (pinTop - top) / (height - stage.offsetHeight);
    cards.forEach((card, i) => card.classList.toggle('is-flipped', progress >= CONFIG.flipAt[i]));
  }

  /**
   * Measure again after a resize. A stage taller than the screen sticks by its bottom edge,
   * so the cards are never cut off on small screens.
   * @returns {void}
   */
  function measure() {
    pinTop = Math.min(0, innerHeight - stage.offsetHeight);
    section.style.setProperty('--pin-top', `${pinTop}px`);
    update();
  }

  section.classList.add('is-live');
  new ResizeObserver(measure).observe(stage); // also runs once at the start
  addEventListener('resize', measure);
  addEventListener('scroll', update, { passive: true });
}
