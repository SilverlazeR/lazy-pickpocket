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
import {
  API_KEY_STORAGE,
  BOOST_STORAGE,
  dropBadApiKey,
  hasApiKey,
  isKeyBoxHidden,
  isValidApiKey,
  readKeyProblem,
  readStored,
  removeApiKey,
  saveApiKey,
  setKeyBoxHidden,
  writeStored,
} from './api-key-store.js';

const ITEM_ROW = '[data-category="Alcohol"], [data-category="Drug"]';
const LABEL_CLASS = 'lazy-pickpocket-nerve';
const SEEN_STORAGE = 'lazyPickpocket.nerveSeen';
const BOOST_MAX_AGE_MS = 60 * 60 * 1000; // ask Torn at most once an hour, even after errors
const API_TIMEOUT_MS = 8000;
const PERKS_URL = 'https://api.torn.com/v2/user/perks?comment=LazyPickpocket';

// Torn PDA swaps this text for the player's saved key when it injects the script.
// Outside PDA it stays as written and is ignored. Only used if the player opts in.
const PDA_API_KEY = '###PDA-APIKEY###';

/** Torn's required API disclosure, shown wherever the key is entered. */
export const KEY_TERMS = [
  ['Data storage', 'Only locally (this browser)'],
  ['Data sharing', 'Nobody'],
  ['Purpose of use', 'Show your alcohol nerve boosts on the Items page'],
  ['Key storage & sharing', 'Stored locally in this browser, never shared'],
  ['Key access level', 'Minimal (only the "perks" selection is read)'],
];

const ITEMS_STYLES = `
  .${LABEL_CLASS} { margin-inline-start: 0.4em; color: #82c370; font-weight: bold; white-space: nowrap; }
  .lazy-pickpocket-boost { margin: 0.4em 0; padding: 0.3em 0.8em; border-radius: 6px;
    background: rgb(127 127 127 / 12%); font-size: 0.9em; }
  .lazy-pickpocket-boost__title { min-height: 24px; padding-block: 0.2em; font-weight: bold; cursor: pointer; }
  .lazy-pickpocket-boost__row { display: flex; flex-wrap: wrap; gap: 0.4em; align-items: center; margin-block: 0.3em; }
  .lazy-pickpocket-boost__row input { min-height: 24px; min-width: 12em; }
  .lazy-pickpocket-boost__row button { min-height: 24px; }
  .lazy-pickpocket-boost__note { margin: 0.3em 0; }
  .lazy-pickpocket-boost__problem { margin: 0.3em 0; color: #fa8e8e; font-weight: bold; }
  .lazy-pickpocket-boost__terms { border-collapse: collapse; margin-block: 0.3em; }
  .lazy-pickpocket-boost .lazy-pickpocket-boost__terms th,
  .lazy-pickpocket-boost .lazy-pickpocket-boost__terms td {
    color: inherit; /* Torn's own table text is too dark on this background */
    padding: 0.1em 0.6em; border-bottom: 1px solid rgb(127 127 127 / 25%); text-align: start; }
`;

export function isOnItemsPage() {
  return window.location.pathname === '/item.php';
}

/** The PDA key, if this copy runs inside Torn PDA and PDA filled it in. */
export function readPdaKey() {
  return isValidApiKey(PDA_API_KEY) ? PDA_API_KEY : null;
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
    return isFresh ? cached : null;
  } catch {
    return null; // bad cache: just ask again
  }
}

// ---------------------------------------------------------------------------
// Optional API call
// ---------------------------------------------------------------------------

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

const NO_BOOST = { multiplier: 1, percents: [] };

