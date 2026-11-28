// The optional Torn API key and the Items page key box, shared by the Items page and the
// pickpocket settings. Everything lives in this browser's storage for torn.com only.

export const API_KEY_STORAGE = 'lazyPickpocket.apiKey';
export const BOOST_STORAGE = 'lazyPickpocket.alcoholBoost';
export const KEY_BOX_HIDDEN_STORAGE = 'lazyPickpocket.keyBoxHidden';
export const KEY_PROBLEM_STORAGE = 'lazyPickpocket.keyProblem';

export function readStored(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.warn('[LazyPP]', `Could not read ${key}.`, error);
    return null;
  }
}

export function writeStored(key, value) {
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

export function hasApiKey() {
  return isValidApiKey(readStored(API_KEY_STORAGE));
}

/** Saves a key; the Items page box then hides itself. */
export function saveApiKey(key) {
  writeStored(API_KEY_STORAGE, key);
  writeStored(BOOST_STORAGE, null);
  writeStored(KEY_PROBLEM_STORAGE, null);
  writeStored(KEY_BOX_HIDDEN_STORAGE, '1');
}

/** Deletes the key and anything learned from it. Nerve labels fall back to base/seen values. */
export function removeApiKey() {
  writeStored(API_KEY_STORAGE, null);
  writeStored(BOOST_STORAGE, null);
}

/** Torn refused the key: remove it and bring the box back with the reason. */
export function dropBadApiKey(reason) {
  removeApiKey();
  writeStored(KEY_PROBLEM_STORAGE, String(reason).slice(0, 160));
  writeStored(KEY_BOX_HIDDEN_STORAGE, null);
}

export function readKeyProblem() {
  return readStored(KEY_PROBLEM_STORAGE);
}

export function isKeyBoxHidden() {
  return readStored(KEY_BOX_HIDDEN_STORAGE) === '1';
}

/** "No thanks" hides the box; the pickpocket settings can show it again. */
export function setKeyBoxHidden(isHidden) {
  writeStored(KEY_BOX_HIDDEN_STORAGE, isHidden ? '1' : null);
}
