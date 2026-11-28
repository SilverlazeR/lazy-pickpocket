// Reads Torn's pickpocket page. Read-only: nothing here changes the page.
// Selectors match Torn's generated class names by prefix (e.g. "clock___VeAOy" → "clock___").

import {
  activityFromIconOffset,
  findMarkName,
  isFilteredOut,
  isPigRustlerTarget,
  parseActivity,
  parseBuild,
  parseNerve,
  parseNerveCost,
  parseOutcome,
  parseSecondsLeft,
  parseSkill,
  parseSkillProgress,
  parseTargetState,
  rateTarget,
} from './pickpocket-rules.js';

export const SELECTORS = {
  titleBar: '[class*="currentCrime__"] [class*="titleBar__"]',
  crimeRoot: '[class*="currentCrime__"]',
  option: '[class*="currentCrime__"] [class*="virtualItem__"] .crime-option',
  title: '[class*="titleAndProps"] > div',
  physical: '[class*="physicalProps"]',
  activity: '[class*="activity__"]',
  clock: '[class*="clock___"]',
  uniqueStar: '[class*="uniqueStar___"]',
  commitButton: '.commit-button',
  commitSection: '[class*="commitButtonSection"]',
  outcome: '[class*="outcomeWrapper"]',
  outcomeTitle: '[class*="outcomeReward"] [class*="title"]',
  outcomeItemImage: '[class*="itemCell"] img',
  skillBar: '[class*="progressFill__"]',
  nerve: '[class*="nerve__"] div > p:nth-of-type(2)',
};

export const find = (selector, root = document) => root.querySelector(selector);
export const findAll = (selector, root = document) => Array.from(root.querySelectorAll(selector));

export function isOnPickpocketPage() {
  return window.location.hash.startsWith('#/pickpocketing');
}

function readSkillLabel() {
  return find(SELECTORS.skillBar)?.getAttribute('aria-label') ?? null;
}

export function readSkill() {
  return parseSkill(readSkillLabel());
}

/** Skill with level progress, e.g. 76.81. */
export function readSkillProgress() {
  return parseSkillProgress(readSkillLabel());
}

export function readNerveShortfall() {
  const nerve = parseNerve(find(SELECTORS.nerve)?.textContent ?? null);
  const cost = parseNerveCost(
    find(`${SELECTORS.crimeRoot} ${SELECTORS.commitButton}`)?.textContent,
  );
  return nerve !== null && nerve < cost;
}

function readActivityName(activityEl) {
  const fromText = parseActivity(activityEl.textContent);
  if (fromText) {
    return fromText;
  }
  // Narrow layouts can show only the icon; read its sprite position instead.
  for (const node of [activityEl, ...findAll('*', activityEl)]) {
    const name = activityFromIconOffset(window.getComputedStyle(node).backgroundPosition);
    if (name) {
      return name;
    }
  }
  return '';
}

function isButtonReady(button) {
  return (
    Boolean(button) &&
    !button.classList.contains('disabled') &&
    button.getAttribute('aria-disabled') !== 'true' &&
    !button.disabled
  );
}

function readSecondsLeft(option) {
  const clock = find(SELECTORS.clock, option);
  if (!clock || clock.className.includes('hidden')) {
    return null;
  }
  return parseSecondsLeft(clock.textContent);
}

function readProfit(option) {
  const text = option.closest('[class*="virtualItem__"]')?.getAttribute('data-hf-value');
  const profit = text ? Number(text) : NaN;
  return Number.isFinite(profit) ? profit : null;
}

/** The parts of a row that identify one target (rows are reused for new targets). */
function readSignature(markName, buildEl) {
  return `${markName}|${buildEl?.textContent?.trim() ?? ''}`;
}

/**
 * @param {Element} option  One `.crime-option` row.
 * @param {number | null} skill
 * @param {import('./pickpocket-rules.js').Settings} settings
 */
export function readTarget(option, skill, settings) {
  const titleEl = find(SELECTORS.title, option);
  const markName = findMarkName(titleEl?.textContent);
  if (!markName) {
    return null;
  }
  const buildEl = find(SELECTORS.physical, option);
  const activityEl = find(SELECTORS.activity, option);
  const build = parseBuild(buildEl?.textContent);
  const activity = activityEl ? readActivityName(activityEl) : '';
  const button = find(SELECTORS.commitButton, option);

  return {
    ...rateTarget({ markName, build, activity, skill }),
    option,
    titleEl,
    buildEl,
    activityEl,
    button,
    markName,
    build,
    activity,
    signature: readSignature(markName, buildEl),
    state: parseTargetState(button?.getAttribute('aria-label')),
    isReady: isButtonReady(button),
    isFilteredOut: isFilteredOut({ markName, build }, settings),
    isMeritTarget: settings.meritMode === 'pig' && isPigRustlerTarget(markName, activity),
    hasUnique: findAll(SELECTORS.uniqueStar, option).length > 0,
    secondsLeft: readSecondsLeft(option),
    profit: readProfit(option),
  };
}

export function readTargets(settings) {
  const skill = readSkill();
  const targets = findAll(SELECTORS.option)
    .map((option) => readTarget(option, skill, settings))
    .filter(Boolean);
  return { skill, targets };
}

/**
 * The finished result for a row after an attempt, or null while there is none.
 * Torn puts the result box next to the row (same list item), not inside it.
 */
export function readOutcome(option) {
  const listItem = option.closest('[class*="virtualItem__"]') ?? option;
  const box = find(SELECTORS.outcome, listItem);
  const title = box ? (find(SELECTORS.outcomeTitle, box)?.textContent ?? '') : '';
  if (!title.trim()) {
    return null;
  }
  // Only the text after the result word: the story above it could mention money too.
  const boxText = box.innerText ?? box.textContent ?? '';
  const afterTitle = boxText.slice(boxText.lastIndexOf(title.trim()) + title.trim().length);
  return parseOutcome({
    title,
    text: afterTitle,
    itemNames: findAll(SELECTORS.outcomeItemImage, box).map((img) => img.getAttribute('alt')),
  });
}
