/**
 * main.js — entry point for index.html
 * - Splits the neon sign into letters
 * - Starts the loader (loader.js), the random glitches (sign-glitch.js)
 *   and the electric static (sign-static.js)
 * - Starts the hanging "Now open" sign (hanging-sign.js) and scroll reveals (reveal.js)
 * - Starts the tear + scramble effect on all other headings (heading-glitch.js)
 * - Runs the navbar menu on phones (nav.js)
 * - Runs the photo row with scrambled captions (gallery.js)
 * - Moves the neon strip below the menu and scrambles its letters (ticker.js)
 * - Fans out and flips the house rules cards (house-rules.js)
 * - Sends light beams racing behind those cards (light-beams.js)
 * - Runs the word cloud and its form (word-cloud.js)
 * - Scatters flickering neon bowls behind marked sections (neon-bowls.js)
 */
import { initGallery } from './gallery.js';
import { splitLetters } from './glitch.js';
import { initHangingSign } from './hanging-sign.js';
import { initHeadingGlitch } from './heading-glitch.js';
import { initHouseRules } from './house-rules.js';
import { initLightBeams } from './light-beams.js';
import { initNav } from './nav.js';
import { initNeonBowls } from './neon-bowls.js';
import { runLoader } from './loader.js';
import { initReveal } from './reveal.js';
import { initSignGlitch } from './sign-glitch.js';
import { initSignStatic } from './sign-static.js';
import { initTicker } from './ticker.js';
import { initWordCloud } from './word-cloud.js';

/* ===== INIT ===== */
const landing = document.querySelector('.nn-landing');

if (landing) {
  // EDIT: remove a line below to turn that effect off
  const sign = landing.querySelector('.nn-sign');
  const letters = [...sign.querySelectorAll('.nn-sign__text')].flatMap((line) => splitLetters(line, 'nn-sign__char'));
  runLoader(landing, letters, () => initSignGlitch(sign));
  initSignStatic(landing, letters);
  initHangingSign(document.querySelector('.nn-intro'));
}
initNav(document.querySelector('.nn-nav'));
initGallery(document.querySelector('.nn-gallery'));
initTicker(document.querySelector('.nn-ticker'));
initHouseRules(document.querySelector('.nn-rules'));
initLightBeams(document.querySelector('.nn-rules__beams'));
initWordCloud(document.querySelector('.nn-wall'));
initReveal();
initHeadingGlitch();
initNeonBowls();
