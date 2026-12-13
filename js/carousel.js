/**
 * carousel.js — ring of ramen cards that revolves around the neon bowl on menu.html
 * - Turns slowly by itself. Drag or swipe to spin it, or use the arrow buttons
 * - Waits while the mouse is over it, while it has keyboard focus, or after "Pause"
 * - Clicking a side card brings it to the front. Clicking the front card jumps to that dish in the list
 * - Reduced motion: no turning by itself, and the buttons switch cards at once
 * How the 3D works: CSS places each card on a circle ("BOWL CAROUSEL" in css/sections.css).
 * This file only changes one number, --spin, which turns the whole circle.
 * Edit the cards: data/menu.json · Edit size, radius and tilt: css/sections.css
 */

/* ===== CONFIG ===== */
const CONFIG = {
  sectionId: 'ramen',   // EDIT: which menu section fills the cards. Looks best with 5 to 8 items
  turnSeconds: 40,      // EDIT: time for one full turn. Higher = slower
  restMs: 2500,         // EDIT: pause after a button, click or swipe before it turns by itself again
  dragSpeed: 0.35,      // EDIT: degrees turned per pixel dragged
  dragStartPx: 6,       // moving less than this still counts as a click
  backMark: '麺',       // EDIT: kanji on the back of the cards ("noodles")
  pauseText: 'Pause',   // EDIT
  playText: 'Spin',     // EDIT
};

/* ===== HELPERS ===== */

/**
 * Create a span with a class and text.
 * @param {string} className
 * @param {string} text
 * @returns {HTMLSpanElement}
 */
function makeSpan(className, text) {
  const el = document.createElement('span');
  el.className = className;
  el.textContent = text;
  return el;
}

/**
 * Build one two-sided card that links to its dish in the list below.
 * @param {object} dish - see the data shape in js/menu.js
 * @param {number} angle - where the card sits on the circle, in degrees
 * @returns {HTMLLIElement}
 */
function makeCard(dish, angle) {
  const item = document.createElement('li');
  item.className = 'nn-carousel__item';
  item.style.setProperty('--angle', `${angle}deg`);

  const link = document.createElement('a');
  link.className = 'nn-carousel__card';
  link.href = `#${dish.id}`;
  link.draggable = false; // the browser's own link dragging would block spinning

  const num = makeSpan('nn-carousel__num', dish.num ?? '');
  num.setAttribute('aria-hidden', 'true');
  const ja = makeSpan('nn-carousel__ja', dish.nameJa);
  ja.lang = 'ja';
  const front = makeSpan('nn-carousel__face', '');
  front.append(num, makeSpan('nn-carousel__name', dish.name), ja, makeSpan('nn-carousel__price', `₱${dish.price}`));

  const back = makeSpan('nn-carousel__face nn-carousel__face--back', CONFIG.backMark);
  back.lang = 'ja';
  back.setAttribute('aria-hidden', 'true');

  link.append(front, back);
  item.append(link);
  return item;
}

/* ===== COMPONENT ===== */

/**
 * Fill the ring with cards and start it. Call once, after the menu data has loaded.
 * @param {HTMLElement} section - the .nn-carousel section
 * @param {object} data - parsed data/menu.json
 * @returns {void}
 */
