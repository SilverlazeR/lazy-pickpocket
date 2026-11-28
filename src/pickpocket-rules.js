// Pure pickpocket decisions: no DOM, no storage. Everything here is unit tested.
// Sources: Pickpocket J.A.R.V.I.S. (tiers, levels) and Lazy Crimes (avoid lists), merged.

/** @typedef {'ideal' | 'easy' | 'tooEasy' | 'tooHard' | 'unknown'} TargetQuality */

/**
 * @typedef {object} Settings
 * @property {boolean} color      Color the targets.
 * @property {number} min         Lowest difficulty level shown.
 * @property {number} max         Highest difficulty level shown.
 * @property {boolean} profit     Prefer the most profitable target on a tie.
 * @property {boolean} bigButton  Show the Lazy button large at the bottom of the screen.
 */

/** Skill tiers. A tier opens when crime skill reaches `start`. */
export const TIERS = [
  {
    name: 'Safe',
    start: 1,
    marks: [
      'Drunk man',
      'Drunk woman',
      'Homeless person',
      'Junkie',
      'Elderly man',
      'Elderly woman',
    ],
  },
  {
    name: 'Moderately unsafe',
    start: 10,
    marks: ['Laborer', 'Postal worker', 'Young man', 'Young woman', 'Student'],
  },
  { name: 'Unsafe', start: 35, marks: ['Classy lady', 'Rich kid', 'Sex worker', 'Thug'] },
  { name: 'Risky', start: 65, marks: ['Jogger', 'Businessman', 'Businesswoman', 'Gang member'] },
  { name: 'Dangerous', start: 90, marks: ['Cyclist'] },
  { name: 'Very dangerous', start: 100, marks: ['Mobster', 'Police officer'] },
];

/** Difficulty level per mark, used by the min/max filter. */
export const MARK_LEVELS = {
  'Drunk man': 100,
  'Drunk woman': 100,
  'Elderly man': 100,
  'Elderly woman': 100,
  'Homeless person': 100,
  Junkie: 100,
  'Classy lady': 150,
  Laborer: 150,
  'Postal worker': 150,
  'Young man': 150,
  'Young woman': 150,
  Student: 150,
  'Rich kid': 200,
  'Sex worker': 200,
  Thug: 200,
  Businessman: 250,
  Businesswoman: 250,
  Jogger: 250,
  'Gang member': 250,
  Mobster: 250,
  Cyclist: 300,
  'Police officer': 350,
};

export const LEVEL_STEPS = [100, 150, 200, 250, 300, 350];

/** Body types that usually fail. Matched on the start of the word ("Heavy" catches "Heavyset"). */
export const AVOID_BUILD = {
  Businessman: ['Skinny'],
  Businesswoman: ['Heavy'],
  'Drunk man': ['Muscular'],
  'Gang member': ['Muscular'],
  Junkie: ['Muscular'],
  'Sex worker': ['Muscular'],
  Student: ['Athletic'],
  Thug: ['Muscular'],
};

/** Activities that usually fail. */
export const AVOID_ACTIVITY = {
  Businessman: ['Walking'],
  Businesswoman: ['Walking'],
  'Drunk man': ['Distracted'],
  'Drunk woman': ['Distracted'],
  'Homeless person': ['Loitering'],
  Junkie: ['Loitering'],
  Laborer: ['Distracted'],
  'Police officer': ['Walking'],
  'Sex worker': ['Distracted'],
  Thug: ['Loitering', 'Walking'],
};

/** Activity icon sprite offsets (y, px). Used when a narrow layout shows only the icon. */
export const ACTIVITY_ICON_OFFSETS = {
  0: 'Cycling',
  '-34': 'Distracted',
  '-102': 'Listening to music',
  '-136': 'Loitering',
  '-170': 'On Phone',
  '-204': 'Running',
  '-238': 'Soliciting',
  '-272': 'Stumbling',
  '-306': 'Walking',
  '-340': 'Begging',
};

export const QUALITY_RANK = { ideal: 3, easy: 2, tooEasy: 1 };

export const DEFAULT_SETTINGS = Object.freeze({
  color: true,
  min: 100,
  max: 350,
  profit: false,
  bigButton: false,
});

export const DEFAULT_NERVE_COST = 5;

// Longest names first so "Drunk woman" is never read as "Drunk man".
const MARK_NAMES_LONGEST_FIRST = Object.keys(MARK_LEVELS).sort((a, b) => b.length - a.length);

/**
 * @param {string} titleText  e.g. "Elderly woman (100)" or "Police officer 5m 10s"
 * @returns {string | null}
 */
export function findMarkName(titleText) {
  const text = String(titleText ?? '').trim();
  return MARK_NAMES_LONGEST_FIRST.find((name) => text.startsWith(name)) ?? null;
}

/**
 * @param {string | null} label  e.g. "Crime skill: 76 (81%), No demoralization"
 * @returns {number | null}
 */
export function parseSkill(label) {
  const match = String(label ?? '').match(/skill:\s*(\d+(?:\.\d+)?)/i);
  return match ? Number(match[1]) : null;
}

/**
 * @param {string | null} text  e.g. "129/70"
 * @returns {number | null}
 */
export function parseNerve(text) {
  const match = String(text ?? '').match(/^\s*(\d+)/);
  return match ? Number(match[1]) : null;
}

