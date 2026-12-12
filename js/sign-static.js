/**
 * sign-static.js — electric static that connects the cursor to the neon sign
 * - Mouse: arcs run from the cursor to the nearest letters, and between letters
 * - Touch: a tap sends a short burst
 * - Keyboard: focusing a landing button sends one surge along the sign
 * - Off for prefers-reduced-motion (CSS colors hovered letters instead)
 * Edit the look: CONFIG below · Edit the colors: css/tokens.css
 */

/* ===== CONFIG ===== */
const CONFIG = {
  cursorArcs: 3,    // EDIT: arcs from the cursor, one per nearby letter
  letterArcs: 2,    // EDIT: arcs jumping between neighbouring letters
  jaggedness: 0.2,  // EDIT: 0 = straight line, 0.4 = very wild
  crackleMs: 55,    // EDIT: how often an arc changes shape
  holdMs: 260,      // EDIT: how long an arc stays on one spot
  tapMs: 700,       // EDIT: length of the burst after a tap
  surgeMs: 80,      // EDIT: time per letter in the keyboard surge
  coreWidth: 2.5,   // EDIT: thickness of the bright line, in px
  glowWidth: 7,     // EDIT: thickness of the soft halo, in px
  casingWidth: 12,  // EDIT: thickness of the dark edge that separates arcs from lit letters, in px
  samples: 14,      // points checked along each letter's height to find its strokes
};

/* ===== HELPERS ===== */

/**
 * Pick a random item from a list.
 * @template T
 * @param {T[]} list
 * @returns {T}
 */
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/**
 * Distance between two points.
 * @param {{x:number,y:number}} a
 * @param {{x:number,y:number}} b
 * @returns {number} distance in px
 */
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Build a jagged line by splitting it in half again and again,
 * pushing each middle point sideways by a smaller random amount.
 * @param {{x:number,y:number}} from
 * @param {{x:number,y:number}} to
 * @returns {{x:number,y:number}[]} points along the bolt
 */
function boltPath(from, to) {
  let points = [from, to];
  let offset = distance(from, to) * CONFIG.jaggedness;
  // Stop when pieces are about 10px long
  for (let size = distance(from, to); size > 10; size /= 2) {
    const next = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const length = distance(a, b) || 1;
      const push = (Math.random() - 0.5) * 2 * offset;
      next.push({
        x: (a.x + b.x) / 2 - ((b.y - a.y) / length) * push,
        y: (a.y + b.y) / 2 + ((b.x - a.x) / length) * push,
      }, b);
    }
    points = next;
    offset /= 2;
  }
  return points;
}

/**
 * Find points that sit on the painted strokes of a letter, so arcs never
 * land in the hole of an "O".
 * @param {HTMLElement} el - letter span
 * @param {DOMRect} origin - box of the canvas
 * @returns {{x:number,y:number}[]} points in canvas coordinates
 */
function sampleLetter(el, origin) {
  const box = el.getBoundingClientRect();
  if (!box.width || !box.height) return [];
  const style = getComputedStyle(el);
  const pad = document.createElement('canvas');
  pad.width = Math.ceil(box.width);
  pad.height = Math.ceil(box.height);
  const ctx = pad.getContext('2d', { willReadFrequently: true });
  ctx.font = `${style.fontSize} ${style.fontFamily}`;
  // An inline box starts at the top of the font, so the baseline is one ascent down
  const baseline = ctx.measureText('N').fontBoundingBoxAscent;
  ctx.fillText(el.textContent.toUpperCase(), 0, baseline);

  const { data } = ctx.getImageData(0, 0, pad.width, pad.height);
  const step = Math.max(3, Math.floor(parseFloat(style.fontSize) / CONFIG.samples));
  const points = [];
  for (let y = 0; y < pad.height; y += step) {
    for (let x = 0; x < pad.width; x += step) {
      // Every 4th value is the pixel's opacity
      if (data[(y * pad.width + x) * 4 + 3] > 128) {
        points.push({ x: box.left - origin.left + x, y: box.top - origin.top + y });
      }
    }
  }
  return points;
}