/** The boost to use now: cached (good or failed), freshly fetched, or none. */
async function loadBoost() {
  const apiKey = readStored(API_KEY_STORAGE);
  if (!isValidApiKey(apiKey)) {
    return { ...NO_BOOST, source: 'base' };
  }
  const cached = readCachedBoost();
  if (cached) {
    return cached.error ? { ...NO_BOOST, source: 'base', error: cached.error } : cached;
  }
  const result = await fetchBoost(apiKey);
  if (result.isKeyProblem) {
    dropBadApiKey(`Torn said: ${result.error} The key was removed.`); // Torn asks for this
    return { ...NO_BOOST, source: 'base', error: result.error };
  }
  // Errors are cached too, so a broken API is not asked again for an hour.
  const entry = 'error' in result ? { error: result.error } : { ...result, source: 'key' };
  writeStored(BOOST_STORAGE, JSON.stringify({ ...entry, fetchedAt: Date.now() }));
  return 'error' in result ? { ...NO_BOOST, source: 'base', error: result.error } : entry;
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
// Optional key box: Save key / No thanks both hide it; settings or the
// Tampermonkey menu can show it again.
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

function button(text, onClick) {
  const node = el('button', 'torn-btn', text);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

function termsTable() {
  const table = el('table', 'lazy-pickpocket-boost__terms');
  table.append(el('caption', 'lazy-pickpocket-boost__note', 'How your key is used'));
  const body = el('tbody');
  for (const [name, value] of KEY_TERMS) {
    const row = el('tr');
    const header = el('th', '', name);
    header.scope = 'row';
    row.append(header, el('td', '', value));
    body.append(row);
  }
  table.append(body);
  return table;
}

function keyControls({ status, onDone }) {
  const row = el('div', 'lazy-pickpocket-boost__row');
  const label = el('label', '', 'API key (Minimal access) ');
  const input = el('input');
  input.type = 'password';
  input.autocomplete = 'off';
  input.spellcheck = false;
  label.append(input);
  const save = button('Save key', () => {
    const key = input.value.trim();
    if (!isValidApiKey(key)) {
      status.textContent = 'That does not look like a Torn API key (16 letters and numbers).';
      return;
    }
    input.value = '';
    saveApiKey(key);
    onDone();
  });
  row.append(label, save);
  const pdaKey = readPdaKey();
  if (pdaKey) {
    row.append(
      button('Use my Torn PDA key', () => {
        saveApiKey(pdaKey);
        onDone();
      }),
    );
  }
  if (hasApiKey()) {
    row.append(
      button('Remove key', () => {
        removeApiKey();
        setKeyBoxHidden(true);
        onDone();
      }),
    );
  }
  row.append(
    button('No thanks', () => {
      setKeyBoxHidden(true);
      onDone();
    }),
  );
  return row;
}

function createKeyBox(onDone) {
  const box = el('details', 'lazy-pickpocket-boost');
  box.open = true;
  box.append(
    el(
      'summary',
      'lazy-pickpocket-boost__title',
      'Lazy Pickpocket: optional API key for nerve labels',
    ),
  );
  const problem = readKeyProblem();
  if (problem) {
    box.append(el('p', 'lazy-pickpocket-boost__problem', problem));
  }
  const status = el('p', 'lazy-pickpocket-boost__note');
  status.setAttribute('role', 'status');
  box.append(
    el(
      'p',
      'lazy-pickpocket-boost__note',
      'The green nerve labels work without a key: they start at the wiki value and switch to what you ' +
        'actually got after you use one. A key only makes first-time alcohol labels include your faction ' +
        '(Voracity), company and book boosts. Not needed. The key is sent only to api.torn.com, at most ' +
        'once an hour.',
    ),
    termsTable(),
    keyControls({ status, onDone }),
    status,
  );
  return box;
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

function createSeenLearner(context, isOurs) {
  const handled = new WeakSet();
  // Torn shows "You drink the Bottle of Tequila... You gain 1 nerve." after you use one.
  return function learnFrom(mutations) {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        const holder = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
        if (!holder || handled.has(holder) || isOurs(holder)) {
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
  };
}

/** Torn loads each item tab on demand, so watch the page and label new rows. */
export function startItemsPage() {
  const style = document.createElement('style');
  style.textContent = ITEMS_STYLES;
  document.head.append(style);

  const context = { multiplier: 1, seen: loadSeen() };
  let box = null;
  let isQueued = false;

  function placeKeyBox() {
    const shouldShow = !isKeyBoxHidden();
    if (shouldShow && !box?.isConnected) {
      box = createKeyBox(refresh);
      document.querySelector('#all-items')?.parentElement?.prepend(box);
    } else if (!shouldShow && box) {
      box.remove();
      box = null;
    }
  }

  function queue() {
    if (isQueued) {
      return;
    }
    isQueued = true;
    requestAnimationFrame(() => {
      isQueued = false;
      try {
        placeKeyBox();
        document.querySelectorAll(ITEM_ROW).forEach((row) => labelRow(row, context));
      } catch (error) {
        console.warn('[LazyPP]', 'Could not label item nerve.', error);
      }
    });
  }

  async function refresh() {
    box?.remove();
    box = null;
    context.multiplier = (await loadBoost()).multiplier;
    queue();
  }

  const learnFrom = createSeenLearner(context, (node) => Boolean(box?.contains(node)));
  // Runs for the life of the tab, like Torn's own page.
  new MutationObserver((mutations) => {
    learnFrom(mutations);
    queue();
  }).observe(document.body, { childList: true, subtree: true });
  refresh();
  return { refresh };
}
