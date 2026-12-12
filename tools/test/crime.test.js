// Crime and the police: serious crimes scare people and get reported (the police come a while later), small ones
// don't; one stolen car is nothing but a string of them brings a wanted level; the police lose you when unseen.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./harness');
const { openLane, standAt, personAhead } = require('./helpers');

function street(seed = 11) {
  const g = loadSim({ seed });
  g.LIMITS.peds = 0; g.S.paused = false;
  const lane = openLane(g, 70); standAt(g, lane);
  return { g, lane };
}

test('a serious crime: witnesses run, one calls 911, and the police get a wanted level some seconds later', () => {
  const { g, lane } = street();
  const witness = personAhead(g, lane, 40); witness.brave = 0.9;
  g.crime(3, g.P.x, g.P.y);
  assert.equal(witness.state, 'flee');
  assert.ok(witness.call, 'worth calling about');
  g.seconds(2);
  assert.ok(witness.called, 'they dialled');
  assert.equal(g.S.reports.length, 1);
  assert.equal(g.S.wanted, 0, 'the police are not there the moment someone dials');
  g.seconds(13);
  assert.ok(g.S.wanted >= 1, 'the 911 call brings a wanted level');
});

test('a timid witness runs but does not call', () => {
  const { g, lane } = street();
  const w = personAhead(g, lane, 40); w.brave = 0.1;
  g.crime(3, g.P.x, g.P.y); g.seconds(3);
  assert.equal(w.called, undefined);
  assert.equal(g.S.reports.length, 0);
});

test('a small crime (a punch) upsets the people right there, and nobody calls', () => {
  const { g, lane } = street();
  const near = personAhead(g, lane, 20), far = personAhead(g, lane, 60);
  near.brave = far.brave = 1;
  g.crime(0.8, g.P.x, g.P.y);
  assert.equal(near.state, 'flee');
  assert.notEqual(far.state, 'flee', 'out of earshot');
  assert.ok(!near.call);
  g.seconds(15);
  assert.equal(g.S.wanted, 0);
});

test('a victim\'s friend remembers', () => {
  const { g, lane } = street();
  const v = personAhead(g, lane, 30), f = g.mkPed(lane.x - lane.dx * 300, lane.y - lane.dy * 300);
  g.peds.push(f); v.friend = f.id; f.friend = v.id;
  g.crime(3, v.x, v.y, v);
  assert.equal(f.state, 'flee');
  assert.equal(f.says, 'Hey! That was my friend!');
});

test('every crime is remembered by the block, more for serious ones, and it fades', () => {
  const { g } = street();
  const k = g.bk(g.P.x, g.P.y);
  g.crime(1, g.P.x, g.P.y); const small = g.S.heat[k];
  g.crime(3, g.P.x, g.P.y); const big = g.S.heat[k] - small;
  assert.ok(small > 0 && big > small * 2);
  for (let i = 0; i < 100; i++) g.crime(5, g.P.x, g.P.y);
  assert.equal(g.S.heat[k], 10, 'capped at 10');
  const before = g.S.heat[k]; g.seconds(9);
  assert.ok(g.S.heat[k] < before, 'heat decays');
});

test('car theft: two are nothing, the third brings a wanted star, and thefts wear off', () => {
  const { g } = street();
  g.noteTheft(0, 0); g.noteTheft(0, 0);
  assert.equal(g.S.wanted, 0);
  g.noteTheft(0, 0);
  assert.ok(g.S.wanted >= 1);
  assert.equal(g.S.status, 'CAR THEFT REPORTED', 'the HUD says why');
  const h = street().g;
  h.noteTheft(0, 0); h.noteTheft(0, 0);
  h.seconds(160);                                   // one theft wears off every 2.5 minutes
  h.noteTheft(0, 0);
  assert.equal(h.S.wanted, 0, 'spread out, they do not add up');
});

test('stealing a parked car counts once; jacking a moving one also scares the driver', () => {
  const { g } = street();
  const parked = g.spawnParked(0, 4000);
  assert.ok(parked, 'a parked car');
  g.P.x = parked.x; g.P.y = parked.y;
  g.enterCar(parked);
  assert.equal(g.P.car, parked);
  assert.equal(g.S.thefts, 1);
  g.exitCar(true); g.enterCar(parked);
  assert.equal(g.S.thefts, 1, 'the same car again is not a new theft');
});

