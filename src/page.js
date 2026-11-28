// Page side: reads Torn's pickpocket list, colors it, and runs the Lazy button.
// One click on Lazy = one click on one Torn "Pickpocket" button. Nothing repeats by itself.

import {
  DEFAULT_SETTINGS,
  LEVEL_STEPS,
  activityFromIconOffset,
  findMarkName,
  isOutsideLevelRange,
  MARK_LEVELS,
  normalizeSettings,
  parseActivity,
  parseBuild,
  parseNerve,
  parseNerveCost,
  parseSkill,
  pickBestTarget,
  rateTarget,
} from './pickpocket-rules.js';

const LOG_TAG = '[LazyPP]';
const SETTINGS_KEY = 'lazyPickpocket.settings';
const PAGE_CHECK_INTERVAL_MS = 300;
const DOUBLE_TAP_GUARD_MS = 350;

const COLORS = {
  ideal: '#40AB24',
  easy: '#82C370',
  tooEasy: '#A4D497',
  tooHard: '#fa8e8e',
  unknown: '#DA85FF',
};
const QUALITY_WORDS = {
  ideal: 'best',
  easy: 'easy',
  tooEasy: 'too easy',
  tooHard: 'skip',
  unknown: '?',
};

const SELECTORS = {
  titleBar: '[class*="currentCrime__"] [class*="titleBar__"]',
  crimeRoot: '[class*="currentCrime__"]',
  option: '[class*="currentCrime__"] [class*="virtualItem__"] .crime-option',
  title: '[class*="titleAndProps"] > div',
  physical: '[class*="physicalProps"]',
  activity: '[class*="activity__"]',
  commitButton: '.commit-button',
  commitSection: '[class*="commitButtonSection"]',
  skillBar: '[class*="progressFill__"]',
  nerve: '[class*="nerve__"] div > p:nth-of-type(2)',
};

const find = (selector, root = document) => root.querySelector(selector);
const findAll = (selector, root = document) => Array.from(root.querySelectorAll(selector));

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

function loadSettings() {
  try {
    return normalizeSettings(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}'));
  } catch (error) {
    console.warn(LOG_TAG, 'Could not read saved settings, using defaults.', error);
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn(LOG_TAG, 'Could not save settings; they will reset on reload.', error);
  }
}

// ---------------------------------------------------------------------------
// Reading the page
// ---------------------------------------------------------------------------

function isOnPickpocketPage() {
  return window.location.hash.startsWith('#/pickpocketing');
}

function readSkill() {
  const bar = find(SELECTORS.skillBar);
  return parseSkill(bar?.getAttribute('aria-label') ?? null);
}

function readNerveShortfall() {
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

function readTarget(option, skill, settings) {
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
  const profitText = option.closest('[class*="virtualItem__"]')?.getAttribute('data-hf-value');
  const profit = profitText ? Number(profitText) : null;

  return {
    ...rateTarget({ markName, build, activity, skill }),
    option,
    titleEl,
    buildEl,
    activityEl,
    button,
    markName,
    isReady: isButtonReady(button),
    isFilteredOut: isOutsideLevelRange(markName, settings),
    profit: Number.isFinite(profit) ? profit : null,
  };
}

function readTargets(settings) {
  const skill = readSkill();
  const targets = findAll(SELECTORS.option)
    .map((option) => readTarget(option, skill, settings))
    .filter(Boolean);
  return { skill, targets };
}

// ---------------------------------------------------------------------------
// Drawing on Torn's rows
// ---------------------------------------------------------------------------

function setText(el, text) {
  // Only write when changed, so our own edits do not wake the page watcher again.
  if (el.textContent !== text) {
    el.textContent = text;
  }
}

function drawLevelTag(target) {
  let tag = find('.lazy-pickpocket-target__level', target.titleEl);
  if (!tag) {
    tag = document.createElement('span');
    tag.className = 'lazy-pickpocket-target__level';
    target.titleEl.append(tag);
  }
  // The verdict word means the meaning never depends on color alone.
  setText(tag, ` (${MARK_LEVELS[target.markName]} · ${QUALITY_WORDS[target.quality]})`);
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
    section.style.backgroundColor = pick(true, COLORS[target.quality]);
  }
}

function drawTargets(targets, best, settings) {
  for (const target of targets) {
    // Dim instead of hide: Torn's list keeps a fixed slot per row, so hiding leaves blank gaps.
    target.option.classList.toggle('lazy-pickpocket-target--filtered', target.isFilteredOut);
    target.option.classList.toggle('lazy-pickpocket-target--next', target === best);
    drawLevelTag(target);
    drawColors(target, settings.color);
  }
}

// ---------------------------------------------------------------------------
// Lazy button and settings panel
// ---------------------------------------------------------------------------

