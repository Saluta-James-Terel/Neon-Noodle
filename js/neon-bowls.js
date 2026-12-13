/**
 * neon-bowls.js — scatters neon ramen bowls behind a section
 * - Add data-neon-bowls to any <section class="nn-has-bowls"> to use it
 * - data-neon-bowls="2" limits that section to two bowls. Leave it empty to use them all
 * - Position, size, tilt and opacity are random on every visit
 * - Bowls look for empty space first. One that lands behind text is kept very faint
 * - If text in the section moves, it can send "nn:textmoved" and bowls now behind text turn faint
 * - Each bowl is almost dead until it is scrolled to, then flickers on like a broken light
 * - With reduced motion the bowls are simply lit, with no flicker
 * Edit the flicker itself: "NEON BOWLS" in css/sections.css
 */

/* ===== CONFIG ===== */
const CONFIG = {
  src: 'assets/img/neon-bowl.webp', // EDIT: image (a cropped copy of assets/neon_Noodle_1_nobg.png)
  ratio: 580 / 675,                 // image width / height
  // EDIT: one entry per bowl, [smallest, largest] width as a share of the section width
  // Remove an entry for fewer bowls, add one for more
  wide: [[0.2, 0.28], [0.12, 0.17], [0.07, 0.1], [0.04, 0.06]],
  narrow: [[0.45, 0.6], [0.22, 0.3], [0.12, 0.17]], // EDIT: same, for phones
  narrowBelow: 700,                 // EDIT: section width in px where the phone list takes over
  opacity: [0.3, 0.8],              // EDIT: faintest and brightest bowl in empty space
  behindText: [0.06, 0.12],         // EDIT: same, behind text. Keep below 0.15 so text stays readable
  tilt: [-55, 55],                  // EDIT: widest lean to the left and right, in degrees
  flipChance: 0.5,                  // EDIT: chance that a bowl is mirrored (0 to 1)
  stutter: [14, 28],                // EDIT: seconds between misfires. Higher = calmer
  textGap: 14,                      // EDIT: free space to keep around text, in px
  settleMs: 550,                    // wait for moving text to arrive before checking it (just over --nn-dur-slow)
  tries: 80,                        // random spots tested per bowl; the emptiest one wins
};

/* ===== HELPERS ===== */

/**
 * Random number inside a range.
 * @param {number[]} range - [min, max]
 * @returns {number}
 */
const between = ([min, max]) => min + Math.random() * (max - min);

/**
 * Area shared by two boxes.
 * @param {{x:number,y:number,w:number,h:number}} a
 * @param {{x:number,y:number,w:number,h:number}} b
 * @returns {number} px², 0 if they don't touch
 */
function overlap(a, b) {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/**
 * Boxes around every piece of text in a section.
 * @param {HTMLElement} section
 * @param {DOMRect} origin - box of the section
 * @returns {{x:number,y:number,w:number,h:number}[]}
 */
function textBoxes(section, origin) {
  const boxes = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    if (!walker.currentNode.textContent.trim()) continue;
    range.selectNodeContents(walker.currentNode);
    const box = range.getBoundingClientRect();
    const gap = CONFIG.textGap;
    boxes.push({ x: box.left - origin.left - gap, y: box.top - origin.top - gap, w: box.width + gap * 2, h: box.height + gap * 2 });
  }
  return boxes;
}

/**
 * One angle per bowl. The tilt range is cut into equal parts and each bowl gets
 * its own part, so no two bowls lean the same way.
 * @param {number} count - number of bowls
 * @returns {number[]} angles in degrees, in random order
 */
function spreadTilts(count) {
  const [min, max] = CONFIG.tilt;
  const part = (max - min) / count;
  return Array.from({ length: count }, (_, i) => between([min + part * i, min + part * (i + 1)]))
    .sort(() => Math.random() - 0.5);
}

/* ===== COMPONENT ===== */

/**
 * Fill one section with bowls.
 * @param {HTMLElement} section
 * @returns {void}
 */
