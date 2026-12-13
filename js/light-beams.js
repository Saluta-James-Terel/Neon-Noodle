/**
 * light-beams.js — quick beams of light that race from left to right behind the house rules cards
 * - Every beam gets its own random path: gentle curves with a few full loops
 * - The front of the beam is bright, and the trail behind it thins out along the same path
 * - Drawn on the canvas .nn-rules__beams, only while it is on screen
 * - Off for prefers-reduced-motion. Purely decorative, hidden from screen readers
 * Edit speed, loops and how many beams: CONFIG below
 */
import { between, pick } from './glitch.js';

/* ===== CONFIG ===== */
const CONFIG = {
  colors: ['--nn-pink', '--nn-pink', '--nn-cyan'], // EDIT: beam colors, picked at random (listed twice = twice as likely)
  core: '--nn-rice',       // EDIT: color of the bright center near the front
  speed: [1100, 1700],     // EDIT: slowest and fastest beam, px per second
  gapMs: [350, 1300],      // EDIT: shortest and longest pause before the next beam
  maxBeams: 3,             // EDIT: most beams at the same time
  trail: [0.8, 1.3],       // EDIT: shortest and longest trail, as a share of the canvas width
  loops: [1, 3],           // EDIT: fewest and most loops on one path
  loopRadius: [0.13, 0.26], // EDIT: smallest and biggest loop, as a share of the canvas's shorter side. Big ones show around the cards
  bend: 0.9,               // EDIT: how steep the curves get (0 = straight line)
  strength: 0.75,          // EDIT: brightness of the beams (0 to 1)
};
const STEP = 6;    // distance between two points of a path, in px
const MARGIN = 80; // paths start and end this far outside the canvas, in px
const LAYERS = 14; // strokes stacked to fade the trail. More = smoother, but slower

/* ===== PATH ===== */

/**
 * Make a random path from the left edge to the right edge.
 * It works like steering a car: move one step, turn the wheel a little, repeat.
 * @param {number} width - canvas width in px
 * @param {number} height - canvas height in px
 * @returns {{x:number, y:number}[]} points, STEP px apart
 */
function makePath(width, height) {
  const points = [];
  const loopCount = Math.round(between(CONFIG.loops));
  const loopsAt = Array.from({ length: loopCount }, () => between([0.08, 0.9]) * width).sort((a, b) => a - b);

  let x = -MARGIN;
  let y = between([0.2, 0.8]) * height;
  let heading = 0;   // direction in radians, 0 = right, positive = down
  let target = 0;    // direction the path is bending towards
  let stepsLeft = 0; // steps until a new bend is chosen

  while (x < width + MARGIN) {
    if (loopsAt.length && x > loopsAt[0]) {
      loopsAt.shift();
      // Loop towards the side with more room. The uneven turn makes it an egg shape, not a perfect circle
      const direction = y > height / 2 ? -1 : 1;
      const steps = Math.round((2 * Math.PI * between(CONFIG.loopRadius) * Math.min(width, height)) / STEP);
      for (let i = 0; i < steps; i++) {
        heading += direction * ((2 * Math.PI) / steps) * (1 - 0.4 * Math.cos((2 * Math.PI * i) / steps));
        x += Math.cos(heading) * STEP;
        y += Math.sin(heading) * STEP;
        points.push({ x, y });
      }
      heading -= direction * 2 * Math.PI; // same direction as before the loop
    }

    if (stepsLeft-- <= 0) {
      stepsLeft = between([12, 35]);
      target = between([-CONFIG.bend, CONFIG.bend]);
      // Steer back before the path leaves the top or bottom
      if (y < height * 0.25) target = Math.abs(target);
      if (y > height * 0.75) target = -Math.abs(target);
    }
    heading += (target - heading) * 0.07;
    x += Math.cos(heading) * STEP;
    y += Math.sin(heading) * STEP;
    points.push({ x, y });
  }
  return points;
}

/* ===== COMPONENT ===== */

/**
 * Start the beams.
 * @param {HTMLCanvasElement} canvas - the .nn-rules__beams element
 * @returns {void}
 */
export function initLightBeams(canvas) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = canvas.getContext('2d');
  const styles = getComputedStyle(canvas);
  /**
   * Read a color from css/tokens.css.
   * @param {string} name - e.g. "--nn-pink"
   * @returns {string}
   */
  const token = (name) => styles.getPropertyValue(name).trim();
  const core = token(CONFIG.core);

  let width = 0;
  let height = 0;
  let beams = [];   // { points, color, speed, trail, head } — head = px travelled along the path
  let nextIn = 0;   // ms until the next beam
  let lastTime = 0;
  let frame = 0;    // running requestAnimationFrame id, 0 = stopped

  /**
   * Draw the part of a path between two distances as one smooth line.
   * @param {{x:number, y:number}[]} points
   * @param {number} from - px along the path
   * @param {number} to - px along the path
   * @returns {void}
   */
  function strokePart(points, from, to) {
    const first = Math.max(0, Math.floor(from / STEP));
    const last = Math.min(points.length - 1, Math.floor(to / STEP));
    if (last <= first) return;
    ctx.beginPath();
    ctx.moveTo(points[first].x, points[first].y);
    for (let i = first + 1; i <= last; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
  }

  /**
   * Draw one beam. Strokes of different lengths overlap at the front, so it is brightest there.
   * @param {object} beam
   * @returns {void}
   */
  function drawBeam({ points, color, trail, head }) {
    ctx.strokeStyle = color;
    for (let i = 1; i <= LAYERS; i++) {
      const start = head - trail * (i / LAYERS);
      const closeness = 1 - i / LAYERS; // 0 = end of the trail, near 1 = front
      ctx.globalAlpha = CONFIG.strength * 0.045; // wide and faint: the glow
      ctx.lineWidth = 6 + 12 * closeness;
      strokePart(points, start, head);
      ctx.globalAlpha = CONFIG.strength * 0.22; // thin: the beam itself
      ctx.lineWidth = 1 + 2 * closeness;
      strokePart(points, start, head);
    }
    ctx.strokeStyle = core;
    ctx.globalAlpha = CONFIG.strength;
    ctx.lineWidth = 2;
    strokePart(points, head - trail * 0.12, head);
  }

  /**
   * One frame: send out new beams, move all of them, draw.
   * @param {number} now
   * @returns {void}
   */
  function loop(now) {
    const ms = Math.min(now - lastTime, 50); // capped, so beams don't jump after a pause
    lastTime = now;

    nextIn -= ms;
    if (nextIn <= 0 && beams.length < CONFIG.maxBeams) {
      nextIn = between(CONFIG.gapMs);
      beams.push({
        points: makePath(width, height),
        color: token(pick(CONFIG.colors)),
        speed: between(CONFIG.speed),
        trail: between(CONFIG.trail) * Math.max(width, 600), // not too short on phones
        head: 0,
      });
    }

    ctx.clearRect(0, 0, width, height);
    for (const beam of beams) {
      beam.head += (beam.speed * ms) / 1000;
      drawBeam(beam);
    }
    beams = beams.filter(({ points, trail, head }) => head - trail < points.length * STEP);
    frame = requestAnimationFrame(loop);
  }

  // Match the canvas to its size on screen. Old paths no longer fit, so they are dropped
  new ResizeObserver(() => {
    const scale = Math.min(devicePixelRatio, 2); // sharp on phones without drawing too many pixels
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.scale(scale, scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    beams = [];
  }).observe(canvas);

  // Only run while the section is on screen
  new IntersectionObserver(([{ isIntersecting }]) => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!isIntersecting) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(loop);
  }).observe(canvas);
}
