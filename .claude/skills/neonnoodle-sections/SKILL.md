---
name: neonnoodle-sections
description: Ready markup and CSS patterns for every Neon Noodle page part — buttons, chips, badges, sign-style nav, hero with neon sign and rain, menu cards and menu list, order ticket, story, chef's pick, visit/hours, late-night club signup and footer. Use whenever building or editing a page, section or component on the Neon Noodle site.
---

# Neon Noodle sections

Use these patterns as the starting point. All values come from `css/tokens.css`.
Class naming: BEM with `nn-` prefix (`nn-card`, `nn-card__title`, `nn-card--featured`).
Base components go in `css/components.css`, page sections in `css/sections.css`.
The snippets below are kept short. When you generate real code, add comments per
`/neonnoodle-code-comments`: file header, section markers, a comment per component and `EDIT:` on copy and values.

## 1. Buttons
```html
<a class="nn-btn nn-btn--primary" href="menu.html">Order a bowl</a>
<a class="nn-btn nn-btn--outline" href="#visit">Find the alley</a>
<button class="nn-btn nn-btn--ghost" type="button">Add extra egg</button>
```
```css
.nn-btn { display: inline-flex; align-items: center; gap: var(--nn-space-2); min-height: 44px; padding: var(--nn-space-3) var(--nn-space-5);
  font: 500 var(--nn-text-base)/1 var(--nn-font-body); border-radius: var(--nn-radius); border: var(--nn-border-width) solid transparent;
  text-decoration: none; cursor: pointer; transition: box-shadow var(--nn-dur-fast), background var(--nn-dur-fast), transform var(--nn-dur-fast); }
.nn-btn--primary { background: var(--nn-primary); color: var(--nn-on-neon); }
.nn-btn--primary:hover { background: var(--nn-pink-hover); box-shadow: var(--nn-glow-box-pink); }
.nn-btn--outline { color: var(--nn-interactive); border-color: var(--nn-interactive); background: transparent; }
.nn-btn--outline:hover { background: var(--nn-cyan-wash); box-shadow: var(--nn-glow-box-cyan); }
.nn-btn--ghost { color: var(--nn-text); background: transparent; }
.nn-btn--ghost:hover { background: var(--nn-steam); }
.nn-btn:active { transform: translateY(1px); }
```
Rule: one `--primary` per view.

## 2. Chips (filters, toppings) and badges
```html
<button class="nn-chip" type="button" aria-pressed="false">Spicy</button>
<span class="nn-badge">Chef's pick</span>
<span class="nn-badge nn-badge--spicy" aria-label="Spice level 2 of 3">辛辛</span>
```
```css
.nn-chip { min-height: 40px; padding: var(--nn-space-2) var(--nn-space-4); border-radius: var(--nn-radius-pill); border: 1px solid var(--nn-border);
  background: var(--nn-surface); color: var(--nn-text); font: 500 var(--nn-text-sm) var(--nn-font-body); cursor: pointer; }
.nn-chip[aria-pressed="true"] { border-color: var(--nn-interactive); background: var(--nn-cyan-wash); color: var(--nn-interactive); }
.nn-badge { display: inline-block; padding: var(--nn-space-1) var(--nn-space-2); border-radius: var(--nn-radius-sm);
  background: var(--nn-highlight); color: var(--nn-on-neon); font: 700 var(--nn-text-xs)/1.2 var(--nn-font-mono); letter-spacing: var(--nn-tracking-label); text-transform: uppercase; }
```

## 3. Nav — "the sign"
Sticky bar on alley, logo as a small neon sign, cyan underline on hover, pink underline on current page.
```html
<header class="nn-nav">
  <div class="nn-container nn-nav__inner">
    <a class="nn-nav__logo" href="index.html" aria-label="Neon Noodle home">NEON NOODLE <span lang="ja" aria-hidden="true">麺</span></a>
    <button class="nn-nav__toggle" type="button" aria-expanded="false" aria-controls="nn-menu">Menu</button>
    <nav id="nn-menu" class="nn-nav__links" aria-label="Main">
      <a href="menu.html" aria-current="page">Menu</a><a href="index.html#story">Story</a><a href="visit.html">Visit</a>
    </nav>
    <a class="nn-btn nn-btn--primary nn-nav__cta" href="menu.html#builder">Build a bowl</a>
  </div>
</header>
```
Key CSS: `position: sticky; top: 0; z-index: var(--nn-z-nav); background: color-mix(in srgb, var(--nn-alley) 90%, transparent); backdrop-filter: blur(8px); border-bottom: 1px solid var(--nn-border);`
Logo: `font-family: var(--nn-font-display); color: var(--nn-pink); text-shadow: var(--nn-glow-pink);` Links: `[aria-current="page"]` gets a 2px pink bottom border. Under 768px the toggle shows; JS flips `aria-expanded` and closes on Escape.