export function initCarousel(section, data) {
  const dishes = data.sections.find(({ id }) => id === CONFIG.sectionId)?.items ?? [];
  section.hidden = dishes.length === 0;
  if (section.hidden) return;

  const stage = section.querySelector('.nn-carousel__stage');
  const ring = section.querySelector('.nn-carousel__ring');
  const pauseButton = section.querySelector('.nn-carousel__pause');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const gap = 360 / dishes.length; // degrees between two cards
  const autoSpeed = -360 / CONFIG.turnSeconds; // degrees per second. Minus = cards move to the left

  let spin = 0;         // current turn of the ring, in degrees
  let speed = 0;        // degrees per second
  let target = null;    // where the ring is heading after a button or click, or null
  let restUntil = 0;    // no turning by itself before this time
  let paused = false;   // "Pause" was pressed
  let hovered = false;
  let onScreen = false;
  let drag = null;      // { id, startX, lastX, lastTime, moved } while a pointer is down
  let justDragged = false;
  let frame = 0;
  let lastTime = 0;

  ring.replaceChildren(...dishes.map((dish, i) => makeCard(dish, i * gap)));
  const links = [...ring.querySelectorAll('.nn-carousel__card')];

  /**
   * Which card is nearest the front for a given turn.
   * @param {number} turn - in degrees
   * @returns {number} card index
   */
  function frontAt(turn) {
    const steps = Math.round(-turn / gap);
    return ((steps % dishes.length) + dishes.length) % dishes.length;
  }

  /**
   * Show the current turn and mark the front card.
   * @returns {void}
   */
  function draw() {
    ring.style.setProperty('--spin', `${spin}deg`);
    const front = frontAt(spin);
    links.forEach((link, i) => link.classList.toggle('is-front', i === front));
  }

  /**
   * Turn the ring to an angle: smoothly, or at once with reduced motion.
   * @param {number} turn - in degrees
   * @returns {void}
   */
  function turnTo(turn) {
    speed = 0;
    if (reducedMotion.matches) {
      spin = turn;
      draw();
    } else {
      target = turn;
    }
  }

  /**
   * Bring one card to the front, the short way around.
   * @param {number} index
   * @returns {void}
   */
  function showCard(index) {
    const away = -index * gap - spin;
    turnTo(spin + away - 360 * Math.round(away / 360));
  }

  /**
   * Move the ring a little on every frame.
   * @param {number} now - time from requestAnimationFrame
   * @returns {void}
   */
  function tick(now) {
    const seconds = Math.min(now - lastTime, 50) / 1000; // capped, so a slow frame never makes it jump
    lastTime = now;

    if (target !== null) {
      spin += (target - spin) * (1 - Math.exp(-6 * seconds)); // fast start, soft stop
      if (Math.abs(target - spin) < 0.05) {
        spin = target;
        target = null;
        restUntil = now + CONFIG.restMs;
      }
    } else if (!drag?.moved) {
      // Ease towards the normal speed, or towards a stop. This also gives a swipe its slow-down
      const focused = section.querySelector(':focus-visible') !== null;
      const waiting = paused || hovered || focused || reducedMotion.matches || now < restUntil;
      speed += ((waiting ? 0 : autoSpeed) - speed) * (1 - Math.exp(-2.5 * seconds));
      spin += speed * seconds;
    }
    draw();
    frame = requestAnimationFrame(tick);
  }

  /* ----- Buttons ----- */
  for (const button of section.querySelectorAll('[data-step]')) {
    button.addEventListener('click', () => {
      const from = Math.round((target ?? spin) / gap); // counts from the target, so quick clicks add up
      turnTo((from - Number(button.dataset.step)) * gap);
    });
  }
  pauseButton.addEventListener('click', () => {
    paused = !paused;
    restUntil = 0;
    pauseButton.textContent = paused ? CONFIG.playText : CONFIG.pauseText;
  });

  /* ----- Cards ----- */
  links.forEach((link, i) => {
    link.addEventListener('click', (event) => {
      // Side card: bring it forward first. Front card: follow the link
      if (justDragged || frontAt(target ?? spin) !== i) {
        event.preventDefault();
        if (!justDragged) showCard(i);
      }
    });
    // Tabbing to a card turns it to the front, so focus is never hidden behind the bowl
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) showCard(i); });
  });

  /* ----- Waiting under the mouse (touch has no hover) ----- */
  section.addEventListener('pointerenter', (event) => { hovered = event.pointerType === 'mouse'; });
  section.addEventListener('pointerleave', () => { hovered = false; });

  /* ----- Drag and swipe ----- */
  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || drag) return;
    justDragged = false;
    drag = { id: event.pointerId, startX: event.clientX, lastX: event.clientX, lastTime: event.timeStamp, moved: false };
  });
  stage.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.id) return;
    if (!drag.moved) {
      if (Math.abs(event.clientX - drag.startX) < CONFIG.dragStartPx) return;
      drag.moved = true;
      target = null;
      stage.setPointerCapture(event.pointerId); // keeps the drag going outside the stage
    }
    const turned = (event.clientX - drag.lastX) * CONFIG.dragSpeed;
    const seconds = Math.max(event.timeStamp - drag.lastTime, 1) / 1000;
    spin += turned;
    speed = reducedMotion.matches ? 0 : speed * 0.6 + (turned / seconds) * 0.4; // smoothed, used for the slow-down
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;
  });

  /**
   * Let go of the ring.
   * @param {PointerEvent} event
   * @returns {void}
   */
  function endDrag(event) {
    if (event.pointerId !== drag?.id) return;
    if (drag.moved) {
      justDragged = true; // the click that follows a drag is ignored
      setTimeout(() => { justDragged = false; });
      if (event.timeStamp - drag.lastTime > 80) speed = 0; // held still before letting go
      restUntil = performance.now() + CONFIG.restMs;
    }
    drag = null;
  }
  // On window: a press can end outside the stage before it has become a drag
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);

  /* ----- Only run while it can be seen ----- */
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting === onScreen) return;
    onScreen = entry.isIntersecting;
    cancelAnimationFrame(frame);
    if (!onScreen) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }).observe(stage);

  draw();
}
