/**
 * nav.js — opens and closes the navbar menu on phones
 * - The "Menu" button toggles it. Escape, a tap outside, or choosing a link closes it
 * - Without JS the button is hidden and all links simply show
 * The entrance animation (line from the middle, then text) is CSS only: "NAVBAR" in css/sections.css
 */

/* ===== COMPONENT ===== */

/**
 * Wire up the navbar.
 * @param {HTMLElement} nav - the .nn-nav header
 * @returns {void}
 */
export function initNav(nav) {
  const toggle = nav.querySelector('.nn-nav__toggle');
  nav.classList.add('is-ready'); // from here on, phones use the button

  /**
   * Open or close the menu.
   * @param {boolean} open
   * @returns {void}
   */
  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
  }

  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.querySelector('.nn-nav__links').addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('pointerdown', (event) => {
    if (!nav.contains(event.target)) setOpen(false);
  });
  nav.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || toggle.getAttribute('aria-expanded') !== 'true') return;
    setOpen(false);
    toggle.focus(); // don't leave focus on a link that just disappeared
  });
}
