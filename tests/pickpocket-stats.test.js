import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  STATS_VERSION,
  emptyStats,
  normalizeStats,
  recordAttempt,
  skillGainBetween,
  summarize,
} from '../src/pickpocket-stats.js';

const attempt = (extra = {}) => ({
  markName: 'Businessman',
  build: 'Average',
  activity: 'On Phone',
  result: 'success',
  cash: 6100,
  items: [],
  skillGain: 0.06,
  ...extra,
});

describe('recording attempts', () => {
  it('counts tries, successes, cash, skill and items per target and combo', () => {
    let stats = recordAttempt(emptyStats(), attempt());
    stats = recordAttempt(stats, attempt({ result: 'fail', cash: 0, skillGain: 0 }));
    stats = recordAttempt(
      stats,
      attempt({ markName: 'Laborer', activity: 'Walking', cash: 0, items: ['Hand Drill'] }),
    );
    assert.deepEqual(stats.byMark.Businessman, {
      attempts: 2,
      successes: 1,
      cash: 6100,
      skillGain: 0.06,
      gainSamples: 2,
    });
    assert.equal(stats.byCombo['Businessman · On Phone'].attempts, 2);
    assert.deepEqual(stats.items, { 'Hand Drill': 1 });
  });

  it('does not change the stats it was given', () => {
    const before = emptyStats();
    recordAttempt(before, attempt());
    assert.deepEqual(before, emptyStats());
  });

  it('leaves unknown skill gain out of the average', () => {
    const stats = recordAttempt(emptyStats(), attempt({ skillGain: null }));
    assert.equal(stats.byMark.Businessman.gainSamples, 0);
    assert.equal(summarize(stats.byMark)[0].avgGain, null);
  });

  it('tracks the Skinny streak for Slim Pickings and resets it on a Skinny fail', () => {
    let stats = emptyStats();
    for (let i = 0; i < 3; i += 1) {
      stats = recordAttempt(stats, attempt({ build: 'Skinny' }));
    }
    stats = recordAttempt(stats, attempt({ build: 'Average', result: 'fail' }));
    assert.equal(stats.skinnyStreak, 3, 'a non-skinny attempt does not break the streak');
    stats = recordAttempt(stats, attempt({ build: 'Skinny', result: 'fail' }));
    assert.equal(stats.skinnyStreak, 0);
    assert.equal(stats.skinnyBest, 3);
  });

  it('counts successful picks on a running police officer', () => {
    const pig = attempt({ markName: 'Police officer', activity: 'Running' });
    let stats = recordAttempt(emptyStats(), pig);
    stats = recordAttempt(stats, { ...pig, result: 'fail' });
    assert.equal(stats.pigRustler, 1);
  });
});

describe('summaries', () => {
  it('sorts by tries and works out rates', () => {
    let stats = recordAttempt(emptyStats(), attempt({ markName: 'Jogger' }));
    stats = recordAttempt(stats, attempt());
    stats = recordAttempt(stats, attempt({ result: 'fail', skillGain: 0 }));
    const rows = summarize(stats.byMark);
    assert.equal(rows[0].name, 'Businessman');
    assert.equal(rows[0].successRate, 0.5);
    assert.equal(rows[0].avgGain, 0.03);
  });

  it('works out skill gained, ignoring unknown or dropped readings', () => {
    assert.equal(skillGainBetween(76.81, 76.86), 0.05);
    assert.equal(skillGainBetween(76.99, 77.02), 0.03);
    assert.equal(skillGainBetween(null, 76.86), null);
    assert.equal(skillGainBetween(76.86, 76.81), null);
  });
});

describe('loading saved stats (outside input)', () => {
  it('starts fresh for junk or another version', () => {
    assert.deepEqual(normalizeStats(null), emptyStats());
    assert.deepEqual(normalizeStats([]), emptyStats());
    assert.deepEqual(normalizeStats({ version: 99, byMark: { a: {} } }), emptyStats());
  });

  it('cleans bad numbers and keeps good ones', () => {
    const stats = normalizeStats({
      version: STATS_VERSION,
      byMark: { Thug: { attempts: 3, successes: 9, cash: -5, skillGain: 'x', gainSamples: 2 } },
      items: { Wallet: 2, Bad: 'lots' },
      skinnyStreak: 4,
    });
    assert.deepEqual(stats.byMark.Thug, {
      attempts: 3,
      successes: 3,
      cash: 0,
      skillGain: 0,
      gainSamples: 2,
    });
    assert.deepEqual(stats.items, { Wallet: 2, Bad: 0 });
    assert.equal(stats.skinnyStreak, 4);
  });

  it('round-trips through JSON', () => {
    const stats = recordAttempt(emptyStats(), attempt({ items: ['Wallet'] }));
    assert.deepEqual(normalizeStats(JSON.parse(JSON.stringify(stats))), stats);
  });
});
