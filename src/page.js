// Page side: colors Torn's pickpocket list, runs the Lazy Pick button, and records attempts.
// One click on Lazy Pick = one click on one Torn "Pickpocket" button. Nothing repeats by itself.
// Nothing makes sound or alerts: Torn's rules forbid scripts that "generate alerts".

import {
  DEFAULT_SETTINGS,
  MARK_LEVELS,
  normalizeSettings,
  pickBestTarget,
  shouldLockTarget,
} from './pickpocket-rules.js';
import { emptyStats, normalizeStats, recordAttempt, skillGainBetween } from './pickpocket-stats.js';
import {
  SELECTORS,
  find,
  isOnPickpocketPage,
  readNerveShortfall,
  readOutcome,
  readSkillProgress,
  readTarget,
  readTargets,
  readSkill,
} from './page-read.js';
import { COLORS, QUALITY_WORDS, createPanel, renderStats } from './page-panel.js';
import { STYLES } from './page-styles.js';
import { isOnItemsPage, startItemsPage } from './items-page.js';
import { removeApiKey, setKeyBoxHidden } from './api-key-store.js';

const LOG_TAG = '[LazyPP]';
const SETTINGS_KEY = 'lazyPickpocket.settings';
const STATS_KEY = 'lazyPickpocket.stats';
const PAGE_CHECK_INTERVAL_MS = 300;
const DOUBLE_TAP_GUARD_MS = 350;
const SKILL_SETTLE_MS = 2500; // Torn can update the skill bar a moment after the result
const ATTEMPT_TIMEOUT_MS = 15000;

// ---------------------------------------------------------------------------
// Storage (validated on load; failures are logged, never thrown)
// ---------------------------------------------------------------------------

function loadJson(key, normalize, fallback) {
  try {
    return normalize(JSON.parse(localStorage.getItem(key) ?? 'null'));
  } catch (error) {
    console.warn(LOG_TAG, `Could not read ${key}, using defaults.`, error);
    return fallback();
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(LOG_TAG, `Could not save ${key}; it will reset on reload.`, error);
  }
}

// ---------------------------------------------------------------------------
// Drawing on Torn's rows
// ---------------------------------------------------------------------------

function setText(node, text) {
  // Only write when changed, so our own edits do not wake the page watcher again.
  if (node.textContent !== text) {
    node.textContent = text;
  }
}

function ensureChild(parent, className, tag = 'span') {
  let child = find(`.${className}`, parent);
  if (!child) {
    child = document.createElement(tag);
    child.className = className;
    parent.append(child);
  }
  return child;
}

function describeTarget(target, { settings, gainText }) {
  const parts = [String(MARK_LEVELS[target.markName]), QUALITY_WORDS[target.quality]];
  if (target.isMeritTarget) {
    parts.push('🐷 merit');
  }
  if (target.isGoodCombo) {
    parts.push('✓');
  }
  if (settings.unique && target.hasUnique) {
    parts.push('★ unique');
  }
  if (target.state) {
    parts.push(target.state);
  }
  if (settings.showGain && gainText) {
    parts.push(gainText);
  }
  // The words mean the verdict never depends on color alone.
  return ` (${parts.join(' · ')})`;
}

function drawColors(target, isColorOn) {
  const pick = (isWanted, color) => (isColorOn && isWanted ? color : '');
  target.titleEl.style.color = pick(true, COLORS[target.tier]);
  if (target.buildEl) {
    target.buildEl.style.color = pick(target.hasBadBuild, COLORS.tooHard);
  }
  if (target.activityEl) {
    target.activityEl.style.color = pick(target.hasBadActivity, COLORS.tooHard);
  }
  const section = find(SELECTORS.commitSection, target.option);
  if (section) {
    const quality = target.isMeritTarget ? 'ideal' : target.quality;
    section.style.backgroundColor = pick(true, COLORS[quality]);
  }
}

function drawLock(target, isLocked, onUnlock) {
  const existing = find('.lazy-pickpocket-target__lock', target.titleEl);
  if (!isLocked) {
    existing?.remove();
    return;
  }
  if (!existing) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'lazy-pickpocket-target__lock';
    button.textContent = '🔒';
    button.setAttribute('aria-label', `Unlock ${target.markName} so its Pickpocket button works`);
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      onUnlock(target.option);
    });
    target.titleEl.append(button);
  }
}

