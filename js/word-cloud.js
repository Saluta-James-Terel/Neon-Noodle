/**
 * word-cloud.js — "Words on the wall": a word cloud that visitors can add to
 * - Starter words come from the list in index.html ("WORD WALL"), data-count = how often they were said
 * - The visitor's words are added to them and saved in localStorage ("nn-words"), so only they see them
 * - Words said more often are bigger. The biggest sits in the middle, the rest spiral out around it
 * - Without JS the starter words are a plain wrapped list and the form stays hidden
 * Edit limits and sizes: CONFIG below · Edit the messages: MESSAGES below
 */

/* ===== CONFIG ===== */
const CONFIG = {
  maxLetters: 16,        // EDIT: longest word allowed (also update the hint in index.html)
  maxPerEntry: 5,        // EDIT: how many words can be added in one go
  maxSaved: 24,          // EDIT: how many of their own words a visitor can have. The oldest make room
  maxCount: 99,          // highest count saved for one word
  minSize: 13,           // EDIT: smallest word, in px
  minMineSize: 20,       // EDIT: same for the visitor's own words, so they can spot them (shrinks if the cloud is full)
  maxSize: [44, 0.12, 124], // EDIT: biggest word: [at least px, share of the cloud width, at most px]
  contrast: 0.8,         // EDIT: higher = bigger difference between common and rare words
  gap: [10, 5],          // EDIT: space between words, sideways and up/down, in px
  storageKey: 'nn-words', // localStorage key, holds [["smoky", 2], …]
};

// EDIT: what the form says back
const MESSAGES = {
  empty: 'Type a word first.',
  invalid: 'Use letters or numbers.',
  tooLong: (word) => `“${word}” is too long. ${CONFIG.maxLetters} letters at most.`,
  added: (words) => `On the wall: ${[...new Set(words)].join(', ')}.`,
  addedFirst: (words) => `${CONFIG.maxPerEntry} at a time. On the wall: ${[...new Set(words)].join(', ')}.`,
  cleared: 'Your words are washed off.',
};

/* ===== STORAGE ===== */

/**
 * Read the visitor's saved words. Anything broken or edited by hand is skipped.
 * @returns {Map<string, number>} word → count, oldest first
 */
function loadWords() {
  try {
    const saved = JSON.parse(localStorage.getItem(CONFIG.storageKey)) ?? [];
    const valid = saved.filter(([word, count]) => cleanWord(String(word)) === word
      && [...word].length <= CONFIG.maxLetters && count >= 1 && count <= CONFIG.maxCount);
    return new Map(valid.slice(-CONFIG.maxSaved));
  } catch {
    return new Map(); // storage blocked or unreadable: start empty
  }
}

/**
 * Save the visitor's words.
 * @param {Map<string, number>} words
 * @returns {void}
 */
function saveWords(words) {
  try {
    localStorage.setItem(CONFIG.storageKey, JSON.stringify([...words]));
  } catch { /* storage blocked: the words stay until the page is closed */ }
}

/* ===== HELPERS ===== */

/**
 * Lowercase a word and keep only letters (any language), numbers, and - or ' inside it.
 * @param {string} text
 * @returns {string} the clean word, '' if nothing is left
 */