function createCheckbox({ settings, onChange }, key, labelText) {
  const label = document.createElement('label');
  label.className = 'lazy-pickpocket__field';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = settings[key];
  input.addEventListener('change', () => onChange(key, input.checked));
  label.append(input, ` ${labelText}`);
  return label;
}

function createLevelSelect({ settings, onChange }, key, labelText) {
  const label = document.createElement('label');
  label.className = 'lazy-pickpocket__field';
  const select = document.createElement('select');
  for (const level of LEVEL_STEPS) {
    select.append(new Option(String(level), String(level)));
  }
  select.value = String(settings[key]);
  select.addEventListener('change', () => onChange(key, Number(select.value)));
  label.append(`${labelText} `, select);
  return label;
}

function createLegend() {
  const legend = document.createElement('div');
  legend.className = 'lazy-pickpocket__legend';
  for (const quality of ['ideal', 'easy', 'tooEasy', 'tooHard']) {
    const chip = document.createElement('span');
    chip.className = 'lazy-pickpocket__chip';
    chip.style.backgroundColor = COLORS[quality];
    chip.textContent = QUALITY_WORDS[quality];
    legend.append(chip);
  }
  return legend;
}

function createPanel(settings, onChange) {
  const form = { settings, onChange };
  const panel = document.createElement('div');
  panel.className = 'lazy-pickpocket__panel';
  panel.id = 'lazy-pickpocket-settings';
  panel.hidden = true;
  panel.append(
    createCheckbox(form, 'color', 'Color targets'),
    createCheckbox(form, 'profit', 'Most profit first (needs a value script)'),
    createCheckbox(form, 'bigButton', 'Big Lazy button at bottom (phone)'),
    createLevelSelect(form, 'min', 'Min level'),
    createLevelSelect(form, 'max', 'Max level'),
    createLegend(),
  );
  return panel;
}

function createButton(className, text) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = text;
  return button;
}

function createControls(settings, onChange, onLazy) {
  const bar = document.createElement('div');
  bar.className = 'lazy-pickpocket';
  const lazyButton = createButton('lazy-pickpocket__lazy', 'Lazy');
  lazyButton.addEventListener('click', onLazy);
  const gearButton = createButton('lazy-pickpocket__gear', '⚙');
  gearButton.setAttribute('aria-label', 'Lazy Pickpocket settings');
  gearButton.setAttribute('aria-controls', 'lazy-pickpocket-settings');
  gearButton.setAttribute('aria-expanded', 'false');
  const panel = createPanel(settings, onChange);
  gearButton.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    gearButton.setAttribute('aria-expanded', String(!panel.hidden));
  });
  bar.append(lazyButton, gearButton);
  return { bar, panel, lazyButton };
}

function describeNext(best, skill) {
  const skillText = skill === null ? '' : ` (skill ${skill})`;
  return `Lazy: next is ${best.markName}, ${QUALITY_WORDS[best.quality]}${skillText}`;
}

function drawLazyButton(lazyButton, { best, skill, isLowNerve, isBig }) {
  const isOff = !best || isLowNerve;
  lazyButton.classList.toggle('lazy-pickpocket__lazy--off', isOff);
  lazyButton.classList.toggle('lazy-pickpocket__lazy--big', isBig);
  lazyButton.setAttribute('aria-disabled', String(isOff));
  let description = 'Lazy: no good target right now';
  if (isLowNerve) {
    description = 'Lazy: not enough nerve';
  } else if (best) {
    description = describeNext(best, skill);
  }
  lazyButton.title = description;
  lazyButton.setAttribute('aria-label', description);
}

