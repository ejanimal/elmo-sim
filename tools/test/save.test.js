// Saving: heat, cash, bought guns and found packages persist; a broken or tampered save can't break the game.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./harness');

test('what you have is written to storage and comes back on the next visit', () => {
  const g = loadSim();
  g.S.cash = 345; g.P.arms.shotgun = { mag: 4, res: 12 }; g.S.found.push(2, 7); g.S.heat['3,4'] = 2.5;
  g.markSave(); g.flushSave();
  const raw = g.storage.getItem('cc_save');
  assert.ok(raw, 'saved');
  const h = loadSim({ storage: { cc_save: raw } });
  assert.equal(h.S.cash, 345);
  assert.equal(JSON.stringify(h.P.arms), JSON.stringify({ shotgun: { mag: 4, res: 12 } }));
  assert.equal(JSON.stringify(h.S.found), '[2,7]');
  assert.equal(h.S.heat['3,4'], 2.5);
});

test('nothing is written until something changed', () => {
  const g = loadSim();
  g.flushSave();
  assert.equal(g.storage.getItem('cc_save'), null);
});

test('a broken save is ignored: a new game', () => {
  for (const bad of ['{not json', 'null', '42', '"text"', '[]']) {
    const g = loadSim({ storage: { cc_save: bad } });
    assert.equal(g.S.cash, 0, bad);
    assert.equal(Object.keys(g.P.arms).length, 0, bad);
  }
});

test('a tampered save is cleaned field by field', () => {
  const sv = {
    cash: 'lots', heat: { '1,2': 3, 'x': 5, '2,2': 'hot', '3,3': 1e9, '4,4': -1 },
    arms: { pistol: { mag: 5, res: 10 }, laser: { mag: 1, res: 1 }, smg: { mag: 'a', res: 3 }, rifle: null },
    found: [1, 1, 'x', -2, 3.5, 4],
  };
  const g = loadSim({ storage: { cc_save: JSON.stringify(sv) } });
  assert.equal(g.S.cash, 0, 'cash must be a number');
  assert.equal(JSON.stringify(g.S.heat), JSON.stringify({ '1,2': 3 }));
  assert.equal(JSON.stringify(g.P.arms), JSON.stringify({ pistol: { mag: 5, res: 10 } }));
  assert.equal(JSON.stringify(g.S.found), '[1,4]');
  const n = loadSim({ storage: { cc_save: JSON.stringify({ cash: Infinity }) } });
  assert.equal(n.S.cash, 0);
  const f = loadSim({ storage: { cc_save: JSON.stringify({ cash: 12.7 }) } });
  assert.equal(f.S.cash, 12);
});

test('the guns a save may hold are exactly the guns the shop sells', () => {
  const g = loadSim();
  const sold = g.GUN_IDS.filter(id => g.GUNS[id].price > 0);
  assert.equal(JSON.stringify([...g.SAVE_GUNS].sort()), JSON.stringify(sold.sort()));
});

test('blocked storage (private browsing) does not stop the game', () => {
  const g = loadSim({ stubs: { localStorage: { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } } } });
  g.S.cash = 5; g.markSave(); g.flushSave();
  assert.equal(g.S.cash, 5);
});
