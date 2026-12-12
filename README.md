# Neon Noodle kit — Claude Code setup for the Neon Noodle ramen bar site

Fictional late-night ramen bar in a rainy cyberpunk alley (night black, neon pink, neon cyan,
broth amber). Fonts: Dela Gothic One · Space Grotesk · Space Mono. Frontend only: HTML, CSS,
vanilla JS, local JSON data.

```
CLAUDE.md                                       project rules → put in your project root
.claude/
  skills/
    neonnoodle-brand/SKILL.md                   colors, fonts, glow rules, texture, motion, voice
    neonnoodle-brand/tokens.css                 copy to css/tokens.css
    neonnoodle-sections/SKILL.md                button, chips, badges, sign nav, hero with rain, menu cards,
                                                order ticket, story, chef's pick, visit, late-night club, footer
    neonnoodle-bowl-builder/SKILL.md            the "build your bowl" component (HTML, CSS, JS, test list)
    neonnoodle-signage/SKILL.md                 SVG neon signs, layered bowl, steam, icons
    neonnoodle-code-comments/SKILL.md           comment rules: file headers, section markers, JSDoc, EDIT: markers
    consistency-check/SKILL.md                  audit + fix workflow
    consistency-check/scripts/check-tokens.mjs  automatic scanner (Node 18+, no installs)
  agents/
    brand-guardian.md                           read-only brand reviewer
    neonnoodle-copywriter.md                    all copy in one night-owl voice
    neon-sign-artist.md                         draws SVG signs, bowls, Miso the cat, icons
```

## Install
1. Unzip and copy `CLAUDE.md` and the `.claude/` folder into your project folder
   (e.g. `D:\FrontendProjects\neon-noodle\`).
2. Ask Claude: "set up the project with the Neon Noodle tokens" (or copy
   `.claude/skills/neonnoodle-brand/tokens.css` to `css/tokens.css` yourself).
3. Restart Claude Code in that folder.

> `.claude` is a hidden folder. In File Explorer: View → Show → Hidden items.

## Check it loaded
- Type `/` → **neonnoodle-brand**, **neonnoodle-sections**, **neonnoodle-bowl-builder**, **neonnoodle-signage**, **neonnoodle-code-comments**, **consistency-check**

## Code comments
Every generated file gets a header comment, section markers, JSDoc on JS functions, and
`EDIT:` markers on things you'll likely change (copy, prices, hours, limits, timings).
Search your project for `EDIT:` to see every customization point.
- Type `@` → **brand-guardian**, **neonnoodle-copywriter**, **neon-sign-artist**

## Example prompts
- "Set up the project with the Neon Noodle tokens and base styles."
- "Use neonnoodle-copywriter to write the home page copy and name eight bowls for data/menu.json."
- "Use neon-sign-artist to draw the hero bowl with steam and the pink sign."
- "Build the home page: sign nav, hero with rain, menu highlights and the story section."
- "Build the bowl builder on menu.html."
- "Render menu.html from data/menu.json with spicy / veg / new filters."
- "Ask brand-guardian to review my changes."
- "/consistency-check"

Run the scanner yourself any time:
```
node .claude/skills/consistency-check/scripts/check-tokens.mjs .
```

## Changing the brand later
Edit `css/tokens.css` (values) and "Brand at a glance" in `CLAUDE.md`.
New colors → also update `BRAND_HEX` in `check-tokens.mjs`. New fonts → update the `@import`,
the `--font-*` tokens and `ALLOWED_FONTS`.