function cleanWord(text) {
  return text.normalize('NFC').toLowerCase().replaceAll('’', "'")
    .replace(/[^\p{L}\p{M}\p{N}'-]/gu, '')
    .replace(/^['-]+|['-]+$/g, '');
}

/**
 * Find a free spot for every word, from the middle outwards.
 * @param {{width:number, height:number}[]} boxes - word sizes, most important first
 * @param {number} width - cloud width in px
 * @param {number} height - cloud height in px
 * @param {boolean} skipMisfits - true: leave out words with no room, false: give up at the first one
 * @returns {(({x:number, y:number})|null)[]|null} top left corners (null = left out), or null after giving up
 */
function placeWords(boxes, width, height, skipMisfits) {
  const placed = [];
  const spots = [];
  const stretch = width / height; // spiral as wide as the cloud

  for (const box of boxes) {
    let spot = null;
    // Walk along a spiral in even steps until the word touches nothing
    for (let angle = 0, radius = 0; radius < height * 0.75; angle += 5 / Math.max(radius, 5), radius = angle * 0.9) {
      const x = width / 2 + Math.cos(angle) * radius * stretch - box.width / 2;
      const y = height / 2 + Math.sin(angle) * radius - box.height / 2;
      if (x < 0 || y < 0 || x + box.width > width || y + box.height > height) continue;
      const hit = placed.some((other) => x < other.x + other.width && other.x < x + box.width
        && y < other.y + other.height && other.y < y + box.height);
      if (hit) continue;
      spot = { x, y };
      placed.push({ ...box, x, y });
      break;
    }
    if (!spot && !skipMisfits) return null;
    spots.push(spot);
  }
  return spots;
}

/* ===== COMPONENT ===== */

/**
 * Wire up the cloud and its form.
 * @param {HTMLElement} section - the .nn-wall section
 * @returns {void}
 */
export function initWordCloud(section) {
  const cloud = section.querySelector('.nn-cloud');
  const form = section.querySelector('.nn-wall__form');
  const input = form.querySelector('.nn-field__input');
  const status = form.querySelector('.nn-field__status');
  const clearButton = form.querySelector('.nn-wall__clear');
  const fontFamily = getComputedStyle(cloud).fontFamily;
  const ruler = document.createElement('canvas').getContext('2d'); // measures text without touching the page

  const items = new Map(); // word → its <li>
  const starters = new Map();
  for (const item of cloud.children) {
    const word = cleanWord(item.textContent);
    starters.set(word, Number(item.dataset.count) || 1);
    items.set(word, item);
  }
  const mine = loadWords();

  /**
   * Get the list item of a word, or make one.
   * @param {string} word
   * @returns {HTMLLIElement}
   */
  function itemFor(word) {
    if (items.has(word)) return items.get(word);
    const item = document.createElement('li');
    item.className = 'nn-cloud__word';
    items.set(word, item);
    return item;
  }

  /**
   * Work out sizes and spots, then move every word there.
   * @returns {void}
   */
  function layout() {
    cloud.style.height = ''; // back to the height from the CSS
    const width = cloud.clientWidth;
    let height = cloud.clientHeight;
    if (!width || !height) return;

    const words = [...new Set([...starters.keys(), ...mine.keys()])].map((word) => {
      ruler.font = `100px ${fontFamily}`;
      return {
        word,
        count: (starters.get(word) ?? 0) + (mine.get(word) ?? 0),
        isMine: mine.has(word),
        ratio: ruler.measureText(word).width / 100, // width at a font size of 1px
      };
    });
    words.sort((a, b) => b.count - a.count || b.isMine - a.isMine);

    const highest = words[0].count;
    const [least, share, most] = CONFIG.maxSize;
    const biggest = Math.min(most, Math.max(least, width * share));
    /**
     * Get the size of every word at a given scale.
     * @param {number} scale - 1 = full size, 0 = everything as small as allowed
     * @returns {{size:number, width:number, height:number}[]}
     */
    const measure = (scale) => words.map(({ count, ratio, isMine }) => {
      const size = Math.min(
        Math.max(CONFIG.minSize, isMine ? CONFIG.minMineSize * scale : 0, biggest * scale * (count / highest) ** CONFIG.contrast),
        (width - CONFIG.gap[0]) / ratio, // one long word never gets wider than the cloud
      );
      return { size, width: ratio * size + CONFIG.gap[0], height: size * 1.1 + CONFIG.gap[1] };
    });

    // Shrink everything step by step until it fits
    let boxes;
    let spots = null;
    for (let scale = 1; !spots && biggest * scale > CONFIG.minSize; scale *= 0.92) {
      boxes = measure(scale);
      spots = placeWords(boxes, width, height, false);
    }
    // Still too full: the visitor's own words go first, starters without room are hidden.
    // If even their own don't fit (small phones), the cloud gets taller
    if (!spots) {
      words.sort((a, b) => b.isMine - a.isMine || b.count - a.count);
      boxes = measure(0);
      spots = placeWords(boxes, width, height, true);
      while (words.some(({ isMine }, i) => isMine && !spots[i])) {
        height = Math.round(height * 1.1);
        spots = placeWords(boxes, width, height, true);
      }
      cloud.style.height = `${height}px`;
    }

    words.forEach(({ word, isMine }, i) => {
      const item = itemFor(word);
      const text = document.createElement('span');
      text.className = 'nn-cloud__text';
      text.textContent = word; // never as HTML, visitors type this
      item.replaceChildren(text);
      if (isMine) {
        const note = document.createElement('span');
        note.className = 'sr-only';
        note.textContent = ' (yours)';
        item.append(note);
      }
      item.classList.toggle('is-mine', isMine);
      item.hidden = !spots[i];
      item.style.fontSize = `${boxes[i].size}px`;
      if (spots[i]) {
        const x = spots[i].x + CONFIG.gap[0] / 2;
        const y = spots[i].y + CONFIG.gap[1] / 2;
        item.style.transform = `translate(${x}px, ${y}px)`;
      }
      cloud.append(item); // biggest first, also for screen readers
    });
    clearButton.hidden = mine.size === 0;
    section.dispatchEvent(new Event('nn:textmoved')); // lets the bowls behind the words dim (neon-bowls.js)
  }

  /**
   * Lay out again once the display font has the letters it needs.
   * @returns {Promise<void>}
   */
  async function refresh() {
    const letters = [...starters.keys(), ...mine.keys()].join('');
    await document.fonts.load(`100px ${fontFamily}`, letters).catch(() => {});
    layout();
  }

  /**
   * Show a message under the field. Screen readers hear it too.
   * @param {string} message
   * @param {boolean} [isError]
   * @returns {void}
   */
  function say(message, isError = false) {
    status.textContent = message;
    status.classList.toggle('is-error', isError);
    input.setAttribute('aria-invalid', String(isError));
    if (isError) input.focus();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const typed = input.value.split(/[\s,、，]+/).filter(Boolean);
    const words = typed.map(cleanWord).filter(Boolean);
    if (!typed.length) return say(MESSAGES.empty, true);
    if (!words.length) return say(MESSAGES.invalid, true);
    const tooLong = words.find((word) => [...word].length > CONFIG.maxLetters);
    if (tooLong) return say(MESSAGES.tooLong(tooLong), true);

    const added = words.slice(0, CONFIG.maxPerEntry);
    for (const word of added) { // the same word twice counts twice
      const count = Math.min(CONFIG.maxCount, (mine.get(word) ?? 0) + 1);
      mine.delete(word); // put back at the end, so it counts as the newest
      mine.set(word, count);
    }
    // Too many: take the oldest off the wall
    for (const word of [...mine.keys()].slice(0, Math.max(0, mine.size - CONFIG.maxSaved))) removeMine(word);
    saveWords(mine);

    for (const item of items.values()) item.classList.remove('is-new');
    for (const word of added) itemFor(word).classList.add('is-new'); // pops in (css/sections.css)
    input.value = '';
    say(words.length > added.length ? MESSAGES.addedFirst(added) : MESSAGES.added(added));
    return refresh();
  });

  /**
   * Remove one of the visitor's words. A starter word only loses what they added to it.
   * @param {string} word
   * @returns {void}
   */
  function removeMine(word) {
    mine.delete(word);
    if (starters.has(word)) return;
    items.get(word)?.remove();
    items.delete(word);
  }

  clearButton.addEventListener('click', () => {
    [...mine.keys()].forEach(removeMine);
    saveWords(mine);
    say(MESSAGES.cleared);
    input.focus(); // this button is about to disappear
    layout();
  });

  form.hidden = false;
  cloud.classList.add('is-cloud');
  layout();
  refresh().then(() => {
    // From now on words glide to new spots. Not before, or they would all fly in from a corner
    requestAnimationFrame(() => cloud.classList.add('is-settled'));
    new ResizeObserver(layout).observe(cloud);
  });
}
