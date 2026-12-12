// The beach at Coney Island: the sea is open water on foot (wade, then swim), but not for cars; no guns in the
// water; nobody dives at a swimmer; the waves are the same numbers the renderer draws; beachgoers fill the sand.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./harness');

function shore(seed = 61) {
  const g = loadSim({ seed }); g.LIMITS.peds = 0; g.S.paused = false;
  g.cars.length = 0; g.peds.length = 0;
  g.P.x = 600; g.P.y = g.SEA_Y - 40; g.P.view = Math.PI / 2;   // on the sand, facing the sea (south, +y)
  return g;
}
const walk = (g, s) => { g.hold('w'); g.seconds(s); g.hold('w', false); };

test('you can walk into the sea: wading first, then swimming, slower and slower', () => {
  const g = shore();
  const y0 = g.P.y; g.hold('w'); g.seconds(1); const onSand = g.P.y - y0;
  g.seconds(3); assert.ok(g.P.wade, 'in the water'); g.hold('w', false);
  const y1 = g.P.y; g.hold('w'); g.seconds(1); const wading = g.P.y - y1;
  g.seconds(14); g.hold('w', false);
  assert.ok(g.P.swim, `out of depth at ${(g.P.y - g.SEA_Y).toFixed(0)} from the shore`);
  const y2 = g.P.y; walk(g, 1); const swimming = g.P.y - y2;
  assert.ok(onSand > wading && wading > swimming && swimming > 0, `${onSand} > ${wading} > ${swimming}`);
});

test('no shooting and no cars while swimming; nobody dives at a swimmer', () => {
  const g = shore(); g.P.y = g.SEA_Y + 220; g.step(2);
  assert.ok(g.P.swim);
  g.P.gun = 'pistol'; g.P.arms.pistol = { mag: 12, res: 0 };
  g.hold('j'); g.seconds(1); g.hold('j', false);
  assert.equal(g.P.arms.pistol.mag, 12, 'the gun stays dry');
  g.S.wanted = 2; const cop = { x: g.P.x, y: g.P.y - 20, a: Math.PI / 2, hp: 100, id: 999, walk: 0, dyT: 0 };
  g.copsOnFoot.push(cop); g.seconds(1);
  assert.ok(!(cop.dive > 0) && !(g.P.downT > 0), 'no tackle in the water');
});

test('cars cannot drive into the sea', () => {
  const g = shore();
  assert.ok(g.hitsWorld(600, g.SEA_Y + 60, 6), 'the sea is solid for cars and street people');
  assert.ok(!g.footBlocked(600, g.SEA_Y + 60, 6), 'but open on foot');
});

test('the waves move: the same spot rises and falls, and they are smaller near the shore', () => {
  const g = shore(); let lo = 1e9, hi = -1e9, nlo = 1e9, nhi = -1e9;
  for (let t = 0; t < 30; t += 0.1) {
    const h = g.waveH(700, g.SEA_Y + 250, t); lo = Math.min(lo, h); hi = Math.max(hi, h);
    const n = g.waveH(700, g.SEA_Y + 5, t); nlo = Math.min(nlo, n); nhi = Math.max(nhi, n);
  }
  assert.ok(hi - lo > 1.5, `swell ${(hi - lo).toFixed(2)}`);
  assert.ok(nhi - nlo < (hi - lo) * 0.5, 'smaller at the shore');
});

test('beachgoers come to the sand when you are near: they lie on towels, swim, walk the waterline', () => {
  const g = loadSim({ seed: 62 }); g.S.paused = false; g.LIMITS.peds = 60;
  g.cars.length = 0; g.peds.length = 0;
  g.P.x = 900; g.P.y = g.SEA_Y - 60;
  const seen = new Set(); let swimmers = 0;
  for (let s = 0; s < 60 * 90; s++) {
    g.step(1);
    if (s % 30) continue;
    for (const p of g.peds) if (p.beach) { if (p.act) seen.add(p.act.k); if (p.swim) swimmers++; }
  }
  const beach = g.peds.filter(p => p.beach);
  assert.ok(beach.length >= 10 && beach.length <= g.BEACH_MAX, `${beach.length} beachgoers`);
  assert.ok(seen.has('tan') && seen.has('swim'), [...seen].join(','));
  assert.ok(swimmers > 0, 'somebody is out in the waves');
  for (const s of g.BEACH_SPOTS) if (s.by) assert.ok(g.peds.some(p => p.id === s.by), 'a towel is held by someone who is still here');
});

test('no beachgoers far from the beach', () => {
  const g = loadSim({ seed: 63 }); g.S.paused = false; g.LIMITS.peds = 60; g.peds.length = 0;
  g.P.x = 900; g.P.y = 900; g.seconds(20);
  assert.equal(g.peds.filter(p => p.beach).length, 0);
});
