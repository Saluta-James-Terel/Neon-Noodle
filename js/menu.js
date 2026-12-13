/**
 * menu.js — builds the dish lists on menu.html from data/menu.json
 * - Shows a loading line, then the menu. Also handles an empty menu and a failed load (with a retry button)
 * - Edit dishes, prices and section text: data/menu.json. Edit messages: CONFIG below
 * - The first four bowls also appear on the home page ("TONIGHT" in index.html). Change both
 *
 * Shape of data/menu.json:
 *   { sections: [{ id, title, intro, compact?, items: [dish] }] }
 *   dish: { id, name, nameJa, price, num?, desc?, badge? }   price is a plain number in pesos
 *   compact: true = short two-column list for items without a description
 */

/* ===== CONFIG ===== */
const CONFIG = {
  dataUrl: 'data/menu.json', // EDIT: path to the menu data
  emptyText: 'The board’s blank right now. Check back after 6PM.',          // EDIT
  errorText: 'The menu didn’t load. Check your connection and try again.', // EDIT
};

/* ===== HELPERS ===== */

/**
 * Format a number as Philippine pesos, e.g. 420 → "₱420".
 * @param {number} amount - price in pesos
 * @returns {string} formatted price
 */
function peso(amount) {
  return `₱${Math.round(amount).toLocaleString('en-PH')}`;
}

/**
 * Create an element with a class and text. Using text, not HTML, keeps the data safe to show.
 * @param {string} tag
 * @param {string} className
 * @param {string} [text]
 * @returns {HTMLElement}
 */
function make(tag, className, text = '') {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}

/* ===== RENDER ===== */

/**
 * Build one dish row. Same markup as the "Tonight" list in index.html.
 * @param {object} dish - see the shape at the top of this file
 * @param {boolean} compact - true for the short lists
 * @returns {HTMLLIElement}
 */
function renderDish(dish, compact) {
  const row = make('li', 'nn-board__row');
  row.id = dish.id; // the carousel cards link here
  row.dataset.reveal = ''; // fades in on scroll (reveal.js)

  if (dish.num) {
    const num = make('span', 'nn-board__num', dish.num);
    num.setAttribute('aria-hidden', 'true');
    row.append(num);
  }

  // Only full dishes are headings, so the short lists stay still (heading-glitch.js animates headings)
  const name = make(compact ? 'p' : 'h3', 'nn-board__name', `${dish.name} `);
  if (dish.nameJa) {
    const ja = make('span', 'nn-board__ja', dish.nameJa);
    ja.lang = 'ja';
    name.append(ja);
  }
  row.append(name, make('span', 'nn-board__price', peso(dish.price)));

  if (dish.desc) row.append(make('p', 'nn-board__desc', dish.desc));
  if (dish.badge) row.append(make('span', 'nn-badge', dish.badge));
  return row;
}

/**
 * Build one menu section: heading and intro on the left, dishes on the right.
 * @param {object} data - one entry of "sections"
 * @returns {HTMLElement}
 */
function renderSection(data) {
  const section = make('section', 'nn-split');
  section.id = data.id;
  section.setAttribute('aria-labelledby', `${data.id}-title`);

  const intro = make('div', 'nn-split__intro');
  const title = make('h2', '', data.title);
  title.id = `${data.id}-title`;
  intro.append(title, make('p', '', data.intro));

  const list = make('ul', `nn-board${data.compact ? ' nn-board--compact' : ''}`);
  list.setAttribute('role', 'list'); // Safari drops list meaning when bullets are hidden
  list.append(...data.items.map((dish) => renderDish(dish, data.compact)));

  section.append(intro, list);
  return section;
}

/* ===== COMPONENT ===== */

/**
 * Load the menu and show it. Never throws: a problem shows a message instead.
 * @param {HTMLElement} menu - the .nn-menu wrapper
 * @param {(data: object) => void} onLoad - called with the menu data once it has loaded
 * @returns {Promise<void>} settles when the first load has finished, so headings can be animated after it
 */
export async function initMenu(menu, onLoad) {
  const status = menu.querySelector('.nn-menu__status');
  const retry = menu.querySelector('.nn-menu__retry');
  const sections = menu.querySelector('.nn-menu__sections');
  const loadingText = status.textContent;

  /**
   * Fetch the data and fill the page.
   * @returns {Promise<void>}
   */
  async function load() {
    status.textContent = loadingText;
    try {
      const response = await fetch(CONFIG.dataUrl);
      if (!response.ok) throw new Error(`menu.json answered ${response.status}`);
      const data = await response.json();
      const filled = data.sections.filter((section) => section.items.length);
      sections.replaceChildren(...filled.map(renderSection));
      status.textContent = filled.length ? '' : CONFIG.emptyText;
      retry.hidden = true;
      onLoad(data);
    } catch (error) {
      console.error('Menu failed to load:', error);
      status.textContent = CONFIG.errorText;
      retry.hidden = false;
    }
  }

  retry.addEventListener('click', async () => {
    await load();
    // The button is gone after a successful retry, so move keyboard focus to the menu
    if (retry.hidden) sections.focus();
  });
  await load();

  // Sections didn't exist when the browser looked for links like menu.html#drinks
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
