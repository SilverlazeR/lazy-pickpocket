import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

// Small stand-in for the browser's localStorage (Node has none by default).
class MemoryStorage {
  constructor() {
    this.map = new Map();
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    this.map.set(key, String(value));
  }
  removeItem(key) {
    this.map.delete(key);
  }
}
globalThis.localStorage = new MemoryStorage();

const store = await import('../src/api-key-store.js');
const KEY = 'AbCdEfGh12345678';

describe('optional API key and the Items page key box', () => {
  beforeEach(() => {
    globalThis.localStorage = new MemoryStorage();
  });

  it('accepts only 16 letters and digits', () => {
    assert.equal(store.isValidApiKey(KEY), true);
    assert.equal(store.isValidApiKey('short'), false);
    assert.equal(store.isValidApiKey(`${KEY}x`), false);
    assert.equal(store.isValidApiKey('AbCdEfGh1234567!'), false);
    assert.equal(store.isValidApiKey('###PDA-APIKEY###'), false, 'unfilled PDA placeholder');
    assert.equal(store.isValidApiKey(null), false);
  });

  it('shows the box until the player saves a key or says no thanks', () => {
    assert.equal(store.isKeyBoxHidden(), false);
    store.saveApiKey(KEY);
    assert.equal(store.hasApiKey(), true);
    assert.equal(store.isKeyBoxHidden(), true);

    globalThis.localStorage = new MemoryStorage();
    store.setKeyBoxHidden(true); // "No thanks"
    assert.equal(store.isKeyBoxHidden(), true);
    assert.equal(store.hasApiKey(), false);
  });

  it('removes the key and its cached boost, without bringing the box back', () => {
    store.saveApiKey(KEY);
    localStorage.setItem(store.BOOST_STORAGE, '{"multiplier":1.5}');
    store.removeApiKey();
    assert.equal(store.hasApiKey(), false);
    assert.equal(localStorage.getItem(store.BOOST_STORAGE), null);
    assert.equal(store.isKeyBoxHidden(), true);
  });

  it('drops a key Torn refused, and shows the box again with the reason', () => {
    store.saveApiKey(KEY);
    store.dropBadApiKey('Torn said: Incorrect key The key was removed.');
    assert.equal(store.hasApiKey(), false);
    assert.equal(store.isKeyBoxHidden(), false);
    assert.match(store.readKeyProblem(), /Incorrect key/);
  });

  it('clears an old problem message when a new key is saved', () => {
    store.dropBadApiKey('old problem');
    store.saveApiKey(KEY);
    assert.equal(store.readKeyProblem(), null);
  });

  it('can show the box again after it was hidden', () => {
    store.setKeyBoxHidden(true);
    store.setKeyBoxHidden(false);
    assert.equal(store.isKeyBoxHidden(), false);
  });
});
