/**
 * page-strips.js — first half of the transition into menu.html
 * - A click on a link to menu.html slides five strips up over this page, then opens the link
 * - menu.html starts behind the same strips and slides them away. That half is CSS only,
 *   so the menu always shows, even without JS
 * - Off for prefers-reduced-motion. New-tab clicks work as usual
 * Edit look and speed: "PAGE STRIPS" in css/sections.css and --nn-dur-strip in css/tokens.css
 */

/* ===== CONFIG ===== */
const CONFIG = {
  target: 'menu.html', // EDIT: page that opens with strips. It needs the .nn-strips block from menu.html
  strips: 5,           // EDIT: number of strips. Also change menu.html and "PAGE STRIPS" in css/sections.css
  maxWaitMs: 1500,     // open the link after this, even if the animation was held up
};

/* ===== HELPERS ===== */

/**
 * Slide the strips up from the bottom until they fill the screen.
 * @returns {Promise<unknown>} settles when the screen is covered
 */
function coverScreen() {
  const cover = document.createElement('div');
  cover.className = 'nn-strips nn-strips--cover';
  cover.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < CONFIG.strips; i++) {
    const strip = document.createElement('span');
    strip.className = 'nn-strips__strip';
    cover.append(strip);
  }
  document.body.append(cover);

  const moves = cover.getAnimations({ subtree: true }).map((animation) => animation.finished);
  const timeout = new Promise((resolve) => { setTimeout(resolve, CONFIG.maxWaitMs); });
  return Promise.race([Promise.allSettled(moves), timeout]);
}

/* ===== COMPONENT ===== */

/**
 * Play the strips on every link that leads from this page to the target page.
 * @returns {void}
 */
export function initPageStrips() {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let leaving = false;

  document.addEventListener('click', async (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || reducedMotion.matches) return;
    // Let the browser handle "open in new tab" and similar clicks
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target === '_blank') return;

    const url = new URL(link.href);
    const leadsToTarget = url.origin === location.origin && url.pathname.endsWith(`/${CONFIG.target}`);
    if (!leadsToTarget || url.pathname === location.pathname) return;

    event.preventDefault();
    if (leaving) return; // second click while the strips are moving
    leaving = true;
    await coverScreen();
    location.href = url.href;
  });

  // The Back button can restore this page exactly as it was left: covered. Clear it
  addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    leaving = false;
    document.querySelector('.nn-strips--cover')?.remove();
  });
}