function drawRow(target, { best, settings, gainText, isLocked, onUnlock }) {
  const classes = target.option.classList;
  // Dim instead of hide: Torn's list keeps a fixed slot per row, so hiding leaves blank gaps.
  classes.toggle('lazy-pickpocket-target--filtered', target.isFilteredOut);
  classes.toggle('lazy-pickpocket-target--next', target === best);
  classes.toggle('lazy-pickpocket-target--unique', settings.unique && target.hasUnique);
  classes.toggle(
    'lazy-pickpocket-target--cyclist',
    settings.cyclistRing && target.markName === 'Cyclist' && !target.state,
  );
  classes.toggle('lazy-pickpocket-target--locked', isLocked);
  setText(
    ensureChild(target.titleEl, 'lazy-pickpocket-target__level'),
    describeTarget(target, { settings, gainText }),
  );
  drawLock(target, isLocked, onUnlock);
  drawColors(target, settings.color);
}

// ---------------------------------------------------------------------------
// Lazy Pick button
// ---------------------------------------------------------------------------

function createButton(className, text) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = text;
  return button;
}

function createControls(settings, { onChange, onLazy }) {
  const bar = document.createElement('div');
  bar.className = 'lazy-pickpocket';
  // torn-btn is Torn's own button class, so it looks native to the page.
  const lazyButton = createButton('torn-btn lazy-pickpocket__lazy', 'Lazy Pick');
  lazyButton.addEventListener('click', onLazy);
  const gearButton = createButton('lazy-pickpocket__gear', '⚙');
  gearButton.setAttribute('aria-label', 'Lazy Pickpocket settings and stats');
  gearButton.setAttribute('aria-controls', 'lazy-pickpocket-settings');
  const { panel, statsArea } = createPanel(settings, onChange);
  const syncExpanded = () => gearButton.setAttribute('aria-expanded', String(panel.open));
  syncExpanded();
  panel.addEventListener('toggle', syncExpanded);
  gearButton.addEventListener('click', () => {
    panel.open = !panel.open; // fires 'toggle', which saves the open/closed state
  });
  bar.append(lazyButton, gearButton);
  return { bar, panel, statsArea, lazyButton };
}

function describeNext(best, skill) {
  const skillText = skill === null ? '' : ` (skill ${skill})`;
  const why = best.isMeritTarget ? 'merit target' : QUALITY_WORDS[best.quality];
  return `Lazy Pick: next is ${best.markName}, ${why}${skillText}`;
}

function drawLazyButton(lazyButton, { best, skill, isLowNerve, isBig }) {
  const isOff = !best || isLowNerve;
  lazyButton.classList.toggle('lazy-pickpocket__lazy--off', isOff);
  lazyButton.classList.toggle('lazy-pickpocket__lazy--big', isBig);
  lazyButton.setAttribute('aria-disabled', String(isOff));
  let description = 'Lazy Pick: no good target right now';
  if (isLowNerve) {
    description = 'Lazy Pick: not enough nerve';
  } else if (best) {
    description = describeNext(best, skill);
  }
  lazyButton.title = description;
  lazyButton.setAttribute('aria-label', description);
}

function shake(node) {
  node.classList.remove('lazy-pickpocket--shake');
  void node.offsetWidth; // restart the animation
  node.classList.add('lazy-pickpocket--shake');
}

// ---------------------------------------------------------------------------
// Attempts: watch clicks on Torn's buttons (ours or the player's) and read the result
// ---------------------------------------------------------------------------

/**
 * @param {{ getSettings: () => object, onRecorded: (attempt: object) => void,
 *   requestPaint: () => void }} hooks
 */
