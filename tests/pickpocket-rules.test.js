import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_SETTINGS,
  activityFromIconOffset,
  findMarkName,
  isOutsideLevelRange,
  normalizeSettings,
  parseActivity,
  parseBuild,
  parseNerve,
  parseNerveCost,
  parseSkill,
  pickBestTarget,
  rateTarget,
  rateTier,
} from '../src/pickpocket-rules.js';

describe('reading Torn text', () => {
  it('reads skill from the real label without gluing the percent onto it', () => {
    // Regression: stripping non-digits turned "76 (81%)" into 7681.
    assert.equal(parseSkill('Crime skill: 76 (81%), No demoralization'), 76);
    assert.equal(parseSkill('Crime skill: 12.5'), 12.5);
  });

  it('returns null skill for missing or odd labels', () => {
    assert.equal(parseSkill(null), null);
    assert.equal(parseSkill('Progress'), null);
  });

  it('reads nerve and the nerve cost from the button', () => {
    assert.equal(parseNerve('129/70'), 129);
    assert.equal(parseNerve(''), null);
    assert.equal(parseNerveCost('PICKPOCKET 5'), 5);
    assert.equal(parseNerveCost('Pickpocket5'), 5);
  });

  it('falls back to 5 nerve when the cost cannot be read', () => {
    assert.equal(parseNerveCost(undefined), 5);
    assert.equal(parseNerveCost('Pickpocket'), 5);
    assert.equal(parseNerveCost('Pickpocket 0'), 5);
  });

  it('matches the longest mark name first', () => {
    assert.equal(findMarkName('Drunk woman (100)'), 'Drunk woman');
    assert.equal(findMarkName('Businesswoman'), 'Businesswoman');
    assert.equal(findMarkName('Police officer 5m 10s'), 'Police officer');
    assert.equal(findMarkName('Dog walker'), null);
    assert.equal(findMarkName(undefined), null);
  });

  it('reads build and activity text', () => {
    assert.equal(parseBuild(`Heavyset 5'9" 182 lbs`), 'Heavyset');
    assert.equal(parseBuild(''), '');
    assert.equal(parseActivity('On Phone9s'), 'On Phone');
    assert.equal(parseActivity('Listening to music28s'), 'Listening to music');
    assert.equal(parseActivity('15s'), '');
  });

  it('reads the activity from icon sprite offsets on narrow layouts', () => {
    assert.equal(activityFromIconOffset('0% -306px'), 'Walking');
    assert.equal(activityFromIconOffset('0% -170px'), 'On Phone');
    assert.equal(activityFromIconOffset('0% -999px'), '');
    assert.equal(activityFromIconOffset(''), '');
  });
});

describe('rating targets', () => {
  it('rates tiers against skill', () => {
    assert.equal(rateTier('Jogger', 76), 'ideal');
    assert.equal(rateTier('Rich kid', 76), 'easy');
    assert.equal(rateTier('Elderly man', 76), 'tooEasy');
    assert.equal(rateTier('Cyclist', 76), 'tooHard');
  });

  it('opens a tier exactly at its start skill', () => {
    // Community cut-off: the Cyclist tier opens at 80 (Jarvis had 90).
    assert.equal(rateTier('Cyclist', 79.9), 'tooHard');
    assert.equal(rateTier('Cyclist', 80), 'ideal');
    assert.equal(rateTier('Drunk man', 1), 'ideal');
  });

  it('marks unknown skill or mark as unknown', () => {
    assert.equal(rateTier('Jogger', null), 'unknown');
    assert.equal(rateTier('Dog walker', 50), 'unknown');
  });

  it('skips Heavyset Businesswoman (regression: Torn says Heavyset, not Heavy)', () => {
    const rating = rateTarget({
      markName: 'Businesswoman',
      build: 'Heavyset',
      activity: 'On Phone',
      skill: 76,
    });
    assert.equal(rating.quality, 'tooHard');
    assert.equal(rating.hasBadBuild, true);
  });

  it('skips bad activities but keeps the tier color', () => {
    const rating = rateTarget({
      markName: 'Thug',
      build: 'Average',
      activity: 'Loitering',
      skill: 76,
    });
    assert.equal(rating.tier, 'easy');
    assert.equal(rating.quality, 'tooHard');
    assert.equal(rating.hasBadActivity, true);
  });

  it('applies avoid rules that Lazy Crimes lost to a typo', () => {
    const student = rateTarget({ markName: 'Student', build: 'Athletic', activity: '', skill: 20 });
    assert.equal(student.quality, 'tooHard');
  });

  it('filters by level range', () => {
    const settings = { ...DEFAULT_SETTINGS, min: 150, max: 250 };
    assert.equal(isOutsideLevelRange('Elderly man', settings), true);
    assert.equal(isOutsideLevelRange('Young man', settings), false);
    assert.equal(isOutsideLevelRange('Jogger', settings), false);
    assert.equal(isOutsideLevelRange('Cyclist', settings), true);
  });
});

describe('picking the best target', () => {
  const target = (name, quality, extra = {}) => ({
    name,
    quality,
    isReady: true,
    isFilteredOut: false,
    profit: null,
    ...extra,
  });

  it('prefers the best quality over list order', () => {
    const best = pickBestTarget(
      [target('a', 'tooEasy'), target('b', 'easy'), target('c', 'ideal'), target('d', 'ideal')],
      { preferProfit: false },
    );
    assert.equal(best.name, 'c');
  });

  it('never picks too hard, unknown, greyed out, or filtered targets', () => {
    const best = pickBestTarget(
      [
        target('hard', 'tooHard'),
        target('unknown', 'unknown'),
        target('grey', 'ideal', { isReady: false }),
        target('hidden', 'ideal', { isFilteredOut: true }),
      ],
      { preferProfit: false },
    );
    assert.equal(best, null);
  });

  it('returns null for an empty list', () => {
    assert.equal(pickBestTarget([], { preferProfit: true }), null);
  });

  it('uses profit only to break ties, and only when enabled', () => {
    const list = [
      target('first', 'ideal', { profit: 10 }),
      target('rich', 'ideal', { profit: 50 }),
      target('richer-but-easy', 'easy', { profit: 999 }),
    ];
    assert.equal(pickBestTarget(list, { preferProfit: true }).name, 'rich');
    assert.equal(pickBestTarget(list, { preferProfit: false }).name, 'first');
  });
});

describe('saved settings', () => {
  it('uses defaults for missing or non-object input', () => {
    assert.deepEqual(normalizeSettings(null), DEFAULT_SETTINGS);
    assert.deepEqual(normalizeSettings('junk'), DEFAULT_SETTINGS);
    assert.deepEqual(normalizeSettings([]), DEFAULT_SETTINGS);
  });

  it('keeps valid values and drops wrong types or levels', () => {
    const settings = normalizeSettings({
      color: false,
      profit: 'yes',
      min: 150,
      max: 275,
      extra: 1,
    });
    assert.deepEqual(settings, { ...DEFAULT_SETTINGS, color: false, min: 150 });
  });

  it('resets the range when min is above max', () => {
    const settings = normalizeSettings({ min: 300, max: 150 });
    assert.equal(settings.min, DEFAULT_SETTINGS.min);
    assert.equal(settings.max, DEFAULT_SETTINGS.max);
  });
});