/* ===== COMPONENT ===== */

/**
 * Wire up the static effect for the landing section.
 * @param {HTMLElement} landing - the .nn-landing section
 * @param {HTMLElement[]} letterEls - the sign's letter spans
 * @returns {void}
 */
export function initSignStatic(landing, letterEls) {
  const sign = landing.querySelector('.nn-sign');
  const canvas = landing.querySelector('.nn-landing__static');
  const ctx = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const tokens = getComputedStyle(document.documentElement);
  const glowColor = tokens.getPropertyValue('--nn-cyan').trim();
  const casingColor = tokens.getPropertyValue('--nn-night').trim();
  const coreColor = tokens.getPropertyValue('--nn-rice').trim();

  let letters = [];       // { el, center, points, nearest } for each letter
  let pointer = null;     // cursor position, or null when it is off the sign
  let tapUntil = 0;       // a tap keeps the static alive until this time
  let surgeStart = null;  // start time of the keyboard surge
  let surgeStep = -1;     // last letter the surge has left
  let arcs = [];          // arcs on screen
  let frame = 0;          // running requestAnimationFrame id, 0 = stopped

  /* ----- Measuring ----- */

  /**
   * Resize the canvas and re-read where every letter is.
   * @returns {void}
   */
  function measure() {
    const origin = canvas.getBoundingClientRect(); // the canvas moves with the name
    const ratio = Math.min(devicePixelRatio || 1, 2); // above 2x costs a lot and looks the same
    canvas.width = Math.round(origin.width * ratio);
    canvas.height = Math.round(origin.height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    letters = letterEls.map((el) => {
      const box = el.getBoundingClientRect();
      const center = { x: box.left - origin.left + box.width / 2, y: box.top - origin.top + box.height / 2 };
      return { el, center, points: sampleLetter(el, origin) };
    }).filter((letter) => letter.points.length);

    // Each letter's two closest neighbours, including the line above or below
    for (const letter of letters) {
      letter.nearest = letters
        .filter((other) => other !== letter)
        .sort((a, b) => distance(a.center, letter.center) - distance(b.center, letter.center))
        .slice(0, 2);
    }
    arcs = [];
  }

  /* ----- Arcs ----- */

  /**
   * Create an arc. Without a start letter, the arc follows the cursor.
   * @param {object|null} fromLetter
   * @param {object} toLetter
   * @param {number} now
   * @returns {object} arc
   */
  function makeArc(fromLetter, toLetter, now) {
    return {
      fromLetter,
      toLetter,
      from: fromLetter && pick(fromLetter.points),
      to: pick(toLetter.points),
      // Random extra time stops all arcs from jumping on the same frame
      endsAt: now + CONFIG.holdMs * (0.6 + Math.random() * 0.8),
      path: [],
      nextCrackle: 0,
    };
  }

  /**
   * The letters closest to the cursor, measured to their painted strokes.
   * @returns {object[]}
   */
  function lettersNearPointer() {
    return letters
      .map((letter) => ({ letter, gap: Math.min(...letter.points.map((p) => distance(p, pointer))) }))
      .sort((a, b) => a.gap - b.gap)
      .slice(0, CONFIG.cursorArcs)
      .map((item) => item.letter);
  }

  /**
   * Drop expired arcs and add new ones for the current input.
   * @param {number} now
   * @returns {void}
   */
  function updateArcs(now) {
    const near = pointer ? lettersNearPointer() : [];
    // Arcs end when their time is up, or when the cursor moves away from their letter
    arcs = arcs.filter((arc) => now < arc.endsAt && (arc.fromLetter || near.includes(arc.toLetter)));

    for (const letter of near) {
      if (!arcs.some((arc) => !arc.fromLetter && arc.toLetter === letter)) arcs.push(makeArc(null, letter, now));
    }
    if (near.length) {
      const jumping = arcs.filter((arc) => arc.fromLetter).length;
      for (let i = jumping; i < CONFIG.letterArcs; i++) {
        const from = pick(near);
        if (from.nearest.length) arcs.push(makeArc(from, pick(from.nearest), now));
      }
    }

    // Keyboard surge: one arc hops from letter to letter along the sign
    if (surgeStart !== null) {
      const step = Math.max(0, Math.floor((now - surgeStart) / CONFIG.surgeMs));
      if (step >= letters.length - 1) {
        surgeStart = null;
      } else if (step > surgeStep) {
        surgeStep = step;
        arcs.push(makeArc(letters[step], letters[step + 1], now));
      }
    }
  }

  /**
   * Draw every arc in three layers: dark casing, cyan halo, thin bright core.
   * The casing is invisible on the night background but keeps arcs readable on lit letters.
   * Brightness stays constant; only the shape changes, so it never strobes.
   * @param {number} now
   * @returns {void}
   */
  function draw(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    for (const arc of arcs) {
      if (now >= arc.nextCrackle) {
        arc.path = boltPath(arc.from || pointer, arc.to);
        arc.nextCrackle = now + CONFIG.crackleMs;
      }
      ctx.beginPath();
      arc.path.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      const layers = [
        [casingColor, CONFIG.casingWidth, 0.6],
        [glowColor, CONFIG.glowWidth, 0.5],
        [coreColor, CONFIG.coreWidth, 1],
      ];
      for (const [color, width, alpha] of layers) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.globalAlpha = alpha;
        ctx.stroke();
      }
    }
  }

  /* ----- Loop ----- */

  /**
   * One animation frame. Stops itself when there is nothing left to draw.
   * @param {number} now
   * @returns {void}
   */
  function loop(now) {
    if (tapUntil && now > tapUntil) {
      tapUntil = 0;
      pointer = null;
    }
    updateArcs(now);
    draw(now);

    const charged = new Set(arcs.flatMap((arc) => [arc.fromLetter, arc.toLetter]));
    for (const letter of letters) letter.el.classList.toggle('is-charged', charged.has(letter));

    const active = pointer || arcs.length || surgeStart !== null;
    frame = active ? requestAnimationFrame(loop) : 0;
  }

  /**
   * Start the loop, unless motion is reduced or the loader is still on.
   * @returns {boolean} true if the effect is allowed to run
   */
  function start() {
    if (reducedMotion.matches || document.documentElement.classList.contains('is-loading')) return false;
    if (!frame) frame = requestAnimationFrame(loop);
    return true;
  }

  /**
   * Convert a pointer event to canvas coordinates.
   * @param {PointerEvent} event
   * @returns {{x:number,y:number}}
   */
  function toCanvas(event) {
    const origin = canvas.getBoundingClientRect(); // the canvas moves with the name
    return { x: event.clientX - origin.left, y: event.clientY - origin.top };
  }

  /* ----- Events ----- */

  // Mouse and pen: static follows the cursor while it is over the sign
  sign.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'touch' && start()) pointer = toCanvas(event);
  });
  sign.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'touch') pointer = null;
  });

  // Touch: a tap sends a short burst
  sign.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || !start()) return;
    pointer = toCanvas(event);
    tapUntil = performance.now() + CONFIG.tapMs;
  });

  // Keyboard: the sign answers when a button gets focus
  landing.querySelector('.nn-landing__actions').addEventListener('focusin', (event) => {
    if (!event.target.matches(':focus-visible') || !start()) return;
    surgeStart = performance.now();
    surgeStep = -1;
  });

  // Letters move when the layout or the font changes
  new ResizeObserver(measure).observe(landing);
  document.fonts.addEventListener('loadingdone', measure);
}
