// System tests: the whole simulation over minutes of play.
//  - soak: a "monkey" player mashes keys, drives, fights and dies for minutes of game time on several seeds; after
//    every second the world must still make sense (no NaN, nobody inside walls, nothing piling up without bound).
//  - determinism: the same seed and the same inputs give exactly the same world (the base for replays and for
//    reproducing a bug from a seed).
//  - performance: one simulation step must stay well inside the 16.7 ms frame budget.
// SOAK_MINUTES (environment) makes the soak longer, e.g. SOAK_MINUTES=20 for a release check.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim, seeded } = require('./harness');
const { worldHash } = require('./helpers');

const KEYS = ['w', 'a', 's', 'd', ' ', 'Shift', 'j'];
const PRESSES = ['e', 'e', 'e', '1', '2', '3', '4', '5', '6', 'r', 'h', 'g', 'y', 'b', 'z'];

// A scripted, random-but-repeatable player. r: a seeded random source for the inputs (not the game's).
function monkey(g, r, s) {
  if (s % 20 === 0) for (const k of KEYS) g.hold(k, r() < (k === 'w' ? .6 : .2));
  if (s % 45 === 0 && r() < .5) g.press(PRESSES[Math.floor(r() * PRESSES.length)]);
  if (s % 30 === 0) g.set('aimA', r() * 6.283);
  g.mouse.down = (s % 90) < 25 && r() < .9;
  g.S.shop = false; g.S.settings = false; g.S.inv = false;  // menus would pause the game; close them right away
  if (g.P.inside && s % 600 === 300) g.leaveRoom();        // doors take you in by walking; walk back out now and then
  if (s % 1800 === 900) g.S.cash += 600;                  // money for the gun shop (B) now and then
  if (s % 1800 === 0) { g.P.arms.smg = { mag: 30, res: 90 }; g.press(r() < .5 ? '5' : '1'); }
  if (s % 900 === 450 && !g.P.car && !g.P.inside) {         // walk up to the nearest car and get in
    let best = null, bd = 400;
    for (const c of g.cars) { const d = Math.hypot(c.x - g.P.x, c.y - g.P.y); if (d < bd && !c.wreck && c.hp > 0) { bd = d; best = c; } }
    if (best) { g.P.x = best.x + 20; g.P.y = best.y; if (g.hitsWorld(g.P.x, g.P.y, 5)) g.P.x -= 40; if (!g.hitsWorld(g.P.x, g.P.y, 5)) g.press('e'); }
  }
}

function checkWorld(g, where) {
  const fin = (o, what) => {
    for (const k of ['x', 'y']) assert.ok(Number.isFinite(o[k]), `${where}: ${what}.${k} is ${o[k]}`);
  };
  fin(g.P, 'player');
  assert.ok(g.P.hp <= 100, `${where}: health over 100`);
  assert.ok(Number.isFinite(g.S.cash) && g.S.cash >= 0, `${where}: cash ${g.S.cash}`);
  assert.ok(g.S.wanted >= 0 && g.S.wanted <= 5, `${where}: wanted ${g.S.wanted}`);
  if (!g.P.car && !g.P.inside) assert.ok(!g.footBlocked(g.P.x, g.P.y, 4.5), `${where}: player inside a wall`);   // the sea is open on foot
  for (const c of g.cars) {
    fin(c, 'car ' + c.id);
    assert.ok(Number.isFinite(c.a) && Number.isFinite(c.hp), `${where}: car ${c.id} angle/hp`);
    if (!c.wreck && c.mode !== 'block') assert.ok(!g.solidAt(c.x, c.y), `${where}: car ${c.id} (${c.kind}) inside a building`);
  }
  for (const p of g.peds) {
    fin(p, 'person ' + p.id);
    assert.ok(Number.isFinite(p.hp), `${where}: person ${p.id} hp`);
    assert.ok(!(p.state === 'walk' && g.solidAt(p.x, p.y) && !g.seaAt(p.x, p.y) && !p.gang), `${where}: person ${p.id} walking inside a building`);
  }
  for (const b of g.corpses) fin(b, 'body ' + b.id);
  for (const b of g.carBits) { fin(b, 'car part'); assert.ok(Number.isFinite(b.z)); }
  // bounded: nothing piles up
  assert.ok(g.cars.length <= 90, `${where}: ${g.cars.length} cars`);
  assert.ok(g.peds.length <= g.LIMITS.peds + 5 * 6, `${where}: ${g.peds.length} people`);
  assert.ok(g.corpses.length <= g.CORPSE_MAX);
  assert.ok(g.parts.length <= g.LIMITS.parts);
  assert.ok(g.debris.length <= 260 + 40 && g.decals.length <= 150 + 40 && g.pools.length <= 24 + 4);
  assert.ok(g.bullets.length < 200 && g.carBits.length <= 30 && g.events.length < 200);
  assert.ok(g.emsCalls.length <= g.CORPSE_MAX);
  assert.ok(g.copsOnFoot.length <= 40, `${where}: ${g.copsOnFoot.length} officers`);
  assert.ok(g.S.reports.length <= 3);
}

