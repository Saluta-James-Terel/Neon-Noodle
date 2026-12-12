# Neon Noodle — project rules

Fictional late-night ramen bar in a rainy cyberpunk alley. Dark, neon-lit, a little gritty,
always warm and welcoming. Frontend only: **plain HTML, CSS, vanilla JS, local JSON data**.
No frameworks, no build step, no CSS libraries.

## Brand at a glance
| Token | Hex | Use |
|---|---|---|
| `--nn-night` | #0B0A12 | page background |
| `--nn-alley` | #16141F | cards, panels, nav |
| `--nn-steam` | #252233 | borders, raised surfaces, dividers |
| `--nn-rice` | #F4F1EA | main text (17.5:1 on night) |
| `--nn-smoke` | #9A96AD | muted text (6.9:1) |
| `--nn-pink` | #FF2E88 | brand, the one primary CTA per view (5.6:1) |
| `--nn-cyan` | #22E4FF | links, focus, selected/interactive states (12.8:1) |
| `--nn-broth` | #FFB547 | prices, badges, egg yolk, small highlights (11.2:1) |

Fonts (Google Fonts): **Dela Gothic One** (display, Latin + Japanese) · **Space Grotesk** 400/500
(body, UI) · **Space Mono** 400/700 (prices, order tickets, labels).

## Hard rules
1. Every color, font, space, radius, shadow and duration comes from `css/tokens.css` (`var(--nn-*)`).
   No raw hex outside `tokens.css`.
2. Text on pink or cyan fills is **night** (`--nn-on-neon`), never white (white on pink = 3.5:1, fails).
3. One pink primary button per view. Secondary actions are cyan-outline or ghost.
4. Glow (`--nn-glow-*`) only on display headings, the logo sign, and hover/focus of interactive
   things. Never on body text, never on more than one glowing headline per viewport.
5. Broth amber stays small: prices, badges, yolk. Never a background for large areas.
6. All motion (flicker, rain, steam) is wrapped so `prefers-reduced-motion: reduce` turns it off.
   Flicker must stay under 3 flashes per second.
7. Keyboard and screen-reader parity for every interactive component. Visible cyan focus ring.
8. Mobile-first, works from 320px. Images have `alt`, decorative SVG has `aria-hidden="true"`.
9. Kanji/kana are decoration or bilingual labels: always pair with English, add `lang="ja"`.
10. **Every generated file is commented** so it's easy to understand and modify (full guide: `/neonnoodle-code-comments`):
    - A **header comment** at the top of every HTML, CSS and JS file: what the file does, what it depends on, where to edit common things.
    - **Section markers** around every page section and CSS/JS block (`<!-- ===== HERO ===== -->`, `/* ===== HERO ===== */`, plus an end marker in HTML).
    - A short comment above each component, CSS rule group and JS function saying **what it does and why**. JS functions get a JSDoc block (`/** … @param … @returns … */`).
    - Mark values people will likely change with **`EDIT:`** (text, prices, hours, timings, limits, breakpoints) so they can be found with a search for `EDIT:`.
    - Don't comment every line or restate the obvious. When you change code, update its comments too.

## File layout
```
index.html  menu.html  visit.html
css/tokens.css  css/base.css  css/components.css  css/sections.css
js/main.js  js/bowl-builder.js  js/menu.js
data/menu.json  data/toppings.json
assets/img/  assets/svg/
```

## Skills and agents
- `/neonnoodle-brand` — tokens, type, glow rules, motion, voice
- `/neonnoodle-sections` — buttons, sign nav, hero, menu cards, order ticket, story, visit, footer
- `/neonnoodle-bowl-builder` — the build-your-bowl component
- `/neonnoodle-signage` — SVG neon signs, bowl illustrations, icons
- `/neonnoodle-code-comments` — how to comment HTML, CSS and JS for easy modification
- `/consistency-check` — audit + fix; scanner at `.claude/skills/consistency-check/scripts/check-tokens.mjs`
- `@brand-guardian` — read-only brand review
- `@neonnoodle-copywriter` — all copy, one voice
- `@neon-sign-artist` — draws SVG signs and illustrations

## Definition of done
Tokens only · comments in place (header, sections, functions, `EDIT:` markers) · scanner passes · keyboard works · reduced-motion checked · 320px and 1440px checked ·
HTML validates · brand-guardian has no blocking issues.
