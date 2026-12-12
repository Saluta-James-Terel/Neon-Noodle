/**
 * hanging-sign.js — the "Now open" sign that drops in on scroll
 * 1. First bit of scroll: the hero dims, the name moves up, and the sign falls on chains,
 *    swings, lights up and hangs below the name
 *    While it hangs it can be held and swung: drag it, brush past it with the mouse,
 *    or focus it and use the left / right arrow keys
 * 2. More scroll: both stay still while the next section slides up and covers them (CSS only)
 * - The first screen is pinned (position: sticky) only when it fits the window and motion is allowed.
 *   Otherwise the sign is a normal, lit block below the hero
 * Classes set on .nn-intro (styled in css/sections.css): is-pinned · is-dropped · is-lit
 * The navbar watches is-dropped too, so it comes in with the sign (CSS only)
 * Sizes set on .nn-intro: --hero-lift · --hang-top
 */

/* ===== CONFIG ===== */
const CONFIG = {
  dropAt: 0.08,     // EDIT: scroll needed to drop the sign (share of the screen height)
  pull: 90,         // EDIT: fall speed. Higher = faster
  bounce: 9,        // EDIT: fall damping. Lower = more bounce (try 5 to 18)
  swingPull: 32,    // EDIT: swing speed. Higher = quicker sway
  swingDrag: 1.9,   // EDIT: swing damping. Lower = sways for longer
  swingKick: 0.035, // EDIT: how hard the fall and the scroll push the swing
  maxAngle: 35,     // EDIT: widest swing when you pull it, in degrees
  holdFollow: 18,   // EDIT: how tightly the sign follows the hand. Lower = heavier
  stretch: [-70, 60], // EDIT: how far it can be lifted and pulled down, in px
  brush: 0.22,      // EDIT: push from a mouse passing over it (0 = off)
  keyPush: 45,      // EDIT: push from an arrow key
  hideExtra: 90,    // extra lift so the hidden sign's shadow and tilt stay off screen, in px
  gap: 36,          // EDIT: space between the name and the sign, in px
};

/* ===== COMPONENT ===== */

/**
 * Wire up the hanging sign.
 * @param {HTMLElement} intro - the .nn-intro wrapper (hero + sign)
 * @returns {void}
 */
