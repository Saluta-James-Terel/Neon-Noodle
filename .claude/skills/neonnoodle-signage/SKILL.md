---
name: neonnoodle-signage
description: SVG style rules and starters for Neon Noodle illustrations — neon tube signs, the ramen bowl with layered toppings, steam, rain, the alley map and line icons. Use when drawing or editing any SVG, icon or illustration for the Neon Noodle site.
---

# Neon Noodle signage and illustration

Style: **neon tube line art** over flat dark shapes. Think signs bent from glass tube:
round line caps, even stroke, few colors, glow done by a soft duplicate stroke.

## Rules
- Colors only from tokens: in inline SVG use `currentColor` or `fill="var(--nn-…)"` / `stroke="var(--nn-…)"`. No hex in SVG files that ship (standalone `.svg` in `assets/svg/` may use hex **only** if it's a brand hex; prefer inline SVG).
- Neon strokes: `stroke-width` 4 (at 400px viewBox), `stroke-linecap="round"`, `stroke-linejoin="round"`, `fill="none"`.
- Glow: a `<filter id="nn-glow">` with `feGaussianBlur stdDeviation="4"` merged under the source, or a duplicate wider stroke at 35% opacity. Max one glow filter per SVG.
- Solid shapes (bowl body, counter, buildings): alley / steam fills, 1px steam outline or none.
- Food details may use broth (yolk, broth surface), rice (egg white, noodles), pink (narutomaki swirl, chili), cyan (bowl rim highlight).
- Every meaningful SVG: `role="img"` + `<title>`/`<desc>`. Decorative: `aria-hidden="true" focusable="false"`.
- Animations (flicker, steam rise) in CSS, gated by `prefers-reduced-motion: no-preference`.
- Keep files small: no embedded raster, round coordinates to 1 decimal, viewBox always set.

## Glow filter starter
```svg
<defs>
  <filter id="nn-glow" x="-30%" y="-30%" width="160%" height="160%">
    <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur"/>
    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
</defs>
```

## Bowl starter (layer order matters)
```svg
<svg class="nn-bowl" viewBox="0 0 400 320" role="img" aria-labelledby="bowl-t"><title id="bowl-t">Bowl of ramen</title>
  <defs><!-- nn-glow --></defs>
  <g class="layer-steam" stroke="var(--nn-rice)" stroke-width="3" fill="none" stroke-linecap="round" opacity=".35">
    <path d="M150 90c-12-16 12-28 0-46"/><path d="M200 80c-12-16 12-28 0-46"/><path d="M250 90c-12-16 12-28 0-46"/></g>
  <ellipse class="layer-broth" cx="200" cy="150" rx="150" ry="34" fill="var(--nn-broth-fill, var(--nn-broth))"/>
  <g class="layer-noodles" stroke="var(--nn-rice)" stroke-width="3" fill="none" stroke-linecap="round"><path d="M90 150q20-14 40 0t40 0 40 0 40 0 40 0 40 0"/></g>
  <g class="layer-egg" hidden><ellipse cx="250" cy="142" rx="22" ry="14" fill="var(--nn-rice)"/><ellipse cx="250" cy="142" rx="10" ry="7" fill="var(--nn-broth)"/></g>
  <g class="layer-naruto" hidden><circle cx="160" cy="140" r="14" fill="var(--nn-rice)"/><path d="M160 140m-6 0a6 6 0 1 0 6-6" stroke="var(--nn-pink)" stroke-width="2.5" fill="none"/></g>
  <path class="layer-bowl" d="M50 150h300c-8 80-70 120-150 120S58 230 50 150z" fill="var(--nn-alley)" stroke="var(--nn-cyan)" stroke-width="4" stroke-linejoin="round" filter="url(#nn-glow)"/>
</svg>
```
Each topping = its own `<g class="layer-{id}" hidden>`, so the bowl builder can toggle it.

## Neon sign starter
Text signs: prefer HTML text (`.nn-neon` + `text-shadow`) so it stays selectable and readable. If the sign must be SVG, set the font with `style="font-family: var(--nn-font-display)"` (CSS variables don't work in the `font-family` attribute) or trace the letters as paths. Shape signs (bowl, chopsticks, "OPEN", arrow) are drawn as paths with the glow filter.

## Icon set (24px, 2px stroke, round caps, currentColor)
Needed: bowl, chopsticks, clock, map-pin, spice (chili), leaf (vegan), egg, phone, instagram-style camera, arrow-right, close, menu. Draw on a 24×24 grid with 2px padding.

## Hand off to @neon-sign-artist
For new illustrations (hero alley scene, chef, cat on the counter, alley map) ask `@neon-sign-artist`; it follows this file.