const minutes = Number(process.env.SOAK_MINUTES || 2);
for (const seed of [1, 2, 3]) {
  test(`soak: ${minutes} minutes of chaotic play, seed ${seed}`, () => {
    const g = loadSim({ seed }).populate();
    const r = seeded(1000 + seed);
    const seen = { car: 0, shot: 0, dead: 0, over: 0 };
    for (let s = 0; s < minutes * 3600; s++) {
      monkey(g, r, s);
      g.step(1);
      if (g.P.car) seen.car++;
      if (g.bullets.length) seen.shot++;
      if (g.S.over) seen.over++;
      if (s % 60 === 59) checkWorld(g, `seed ${seed} t=${((s + 1) / 60).toFixed(0)}s`);
    }
    seen.dead = g.corpses.length;
    // the monkey must actually have played, or the test proves nothing
    assert.ok(seen.car > 0 && seen.shot > 0, 'the run drove and shot: ' + JSON.stringify(seen));
  });
}

test(`soak on the beach: ${minutes} minutes of chaos at Coney Island (swimmers, beachgoers, police at the shore)`, () => {
  const g = loadSim({ seed: 4 }).populate();
  const r = seeded(1004); let swam = 0, beach = 0;
  for (let s = 0; s < minutes * 3600; s++) {
    if (s % 1200 === 0 && !g.P.car && !g.P.inside) { g.P.x = 300 + r() * 2400; g.P.y = g.SEA_Y + r() * 260 - 60; g.P.view = r() < .6 ? Math.PI / 2 : -Math.PI / 2; }   // back to the shore now and then, facing the sea or the beach
    monkey(g, r, s);
    g.step(1);
    if (g.P.swim) swam++;
    if (s % 60 === 59) { checkWorld(g, `beach t=${((s + 1) / 60).toFixed(0)}s`); beach = Math.max(beach, g.peds.filter(p => p.beach).length); }
  }
  assert.ok(swam > 0 && beach > 0, `swam ${swam} steps, up to ${beach} beachgoers`);
});

test('determinism: the same seed and inputs give the same world, step for step', () => {
  const run = () => {
    const g = loadSim({ seed: 9 }).populate(); const r = seeded(77); const hashes = [];
    for (let s = 0; s < 60 * 45; s++) { monkey(g, r, s); g.step(1); if (s % 300 === 299) hashes.push(worldHash(g)); }
    return hashes;
  };
  const a = run(), b = run();
  assert.deepEqual(b, a);
  const c = loadSim({ seed: 10 }).populate(); c.seconds(5);
  assert.notEqual(worldHash(c), a[0], 'a different seed is a different game');
});

test('performance: a simulation step in a busy street costs well under a frame', () => {
  const g = loadSim({ seed: 4 }).populate();
  g.seconds(5);                                             // warm up, let the street fill
  const n = 600, t0 = process.hrtime.bigint();
  g.step(n);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / n;
  // The browser runs up to 4 steps per frame. The budget is generous (CI machines vary); a real regression in
  // the hot loops (e.g. an O(n²) pass over people) blows through it.
  assert.ok(ms < 6, `${ms.toFixed(2)} ms per step with ${g.peds.length} people and ${g.cars.length} cars`);
  console.log(`# sim step: ${ms.toFixed(3)} ms (${g.peds.length} people, ${g.cars.length} cars)`);
});