export function initHangingSign(intro) {
  const stage = intro.querySelector('.nn-intro__stage');
  const landing = intro.querySelector('.nn-landing');
  const heroCopy = landing.querySelector('.nn-container');
  const name = landing.querySelector('.nn-sign');
  const board = intro.querySelector('.nn-hang__board');
  const grab = intro.querySelector('.nn-hang__grab');
  const nav = document.querySelector('.nn-nav');
  const swingEl = intro.querySelector('.nn-hang__swing');
  const dropEl = intro.querySelector('.nn-hang__drop');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let rigHeight = 0;             // how far up the sign must go to be fully hidden
  let y = 0;                     // sign offset: 0 = hanging, -rigHeight = hidden above the screen
  let ySpeed = 0;
  let angle = 0;                 // swing, in degrees
  let angleSpeed = 0;
  let held = null;               // while held: { x, y, angleOffset, reach }, else null
  let lastTime = 0;
  let lastScroll = scrollY;
  let frame = 0;                 // running requestAnimationFrame id, 0 = stopped

  /**
   * Cursor position seen from the point the sign hangs from (top center of the screen).
   * @param {number} x - cursor x
   * @param {number} cursorY - cursor y
   * @returns {{angle:number, reach:number}} direction in degrees (0 = straight down) and distance in px
   */
  function fromPivot(x, cursorY) {
    const box = stage.getBoundingClientRect();
    const dx = x - (box.left + box.width / 2);
    const dy = Math.max(40, cursorY - box.top); // never flips over the top
    return { angle: Math.atan2(-dx, dy) * (180 / Math.PI), reach: Math.hypot(dx, dy) };
  }

  /**
   * Keep a number inside a range.
   * @param {number} value
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  /**
   * Physics step while the sign is held: it chases the cursor.
   * The speed is remembered, so letting go throws it.
   * @param {number} dt - seconds since the last step
   * @returns {void}
   */
  function followHand(dt) {
    const hand = fromPivot(held.x, held.y);
    const follow = Math.min(1, CONFIG.holdFollow * dt);
    const angleStep = (clamp(hand.angle - held.angleOffset, -CONFIG.maxAngle, CONFIG.maxAngle) - angle) * follow;
    const yStep = (clamp(hand.reach - held.reach, ...CONFIG.stretch) - y) * follow;
    angle += angleStep;
    y += yStep;
    angleSpeed = clamp(angleStep / dt, -220, 220);
    ySpeed = clamp(yStep / dt, -900, 900);
  }

  /**
   * Physics step while the sign hangs free: two springs, one for the fall and one for the swing.
   * @param {number} dt - seconds since the last step
   * @param {number} target - offset the sign is pulled to
   * @param {number} scrollSpeed - px per second
   * @returns {void}
   */
  function hangFree(dt, target, scrollSpeed) {
    ySpeed += ((target - y) * CONFIG.pull - ySpeed * CONFIG.bounce) * dt;
    y += ySpeed * dt;

    const kick = clamp(ySpeed + scrollSpeed * 0.3, -4000, 4000) * CONFIG.swingKick;
    angleSpeed += (kick - angle * CONFIG.swingPull - angleSpeed * CONFIG.swingDrag) * dt;
    angle = clamp(angle + angleSpeed * dt, -CONFIG.maxAngle, CONFIG.maxAngle);
  }

  /**
   * One frame: move the sign and draw it. Stops itself when the sign is at rest.
   * @param {number} now
   * @returns {void}
   */
  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 1 / 30) || 1 / 60; // capped so a slow frame can't explode the springs
    lastTime = now;
    const target = intro.classList.contains('is-dropped') ? 0 : -rigHeight;
    const scrollSpeed = (scrollY - lastScroll) / dt;
    lastScroll = scrollY;

    if (held) followHand(dt);
    else hangFree(dt, target, scrollSpeed);

    dropEl.style.transform = `translateY(${y.toFixed(2)}px)`;
    swingEl.style.transform = `rotate(${angle.toFixed(3)}deg)`;

    // Power on when the sign first reaches the end of its chains
    if (intro.classList.contains('is-dropped') && y > -rigHeight * 0.05) intro.classList.add('is-lit');

    const resting = !held && Math.abs(target - y) < 0.3 && Math.abs(ySpeed) < 2
      && Math.abs(angle) < 0.03 && Math.abs(angleSpeed) < 0.1;
    frame = resting ? 0 : requestAnimationFrame(loop);
  }

  /**
   * Start the physics loop if it is stopped.
   * @returns {void}
   */
  function wake() {
    if (frame) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(loop);
  }

  /**
   * Let go of the sign. It keeps the speed it had.
   * @returns {void}
   */
  function release() {
    held = null;
    intro.classList.remove('is-held');
  }

  /**
   * Drop or lift the sign to match the scroll position.
   * @returns {void}
   */
  function onScroll() {
    if (!intro.classList.contains('is-pinned')) return;
    const dropped = -intro.getBoundingClientRect().top > innerHeight * CONFIG.dropAt;
    intro.classList.toggle('is-dropped', dropped);
    if (!dropped) {
      intro.classList.remove('is-lit');
      release();
    }
    wake();
  }

  /**
   * Choose between the pinned scene and the plain layout, then measure.
   * @returns {void}
   */
  function layout() {
    // Pinning a hero taller than the window would cut off its buttons
    const fits = landing.offsetHeight <= innerHeight + 1;
    const pinned = fits && !reducedMotion.matches;
    const changed = pinned !== intro.classList.contains('is-pinned');
    intro.classList.toggle('is-pinned', pinned);
    document.documentElement.classList.remove('nav-waiting'); // set in index.html

    if (!pinned) {
      cancelAnimationFrame(frame);
      frame = 0;
      release();
      intro.classList.remove('is-dropped', 'is-lit');
      dropEl.style.transform = swingEl.style.transform = '';
      intro.style.removeProperty('--hero-lift');
      intro.style.removeProperty('--hang-top');
      return;
    }

    // Center the name and the board as one group, in the space below the navbar. offsetTop ignores transforms, so this is safe mid-animation
    const gap = Math.min(CONFIG.gap, stage.offsetHeight * 0.04); // tighter on short screens
    const navHeight = nav ? nav.offsetHeight : 0;
    const groupHeight = name.offsetHeight + gap + board.offsetHeight;
    const groupTop = navHeight + Math.max(0, (stage.offsetHeight - navHeight - groupHeight) / 2);
    intro.style.setProperty('--hero-lift', `${groupTop - heroCopy.offsetTop - name.offsetTop}px`);
    intro.style.setProperty('--hang-top', `${groupTop + name.offsetHeight + gap}px`);

    rigHeight = dropEl.offsetHeight + CONFIG.hideExtra;
    if (changed) y = -rigHeight; // start hidden above the screen
    onScroll();
  }

  /* ----- Events ----- */
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', layout);
  reducedMotion.addEventListener('change', layout);
  document.fonts.addEventListener('loadingdone', layout);

  // Keyboard: tabbing back to a hidden hero button returns to the top so it can be seen
  landing.addEventListener('focusin', () => {
    if (intro.classList.contains('is-dropped')) scrollTo({ top: 0, behavior: 'instant' });
  });

  // Hold: remember where on the sign it was grabbed, so it doesn't jump to the cursor
  grab.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const hand = fromPivot(event.clientX, event.clientY);
    held = { x: event.clientX, y: event.clientY, angleOffset: hand.angle - angle, reach: hand.reach - y };
    grab.setPointerCapture(event.pointerId); // keeps following outside the sign
    intro.classList.add('is-held');
    wake();
  });
  grab.addEventListener('pointermove', (event) => {
    if (held) {
      held.x = event.clientX;
      held.y = event.clientY;
    } else if (event.pointerType === 'mouse') {
      // Brushing past: push the sign the way the mouse is moving
      angleSpeed = clamp(angleSpeed - event.movementX * CONFIG.brush, -60, 60);
      wake();
    }
  });
  // Also fires when the browser takes over a touch to scroll the page
  grab.addEventListener('lostpointercapture', release);

  // Keyboard: arrows push left and right, Enter and Space push too
  grab.addEventListener('keydown', (event) => {
    const push = { ArrowLeft: 1, ArrowRight: -1, Enter: 1, ' ': 1 }[event.key];
    if (!push) return;
    event.preventDefault(); // Space would scroll the page
    angleSpeed = clamp(angleSpeed + push * CONFIG.keyPush, -120, 120);
    wake();
  });
  // Tabbing to the sign while it is hidden or covered: scroll to where it hangs
  grab.addEventListener('focus', () => {
    if (!grab.matches(':focus-visible')) return;
    const cover = intro.nextElementSibling.getBoundingClientRect().top;
    if (!intro.classList.contains('is-dropped') || cover < innerHeight) {
      scrollTo({ top: scrollY + intro.getBoundingClientRect().top + innerHeight * 0.4, behavior: 'instant' });
    }
  });

  layout();
}
