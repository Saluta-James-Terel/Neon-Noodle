/**
 * visit.js — live "Open now / Closed" sign on visit.html
 * - Uses the time at the bar, not the visitor's, so it's right from anywhere
 * - Without JS the page simply shows the opening hours
 * Edit hours and texts: CONFIG below. The hours are also written in visit.html and in every footer
 */

/* ===== CONFIG ===== */
const CONFIG = {
  timeZone: 'Asia/Manila',
  place: 'Poblacion',
  opens: 18 * 60,         // EDIT: 6PM, in minutes after midnight
  lastCall: 2 * 60 + 45,  // EDIT: 2:45AM
  closes: 3 * 60,         // EDIT: 3AM. Must be after midnight
  refreshMs: 10000,       // how often the sign checks the time
  texts: {                // EDIT: what the sign says
    open: 'Open now',
    lastCall: 'Last call’s been',
    closed: 'Closed · opens 6PM',
  },
};

/* ===== HELPERS ===== */

/**
 * Work out the state of the bar. Opening hours run past midnight, so "open" is late evening OR early morning.
 * @param {number} minutes - time at the bar, in minutes after midnight
 * @returns {'open'|'lastCall'|'closed'}
 */
export function getState(minutes) {
  if (minutes >= CONFIG.opens || minutes < CONFIG.lastCall) return 'open';
  return minutes < CONFIG.closes ? 'lastCall' : 'closed';
}

/**
 * Read the clock at the bar.
 * @returns {{ hour: number, minute: number }} 24-hour time
 */
function timeAtBar() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: CONFIG.timeZone, hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(new Date());
  const [hour, minute] = ['hour', 'minute'].map((type) => Number(parts.find((part) => part.type === type).value));
  return { hour, minute };
}

/* ===== COMPONENT ===== */

/**
 * Show the sign and keep it up to date.
 * @param {HTMLElement} visit - the .nn-visit section
 * @returns {void}
 */
export function initVisit(visit) {
  const status = visit.querySelector('.nn-visit__status');
  const clock = visit.querySelector('.nn-visit__clock');

  /**
   * Write the current state and time.
   * @returns {void}
   */
  function update() {
    const { hour, minute } = timeAtBar();
    const state = getState(hour * 60 + minute);
    status.textContent = CONFIG.texts[state];
    status.classList.toggle('is-open', state === 'open');
    clock.textContent = `${hour % 12 || 12}:${String(minute).padStart(2, '0')}${hour < 12 ? 'AM' : 'PM'} in ${CONFIG.place}`;
  }

  update();
  setInterval(update, CONFIG.refreshMs);
}
