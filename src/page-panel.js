// The ⚙ settings panel and the stats view. Built with DOM calls only (no HTML strings).

import { BUILDS, LEVEL_STEPS } from './pickpocket-rules.js';
import { summarize } from './pickpocket-stats.js';
import { hasApiKey, isKeyBoxHidden, removeApiKey, setKeyBoxHidden } from './api-key-store.js';

export const COLORS = {
  ideal: '#40AB24',
  easy: '#82C370',
  tooEasy: '#A4D497',
  tooHard: '#fa8e8e',
  unknown: '#DA85FF',
};

export const QUALITY_WORDS = {
  ideal: 'best',
  easy: 'easy',
  tooEasy: 'too easy',
  tooHard: 'skip',
  unknown: '?',
};

const MERIT_LABELS = {
  off: 'Off',
  slim: 'Slim Pickings (Skinny only)',
  pig: 'Pig Rustler (running police)',
};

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

function group(legendText, ...children) {
  const fieldset = el('fieldset', 'lazy-pickpocket__group');
  fieldset.append(el('legend', 'lazy-pickpocket__legend-title', legendText), ...children);
  return fieldset;
}

function checkbox({ settings, onChange }, key, labelText) {
  const label = el('label', 'lazy-pickpocket__field');
  const input = el('input');
  input.type = 'checkbox';
  input.checked = settings[key];
  input.addEventListener('change', () => onChange(key, input.checked));
  label.append(input, ` ${labelText}`);
  return label;
}

function select({ settings, onChange }, key, { labelText, options, toValue = String }) {
  const label = el('label', 'lazy-pickpocket__field');
  const input = el('select');
  for (const [value, text] of options) {
    input.append(new Option(text, String(value)));
  }
  input.value = String(settings[key]);
  input.addEventListener('change', () => onChange(key, toValue(input.value)));
  label.append(`${labelText} `, input);
  return label;
}

function buildCheckboxes({ settings, onChange }) {
  return BUILDS.map((build) => {
    const label = el('label', 'lazy-pickpocket__field');
    const input = el('input');
    input.type = 'checkbox';
    input.checked = settings.dimBuilds.includes(build);
    input.addEventListener('change', () => {
      const others = settings.dimBuilds.filter((b) => b !== build);
      onChange('dimBuilds', input.checked ? [...others, build] : others);
    });
    label.append(input, ` ${build}`);
    return label;
  });
}

function legend() {
  const row = el('div', 'lazy-pickpocket__chips');
  for (const quality of ['ideal', 'easy', 'tooEasy', 'tooHard']) {
    const chip = el('span', 'lazy-pickpocket__chip', QUALITY_WORDS[quality]);
    chip.style.backgroundColor = COLORS[quality];
    row.append(chip);
  }
  row.append(el('span', 'lazy-pickpocket__chip lazy-pickpocket__chip--good', '✓ good combo'));
  row.append(el('span', 'lazy-pickpocket__chip lazy-pickpocket__chip--unique', '★ unique'));
  return row;
}

function settingsGroups(form) {
  const levels = LEVEL_STEPS.map((level) => [level, String(level)]);
  return [
    group(
      'Show',
      checkbox(form, 'color', 'Color targets'),
      checkbox(form, 'unique', 'Unique-outcome stars (Lazy Pick prefers them)'),
      checkbox(form, 'cyclistRing', 'Ring Cyclists'),
      checkbox(form, 'showGain', 'Skill gain on rows'),
      legend(),
    ),
    group(
      'Lazy Pick',
      select(form, 'min', { labelText: 'Min level', options: levels, toValue: Number }),
      select(form, 'max', { labelText: 'Max level', options: levels, toValue: Number }),
      checkbox(form, 'profit', 'Most profit first (needs a value script)'),
      checkbox(form, 'lockRisky', 'Lock “skip” targets (tap 🔒 to unlock)'),
      checkbox(form, 'bigButton', 'Big Lazy Pick button at bottom (phone)'),
    ),
    group(
      'Merit hunt',
      select(form, 'meritMode', { labelText: 'Mode', options: Object.entries(MERIT_LABELS) }),
    ),
    group('Dim these builds', ...buildCheckboxes(form)),
    keyGroup(),
  ];
}