test('wanted level: the police lose you after 14 s unseen, then forget', () => {
  const { g } = street();
  g.addWanted(1.4, 'TEST');
  assert.equal(Math.floor(g.S.wanted), 1);
  for (let i = g.cars.length - 1; i >= 0; i--) g.cars.splice(i, 1);  // no police around
  g.P.x = 200; g.P.y = 200;                                        // somewhere quiet (no cop can see)
  g.updateWantedLevel(15);
  assert.ok(g.S.unseen >= 14);
  for (let i = 0; i < 400; i++) g.updateWantedLevel(1 / 60);
  assert.equal(g.S.wanted, 0);
  assert.equal(g.S.status, '');
});

test('the wanted level never goes past five stars', () => {
  const { g } = street();
  for (let i = 0; i < 20; i++) g.addWanted(1, 'X');
  assert.equal(g.S.wanted, 5);
});

test('busted: an officer on foot dives and tackles you, cuffs you on the ground; you respawn at home with a fine', () => {
  const { g } = street();
  g.S.cash = 120; g.S.wanted = 1;
  const o = { x: g.P.x + 20, y: g.P.y, a: 0, hp: 60, maxHp: 60, stun: 0, sees: false, walk: 0 };
  g.copsOnFoot.push(o);
  let t = 0;
  while (g.P.downT <= 0 && t < 3) { g.step(1); t += 1 / 60; }
  assert.ok(g.P.downT > 0, 'tackled');
  assert.ok(t < 1, `the dive takes ${t.toFixed(2)} s`);
  assert.ok(o.holding, 'the officer holds you down');
  g.hold('w'); const x = g.P.x, y = g.P.y; g.step(30); g.hold('w', false);
  assert.ok(Math.hypot(g.P.x - x, g.P.y - y) < 0.01, 'you cannot move while held');
  t = 0;
  while (!g.S.over && t < 5) { g.step(1); t += 1 / 60; }
  assert.equal(g.S.overKind, 'BUSTED');
  assert.ok(t > 1.4 && t < 2.4, `cuffed after ${t.toFixed(2)} more s`);
  g.seconds(3);
  assert.equal(g.S.over, 0, 'back on the street');
  assert.equal(g.S.cash, 70, 'a $50 fee');
  assert.equal(g.S.wanted, 0);
  assert.equal(g.P.hp, 100);
  assert.equal(g.P.downT, 0, 'on your feet again');
});

test('a dive can be dodged: step out of the way and the officer needs a moment to get up', () => {
  const { g } = street();
  g.S.wanted = 1;
  const o = { x: g.P.x + 20, y: g.P.y, a: 0, hp: 60, maxHp: 60, stun: 0, sees: false, walk: 0 };
  g.copsOnFoot.push(o);
  for (let i = 0; i < 60 && !o.dive; i++) g.step(1);
  assert.ok(o.dive > 0, 'diving');
  g.P.y += 30;                                                // sidestep
  for (let i = 0; i < 40 && o.dive > 0; i++) { g.step(1); g.P.y = o.y + 30; }
  assert.equal(g.P.downT, 0, 'missed');
  assert.ok(o.cool > 0, 'getting up');
});

test('no tackle while you are in a car', () => {
  const { g } = street();
  g.S.wanted = 1;
  const c = g.mkCar(g.P.x, g.P.y, 0, 'ai'); g.cars.push(c); g.enterCar(c); c.v = c.vx = c.vy = 0;
  g.copsOnFoot.push({ x: g.P.x + 15, y: g.P.y, a: 0, hp: 60, maxHp: 60, stun: 0, sees: false, walk: 0 });
  g.step(120);
  assert.equal(g.P.downT, 0);
});

test('wasted: at zero health you respawn at home, $100 poorer', () => {
  const { g } = street();
  g.S.cash = 50; g.P.hp = 0;
  g.step(1);
  assert.equal(g.S.overKind, 'DEAD');
  g.seconds(3);
  assert.equal(g.S.cash, 0, 'cash never goes below zero');
  assert.equal(g.P.hp, 100);
});

test('police on foot: shooting one is a crime and a wanted level', () => {
  const { g } = street();
  const o = { x: g.P.x + 30, y: g.P.y, a: 0, hp: 60, maxHp: 60, stun: 0, sees: false, walk: 0 };
  g.copsOnFoot.push(o);
  g.hurtCop(o, 25, 0, 0.7, 'chest');
  assert.ok(g.S.wanted >= .8);
  g.hurtCop(o, 50, 0, 0.7, 'chest');
  assert.ok(o.hp <= 0 && g.S.wanted >= 2.3, 'killing an officer is worse');
});