function createAttemptTracker({ getSettings, onRecorded, requestPaint }) {
  const pending = new Map(); // option element → attempt in progress
  const gains = new Map(); // target signature → "+0.05 skill"

  function start(option) {
    const target = readTarget(option, readSkill(), getSettings());
    if (!target || pending.has(option)) {
      return;
    }
    pending.set(option, { target, skillBefore: readSkillProgress(), startedAt: Date.now() });
  }

  function finish(option, attempt) {
    pending.delete(option);
    const skillGain = skillGainBetween(attempt.skillBefore, readSkillProgress());
    if (skillGain !== null) {
      gains.set(attempt.target.signature, `+${skillGain.toFixed(2)} skill`);
    }
    const { markName, build, activity } = attempt.target;
    onRecorded({ markName, build, activity, ...attempt.outcome, skillGain });
  }

  function check() {
    const now = Date.now();
    for (const [option, attempt] of pending) {
      attempt.outcome ??= readOutcome(option);
      if (!attempt.outcome) {
        if (now - attempt.startedAt > ATTEMPT_TIMEOUT_MS) {
          pending.delete(option); // no result ever showed; drop it rather than guess
        }
        continue;
      }
      attempt.outcomeAt ??= now;
      const skillMoved = readSkillProgress() !== attempt.skillBefore;
      if (skillMoved || now - attempt.outcomeAt >= SKILL_SETTLE_MS) {
        finish(option, attempt);
      } else if (!attempt.isRecheckQueued) {
        attempt.isRecheckQueued = true; // one repaint later in case the page goes quiet
        window.setTimeout(requestPaint, SKILL_SETTLE_MS);
      }
    }
  }

  return { start, check, gainFor: (signature) => gains.get(signature) };
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function createListWatcher(onChange) {
  let observer = null;
  let watchedRoot = null;
  return {
    watch() {
      const root = find(SELECTORS.crimeRoot);
      if (!root || root === watchedRoot) {
        return;
      }
      observer?.disconnect();
      watchedRoot = root;
      observer = new MutationObserver(onChange);
      observer.observe(root, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['class', 'disabled', 'aria-disabled', 'aria-label'],
      });
      onChange();
    },
    stop() {
      observer?.disconnect();
      observer = null;
      watchedRoot = null;
    },
  };
}

function createState() {
  const state = {
    settings: loadJson(SETTINGS_KEY, normalizeSettings, () => ({ ...DEFAULT_SETTINGS })),
    stats: loadJson(STATS_KEY, normalizeStats, emptyStats),
    unlocked: new Map(), // option element → signature the player unlocked
    controls: null,
  };
  state.isLocked = (target) =>
    shouldLockTarget(target, state.settings) &&
    state.unlocked.get(target.option) !== target.signature;
  return state;
}

function paintList(state, tracker, onUnlock) {
  tracker.check();
  const { settings, controls } = state;
  const { skill, targets } = readTargets(settings);
  const best = pickBestTarget(targets, {
    preferProfit: settings.profit,
    preferUnique: settings.unique,
  });
  for (const target of targets) {
    const gainText = tracker.gainFor(target.signature);
    drawRow(target, { best, settings, gainText, isLocked: state.isLocked(target), onUnlock });
  }
  drawLazyButton(controls.lazyButton, {
    best,
    skill,
    isLowNerve: readNerveShortfall(),
    isBig: settings.bigButton,
  });
}

/** Clicks Torn's button for the best target. Returns false (and shakes the button) when there is none. */
function commitBestTarget(settings, lazyButton) {
  const { targets } = readTargets(settings);
  const best = pickBestTarget(targets, {
    preferProfit: settings.profit,
    preferUnique: settings.unique,
  });
  if (!best || readNerveShortfall()) {
    shake(lazyButton);
    return false;
  }
  best.button.click();
  return true;
}

/** Keeps attempt stats in memory and storage, and redraws the stats view. */
function createStatsKeeper(state) {
  function refresh() {
    if (state.controls) {
      renderStats(state.controls.statsArea, state.stats, reset);
    }
  }
  function reset() {
    state.stats = emptyStats();
    saveJson(STATS_KEY, state.stats);
    refresh();
  }
  function record(attempt) {
    if (state.settings.trackStats) {
      state.stats = recordAttempt(state.stats, attempt);
      saveJson(STATS_KEY, state.stats);
      refresh();
    }
  }
  return { record, refresh };
}

/**
 * Capture-phase click handler for Torn's Pickpocket buttons. It runs before Torn's own
 * handler, so a locked row's click never reaches Torn. Other clicks start attempt tracking.
 */
function createClickGuard(tracker) {
  return function onAnyClick(event) {
    const button = event.target.closest?.(SELECTORS.commitButton);
    const option = button?.closest('.crime-option');
    if (!option || !isOnPickpocketPage()) {
      return;
    }
    if (option.classList.contains('lazy-pickpocket-target--locked')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      shake(option);
      return;
    }
    tracker.start(option);
  };
}

