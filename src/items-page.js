// Items page (item.php): shows how much nerve each alcohol and Cannabis/LSD gives.
// Display only: it adds a label after the item name and never uses or changes items.
// Works with no API key. A key is optional: it only adds your alcohol boosts (faction
// Voracity, company, book). The key stays in this browser and goes only to api.torn.com.

import {
  boostNerve,
  formatNerveLabel,
  isAlcohol,
  nerveFor,
  normalizeItemName,
  normalizeSeenNerve,
  parseNerveMessage,
  parseQuantity,
  readAlcoholBoost,
  recordSeenNerve,
} from './nerve-items.js';

const ITEM_ROW = '[data-category="Alcohol"], [data-category="Drug"]';
const LABEL_CLASS = 'lazy-pickpocket-nerve';
const KEY_STORAGE = 'lazyPickpocket.apiKey';
const BOOST_STORAGE = 'lazyPickpocket.alcoholBoost';
const SEEN_STORAGE = 'lazyPickpocket.nerveSeen';
const BOOST_MAX_AGE_MS = 60 * 60 * 1000; // ask Torn at most once an hour
const API_TIMEOUT_MS = 8000;
const PERKS_URL = 'https://api.torn.com/v2/user/perks?comment=LazyPickpocket';

const ITEMS_STYLES = `
  .${LABEL_CLASS} { margin-inline-start: 0.4em; color: #82c370; font-weight: bold; white-space: nowrap; }
  .lazy-pickpocket-boost { margin: 0.4em 0; padding: 0.3em 0.8em; border-radius: 6px;
    background: rgb(127 127 127 / 12%); font-size: 0.9em; }
  .lazy-pickpocket-boost__title { min-height: 24px; padding-block: 0.2em; font-weight: bold; cursor: pointer; }
  .lazy-pickpocket-boost__row { display: flex; flex-wrap: wrap; gap: 0.4em; align-items: center; margin-block: 0.3em; }
  .lazy-pickpocket-boost__row input { min-height: 24px; min-width: 12em; }
  .lazy-pickpocket-boost__row button { min-height: 24px; }
  .lazy-pickpocket-boost__note { margin: 0.3em 0; }
`;

export function isOnItemsPage() {
  return window.location.pathname === '/item.php';
}

// ---------------------------------------------------------------------------
// Storage (failures are logged, never thrown)
// ---------------------------------------------------------------------------

function readStored(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.warn('[LazyPP]', `Could not read ${key}.`, error);
    return null;
  }
}

