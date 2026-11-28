import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_SETTINGS,
  MIN_SECONDS_LEFT,
  isFilteredOut,
  isGoodCombo,
  isPigRustlerTarget,
  normalizeSettings,
  parseOutcome,
  parseSecondsLeft,
  parseSkillProgress,
  parseTargetState,
  pickBestTarget,
  rateTarget,
  rateTier,
  shouldLockTarget,
} from '../src/pickpocket-rules.js';

describe('community tier data (11-28 research)', () => {
  it('puts Classy lady in Moderately unsafe and Mobster in Risky', () => {
    assert.equal(rateTier('Classy lady', 10), 'ideal');
    assert.equal(rateTier('Classy lady', 9), 'tooHard');
    assert.equal(rateTier('Mobster', 76), 'ideal');
  });

  it('always skips Police officers and Mobsters, at any skill', () => {
    for (const markName of ['Police officer', 'Mobster']) {
      const rating = rateTarget({ markName, build: 'Average', activity: 'Running', skill: 100 });
      assert.equal(rating.quality, 'tooHard', markName);
      assert.equal(rating.isAlwaysAvoided, true);
    }
  });

  it('skips Distracted Laborers', () => {
    const rating = rateTarget({
      markName: 'Laborer',
      build: 'Average',
      activity: 'Distracted',
      skill: 20,
    });
    assert.equal(rating.quality, 'tooHard');
  });

  it('marks the good combos, and never on a skipped target', () => {
    assert.equal(isGoodCombo('Elderly man', 'Average', 'Walking'), true);
    assert.equal(isGoodCombo('Young man', 'Skinny', 'Distracted'), true);
    assert.equal(isGoodCombo('Sex worker', 'Average', 'On Phone'), true);
    assert.equal(isGoodCombo('Classy lady', 'Heavyset', 'Walking'), true);
    assert.equal(isGoodCombo('Classy lady', 'Average', 'Walking'), false);
    assert.equal(isGoodCombo('Businessman', 'Average', 'On Phone'), false);
    const muscularSexWorker = rateTarget({
      markName: 'Sex worker',
      build: 'Muscular',
      activity: 'On Phone',
      skill: 76,
    });
    assert.equal(muscularSexWorker.isGoodCombo, false);
  });
});

describe('reading more Torn text (seen on the live page 11-28)', () => {
  it('reads skill with level progress', () => {
    assert.equal(parseSkillProgress('Crime skill: 76 (81%), No demoralization'), 76.81);
    assert.equal(parseSkillProgress('Crime skill: 76 (86%), No demoralization'), 76.86);
    assert.equal(parseSkillProgress('Crime skill: 12'), 12);
    assert.equal(parseSkillProgress(null), null);
  });

  it('reads target timers', () => {
    assert.equal(parseSecondsLeft('16s'), 16);
    assert.equal(parseSecondsLeft('1m 2s'), 62);
    assert.equal(parseSecondsLeft('2m'), 120);
    assert.equal(parseSecondsLeft(''), null);
    assert.equal(parseSecondsLeft('soon'), null);
  });

  it('reads picked and lost targets from the button label', () => {
    assert.equal(parseTargetState('You have already picked this target'), 'picked');
    assert.equal(parseTargetState('You have lost the target'), 'lost');
    assert.equal(parseTargetState('Pickpocket, 5 nerve'), null);
    assert.equal(parseTargetState(null), null);
  });

  it('reads a cash success, an item success, and a failure', () => {
    assert.deepEqual(parseOutcome({ title: 'SUCCESS', text: 'SUCCESS $3,200', itemNames: [] }), {
      result: 'success',
      cash: 3200,
      items: [],
    });
    const items = ['Hand Drill', ' Double Cut File ', ''];
    assert.deepEqual(parseOutcome({ title: 'SUCCESS', text: 'SUCCESS', itemNames: items }), {
      result: 'success',
      cash: 0,
      items: ['Hand Drill', 'Double Cut File'],
    });
    assert.equal(parseOutcome({ title: 'FAILURE', text: '', itemNames: [] }).result, 'fail');
  });

  it('has no outcome while the result box is empty', () => {
    assert.equal(parseOutcome({ title: '', text: '', itemNames: [] }), null);
    assert.equal(parseOutcome({ title: null, text: null, itemNames: null }), null);
  });
});

