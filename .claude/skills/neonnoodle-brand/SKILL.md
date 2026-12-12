---
name: neonnoodle-brand
description: Neon Noodle brand system — colors, fonts, type scale, glow and neon rules, motion, texture and voice for the Neon Noodle ramen bar site. Use for any styling, CSS, color, typography, animation or copy-tone decision on this project, and when setting up css/tokens.css or base styles.
---

# Neon Noodle brand

A late-night ramen bar glowing in a rainy alley. Dark and moody, but **warm**: steam, broth,
a cook who remembers your order. Cyberpunk mood, never cold or hostile.

## Setup
1. Copy `tokens.css` (next to this file) to `css/tokens.css`.
2. Load order in every page: `tokens.css` → `base.css` → `components.css` → `sections.css`.
3. `base.css` starter:
```css
*, *::before, *::after { box-sizing: border-box; }
html { background: var(--nn-bg); color: var(--nn-text); }
body { margin: 0; font: var(--nn-text-base)/var(--nn-leading-body) var(--nn-font-body); -webkit-font-smoothing: antialiased; }
h1, h2, h3 { font-family: var(--nn-font-display); font-weight: 400; line-height: var(--nn-leading-tight); margin: 0 0 var(--nn-space-4); }
h1 { font-size: var(--nn-text-hero); }
h2 { font-size: var(--nn-text-3xl); }
h3 { font-size: var(--nn-text-xl); line-height: var(--nn-leading-snug); }
p { margin: 0 0 var(--nn-space-4); max-width: 65ch; }
a { color: var(--nn-interactive); text-underline-offset: 0.2em; }
a:hover { text-shadow: var(--nn-glow-cyan); }
:focus-visible { outline: none; box-shadow: var(--nn-focus-ring); border-radius: var(--nn-radius-sm); }
img, svg { display: block; max-width: 100%; }
::selection { background: var(--nn-pink); color: var(--nn-on-neon); }
.nn-container { width: min(100% - 2 * var(--nn-gutter), var(--nn-container)); margin-inline: auto; }
.nn-label { font: 700 var(--nn-text-xs)/1 var(--nn-font-mono); letter-spacing: var(--nn-tracking-label); text-transform: uppercase; color: var(--nn-text-muted); }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition-duration: 0.01ms !important; } }
```

## Color rules
| Color | Do | Don't |
|---|---|---|
| Night / alley / steam | page, cards, borders — 90% of the screen | add other grays or pure black |
| Rice | all body text, headings by default | pure white #FFF |
| Smoke | captions, meta, placeholders | important info or links |
| Pink | logo, one primary button, one hero word, active nav underline | body text, big backgrounds, two pink CTAs side by side |
| Cyan | links, focus ring, selected chips, toggles, outline buttons | decoration with no interaction |
| Broth | prices, "new"/"spicy"/"chef's pick" badges, egg yolk | backgrounds of large areas, headings |

- Text on pink, cyan or broth fills = `--nn-on-neon` (night). **Never white on pink.**
- Pink and cyan never sit as text on each other.
- Washes (`--nn-pink-wash`, `--nn-cyan-wash`) for selected/hover backgrounds behind rice text.

## Typography
- **Dela Gothic One** — h1–h3, logo, menu item names, big numbers. Weight 400 only (the font is already heavy). Uppercase allowed for short signage (≤4 words).
- **Space Grotesk** — body, buttons, form fields, nav. 400 body, 500 buttons/emphasis.
- **Space Mono** — prices, order tickets, labels, opening hours, item numbers ("01"). Add `letter-spacing: var(--nn-tracking-mono)`.
- Japanese: Dela Gothic One covers kanji/kana. Always `lang="ja"` and an English pair. Example:
  `<span lang="ja" aria-hidden="true">麺</span><span class="sr-only">Noodles</span>` when decorative.
- Prices: `₱420` format, Space Mono, broth color, right-aligned in lists.

## Glow and neon
- Neon text: `color: var(--nn-pink); text-shadow: var(--nn-glow-pink);` (or cyan).
- Max **one** glowing headline per viewport. Body text never glows.
- Interactive hover/focus may glow (`--nn-glow-box-*`) — that's the reward for interacting.
- Glow lives on dark surfaces only (night/alley), never on steam-colored boxes.

## Texture and atmosphere (optional, subtle)
- Scanlines/grain: a `::before` overlay with a repeating-linear-gradient at ≤4% opacity. `pointer-events: none`.
- Rain: CSS-only diagonal streaks in the hero, cyan at ~10% opacity.
- Steam: blurred rice-colored SVG wisps rising from bowls.
- Puddle reflection: flipped, blurred, 20% opacity copy of the neon sign under the hero.
Texture must never reduce text contrast below the ratios in CLAUDE.md.

## Motion
| Effect | Spec |
|---|---|
| Hover | `var(--nn-dur-fast)` color/glow, `translateY(-2px)` on cards |
| Reveal | fade + 12px rise, `var(--nn-dur-slow) var(--nn-ease-out)` |
| Sign flicker | keyframes that dip opacity 1→0.6→1 **max 2 times every 4s+**; one element only |
| Rain / steam | long, slow loops (6–12s) |
| Topping drop (bowl builder) | `var(--nn-ease-snap)` 300ms |
All of it off under `prefers-reduced-motion: reduce` (static glow is fine).

## Spacing and shape
- 4px grid via `--nn-space-*`. Sections: `padding-block: var(--nn-space-9)` desktop, `--nn-space-8` mobile.
- Radius: `--nn-radius` for buttons/inputs/cards, `--nn-radius-lg` for big panels, pill for chips.
- Borders are 1px `--nn-border`. Hover may swap to cyan.

## Voice (short version — full guide in @neonnoodle-copywriter)
Night-owl friendly. Short sentences. Sensory (steam, slurp, glow). A wink, not a joke book.
"Open till 3AM. The broth's been going since breakfast." Never corporate, never edgy-mean.
