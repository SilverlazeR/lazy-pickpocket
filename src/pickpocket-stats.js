// Pure stats bookkeeping for pickpocket attempts. Stored in this browser only; never sent anywhere.

/**
 * @typedef {object} Tally
 * @property {number} attempts
 * @property {number} successes
 * @property {number} cash         Dollars taken.
 * @property {number} skillGain    Total crime skill gained (e.g. 0.14).
 * @property {number} gainSamples  Attempts with a measured skill change.
 */

/**
 * @typedef {object} Stats
 * @property {number} version
 * @property {Record<string, Tally>} byMark          e.g. "Businessman"
 * @property {Record<string, Tally>} byCombo         e.g. "Businessman · On Phone"
 * @property {Record<string, number>} items          item name → count
 * @property {number} skinnyStreak  Successful Skinny picks in a row (Slim Pickings).
 * @property {number} skinnyBest    Longest Skinny streak seen.
 * @property {number} pigRustler    Successful picks on a running police officer.
 */

export const STATS_VERSION = 1;
const MAX_KEYS = 500; // keeps storage small even with odd input
const MAX_COUNT = 1e9;

export function emptyStats() {
  return {
    version: STATS_VERSION,
    byMark: {},
    byCombo: {},
    items: {},
    skinnyStreak: 0,
    skinnyBest: 0,
    pigRustler: 0,
  };
}

function emptyTally() {
  return { attempts: 0, successes: 0, cash: 0, skillGain: 0, gainSamples: 0 };
}

const toCount = (value) =>
  Number.isFinite(value) && value >= 0 ? Math.min(Math.floor(value), MAX_COUNT) : 0;
const toAmount = (value) => (Number.isFinite(value) && value >= 0 ? Math.min(value, MAX_COUNT) : 0);

function normalizeTally(raw) {
  const input = raw !== null && typeof raw === 'object' ? raw : {};
  return {
    attempts: toCount(input.attempts),
    successes: Math.min(toCount(input.successes), toCount(input.attempts)),
    cash: toCount(input.cash),
    skillGain: toAmount(input.skillGain),
    gainSamples: toCount(input.gainSamples),
  };
}

function normalizeMap(raw, normalizeValue) {
  const out = {};
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return out;
  }
  for (const [key, value] of Object.entries(raw).slice(0, MAX_KEYS)) {
    if (typeof key === 'string' && key.length <= 80) {
      out[key] = normalizeValue(value);
    }
  }
  return out;
}

/**
 * Validates stats loaded from storage (outside input).
 * @param {unknown} raw
 * @returns {Stats}
 */
export function normalizeStats(raw) {
  const input = raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  if (input.version !== STATS_VERSION) {
    return emptyStats();
  }
  return {
    version: STATS_VERSION,
    byMark: normalizeMap(input.byMark, normalizeTally),
    byCombo: normalizeMap(input.byCombo, normalizeTally),
    items: normalizeMap(input.items, toCount),
    skinnyStreak: toCount(input.skinnyStreak),
    skinnyBest: toCount(input.skinnyBest),
    pigRustler: toCount(input.pigRustler),
  };
}

function addToTally(tally, { isSuccess, cash, skillGain }) {
  const hasGain = Number.isFinite(skillGain);
  return {
    attempts: tally.attempts + 1,
    successes: tally.successes + (isSuccess ? 1 : 0),
    cash: tally.cash + cash,
    skillGain: Math.round((tally.skillGain + (hasGain ? Math.max(skillGain, 0) : 0)) * 100) / 100,
    gainSamples: tally.gainSamples + (hasGain ? 1 : 0),
  };
}

function withCappedKey(map, key, update) {
  if (!(key in map) && Object.keys(map).length >= MAX_KEYS) {
    return map;
  }
  return { ...map, [key]: update(map[key]) };
}

/**
 * Adds one finished attempt. Returns a new Stats object; the input is not changed.
 * @param {Stats} stats
 * @param {{ markName: string, build: string, activity: string, result: 'success' | 'fail',
 *   cash: number, items: string[], skillGain: number | null }} attempt
 * @returns {Stats}
 */
export function recordAttempt(stats, attempt) {
  const isSuccess = attempt.result === 'success';
  const entry = { isSuccess, cash: toCount(attempt.cash), skillGain: attempt.skillGain };
  const comboKey = `${attempt.markName} · ${attempt.activity || '?'}`;
  let items = stats.items;
  for (const name of attempt.items ?? []) {
    items = withCappedKey(items, String(name).slice(0, 80), (n) => (n ?? 0) + 1);
  }
  const isSkinny = String(attempt.build).startsWith('Skinny');
  const skinnyStreak = isSkinny ? (isSuccess ? stats.skinnyStreak + 1 : 0) : stats.skinnyStreak;
  const isPig = attempt.markName === 'Police officer' && attempt.activity === 'Running';
  return {
    ...stats,
    byMark: withCappedKey(stats.byMark, attempt.markName, (t) =>
      addToTally(t ?? emptyTally(), entry),
    ),
    byCombo: withCappedKey(stats.byCombo, comboKey, (t) => addToTally(t ?? emptyTally(), entry)),
    items,
    skinnyStreak,
    skinnyBest: Math.max(stats.skinnyBest, skinnyStreak),
    pigRustler: stats.pigRustler + (isPig && isSuccess ? 1 : 0),
  };
}

/**
 * Rows for display, most attempted first.
 * @param {Record<string, Tally>} map
 * @returns {{ name: string, attempts: number, successRate: number, cash: number,
 *   avgGain: number | null }[]}
 */
export function summarize(map) {
  return Object.entries(map)
    .map(([name, t]) => ({
      name,
      attempts: t.attempts,
      successRate: t.attempts ? t.successes / t.attempts : 0,
      cash: t.cash,
      avgGain: t.gainSamples ? t.skillGain / t.gainSamples : null,
    }))
    .sort((a, b) => b.attempts - a.attempts || a.name.localeCompare(b.name));
}

/**
 * Skill gained between two readings; null when unknown or when skill dropped.
 * @param {number | null} before
 * @param {number | null} after
 */
export function skillGainBetween(before, after) {
  if (!Number.isFinite(before) || !Number.isFinite(after) || after < before) {
    return null;
  }
  return Math.round((after - before) * 100) / 100;
}