/**
 * Puts the Lazy Pick controls into Torn's title bar while the pickpocket page is open, and takes
 * them out when it is not. Torn's crimes page is a single-page app, so this runs on a timer.
 */
function createPageCheck(state, { listWatcher, onMount, createControlsForPage }) {
  function mount() {
    const titleBar = find(SELECTORS.titleBar);
    if (!titleBar) {
      return false;
    }
    state.controls = createControlsForPage();
    titleBar.insertBefore(state.controls.bar, titleBar.children[1] ?? null);
    titleBar.after(state.controls.panel);
    onMount();
    return true;
  }

  function unmount() {
    listWatcher.stop();
    state.controls?.bar.remove();
    state.controls?.panel.remove();
    state.controls = null;
  }

  return function checkPage() {
    if (!isOnPickpocketPage()) {
      unmount();
      return;
    }
    if (state.controls && !document.body.contains(state.controls.bar)) {
      unmount();
    }
    if (state.controls || mount()) {
      listWatcher.watch();
    }
  };
}

function createApp() {
  const state = createState();
  let isPaintQueued = false;
  let blockClicksUntil = 0;
  const listWatcher = createListWatcher(queuePaint);
  const statsKeeper = createStatsKeeper(state);
  const tracker = createAttemptTracker({
    getSettings: () => state.settings,
    requestPaint: queuePaint,
    onRecorded: statsKeeper.record,
  });

  function unlock(option) {
    const target = readTarget(option, readSkill(), state.settings);
    if (target) {
      state.unlocked.set(option, target.signature);
      queuePaint();
    }
  }

  function queuePaint() {
    if (isPaintQueued || !state.controls) {
      return;
    }
    isPaintQueued = true;
    requestAnimationFrame(() => {
      isPaintQueued = false;
      try {
        if (state.controls) {
          paintList(state, tracker, unlock);
        }
      } catch (error) {
        console.warn(LOG_TAG, 'Could not update the pickpocket list.', error);
      }
    });
  }

  function onSettingChange(key, value) {
    state.settings = normalizeSettings({ ...state.settings, [key]: value });
    saveJson(SETTINGS_KEY, state.settings);
    queuePaint();
  }

  function onLazyClick(event) {
    event.preventDefault();
    if (Date.now() < blockClicksUntil) {
      return; // accidental double tap
    }
    if (commitBestTarget(state.settings, state.controls.lazyButton)) {
      blockClicksUntil = Date.now() + DOUBLE_TAP_GUARD_MS;
      queuePaint();
    }
  }

  const checkPage = createPageCheck(state, {
    listWatcher,
    onMount: statsKeeper.refresh,
    createControlsForPage: () =>
      createControls(state.settings, { onChange: onSettingChange, onLazy: onLazyClick }),
  });

  return { checkPage, onAnyClick: createClickGuard(tracker) };
}

/**
 * Script-manager menu (Tampermonkey or Violentmonkey: click its icon while on Torn). Lets players
 * remove their key or bring the key box back without uninstalling. Managers without menus
 * (Greasemonkey 4, Torn PDA) skip this; the same buttons are in the pickpocket settings.
 */
function registerMenu(onChange) {
  if (typeof GM_registerMenuCommand !== 'function') {
    return;
  }
  GM_registerMenuCommand('Remove my API key', () => {
    removeApiKey();
    onChange();
  });
  GM_registerMenuCommand('Show the API key box on the Items page', () => {
    setKeyBoxHidden(false);
    onChange();
  });
}

/** Starts the userscript. Called once by the built file. */
export function startLazyPickpocket() {
  if (window.lazyPickpocketStarted) {
    return;
  }
  window.lazyPickpocketStarted = true;
  if (isOnItemsPage()) {
    const itemsPage = startItemsPage();
    registerMenu(itemsPage.refresh);
    return;
  }
  registerMenu(() => {});
  const style = document.createElement('style');
  style.textContent = STYLES;
  document.head.append(style);

  const app = createApp();
  document.addEventListener('click', app.onAnyClick, true);
  // Runs for the life of the tab, same as Torn's own page; it only reads the URL when idle.
  window.setInterval(app.checkPage, PAGE_CHECK_INTERVAL_MS);
  window.addEventListener('hashchange', app.checkPage);
  app.checkPage();
  console.log(LOG_TAG, 'loaded');
}
