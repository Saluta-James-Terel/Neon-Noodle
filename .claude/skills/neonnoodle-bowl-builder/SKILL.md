---
name: neonnoodle-bowl-builder
description: Spec, markup, CSS, JS and test list for the Neon Noodle "build your bowl" component — pick broth, noodles, toppings and spice, watch the bowl SVG fill in layers, and see a live order ticket with total price. Use when building, fixing or extending the bowl builder or anything that adds items to an order.
---

# Bowl builder

The signature component. Four steps, a live bowl illustration, a live order ticket.

## Behaviour
1. **Broth** (required, pick 1): Tonkotsu ₱280 · Shoyu ₱260 · Miso ₱270 · Shio ₱250 · Vegan Shiitake ₱260. Changes the broth fill color in the SVG.
2. **Noodles** (required, pick 1): Thin straight · Thick wavy · Udon (+₱20) · Rice noodle (gluten-free).
3. **Toppings** (0–6): Chashu ₱90 · Ajitama egg ₱60 · Nori ₱20 · Menma ₱30 · Corn ₱25 · Scallion ₱15 · Tofu ₱50 · Black garlic oil ₱35. Each adds its own SVG layer with a short drop animation. A 7th pick shows a polite message: "Six toppings max — the bowl's only so big."
4. **Spice** 0–3 (slider). Adds chili-oil dots and changes label: Mild · Warm · Hot · Alley fire.
- Ticket updates on every change; total in an `aria-live="polite"` region (announce total only, not every line).
- "Add to order" (primary button) stays enabled; if broth or noodles are missing, focus moves to that step and an inline error appears.
- "Surprise me" (ghost) picks a random valid bowl.
- State persists in `localStorage` key `nn-bowl` (wrap in try/catch). "Start over" clears it.
- Bowl name generator on add: e.g. "The 3AM Tonkotsu" / "Rainy Night Miso" from broth + spice + time of day.

## Data — `data/toppings.json`
```json
{
  "broths":   [{ "id": "tonkotsu", "name": "Tonkotsu", "nameJa": "豚骨", "price": 280, "fill": "broth-cream" }],
  "noodles":  [{ "id": "thin", "name": "Thin straight", "price": 0, "tags": [] }],
  "toppings": [{ "id": "egg", "name": "Ajitama egg", "nameJa": "味玉", "price": 60, "layer": "egg" }],
  "maxToppings": 6,
  "spiceLabels": ["Mild", "Warm", "Hot", "Alley fire"]
}
```
Broth fills are named in the data; map them to CSS custom properties defined in `components.css` using `color-mix` on brand tokens (e.g. tonkotsu = `color-mix(in srgb, var(--nn-rice) 80%, var(--nn-broth))`, shoyu = `color-mix(in srgb, var(--nn-broth) 55%, var(--nn-night))`). No new hex.

## Markup
```html
<section class="nn-builder" id="builder" aria-labelledby="builder-title">
  <h2 id="builder-title">Build your bowl</h2>
  <div class="nn-builder__layout">
    <form class="nn-builder__form" novalidate>
      <fieldset class="nn-step" data-step="broth"><legend><span class="nn-step__num">01</span> Broth</legend>
        <div class="nn-options" role="radiogroup"><!-- <label class="nn-option"><input type="radio" name="broth" value="tonkotsu"><span>Tonkotsu</span><span class="nn-price">₱280</span></label> --></div>
        <p class="nn-error" id="broth-error" hidden></p></fieldset>
      <fieldset class="nn-step" data-step="noodles"><legend><span class="nn-step__num">02</span> Noodles</legend>…radios…</fieldset>
      <fieldset class="nn-step" data-step="toppings"><legend><span class="nn-step__num">03</span> Toppings <span class="nn-label">up to 6</span></legend>…checkboxes…</fieldset>
      <fieldset class="nn-step" data-step="spice"><legend><span class="nn-step__num">04</span> Spice</legend>
        <input type="range" id="spice" name="spice" min="0" max="3" step="1" value="1" aria-valuetext="Warm"><output for="spice">Warm</output></fieldset>
      <div class="nn-builder__actions"><button class="nn-btn nn-btn--primary" type="submit">Add to order</button><button class="nn-btn nn-btn--ghost" type="button" data-action="surprise">Surprise me</button><button class="nn-btn nn-btn--ghost" type="reset">Start over</button></div>
    </form>
    <div class="nn-builder__preview">
      <svg class="nn-bowl" viewBox="0 0 400 320" role="img" aria-labelledby="bowl-desc"><desc id="bowl-desc">Your bowl: …</desc><!-- layers: bowl-back, broth, noodles, topping-*, chili, bowl-front, steam --></svg>
      <aside class="nn-ticket" aria-label="Order summary">…</aside>
      <p class="sr-only" aria-live="polite" id="bowl-total"></p>
    </div>
  </div>
</section>
```
Native radios/checkboxes are kept (visually styled options as cards via `:has(input:checked)`), so keyboard and screen readers work for free. Checked option: cyan border + cyan wash; focus-visible: cyan focus ring on the label.

## Layout
Mobile: form first, a sticky mini-ticket bar at the bottom (total + "Add to order"). ≥ 900px: two columns, preview `position: sticky; top: calc(nav height + space-5)`.

## JS outline — `js/bowl-builder.js`
Structure the file as: header comment → `CONFIG` (max toppings, data path, storage key, animation ms, each marked `EDIT:`) → state → helpers → render → events → init, each under a `/* ===== NAME ===== */` banner, with JSDoc on every function (see `/neonnoodle-code-comments`).
```js
const state = { broth: null, noodles: null, toppings: [], spice: 1 };
async function init() { const data = await (await fetch('data/toppings.json')).json(); renderOptions(data); restore(); bind(data); render(data); }
function render(data) { renderBowl(data); renderTicket(data); updateDesc(data); save(); }
function total(data) { /* sum broth + noodle + toppings, return integer pesos */ }
const peso = n => '₱' + Math.round(n).toLocaleString('en-PH');
```
- One `change` listener on the form (event delegation).
- Toppings: on checking a 7th, uncheck it, show the message in the step's `.nn-error`, keep focus.
- SVG layers toggled with `hidden` / class; drop animation via a class added for 300ms. Respect `matchMedia('(prefers-reduced-motion: reduce)')`.
- Update `<desc>` and `aria-valuetext` on every change.
- No `innerHTML` with data strings; build with `createElement` / `textContent`.

## Test list
- [ ] Tab through every option; arrow keys move within radio groups; space toggles toppings.
- [ ] Submit with no broth → focus jumps to broth, error is read out.
- [ ] 7th topping blocked with message; unchecking one allows another.
- [ ] Total is correct for 5 sample bowls (write them down with expected ₱ totals).
- [ ] Screen reader announces the total once per change, not every ticket line.
- [ ] Reload restores the bowl; "Start over" clears it and localStorage.
- [ ] Reduced motion: no drop/steam animation, layers still appear.
- [ ] 320px: no horizontal scroll, sticky mini-ticket doesn't cover the focused field.
- [ ] Works with localStorage blocked (private mode) — no console errors.