function scatter(section) {
  const layer = document.createElement('div');
  layer.className = 'nn-bowls';
  layer.setAttribute('aria-hidden', 'true');
  section.prepend(layer);
  let placed = []; // spots of the current bowls, see place()

  // Power a bowl while it is on screen, so it flickers again each time you come back to it
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) entry.target.classList.toggle('is-on', entry.isIntersecting);
  }, { threshold: 0.3 });

  /**
   * Pick new random spots for all bowls.
   * @returns {void}
   */
  function place() {
    observer.disconnect();
    layer.replaceChildren();
    const origin = section.getBoundingClientRect();
    const texts = textBoxes(section, origin);
    placed = [];

    // Biggest first: they are the hardest to fit
    const limit = Number(section.dataset.neonBowls) || Infinity;
    const sizes = (origin.width < CONFIG.narrowBelow ? CONFIG.narrow : CONFIG.wide).slice(0, limit);
    const tilts = spreadTilts(sizes.length);
    sizes.forEach((size, n) => {
      const width = between(size) * origin.width;
      const height = width / CONFIG.ratio;
      const tilt = tilts[n];
      // A tilted bowl takes up more room: w and h are the box around it
      const turn = Math.abs(tilt) * (Math.PI / 180);
      const w = width * Math.cos(turn) + height * Math.sin(turn);
      const h = width * Math.sin(turn) + height * Math.cos(turn);
      let best = null;
      for (let i = 0; i < CONFIG.tries; i++) {
        // Bowls may hang up to 15% over the edges
        const spot = { w, h, width, height, tilt, x: between([-w * 0.15, origin.width - w * 0.85]), y: between([-h * 0.15, origin.height - h * 0.85]) };
        spot.onText = texts.reduce((sum, box) => sum + overlap(spot, box), 0);
        // Touching another bowl is worse than being behind text
        spot.cost = spot.onText + placed.reduce((sum, box) => sum + overlap(spot, box), 0) * 4;
        if (!best || spot.cost < best.cost) best = spot;
        if (best.cost === 0) break;
      }
      placed.push(best);
      best.bright = between(CONFIG.opacity).toFixed(2);
      best.faint = between(CONFIG.behindText).toFixed(2);
      best.bowl = makeBowl(best, origin);
      layer.append(best.bowl);
    });
    for (const bowl of layer.children) observer.observe(bowl);
  }

  /**
   * Build one bowl element with its random look and flicker timing.
   * @param {object} spot - box around the bowl (x, y, w, h), its real width and height, tilt, onText, bright and faint
   * @param {DOMRect} origin - box of the section
   * @returns {HTMLElement}
   */
  function makeBowl(spot, origin) {
    const bowl = document.createElement('div');
    bowl.className = `nn-bowls__bowl nn-bowls__bowl--${Math.random() < 0.5 ? 'a' : 'b'}`; // two flicker patterns
    bowl.style.left = `${((spot.x + (spot.w - spot.width) / 2) / origin.width) * 100}%`;
    bowl.style.top = `${((spot.y + (spot.h - spot.height) / 2) / origin.height) * 100}%`;
    bowl.style.width = `${(spot.width / origin.width) * 100}%`;
    bowl.style.rotate = `${spot.tilt.toFixed(1)}deg`;
    if (Math.random() < CONFIG.flipChance) bowl.style.scale = '-1 1';
    bowl.style.opacity = spot.onText ? spot.faint : spot.bright;
    // Different timing for each bowl, so they never flicker in step
    bowl.style.setProperty('--bowl-delay', `${between([0, 900]).toFixed(0)}ms`);
    bowl.style.setProperty('--bowl-stutter', `${between(CONFIG.stutter).toFixed(1)}s`);

    const img = document.createElement('img');
    img.src = CONFIG.src;
    img.alt = ''; // decorative
    img.width = 580;
    img.height = 675;
    bowl.append(img);
    return bowl;
  }

  /**
   * Check which bowls are behind text now. Those turn faint, the others get their brightness back.
   * @returns {void}
   */
  function dim() {
    const texts = textBoxes(section, section.getBoundingClientRect());
    for (const spot of placed) {
      const onText = texts.some((box) => overlap(spot, box) > 0);
      spot.bowl.style.opacity = onText ? spot.faint : spot.bright;
    }
  }
  let dimTimer = 0;
  section.addEventListener('nn:textmoved', () => {
    clearTimeout(dimTimer);
    dimTimer = setTimeout(dim, CONFIG.settleMs);
  });

  // Wait for the fonts, because they change where the text sits
  document.fonts.ready.then(() => {
    let lastWidth = 0;
    let timer = 0;
    // New spots only when the width changes (rotated phone, resized window)
    new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width);
      if (width === lastWidth) return;
      clearTimeout(timer);
      timer = setTimeout(place, lastWidth ? 250 : 0);
      lastWidth = width;
    }).observe(section);
  });
}

/**
 * Set up every section marked with data-neon-bowls.
 * @returns {void}
 */
export function initNeonBowls() {
  document.querySelectorAll('[data-neon-bowls]').forEach(scatter);
}