/**
 * @param {string | null} buttonText  Torn's button text, e.g. "PICKPOCKET 5" or "Pickpocket5"
 * @returns {number}
 */
export function parseNerveCost(buttonText) {
  const match = String(buttonText ?? '').match(/(\d+)\s*$/);
  const cost = match ? Number(match[1]) : NaN;
  return cost > 0 ? cost : DEFAULT_NERVE_COST;
}

/**
 * @param {string | null} physicalText  e.g. `Average 5'0" 158 lbs`
 * @returns {string}
 */
export function parseBuild(physicalText) {
  return (
    String(physicalText ?? '')
      .trim()
      .split(/\s+/)[0] ?? ''
  );
}

/**
 * @param {string | null} activityText  e.g. "Walking15s" or "On Phone9s"
 * @returns {string}
 */
export function parseActivity(activityText) {
  const match = String(activityText ?? '').match(/^[A-Za-z ]+/);
  return match ? match[0].trim() : '';
}

/**
 * @param {string | null} backgroundPosition  Computed CSS, e.g. "0% -306px"
 * @returns {string}
 */
export function activityFromIconOffset(backgroundPosition) {
  const parts = String(backgroundPosition ?? '')
    .trim()
    .split(/\s+/);
  const y = Number.parseFloat(parts[1] ?? parts[0]);
  if (Number.isNaN(y)) {
    return '';
  }
  return ACTIVITY_ICON_OFFSETS[String(Math.round(y))] ?? '';
}

/**
 * How well a mark's tier fits the player's skill.
 * @param {string} markName
 * @param {number | null} skill
 * @returns {TargetQuality}
 */
export function rateTier(markName, skill) {
  const tierIndex = TIERS.findIndex((tier) => tier.marks.includes(markName));
  if (skill === null || !Number.isFinite(skill) || tierIndex === -1) {
    return 'unknown';
  }
  const topOpenTier = TIERS.reduce(
    (top, tier, i) => (Math.floor(skill) >= tier.start ? i : top),
    0,
  );
  if (tierIndex > topOpenTier) {
    return 'tooHard';
  }
  if (tierIndex === topOpenTier) {
    return 'ideal';
  }
  return tierIndex === topOpenTier - 1 ? 'easy' : 'tooEasy';
}

/** @param {string} markName @param {string} build */
export function isAvoidedBuild(markName, build) {
  return Boolean(build) && (AVOID_BUILD[markName] ?? []).some((bad) => build.startsWith(bad));
}

/** @param {string} markName @param {string} activity */
export function isAvoidedActivity(markName, activity) {
  return Boolean(activity) && (AVOID_ACTIVITY[markName] ?? []).includes(activity);
}

/**
 * @param {{ markName: string, build: string, activity: string, skill: number | null }} target
 * @returns {{ tier: TargetQuality, quality: TargetQuality, hasBadBuild: boolean, hasBadActivity: boolean }}
 */
export function rateTarget({ markName, build, activity, skill }) {
  const tier = rateTier(markName, skill);
  const hasBadBuild = isAvoidedBuild(markName, build);
  const hasBadActivity = isAvoidedActivity(markName, activity);
  const quality = hasBadBuild || hasBadActivity ? 'tooHard' : tier;
  return { tier, quality, hasBadBuild, hasBadActivity };
}

/**
 * @param {string} markName
 * @param {Settings} settings
 */
export function isOutsideLevelRange(markName, settings) {
  const level = MARK_LEVELS[markName];
  return level < settings.min || level > settings.max;
}

/**
 * Best target: highest quality, then most profit (when enabled and known), then Torn's list order.
 * @template {{ quality: TargetQuality, isReady: boolean, isFilteredOut: boolean, profit: number | null }} T
 * @param {T[]} targets
 * @param {{ preferProfit: boolean }} options
 * @returns {T | null}
 */
export function pickBestTarget(targets, { preferProfit }) {
  const usable = targets.filter((t) => t.isReady && !t.isFilteredOut && QUALITY_RANK[t.quality]);
  let best = null;
  for (const target of usable) {
    if (best === null || isBetterTarget(target, best, preferProfit)) {
      best = target;
    }
  }
  return best;
}

function isBetterTarget(candidate, current, preferProfit) {
  const rankDiff = QUALITY_RANK[candidate.quality] - QUALITY_RANK[current.quality];
  if (rankDiff !== 0) {
    return rankDiff > 0;
  }
  return preferProfit && (candidate.profit ?? -Infinity) > (current.profit ?? -Infinity);
}

/**
 * Validates saved settings (outside input). Unknown or bad values fall back to defaults.
 * @param {unknown} raw
 * @returns {Settings}
 */
export function normalizeSettings(raw) {
  const input = raw !== null && typeof raw === 'object' ? raw : {};
  const pickBool = (key) => (typeof input[key] === 'boolean' ? input[key] : DEFAULT_SETTINGS[key]);
  const pickLevel = (key) =>
    LEVEL_STEPS.includes(input[key]) ? input[key] : DEFAULT_SETTINGS[key];

  const settings = {
    color: pickBool('color'),
    profit: pickBool('profit'),
    bigButton: pickBool('bigButton'),
    min: pickLevel('min'),
    max: pickLevel('max'),
  };
  if (settings.min > settings.max) {
    settings.min = DEFAULT_SETTINGS.min;
    settings.max = DEFAULT_SETTINGS.max;
  }
  return settings;
}