/** Items page nerve labels: remove the optional API key or bring the key box back. */
function keyGroup() {
  const status = el('span', 'lazy-pickpocket__note');
  status.setAttribute('role', 'status');
  const describe = () => {
    const key = hasApiKey() ? 'API key saved' : 'No API key (not needed)';
    const box = isKeyBoxHidden() ? 'key box hidden' : 'key box shown';
    status.textContent = `${key} · ${box}`;
  };
  const remove = el('button', 'lazy-pickpocket__small-button', 'Remove API key');
  remove.type = 'button';
  remove.addEventListener('click', () => {
    removeApiKey();
    describe();
  });
  const show = el('button', 'lazy-pickpocket__small-button', 'Show key box on Items page');
  show.type = 'button';
  show.addEventListener('click', () => {
    setKeyBoxHidden(false);
    describe();
  });
  describe();
  return group('Items page nerve labels', status, remove, show);
}

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------

const percent = (rate) => `${Math.round(rate * 100)}%`;
const money = (amount) => `$${amount.toLocaleString('en-US')}`;
const gain = (avg) => (avg === null ? '–' : `+${avg.toFixed(2)}`);

function statsTable(caption, rows) {
  const table = el('table', 'lazy-pickpocket__table');
  table.append(el('caption', 'lazy-pickpocket__caption', caption));
  const head = el('tr');
  for (const text of ['Target', 'Tries', 'Success', 'Cash', 'Avg skill']) {
    const th = el('th', '', text);
    th.scope = 'col';
    head.append(th);
  }
  table.append(el('thead'), el('tbody'));
  table.tHead.append(head);
  for (const row of rows) {
    const tr = el('tr');
    const name = el('th', '', row.name);
    name.scope = 'row';
    const cells = [row.attempts, percent(row.successRate), money(row.cash), gain(row.avgGain)];
    tr.append(name, ...cells.map((value) => el('td', '', String(value))));
    table.tBodies[0].append(tr);
  }
  return table;
}

function itemsLine(items) {
  const entries = Object.entries(items).sort((a, b) => b[1] - a[1]);
  if (!entries.length) {
    return el('p', 'lazy-pickpocket__note', 'No items yet.');
  }
  const text = entries.map(([name, count]) => `${name} ×${count}`).join(', ');
  return el('p', 'lazy-pickpocket__note', `Items: ${text}`);
}

function resetButton(onReset) {
  const button = el('button', 'lazy-pickpocket__small-button', 'Reset stats');
  button.type = 'button';
  let armed = false;
  button.addEventListener('click', () => {
    if (!armed) {
      armed = true;
      button.textContent = 'Tap again to erase all stats';
      return;
    }
    onReset();
  });
  return button;
}

/**
 * Fills `container` with the current stats.
 * @param {Element} container
 * @param {import('./pickpocket-stats.js').Stats} stats
 * @param {() => void} onReset
 */
export function renderStats(container, stats, onReset) {
  const byMark = summarize(stats.byMark);
  const merits = el(
    'p',
    'lazy-pickpocket__note',
    `Skinny streak ${stats.skinnyStreak}/10 (best ${stats.skinnyBest}) · Running police picked: ${stats.pigRustler}`,
  );
  if (!byMark.length) {
    container.replaceChildren(
      merits,
      el('p', 'lazy-pickpocket__note', 'No attempts recorded yet.'),
    );
    return;
  }
  const combos = summarize(stats.byCombo).slice(0, 12);
  container.replaceChildren(
    merits,
    statsTable('By target', byMark),
    statsTable('Top target · activity', combos),
    itemsLine(stats.items),
    resetButton(onReset),
  );
}

/** A section that can be minimized to its title line (native <details>, keyboard friendly). */
function collapsible({ settings, onChange }, { block, key }, titleText) {
  const details = el('details', block);
  details.open = settings[key];
  details.append(el('summary', `${block}-title`, titleText));
  details.addEventListener('toggle', () => onChange(key, details.open));
  return details;
}

/**
 * The settings box under the title bar. Click its title line (or ⚙) to minimize it;
 * open/closed is remembered. Stats sit in their own section that minimizes separately.
 * @returns {{ panel: HTMLDetailsElement, statsArea: HTMLElement }}
 */
export function createPanel(settings, onChange) {
  const form = { settings, onChange };
  const panel = collapsible(
    form,
    { block: 'lazy-pickpocket__panel', key: 'panelOpen' },
    'Lazy Pickpocket settings',
  );
  panel.id = 'lazy-pickpocket-settings';
  const body = el('div', 'lazy-pickpocket__panel-body');
  const statsArea = el('div', 'lazy-pickpocket__stats');
  const statsSection = collapsible(
    form,
    { block: 'lazy-pickpocket__stats-section', key: 'statsOpen' },
    'Stats (this browser only)',
  );
  statsSection.append(checkbox(form, 'trackStats', 'Record attempts'), statsArea);
  body.append(...settingsGroups(form), statsSection);
  panel.append(body);
  return { panel, statsArea };
}
