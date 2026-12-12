---
name: neonnoodle-code-comments
description: Commenting rules for all Neon Noodle code — file headers, section markers, component and function comments, JSDoc, and EDIT markers for values people change often. Use every time you write or change HTML, CSS, JS, JSON-driven code or SVG on the Neon Noodle site, so the code is easy to read and modify.
---

# Code comments — easy to read, easy to modify

Goal: someone opening any file can tell **what each part does** and **where to change things**
without reading every line. Comment the *what* and *why*; the code already shows the *how*.

## The 5 rules
1. **File header** at the top of every HTML, CSS and JS file.
2. **Section markers** for every page section and every block of CSS/JS.
3. **One short comment per component, rule group or function** — what it does, and why if it isn't obvious.
4. **`EDIT:` markers** on values people are likely to change: copy, prices, hours, limits, timings, breakpoints, data paths. A search for `EDIT:` should list every customization point.
5. **Keep them true.** When code changes, update or delete its comment. A wrong comment is worse than none.

## Don't
- Comment every line, or restate the code (`/* set color to pink */ color: var(--nn-pink);`).
- Leave commented-out dead code. Delete it.
- Write essays — 1–2 lines per comment, a short list in headers.
- Put comments inside JSON files (JSON doesn't allow them) — document the data shape in the JS that reads it.

## HTML
```html
<!--
  index.html — Neon Noodle home page
  Sections: nav, hero, menu highlights, story, chef's pick, visit, late-night club, footer
  Depends on: css/tokens.css, base.css, components.css, sections.css · js/main.js
  Edit copy: search "EDIT:" · Edit colors/fonts: css/tokens.css
-->

<!-- ===== HERO: neon sign in the rain ===== -->
<section class="nn-hero" aria-labelledby="hero-title">
  <!-- Decorative rain overlay (animated in sections.css, off for reduced motion) -->
  <div class="nn-hero__rain" aria-hidden="true"></div>
  <div class="nn-container nn-hero__inner">
    <!-- EDIT: opening hours and address -->
    <p class="nn-label">Open 6PM – 3AM · Alley 9, Poblacion</p>
    <!-- Only one glowing phrase per screen (brand rule) -->
    <h1 id="hero-title">Slurp under <span class="nn-neon">the neon</span></h1>
    …
  </div>
</section>
<!-- ===== /HERO ===== -->
```

## CSS
```css
/* ==========================================================================
   sections.css — page sections for Neon Noodle
   Order: nav · hero · menu · story · chef's pick · visit · club · footer
   All values come from tokens.css. Change brand values there, not here.
   ========================================================================== */

/* ===== HERO ===== */

/* Two columns from tablet up; stacked on phones (mobile-first) */
.nn-hero__inner { display: grid; gap: var(--nn-space-6); }
@media (min-width: 900px) { /* EDIT: breakpoint where hero becomes two columns */
  .nn-hero__inner { grid-template-columns: 1.1fr 0.9fr; }
}

/* Rain streaks — subtle cyan lines that slide diagonally */
.nn-hero__rain {
  background: repeating-linear-gradient(105deg, transparent 0 14px, var(--nn-cyan-wash) 14px 15px);
  animation: nn-rain 0.8s linear infinite; /* EDIT: rain speed */
}

/* Accessibility: stop the rain for people who prefer less motion */
@media (prefers-reduced-motion: reduce) { .nn-hero__rain { animation: none; } }
```
- One banner per section: `/* ===== NAME ===== */`.
- Comment each rule group, not each property. Comment a property only when it's a magic number, a workaround or an `EDIT:` value.
- Tokens file: group comments (`/* Color — neon */`) and say what each token is used for.

## JavaScript
```js
/**
 * bowl-builder.js — "Build your bowl" component for menu.html
 * - Loads options from data/toppings.json
 * - Updates the bowl SVG layers and the order ticket on every change
 * - Saves the current bowl in localStorage ("nn-bowl")
 * Edit prices/options: data/toppings.json · Edit limits/labels: CONFIG below
 */

/* ===== CONFIG ===== */
// EDIT: main settings for the builder
const CONFIG = {
  dataUrl: 'data/toppings.json', // EDIT: path to the options data
  maxToppings: 6,                // EDIT: how many toppings fit in one bowl
  storageKey: 'nn-bowl',         // localStorage key for saving the bowl
  dropMs: 300,                   // EDIT: topping drop animation length
};

/* ===== STATE ===== */
// The current bowl. Every UI update reads from here.
const state = { broth: null, noodles: null, toppings: [], spice: 1 };

/* ===== HELPERS ===== */

/**
 * Format a number as Philippine pesos, e.g. 420 → "₱420".
 * @param {number} amount - price in pesos
 * @returns {string} formatted price
 */
function peso(amount) {
  return '₱' + Math.round(amount).toLocaleString('en-PH');
}

/* ===== RENDER ===== */

/**
 * Add up broth + noodles + toppings for the current bowl.
 * @param {object} data - parsed toppings.json
 * @returns {number} total in pesos
 */
function total(data) { … }
```
- Header block, then `CONFIG` (all tweakable values in one place, each with `EDIT:`), then state, helpers, render, events, init — each under a banner.
- Every function gets JSDoc: one-line summary, `@param`, `@returns`. Event handlers can use a one-line `//` comment instead.
- Explain non-obvious logic inline in one line (`// Uncheck the 7th topping so the bowl never overflows`).
- Describe the expected JSON shape in the file that fetches it, since JSON can't hold comments.

## SVG
```svg
<!-- Bowl illustration — each topping is a <g class="layer-…"> toggled by bowl-builder.js -->
<!-- EDIT: steam opacity is set on .layer-steam -->
```

## Quick self-check before finishing
- [ ] Every file starts with a header comment.
- [ ] Every section has a start marker (and an end marker in HTML).
- [ ] Every JS function has JSDoc.
- [ ] Copy, prices, hours, limits, timings and breakpoints are marked `EDIT:`.
- [ ] No outdated comments, no commented-out code.
- [ ] Scanner shows no `NO_HEADER`, `NO_JSDOC` or `NO_SECTION_MARK` warnings.