## 4. Hero — sign in the rain
```html
<section class="nn-hero" aria-labelledby="hero-title">
  <div class="nn-hero__rain" aria-hidden="true"></div>
  <div class="nn-container nn-hero__inner">
    <p class="nn-label">Open 6PM – 3AM · Alley 9, Poblacion</p>
    <h1 id="hero-title">Slurp under <span class="nn-neon">the neon</span></h1>
    <p class="nn-hero__lead">Eighteen-hour broth, hand-pulled noodles and a seat at the counter till the city sleeps.</p>
    <div class="nn-hero__actions"><a class="nn-btn nn-btn--primary" href="menu.html">Order a bowl</a><a class="nn-btn nn-btn--outline" href="visit.html">Find the alley</a></div>
  </div>
  <div class="nn-hero__art"><!-- inline SVG bowl + sign from /neonnoodle-signage --></div>
</section>
```
- Layout: stacked on mobile; two columns ≥ 900px (text left, bowl SVG right). `min-height: min(90vh, 52rem)`.
- `.nn-neon { color: var(--nn-pink); text-shadow: var(--nn-glow-pink); }` — the single glowing phrase.
- Rain: `repeating-linear-gradient(105deg, transparent 0 14px, var(--nn-cyan-wash) 14px 15px)` animated with `background-position` over 0.8s linear infinite; off under reduced motion.
- Optional puddle reflection of the sign below the art (scaleY(-1), blur 6px, opacity .2).

## 5. Menu card (grid) and menu row (list)
```html
<article class="nn-card">
  <div class="nn-card__media"><img src="assets/img/tonkotsu.webp" alt="Midnight tonkotsu with chashu, soft egg and nori" width="640" height="480" loading="lazy"></div>
  <div class="nn-card__body">
    <p class="nn-card__num">01</p>
    <h3 class="nn-card__title">Midnight Tonkotsu</h3>
    <p class="nn-card__desc">Pork bone broth, chashu, ajitama egg, black garlic oil.</p>
    <div class="nn-card__foot"><span class="nn-price">₱420</span><span class="nn-badge">Chef's pick</span></div>
  </div>
</article>
```
```css
.nn-card { background: var(--nn-surface); border: 1px solid var(--nn-border); border-radius: var(--nn-radius-lg); overflow: hidden;
  transition: transform var(--nn-dur-fast), box-shadow var(--nn-dur-fast), border-color var(--nn-dur-fast); }
.nn-card:hover, .nn-card:focus-within { transform: translateY(-2px); border-color: var(--nn-interactive); box-shadow: var(--nn-glow-box-cyan); }
.nn-card__num, .nn-price { font-family: var(--nn-font-mono); letter-spacing: var(--nn-tracking-mono); }
.nn-card__num { color: var(--nn-text-muted); font-size: var(--nn-text-sm); }
.nn-price { color: var(--nn-highlight); font-weight: 700; }
.nn-menu-grid { display: grid; gap: var(--nn-space-5); grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); }
```
Menu row (text menu like a wall board): `display: grid; grid-template-columns: auto 1fr auto;` number · name + desc · price, with a dotted `border-bottom: 1px dashed var(--nn-border)`.
Data: render from `data/menu.json` — `{ id, num, name, nameJa, desc, price, tags: ["spicy","veg","new"], spice: 0-3, img, alt }`. Filters = chips with `aria-pressed`, results count in an `aria-live="polite"` region.

## 6. Order ticket (receipt)
Used for the bowl builder summary and the cart.
```html
<aside class="nn-ticket" aria-labelledby="ticket-title">
  <p class="nn-ticket__head" id="ticket-title">ORDER #0347 · TABLE 6</p>
  <ul class="nn-ticket__lines"><li><span>Tonkotsu broth</span><span>₱280</span></li><li><span>+ Ajitama egg</span><span>₱60</span></li></ul>
  <p class="nn-ticket__total"><span>TOTAL</span><span>₱340</span></p>
</aside>
```
Style: Space Mono, rice on alley, dashed steam dividers, zig-zag top/bottom edge via `mask` with a conic/linear gradient, total in broth.

## 7. Story — "the cook and the broth"
Two columns: photo/illustration with a cyan 1px frame offset 8px, text with a big Space Mono stat row (`18 HRS broth · 3AM last call · 12 seats`). Stats: number in Dela Gothic One rice, label in `.nn-label`.

## 8. Chef's pick / feature band
Full-width band on alley with a pink-wash background stripe, one large bowl image, name in Dela Gothic One, kanji in steam color behind as a giant decorative watermark (`aria-hidden`, `color: var(--nn-steam)`).

## 9. Visit
Hours as a mono table (`<table>` with `<th scope="row">`), address, "now open/closed" pill computed in JS from local time (cyan "OPEN NOW", smoke "CLOSED · opens 6PM"). Map = static illustrated SVG alley map, link out to a real map. No embedded third-party iframe by default.

## 10. Late-night club (newsletter)
Single email field + primary button on an alley panel with a cyan glow border. Label visible ("Email"), placeholder `you@night.owl`, inline error under field in pink text with an icon + text (not color alone), success state replaces form with "You're on the list. First bowl's egg is on us."

## 11. Footer
Night background, top border steam, logo sign small, three columns (Visit · Hours · Follow), Space Mono legal line, a tiny flickering "OPEN" sign (reduced-motion: static).

## Page skeleton
```html
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Neon Noodle — late-night ramen</title><meta name="description" content="…">
<link rel="stylesheet" href="css/tokens.css"><link rel="stylesheet" href="css/base.css"><link rel="stylesheet" href="css/components.css"><link rel="stylesheet" href="css/sections.css">
<script src="js/main.js" defer></script></head>
<body><a class="nn-skip sr-only" href="#main">Skip to content</a> …header… <main id="main">…</main> …footer…</body></html>
```
The skip link becomes visible on focus.
