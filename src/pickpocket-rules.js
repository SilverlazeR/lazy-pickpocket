// Pure pickpocket decisions: no DOM, no storage. Everything here is unit tested.
// Tier and combo data: community consensus (TornTools pickpocketing filter, Korbrm's and
// Galaaz86's color scripts, Faction Training Playbook chart), checked 11-28-2026.
// Avoid lists started from Pickpocket J.A.R.V.I.S. and Lazy Crimes, merged.

/** @typedef {'ideal' | 'easy' | 'tooEasy' | 'tooHard' | 'unknown'} TargetQuality */
/** @typedef {'off' | 'slim' | 'pig'} MeritMode */

/**
 * @typedef {object} Settings
 * @property {boolean} color        Color the targets.
 * @property {number} min           Lowest difficulty level picked (others are dimmed).
 * @property {number} max           Highest difficulty level picked.
 * @property {boolean} profit       Prefer the most profitable target on a tie.
 * @property {boolean} bigButton    Show the Lazy Pick button large at the bottom of the screen.
 * @property {boolean} unique       Highlight unique-outcome targets and let Lazy Pick prefer them.
 * @property {MeritMode} meritMode  Merit hunt: Slim Pickings (skinny) or Pig Rustler (running police).
 * @property {boolean} lockRisky    Block Torn's button on "skip" targets until the row is unlocked.
 * @property {boolean} cyclistRing  Ring Cyclist rows (no sound: Torn's rules forbid alerts).
 * @property {string[]} dimBuilds   Body types to dim and never pick.
 * @property {boolean} showGain     Show the skill gained on a row after an attempt.
 * @property {boolean} trackStats   Keep success/loot stats in this browser.
 * @property {boolean} panelOpen    Settings box open (false = minimized to its title line).
 * @property {boolean} statsOpen    Stats section open inside the settings box.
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
    marks: ['Classy lady', 'Laborer', 'Postal worker', 'Young man', 'Young woman', 'Student'],
  },
  { name: 'Unsafe', start: 35, marks: ['Rich kid', 'Sex worker', 'Thug'] },
  {
    name: 'Risky',
    start: 65,
    marks: ['Jogger', 'Businessman', 'Businesswoman', 'Gang member', 'Mobster'],
  },
  { name: 'Dangerous', start: 80, marks: ['Cyclist'] },
  { name: 'Very dangerous', start: 100, marks: ['Police officer'] },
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
export const BUILDS = ['Skinny', 'Average', 'Athletic', 'Muscular', 'Heavyset'];
export const MERIT_MODES = ['off', 'slim', 'pig'];

/** Marks the Playbook says to skip whatever your skill (Pig Rustler mode is the one exception). */
export const ALWAYS_AVOID = ['Police officer', 'Mobster'];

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