function shake(button) {
  button.classList.remove('lazy-pickpocket__lazy--shake');
  void button.offsetWidth; // restart the animation
  button.classList.add('lazy-pickpocket__lazy--shake');
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function paintList(settings, lazyButton) {
  const { skill, targets } = readTargets(settings);
  const best = pickBestTarget(targets, { preferProfit: settings.profit });
  drawTargets(targets, best, settings);
  drawLazyButton(lazyButton, {
    best,
    skill,
    isLowNerve: readNerveShortfall(),
    isBig: settings.bigButton,
  });
}

/** Clicks Torn's button for the best target. Returns false (and shakes Lazy) when there is none. */
function commitBestTarget(settings, lazyButton) {
  const best = pickBestTarget(readTargets(settings).targets, { preferProfit: settings.profit });
  if (!best || readNerveShortfall()) {
    shake(lazyButton);
    return false;
  }
  best.button.click();
  return true;
}

/** Watches Torn's crime list and calls `onChange` when it changes. */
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
        attributeFilter: ['class', 'disabled', 'aria-disabled'],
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

function createApp() {
  let settings = loadSettings();
  let controls = null;
  let isPaintQueued = false;
  let blockClicksUntil = 0;
  const listWatcher = createListWatcher(queuePaint);

  function queuePaint() {
    if (isPaintQueued || !controls) {
      return;
    }
    isPaintQueued = true;
    requestAnimationFrame(() => {
      isPaintQueued = false;
      try {
        if (controls) {
          paintList(settings, controls.lazyButton);
        }
      } catch (error) {
        console.warn(LOG_TAG, 'Could not update the pickpocket list.', error);
      }
    });
  }

  function onSettingChange(key, value) {
    settings = normalizeSettings({ ...settings, [key]: value });
    saveSettings(settings);
    queuePaint();
  }

  function onLazyClick(event) {
    event.preventDefault();
    if (Date.now() < blockClicksUntil) {
      return; // accidental double tap
    }
    if (commitBestTarget(settings, controls.lazyButton)) {
      blockClicksUntil = Date.now() + DOUBLE_TAP_GUARD_MS;
      queuePaint();
    }
  }

  function mount() {
    const titleBar = find(SELECTORS.titleBar);
    if (!titleBar) {
      return false;
    }
    controls = createControls(settings, onSettingChange, onLazyClick);
    titleBar.insertBefore(controls.bar, titleBar.children[1] ?? null);
    titleBar.after(controls.panel);
    return true;
  }

  function unmount() {
    listWatcher.stop();
    controls?.bar.remove();
    controls?.panel.remove();
    controls = null;
  }

  // Torn's crimes page is a single-page app, so check where we are on a short timer.
  function checkPage() {
    if (!isOnPickpocketPage()) {
      unmount();
      return;
    }
    if (controls && !document.body.contains(controls.bar)) {
      unmount();
    }
    if (controls || mount()) {
      listWatcher.watch();
    }
  }

  return { checkPage };
}

const STYLES = `
  .lazy-pickpocket { display: flex; gap: 0.4em; align-items: center; margin-inline-start: 0.5em; }
  .lazy-pickpocket__lazy {
    min-width: 24px; min-height: 24px; padding: 0.3em 1.2em; border: 0; border-radius: 1.5em;
    background: #f783ac; color: #222; font-weight: bold; text-transform: uppercase;
    cursor: pointer; touch-action: manipulation;
  }
  .lazy-pickpocket__lazy--off { background: #d3d3d3; }
  .lazy-pickpocket__lazy--big {
    position: fixed; inset-inline-end: 14px; inset-block-end: 80px; z-index: 99999;
    padding: 1em 1.6em; font-size: 1.3em; box-shadow: 0 3px 10px rgb(0 0 0 / 40%);
  }
  .lazy-pickpocket__lazy--shake { animation: lazy-pickpocket-shake 0.4s ease-in-out; }
  .lazy-pickpocket__gear {
    min-width: 24px; min-height: 24px; padding: 0.1em 0.3em; border: 0;
    background: none; color: inherit; font-size: 1.2em; cursor: pointer;
  }
  .lazy-pickpocket__lazy:focus-visible, .lazy-pickpocket__gear:focus-visible {
    outline: 2px solid #f783ac; outline-offset: 2px;
  }
  .lazy-pickpocket__panel:not([hidden]) {
    display: flex; flex-wrap: wrap; gap: 0.6em 1.2em; margin-block: 0.3em; padding: 0.6em 0.8em;
    border-radius: 6px; background: rgb(127 127 127 / 12%); font-size: 0.9em;
  }
  .lazy-pickpocket__field { display: flex; align-items: center; gap: 0.3em; min-height: 24px; }
  .lazy-pickpocket__legend { display: flex; flex-wrap: wrap; gap: 0.3em; }
  .lazy-pickpocket__chip { padding: 0.1em 0.5em; border-radius: 4px; color: #111; }
  .lazy-pickpocket-target__level { opacity: 0.8; font-size: 0.9em; }
  .crime-option.lazy-pickpocket-target--filtered { opacity: 0.35; }
  .crime-option.lazy-pickpocket-target--next { outline: 2px solid #f783ac; outline-offset: -2px; }
  @keyframes lazy-pickpocket-shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-4px); }
    75% { transform: translateX(4px); }
  }
  @media (prefers-reduced-motion: reduce) {
    .lazy-pickpocket__lazy--shake { animation: none; background: #d3d3d3; }
  }
`;

/** Starts the userscript. Called once by the built file. */
export function startLazyPickpocket() {
  if (window.lazyPickpocketStarted) {
    return;
  }
  window.lazyPickpocketStarted = true;
  const style = document.createElement('style');
  style.textContent = STYLES;
  document.head.append(style);

  const app = createApp();
  // Runs for the life of the tab, same as Torn's own page; it only reads the URL when idle.
  window.setInterval(app.checkPage, PAGE_CHECK_INTERVAL_MS);
  window.addEventListener('hashchange', app.checkPage);
  app.checkPage();
  console.log(LOG_TAG, 'loaded');
}
