import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  NERVE_ITEMS,
  boostNerve,
  formatNerveLabel,
  isAlcohol,
  nerveFor,
  normalizeItemName,
  normalizeSeenNerve,
  parseNerveMessage,
  parseQuantity,
  readAlcoholBoost,
  recordSeenNerve,
} from '../src/nerve-items.js';

describe('learning from what you actually got', () => {
  it("reads Torn's message after drinking (seen 11-28)", () => {
    const text =
      'You drink the Bottle of Tequila, shot after shot. You gain 1 nerve. ' +
      'You now have 2/70 nerve and a booster cooldown of 20:09:00.';
    assert.deepEqual(parseNerveMessage(text), { itemName: 'bottle of tequila', nerve: 1 });
  });

  it('reads Cannabis and boosted amounts', () => {
    assert.deepEqual(parseNerveMessage('You smoke the Cannabis. You gain 11 nerve.'), {
      itemName: 'cannabis',
      nerve: 11,
    });
  });

  it('prefers the longer name ("Glass of Beer" is not "Bottle of Beer")', () => {
    assert.equal(
      parseNerveMessage('You drink the Glass of Beer. You gain 2 nerve.').itemName,
      'glass of beer',
    );
  });

  it('ignores other messages', () => {
    assert.equal(parseNerveMessage('You eat the Lollipop. You gain 25 happiness.'), null);
    assert.equal(parseNerveMessage('You gain 5 nerve.'), null);
    assert.equal(parseNerveMessage(null), null);
  });

  it('keeps a min/max range of what you got', () => {
    let seen = recordSeenNerve({}, { itemName: 'cannabis', nerve: 9 });
    seen = recordSeenNerve(seen, { itemName: 'cannabis', nerve: 12 });
    assert.deepEqual(seen.cannabis, { min: 9, max: 12, count: 2 });
  });

  it('cleans stored values (outside input)', () => {
    const clean = normalizeSeenNerve({
      cannabis: { min: 9, max: 12, count: 2 },
      'bottle of beer': { min: 3, max: 1, count: 1 },
      'not an item': { min: 1, max: 1, count: 1 },
      lsd: { min: 5, max: 5 },
    });
    assert.deepEqual(clean, {
      cannabis: { min: 9, max: 12, count: 2 },
      lsd: { min: 5, max: 5, count: 1 },
    });
    assert.deepEqual(normalizeSeenNerve('junk'), {});
  });
});

describe('optional API key boosts (Torn API v2 /user/perks)', () => {
  const reply = (perks) => ({
    perks: {
      faction: [],
      job: [],
      property: [],
      education: [],
      enhancer: [],
      book: [],
      stock: [],
      merit: [],
      ...perks,
    },
  });

  it('finds faction, company and book alcohol boosts and multiplies them', () => {
    const boost = readAlcoholBoost(
      reply({
        faction: ['+ 50% alcohol nerve gain', '+ 10% gym gains'],
        job: ['+ 20% Consumable boost'],
        book: ['+ 100% alcohol effects'],
      }),
    );
    assert.deepEqual(boost.percents, [50, 20, 100]);
    assert.equal(boost.multiplier, 1.5 * 1.2 * 2);
  });

  it('gives no boost when there are no alcohol perks', () => {
    assert.deepEqual(readAlcoholBoost(reply({ faction: ['+ 10% gym gains'] })), {
      percents: [],
      multiplier: 1,
    });
  });

  it('reports Torn errors and odd replies instead of guessing', () => {
    assert.deepEqual(readAlcoholBoost({ error: { code: 2, error: 'Incorrect key' } }), {
      error: 'Incorrect key',
      isKeyProblem: true,
    });
    assert.ok('error' in readAlcoholBoost(null));
    assert.ok('error' in readAlcoholBoost({ perks: [] }));
    assert.ok('error' in readAlcoholBoost([]));
  });

  it('applies the boost, rounding to a range when not whole', () => {
    assert.deepEqual(boostNerve({ min: 1, max: 1 }, 1.5), { min: 1, max: 2 });
    assert.deepEqual(boostNerve({ min: 5, max: 5 }, 2), { min: 10, max: 10 });
    assert.deepEqual(boostNerve({ min: 5, max: 5 }, 1), { min: 5, max: 5 });
  });

  it('applies alcohol boosts to alcohol only, not Cannabis or LSD', () => {
    assert.equal(isAlcohol('Bottle of Beer'), true);
    assert.equal(isAlcohol('Cannabis'), false);
    assert.equal(isAlcohol('LSD'), false);
    assert.equal(isAlcohol('Xanax'), false);
  });
});

describe('nerve per item (Torn wiki, 11-28)', () => {
  it('knows alcohol and Cannabis by the names Torn shows', () => {
    assert.deepEqual(nerveFor('Bottle of Beer'), { min: 1, max: 1 });
    assert.deepEqual(nerveFor('Bottle of Moonshine'), { min: 5, max: 5 });
    assert.deepEqual(nerveFor('Cannabis'), { min: 8, max: 12 });
    assert.deepEqual(nerveFor('LSD'), { min: 5, max: 5 });
  });

  it('matches "Bottle of Sake" (Torn) and "Bottle of Saké" (wiki) the same', () => {
    assert.equal(normalizeItemName('Bottle of Saké'), 'bottle of sake');
    assert.deepEqual(nerveFor('  Bottle of  Sake '), { min: 1, max: 1 });
  });

  it('returns null for items that give no nerve', () => {
    assert.equal(nerveFor('Xanax'), null);
    assert.equal(nerveFor('Bag of Candy Kisses'), null);
    assert.equal(nerveFor(undefined), null);
  });

  it('has sane ranges for every item', () => {
    for (const [name, nerve] of Object.entries(NERVE_ITEMS)) {
      assert.ok(nerve.min > 0 && nerve.max >= nerve.min, name);
    }
  });
});

describe('item quantities and labels', () => {
  it('reads Torn quantity text', () => {
    assert.equal(parseQuantity('x907'), 907);
    assert.equal(parseQuantity('1,234'), 1234);
    assert.equal(parseQuantity(''), 0);
    assert.equal(parseQuantity(null), 0);
  });

  it('shows each and total when you own several', () => {
    assert.equal(formatNerveLabel({ min: 1, max: 1 }, 907), '+1 N each · 907 N total');
    assert.equal(formatNerveLabel({ min: 8, max: 12 }, 58), '+8–12 N each · 464–696 N total');
  });

  it('shows just the per-item amount for one (Torn hides "x1") or none', () => {
    assert.equal(formatNerveLabel({ min: 5, max: 5 }, 0), '+5 N');
    assert.equal(formatNerveLabel({ min: 8, max: 12 }, 1), '+8–12 N');
  });
});
