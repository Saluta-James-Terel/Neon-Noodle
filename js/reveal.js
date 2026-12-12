/**
 * reveal.js — fades items in the first time they scroll into view
 * - Put data-reveal on any element to use it
 * - Without JS, or with reduced motion, everything is simply visible
 */

/* ===== COMPONENT ===== */

/**
 * Hide every [data-reveal] element, then show each one as it enters the screen.
 * @returns {void}
 */
export function initReveal() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove('is-waiting');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -12% 0px' }); // EDIT: how far above the bottom edge an item appears

  for (const el of document.querySelectorAll('[data-reveal]')) {
    el.classList.add('nn-reveal', 'is-waiting');
    observer.observe(el);
  }
}
