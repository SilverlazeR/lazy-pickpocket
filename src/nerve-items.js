// Base nerve each consumable gives. Source: official Torn wiki (Alcohol and Drug pages),
// checked 11-28-2026. Faction "Voracity", company and book alcohol boosts are added only
// when the player chooses to add their own API key (optional). Holiday events are not.

/** Item name (lower case, no accents) → nerve range. */
export const NERVE_ITEMS = {
  'bottle of beer': { min: 1, max: 1 },
  'bottle of champagne': { min: 1, max: 1 },
  'bottle of sake': { min: 1, max: 1 },
  'bottle of tequila': { min: 1, max: 1 },
  'bottle of kandy kane': { min: 2, max: 2 },
  'bottle of pumpkin brew': { min: 2, max: 2 },
  'glass of beer': { min: 2, max: 2 },
  'bottle of christmas cocktail': { min: 3, max: 3 },
  'bottle of minty mayhem': { min: 3, max: 3 },
  'bottle of wicked witch': { min: 3, max: 3 },
  'bottle of mistletoe madness': { min: 4, max: 4 },
  'bottle of stinky swamp punch': { min: 4, max: 4 },
  'bottle of christmas spirit': { min: 5, max: 5 },
  'bottle of green stout': { min: 5, max: 5 },
  'bottle of moonshine': { min: 5, max: 5 },
  cannabis: { min: 8, max: 12 },
  lsd: { min: 5, max: 5 },
};

/** Items that alcohol boosts apply to (everything in NERVE_ITEMS except drugs). */
export function isAlcohol(itemName) {
  const name = normalizeItemName(itemName);
  return name in NERVE_ITEMS && !['cannabis', 'lsd'].includes(name);
}

/**
 * Torn API error codes that mean the key itself can't be used: incorrect (2), owner in
 * federal jail (10), disabled for inactivity (13), access level too low (16), paused (18).
 * Torn asks tools to remove such keys instead of retrying (repeat calls can IP-ban).
 */
export const KEY_PROBLEM_CODES = [2, 10, 13, 16, 18];

/**
 * Alcohol nerve boosts from Torn API v2 `GET /user/perks` (outside input).
 * Reply shape: { perks: { faction: string[], job: string[], book: string[], ... } }.
 * Reads perk lines that mention alcohol (faction Voracity, book) or a company
 * "alcohol boost"/"consumable boost", e.g. "+ 50% alcohol nerve gain".
 * @param {unknown} reply
 * @returns {{ percents: number[], multiplier: number } | { error: string }}
 */
export function readAlcoholBoost(reply) {
  if (reply === null || typeof reply !== 'object' || Array.isArray(reply)) {
    return { error: 'Unexpected reply from Torn.' };
  }
  if (reply.error) {
    const code = Number(reply.error.code);
    return {
      error: String(reply.error.error ?? 'Torn refused the key.').slice(0, 120),
      isKeyProblem: KEY_PROBLEM_CODES.includes(code),
    };
  }
  const perks = reply.perks;
  if (perks === null || typeof perks !== 'object' || Array.isArray(perks)) {
    return { error: 'Unexpected reply from Torn.' };
  }
  const percents = [];
  for (const lines of Object.values(perks)) {
    if (!Array.isArray(lines)) {
      continue;
    }
    for (const line of lines) {
      const text = String(line);
      const match = text.match(/(\d+(?:\.\d+)?)\s*%/);
      if (match && /alcohol|consumable boost/i.test(text)) {
        percents.push(Math.min(Number(match[1]), 1000));
      }
    }
  }
  const multiplier = percents.reduce((m, pct) => m * (1 + pct / 100), 1);
  return { percents, multiplier };
}

/** Applies a boost multiplier; rounds like TornTools (range when not whole). */
export function boostNerve(nerve, multiplier) {
  if (!(multiplier > 1)) {
    return nerve;
  }
  return { min: Math.floor(nerve.min * multiplier), max: Math.ceil(nerve.max * multiplier) };
}

const NAMES_LONGEST_FIRST = Object.keys(NERVE_ITEMS).sort((a, b) => b.length - a.length);

/**
 * Reads Torn's message after using an item, e.g.
 * "You drink the Bottle of Tequila, shot after shot. You gain 1 nerve."
 * @param {string | null} text
 * @returns {{ itemName: string, nerve: number } | null}  itemName is the normalized key.
 */
export function parseNerveMessage(text) {
  const normalized = normalizeItemName(text);
  const gain = normalized.match(/you gain(?:ed)? (\d+) nerve/);
  if (!gain) {
    return null;
  }
  const itemName = NAMES_LONGEST_FIRST.find((name) => normalized.includes(name));
  return itemName ? { itemName, nerve: Number(gain[1]) } : null;
}

const MAX_SEEN_NERVE = 1000;

/**
 * Validates stored "seen" values (outside input): { [itemName]: { min, max, count } }.
 * @param {unknown} raw
 */
export function normalizeSeenNerve(raw) {
  const out = {};
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return out;
  }
  for (const name of Object.keys(NERVE_ITEMS)) {
    const entry = raw[name];
    const ok = (n) => Number.isInteger(n) && n > 0 && n <= MAX_SEEN_NERVE;
    if (entry && ok(entry.min) && ok(entry.max) && entry.min <= entry.max) {
      const count = Number.isInteger(entry.count) && entry.count > 0 ? entry.count : 1;
      out[name] = { min: entry.min, max: entry.max, count };
    }
  }
  return out;
}

/** Adds one real use to the seen values. Returns a new object. */
export function recordSeenNerve(seen, { itemName, nerve }) {
  const before = seen[itemName];
  const entry = before
    ? {
        min: Math.min(before.min, nerve),
        max: Math.max(before.max, nerve),
        count: before.count + 1,
      }
    : { min: nerve, max: nerve, count: 1 };
  return { ...seen, [itemName]: entry };
}

/** "Bottle of Saké" and "Bottle of Sake" both become "bottle of sake". */
export function normalizeItemName(name) {
  return String(name ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/**
 * @param {string} itemName  As Torn shows it, e.g. "Bottle of Beer".
 * @returns {{ min: number, max: number } | null}
 */
export function nerveFor(itemName) {
  return NERVE_ITEMS[normalizeItemName(itemName)] ?? null;
}

/**
 * @param {string | null} qtyText  Torn's quantity text, e.g. "x907", "907" or "".
 * @returns {number}  0 when there is no number (Torn hides "x1").
 */
export function parseQuantity(qtyText) {
  const match = String(qtyText ?? '').match(/(\d[\d,]*)/);
  return match ? Number(match[1].replace(/,/g, '')) : 0;
}

function formatRange(min, max) {
  return min === max ? String(min) : `${min}–${max}`;
}

/**
 * Label shown after the item name, e.g. "+1 N each · 907 N total" or "+8–12 N".
 * @param {{ min: number, max: number }} nerve
 * @param {number} quantity  How many you own; totals show from 2 up.
 */
export function formatNerveLabel(nerve, quantity) {
  const each = `+${formatRange(nerve.min, nerve.max)} N`;
  if (quantity < 2) {
    return each;
  }
  const total = formatRange(nerve.min * quantity, nerve.max * quantity);
  return `${each} each · ${total} N total`;
}