/** Combos the Playbook rates as the best way to hit a mark. `any` = every activity/build. */
export const GOOD_COMBOS = {
  'Elderly man': { activities: ['Walking'] },
  'Elderly woman': { activities: ['Walking'] },
  'Young man': { any: true },
  'Young woman': { activities: ['On Phone'] },
  Student: { activities: ['On Phone'] },
  'Sex worker': { activities: ['On Phone'] },
  'Classy lady': { builds: ['Heavy'] },
  Thug: { activities: ['Running'] },
  Jogger: { activities: ['Walking'] },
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

/** Lazy Pick skips targets about to walk off; one click plus Torn's reply takes a moment. */
export const MIN_SECONDS_LEFT = 3;

export const DEFAULT_SETTINGS = Object.freeze({
  color: true,
  min: 100,
  max: 350,
  profit: false,
  bigButton: false,
  unique: true,
  meritMode: 'off',
  lockRisky: false,
  cyclistRing: true,
  dimBuilds: Object.freeze([]),
  showGain: true,
  trackStats: true,
  panelOpen: false,
  statsOpen: false,
});

export const DEFAULT_NERVE_COST = 5;

// Longest names first so "Drunk woman" is never read as "Drunk man".
const MARK_NAMES_LONGEST_FIRST = Object.keys(MARK_LEVELS).sort((a, b) => b.length - a.length);

// ---------------------------------------------------------------------------
// Reading Torn text
// ---------------------------------------------------------------------------

/**
 * @param {string} titleText  e.g. "Elderly woman (100)" or "Police officer 5m 10s"
 * @returns {string | null}
 */
export function findMarkName(titleText) {
  const text = String(titleText ?? '').trim();
  return MARK_NAMES_LONGEST_FIRST.find((name) => text.startsWith(name)) ?? null;
}

/**
 * Whole skill level only.
 * @param {string | null} label  e.g. "Crime skill: 76 (81%), No demoralization"
 * @returns {number | null}
 */
export function parseSkill(label) {
  const match = String(label ?? '').match(/skill:\s*(\d+(?:\.\d+)?)/i);
  return match ? Number(match[1]) : null;
}

/**
 * Skill including progress through the level: "76 (81%)" → 76.81.
 * @param {string | null} label
 * @returns {number | null}
 */
export function parseSkillProgress(label) {
  const match = String(label ?? '').match(/skill:\s*(\d+)(?:\s*\((\d+(?:\.\d+)?)%\))?/i);
  if (!match) {
    return null;
  }
  const percent = match[2] === undefined ? 0 : Number(match[2]);
  return Math.round((Number(match[1]) + percent / 100) * 100) / 100;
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
 * Seconds left on a target's countdown, e.g. "16s" → 16, "1m 2s" → 62.
 * @param {string | null} clockText
 * @returns {number | null}  null when there is no readable timer.
 */
export function parseSecondsLeft(clockText) {
  const text = String(clockText ?? '').trim();
  const match = text.match(/^(?:(\d+)\s*m)?\s*(?:(\d+)\s*s)?$/);
  if (!text || !match || (match[1] === undefined && match[2] === undefined)) {
    return null;
  }
  return Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0);
}

/**
 * Torn's button label after an attempt or when the target leaves.
 * @param {string | null} ariaLabel  e.g. "You have already picked this target"
 * @returns {'picked' | 'lost' | null}
 */
export function parseTargetState(ariaLabel) {
  const label = String(ariaLabel ?? '').toLowerCase();
  if (label.includes('already picked')) {
    return 'picked';
  }
  if (label.includes('lost')) {
    return 'lost';
  }
  return null;
}

/**
 * Reads Torn's result box after an attempt.
 * @param {{ title: string | null, text: string | null, itemNames: string[] }} outcome
 *   `title` is the big result word (e.g. "SUCCESS"), `text` the whole box, `itemNames` from item images.
 * @returns {{ result: 'success' | 'fail', cash: number, items: string[] } | null}
 */
export function parseOutcome({ title, text, itemNames }) {
  const word = String(title ?? '')
    .trim()
    .toLowerCase();
  if (!word) {
    return null;
  }
  const cashMatches = String(text ?? '').match(/\$\s?[\d,]+/g) ?? [];
  const cash = cashMatches.reduce((sum, m) => sum + Number(m.replace(/[^\d]/g, '')), 0);
  return {
    result: word.includes('success') ? 'success' : 'fail',
    cash,
    items: (itemNames ?? []).map((name) => String(name).trim()).filter(Boolean),
  };
}

// ---------------------------------------------------------------------------
// Rating targets
// ---------------------------------------------------------------------------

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

/** @param {string} markName @param {string} build @param {string} activity */
export function isGoodCombo(markName, build, activity) {
  const combo = GOOD_COMBOS[markName];
  if (!combo) {
    return false;
  }
  if (combo.any) {
    return true;
  }
  const buildOk = (combo.builds ?? []).some((good) => Boolean(build) && build.startsWith(good));
  return buildOk || (combo.activities ?? []).includes(activity);
}

/** Pig Rustler merit: a police officer who is running. */
export function isPigRustlerTarget(markName, activity) {
  return markName === 'Police officer' && activity === 'Running';
}

/**
 * @param {{ markName: string, build: string, activity: string, skill: number | null }} target
 */
export function rateTarget({ markName, build, activity, skill }) {
  const tier = rateTier(markName, skill);
  const hasBadBuild = isAvoidedBuild(markName, build);
  const hasBadActivity = isAvoidedActivity(markName, activity);
  const isAlwaysAvoided = ALWAYS_AVOID.includes(markName);
  const isSkipped = hasBadBuild || hasBadActivity || isAlwaysAvoided;
  return {
    tier,
    quality: isSkipped ? 'tooHard' : tier,
    hasBadBuild,
    hasBadActivity,
    isAlwaysAvoided,
    isGoodCombo: !isSkipped && isGoodCombo(markName, build, activity),
  };
}

/**
 * Whether the settings take this target out of Lazy Pick's choices (it is dimmed on the page).
 * @param {{ markName: string, build: string }} target
 * @param {Settings} settings
 */
export function isFilteredOut({ markName, build }, settings) {
  const level = MARK_LEVELS[markName];
  if (level < settings.min || level > settings.max) {
    return true;
  }
  if (settings.dimBuilds.some((dim) => Boolean(build) && build.startsWith(dim))) {
    return true;
  }
  return settings.meritMode === 'slim' && !build.startsWith('Skinny');
}

/** Kept for callers that only need the level range. */
export function isOutsideLevelRange(markName, settings) {
  const level = MARK_LEVELS[markName];
  return level < settings.min || level > settings.max;
}

// ---------------------------------------------------------------------------
// Picking
// ---------------------------------------------------------------------------

/**
 * @typedef {object} Candidate
 * @property {TargetQuality} quality
 * @property {boolean} isReady
 * @property {boolean} isFilteredOut
 * @property {number | null} profit
 * @property {boolean} [isGoodCombo]
 * @property {boolean} [hasUnique]
 * @property {boolean} [isMeritTarget]
 * @property {number | null} [secondsLeft]
 */

function isUsable(target) {
  if (!target.isReady || target.isFilteredOut) {
    return false;
  }
  if (target.secondsLeft !== null && target.secondsLeft !== undefined) {
    if (target.secondsLeft < MIN_SECONDS_LEFT) {
      return false;
    }
  }
  return Boolean(target.isMeritTarget || QUALITY_RANK[target.quality]);
}

/** Ordered tie-breakers: a positive number means `a` is better. */
function compareTargets(a, b, { preferProfit, preferUnique }) {
  const flags = [
    (t) => Boolean(t.isMeritTarget),
    (t) => (QUALITY_RANK[t.quality] ?? 0) / 10,
    (t) => preferUnique && Boolean(t.hasUnique),
    (t) => Boolean(t.isGoodCombo),
  ];
  for (const flag of flags) {
    const diff = Number(flag(a)) - Number(flag(b));
    if (diff !== 0) {
      return diff;
    }
  }
  return preferProfit ? (a.profit ?? -Infinity) - (b.profit ?? -Infinity) : 0;
}

/**
 * Best target: merit target first, then quality, then unique star (when on), then good combo,
 * then most profit (when on), then Torn's list order.
 * @template {Candidate} T
 * @param {T[]} targets
 * @param {{ preferProfit: boolean, preferUnique?: boolean }} options
 * @returns {T | null}
 */
export function pickBestTarget(targets, { preferProfit, preferUnique = false }) {
  let best = null;
  for (const target of targets.filter(isUsable)) {
    if (best === null || compareTargets(target, best, { preferProfit, preferUnique }) > 0) {
      best = target;
    }
  }
  return best;
}

/**
 * Whether Torn's Pickpocket button should be locked on this row.
 * @param {{ quality: TargetQuality, isMeritTarget?: boolean }} target
 * @param {Settings} settings
 */
export function shouldLockTarget(target, settings) {
  return settings.lockRisky && target.quality === 'tooHard' && !target.isMeritTarget;
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

/**
 * Validates saved settings (outside input). Unknown or bad values fall back to defaults.
 * @param {unknown} raw
 * @returns {Settings}
 */
export function normalizeSettings(raw) {
  const input = raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const pickBool = (key) => (typeof input[key] === 'boolean' ? input[key] : DEFAULT_SETTINGS[key]);
  const pickLevel = (key) =>
    LEVEL_STEPS.includes(input[key]) ? input[key] : DEFAULT_SETTINGS[key];

  const settings = {
    color: pickBool('color'),
    profit: pickBool('profit'),
    bigButton: pickBool('bigButton'),
    unique: pickBool('unique'),
    lockRisky: pickBool('lockRisky'),
    cyclistRing: pickBool('cyclistRing'),
    showGain: pickBool('showGain'),
    trackStats: pickBool('trackStats'),
    panelOpen: pickBool('panelOpen'),
    statsOpen: pickBool('statsOpen'),
    meritMode: MERIT_MODES.includes(input.meritMode) ? input.meritMode : DEFAULT_SETTINGS.meritMode,
    dimBuilds: Array.isArray(input.dimBuilds)
      ? BUILDS.filter((build) => input.dimBuilds.includes(build))
      : [],
    min: pickLevel('min'),
    max: pickLevel('max'),
  };
  if (settings.min > settings.max) {
    settings.min = DEFAULT_SETTINGS.min;
    settings.max = DEFAULT_SETTINGS.max;
  }
  return settings;
}