function writeStored(key, value) {
  try {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch (error) {
    console.warn('[LazyPP]', `Could not save ${key}.`, error);
  }
}

/** Torn API keys are 16 letters and digits. */
export function isValidApiKey(key) {
  return /^[A-Za-z0-9]{16}$/.test(String(key ?? ''));
}

function loadSeen() {
  try {
    return normalizeSeenNerve(JSON.parse(readStored(SEEN_STORAGE) ?? 'null'));
  } catch {
    return {}; // bad data: start learning again
  }
}

function readCachedBoost() {
  try {
    const cached = JSON.parse(readStored(BOOST_STORAGE) ?? 'null');
    const isFresh = cached && Date.now() - Number(cached.fetchedAt) < BOOST_MAX_AGE_MS;
    return isFresh && Number(cached.multiplier) >= 1 ? cached : null;
  } catch {
    return null; // bad cache: just ask again
  }
}

// ---------------------------------------------------------------------------
// Optional API call
// ---------------------------------------------------------------------------

/** @returns {Promise<{ multiplier: number, percents: number[] } | { error: string }>} */
async function fetchBoost(apiKey) {
  try {
    const response = await fetch(PERKS_URL, {
      headers: { Authorization: `ApiKey ${apiKey}` },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!response.ok) {
      return { error: `Torn API answered ${response.status}.` };
    }
    return readAlcoholBoost(await response.json());
  } catch (error) {
    console.warn('[LazyPP]', 'Torn API call failed.', error);
    return { error: 'Could not reach the Torn API just now.' };
  }
}

/** The boost to use right now: cached, freshly fetched, or none (base values). */
async function loadBoost() {
  const apiKey = readStored(KEY_STORAGE);
  if (!isValidApiKey(apiKey)) {
    return { multiplier: 1, percents: [], source: 'base' };
  }
  const cached = readCachedBoost();
  if (cached) {
    return { ...cached, source: 'key' };
  }
  const result = await fetchBoost(apiKey);
  if ('error' in result) {
    return { multiplier: 1, percents: [], source: 'base', error: result.error };
  }
  writeStored(BOOST_STORAGE, JSON.stringify({ ...result, fetchedAt: Date.now() }));
  return { ...result, source: 'key' };
}

// ---------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------

/** Best guess for one item: what you actually got before, else wiki base (+ key boosts). */
function nerveToShow(itemName, { multiplier, seen }) {
  const learned = seen[normalizeItemName(itemName)];
  if (learned) {
    return { nerve: learned, why: `What you actually got (seen ${learned.count}×)` };
  }
  const base = nerveFor(itemName);
  if (base && isAlcohol(itemName) && multiplier > 1) {
    return { nerve: boostNerve(base, multiplier), why: 'Wiki base + your boosts (API key)' };
  }
  return base ? { nerve: base, why: 'Wiki base; updates after you use one' } : null;
}

function labelRow(row, context) {
  const nameEl = row.querySelector('.name');
  const shown = nameEl ? nerveToShow(nameEl.textContent, context) : null;
  if (!shown) {
    return;
  }
  const qty = parseQuantity(row.querySelector('.qty')?.textContent);
  const text = formatNerveLabel(shown.nerve, qty);
  let label = row.querySelector(`.${LABEL_CLASS}`);
  if (!label) {
    label = document.createElement('span');
    label.className = LABEL_CLASS;
    // After the name and the "x907" count, so the count stays next to the name.
    (nameEl.parentElement ?? nameEl).append(label);
  }
  label.title = shown.why;
  if (label.textContent !== text) {
    label.textContent = text; // only write on change, so the watcher does not loop
  }
}

// ---------------------------------------------------------------------------
// Optional key box
// ---------------------------------------------------------------------------

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

function describeBoost(boost) {
  if (boost.error) {
    return `Showing base nerve. ${boost.error}`;
  }
  if (boost.source !== 'key') {
    return 'Showing base nerve. No API key needed.';
  }
  if (!boost.percents.length) {
    return 'Key works. You have no alcohol boosts right now, so these are base values.';
  }
  return `Including your alcohol boosts: ${boost.percents.map((p) => `+${p}%`).join(', ')}.`;
}

function keyRow(onSaved) {
  const row = el('div', 'lazy-pickpocket-boost__row');
  const label = el('label', '', 'API key (Minimal access) ');
  const input = el('input');
  input.type = 'password';
  input.autocomplete = 'off';
  input.spellcheck = false;
  label.append(input);
  const save = el('button', 'torn-btn', 'Save key');
  save.type = 'button';
  const remove = el('button', 'torn-btn', 'Remove key');
  remove.type = 'button';
  save.addEventListener('click', () => onSaved(input.value.trim(), input));
  remove.addEventListener('click', () => onSaved(null, input));
  row.append(label, save, remove);
  return row;
}

function createBoostBox(onChange) {
  const box = el('details', 'lazy-pickpocket-boost');
  box.append(el('summary', 'lazy-pickpocket-boost__title', 'Nerve labels (Lazy Pickpocket)'));
  const status = el('p', 'lazy-pickpocket-boost__note');
  status.setAttribute('role', 'status');
  const note = el(
    'p',
    'lazy-pickpocket-boost__note',
    'Each label starts at the wiki base value and switches to what you actually got after you use one ' +
      '(read from Torn\'s "You gain N nerve" message). Optional: add your Torn API key so first-time ' +
      'labels include your faction (Voracity), company and book alcohol boosts. Not needed. The key stays ' +
      'in this browser and is only sent to api.torn.com, at most once an hour.',
  );
  box.append(
    status,
    note,
    keyRow((key, input) => {
      if (key !== null && !isValidApiKey(key)) {
        status.textContent = 'That does not look like a Torn API key (16 letters and numbers).';
        return;
      }
      writeStored(KEY_STORAGE, key);
      writeStored(BOOST_STORAGE, null);
      input.value = '';
      onChange();
    }),
  );
  return { box, status };
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

/** Torn loads each item tab on demand, so watch the page and label new rows. */
export function startItemsPage() {
  const style = document.createElement('style');
  style.textContent = ITEMS_STYLES;
  document.head.append(style);

  const context = { multiplier: 1, seen: loadSeen() };
  const handled = new WeakSet();
  const { box, status } = createBoostBox(refreshBoost);

  // Torn shows "You drink the Bottle of Tequila... You gain 1 nerve." after you use one.
  function learnFrom(mutations) {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        const holder = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
        if (!holder || handled.has(holder) || box.contains(holder)) {
          continue;
        }
        const used = parseNerveMessage(holder.textContent);
        if (used) {
          handled.add(holder);
          context.seen = recordSeenNerve(context.seen, used);
          writeStored(SEEN_STORAGE, JSON.stringify(context.seen));
        }
      }
    }
  }
  let isQueued = false;
  const queue = () => {
    if (isQueued) {
      return;
    }
    isQueued = true;
    requestAnimationFrame(() => {
      isQueued = false;
      try {
        if (!box.isConnected) {
          document.querySelector('#all-items')?.parentElement?.prepend(box);
        }
        document.querySelectorAll(ITEM_ROW).forEach((row) => labelRow(row, context));
      } catch (error) {
        console.warn('[LazyPP]', 'Could not label item nerve.', error);
      }
    });
  };

  async function refreshBoost() {
    const boost = await loadBoost();
    context.multiplier = boost.multiplier;
    status.textContent = describeBoost(boost);
    queue();
  }

  // Runs for the life of the tab, like Torn's own page.
  new MutationObserver((mutations) => {
    learnFrom(mutations);
    queue();
  }).observe(document.body, { childList: true, subtree: true });
  refreshBoost();
}
