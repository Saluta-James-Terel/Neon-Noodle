---
name: consistency-check
description: Audit and fix brand consistency on the Neon Noodle site — raw hex, off-brand colors and fonts, white text on neon fills, missing reduced-motion guards, too many glows, missing alt text and focus styles. Use when asked to check, audit, review consistency, clean up styles, or before finishing a page.
---

# Consistency check

## 1. Run the scanner
```
node .claude/skills/consistency-check/scripts/check-tokens.mjs .
```
Node 18+, no installs. Exit code 1 = errors found.

It reports:
| Code | Level | Meaning |
|---|---|---|
| RAW_HEX | warn | brand hex used outside `css/tokens.css` → replace with `var(--nn-*)` |
| OFF_BRAND_HEX | error | hex that isn't in the palette at all |
| OFF_BRAND_RGB | error | `rgb()/hsl()` literal outside tokens (use tokens or `color-mix`) |
| FONT | error | `font-family` not in the allowed list |
| WHITE_ON_NEON | error | white / rice text declared in a rule that has a pink, cyan or broth background |
| GLOW_BODY | warn | `--nn-glow-*` used on `p`, `li`, `body` or other body-text selectors |
| MOTION | error | file has `@keyframes`/`animation` but no `prefers-reduced-motion` guard |
| IMPORTANT | warn | `!important` outside the reduced-motion reset |
| OUTLINE_NONE | warn | `outline: none` with no `box-shadow`/`outline` replacement in the same rule |
| IMG_ALT | error | `<img>` without `alt` |
| JA_LANG | warn | Japanese characters in HTML with no `lang="ja"` on the same element |
| PRIMARY_COUNT | warn | more than one `nn-btn--primary` in a single `<section>` |
| NO_HEADER | warn | HTML/CSS/JS file doesn't start with a header comment |
| NO_JSDOC | warn | JS function with no comment directly above it |
| NO_SECTION_MARK | warn | `<section>`, `<header>` or `<footer>` with no marker comment above it |
| NO_EDIT_MARKS | warn | larger HTML/JS file with no `EDIT:` markers |

Comment rules are in `/neonnoodle-code-comments`. When fixing these, write real comments that
say what the code does — never placeholder comments just to silence the scanner.

## 2. Manual checks the scanner can't do
- [ ] Only one glowing headline visible per viewport (scroll through at 1440 and 375).
- [ ] Broth amber only on small things (prices, badges, yolk).
- [ ] Every interactive element shows a cyan focus ring with keyboard.
- [ ] Flicker ≤ 3 flashes/second and only one flickering element on screen.
- [ ] Copy matches the voice (ask `@neonnoodle-copywriter` if unsure).
- [ ] Nothing below 4.5:1 contrast — smoke on steam (#9A96AD on #252233 ≈ 5.4:1) is the lowest allowed pair.

## 3. Fix workflow
1. Run the scanner, group findings by file.
2. Fix errors first, then warnings. Replace values with the nearest token — never add a new color to make a warning go away.
3. If a new token is genuinely needed, add it to `css/tokens.css`, update "Brand at a glance" in `CLAUDE.md`, and add the hex to `BRAND_HEX` in the scanner.
4. Re-run until clean. Summarize: files touched, what changed, anything left for a human decision.