describe('filters, merit modes and locks', () => {
  const settings = (extra) => ({ ...DEFAULT_SETTINGS, dimBuilds: [], ...extra });

  it('dims chosen builds', () => {
    const s = settings({ dimBuilds: ['Muscular', 'Heavyset'] });
    assert.equal(isFilteredOut({ markName: 'Thug', build: 'Muscular' }, s), true);
    assert.equal(isFilteredOut({ markName: 'Thug', build: 'Average' }, s), false);
  });

  it('Slim Pickings dims everyone who is not Skinny', () => {
    const s = settings({ meritMode: 'slim' });
    assert.equal(isFilteredOut({ markName: 'Jogger', build: 'Athletic' }, s), true);
    assert.equal(isFilteredOut({ markName: 'Jogger', build: 'Skinny' }, s), false);
  });

  it('Pig Rustler only targets running police', () => {
    assert.equal(isPigRustlerTarget('Police officer', 'Running'), true);
    assert.equal(isPigRustlerTarget('Police officer', 'Walking'), false);
    assert.equal(isPigRustlerTarget('Thug', 'Running'), false);
  });

  it('locks only skip targets, only when on, never a merit target', () => {
    assert.equal(shouldLockTarget({ quality: 'tooHard' }, settings({ lockRisky: true })), true);
    assert.equal(shouldLockTarget({ quality: 'tooHard' }, settings({ lockRisky: false })), false);
    assert.equal(shouldLockTarget({ quality: 'ideal' }, settings({ lockRisky: true })), false);
    const pig = { quality: 'tooHard', isMeritTarget: true };
    assert.equal(shouldLockTarget(pig, settings({ lockRisky: true })), false);
  });
});

describe('picking with the new tie-breakers', () => {
  const target = (name, quality, extra = {}) => ({
    name,
    quality,
    isReady: true,
    isFilteredOut: false,
    profit: null,
    secondsLeft: null,
    ...extra,
  });
  const pick = (list, options = {}) =>
    pickBestTarget(list, { preferProfit: false, ...options })?.name ?? null;

  it('puts a merit target first, even though it is normally skipped', () => {
    const list = [target('best', 'ideal'), target('pig', 'tooHard', { isMeritTarget: true })];
    assert.equal(pick(list), 'pig');
  });

  it('prefers unique stars only when that toggle is on', () => {
    const list = [target('plain', 'ideal'), target('star', 'ideal', { hasUnique: true })];
    assert.equal(pick(list, { preferUnique: true }), 'star');
    assert.equal(pick(list, { preferUnique: false }), 'plain');
  });

  it('never lets a star beat better quality', () => {
    const list = [target('star', 'easy', { hasUnique: true }), target('best', 'ideal')];
    assert.equal(pick(list, { preferUnique: true }), 'best');
  });

  it('prefers a good combo over a plain target of the same quality', () => {
    const list = [target('plain', 'ideal'), target('combo', 'ideal', { isGoodCombo: true })];
    assert.equal(pick(list), 'combo');
  });

  it('skips targets about to leave, but not ones with no timer', () => {
    const leaving = target('leaving', 'ideal', { secondsLeft: MIN_SECONDS_LEFT - 1 });
    const staying = target('staying', 'easy', { secondsLeft: MIN_SECONDS_LEFT });
    assert.equal(pick([leaving, staying]), 'staying');
    assert.equal(pick([target('none', 'ideal')]), 'none');
  });
});

describe('new settings', () => {
  it('keeps a valid merit mode and builds, drops bad ones', () => {
    const s = normalizeSettings({ meritMode: 'pig', dimBuilds: ['Skinny', 'Tall', 'Skinny'] });
    assert.equal(s.meritMode, 'pig');
    assert.deepEqual(s.dimBuilds, ['Skinny']);
    assert.equal(normalizeSettings({ meritMode: 'cheat' }).meritMode, 'off');
    assert.deepEqual(normalizeSettings({ dimBuilds: 'Skinny' }).dimBuilds, []);
  });

  it('remembers whether the settings box and stats are minimized', () => {
    assert.equal(normalizeSettings({}).panelOpen, false);
    assert.equal(normalizeSettings({ panelOpen: true, statsOpen: true }).panelOpen, true);
    assert.equal(normalizeSettings({ panelOpen: 'yes' }).panelOpen, false);
  });
});
