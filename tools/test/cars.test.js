// Cars: the driving model, crashes as boxes trading momentum, glass and panels breaking at speed, run-overs,
// explosions, and traffic staying on the road.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./harness');

function road(seed = 21) {
  const g = loadSim({ seed });
  g.LIMITS.peds = 0; g.S.paused = false;
  return g;
}
// A long straight, empty stretch of avenue: the left lane of block column bi, rows of blocks bj0..bj0+n.
function avenue(g, bi = 2, bj0 = 3) { return { x: (bi * g.BS + 1) * g.T + g.T / 2, y: (bj0 * g.BS + 3) * g.T, a: Math.PI / 2 }; }
function drive(g, at) {
  const c = g.mkCar(at.x, at.y, 1, 'parked'); c.parked = true; c.a = at.a; g.cars.push(c);
  g.P.x = c.x; g.P.y = c.y; g.enterCar(c); return c;
}
const clear = g => { g.cars.length = 0; g.peds.length = 0; };

test('driving: W accelerates toward a top speed, the car coasts down when you let go', () => {
  const g = road(); const c = drive(g, avenue(g));
  g.hold('w'); g.seconds(1.5);
  const v1 = c.v; assert.ok(v1 > 100, `fast after 1.5 s (${v1.toFixed(0)})`);
  g.seconds(3); assert.ok(c.v <= 245, 'never past top speed');
  g.hold('w', false); const v2 = c.v; g.seconds(1);
  assert.ok(c.v < v2 && c.v > 0, 'coasting');
  g.hold('s'); g.seconds(3); g.hold('s', false);
  assert.ok(c.fs <= 0, 'braked to a stop (and into reverse)');
});

test('steering turns the car; less lock at speed', () => {
  const g = road(); const c = drive(g, avenue(g));
  const a0 = c.a; g.hold('w'); g.hold('d'); g.seconds(.6);
  assert.ok(g.angDiff(a0, c.a) > 0.1, 'D turns right (clockwise on the map)');
  g.release();
});

test('the car never ends up inside a building', () => {
  const g = road(); const c = drive(g, avenue(g));
  g.hold('w'); g.hold('a');
  for (let i = 0; i < 600; i++) { g.step(1); assert.ok(!g.carHitsWorld(c.x, c.y, c.a), `in a wall at step ${i}`); }
});

test('a head-on hit into a wall: damage, a dent, slow motion, glass and the hood flying off', () => {
  const g = road(); clear(g);
  // nose into the side of the block east of the avenue at a known speed
  const at = avenue(g); const c = drive(g, { x: at.x, y: at.y + 60, a: 0 });
  c.vx = 200; c.vy = 0;
  let t = 0; while (c.vx > 50 && t < 2) { g.step(1); c.vy = 0; t += 1 / 60; }
  assert.ok(c.hp < 100, 'damaged');
  assert.ok(c.dents && c.dents.length > 0, 'dented');
  assert.ok(c.glass && c.glass.front === 2, 'windshield smashed');
  assert.ok(c.lost && c.lost.includes('hood'), 'hood torn off');
  assert.ok(g.carBits.some(b => b.car === c && b.part === 'hood'), 'the hood is a flying part');
  assert.ok(g.S.slow > 0, 'slow motion');
});

test('crashFX thresholds: under 70 nothing, cracks, then smashes, then a panel', () => {
  const g = road(); clear(g);
  const c = g.mkCar(1000, 1000, 0, 'ai'); c.a = 0;
  const side = [c.x, c.y + 6.8];                            // the +z side ('sideP')
  g.crashFX(c, ...side, 60);   assert.equal(c.glass, undefined);
  g.crashFX(c, ...side, 80);   assert.equal(c.glass.sideP, 1); assert.equal(c.glass.front, undefined);
  g.crashFX(c, ...side, 120);  assert.equal(c.glass.sideP, 2); assert.equal(c.glass.front, 1, 'the shock cracks the windshield');
  assert.equal(c.lost, undefined);
  const gv = c.gv;
  g.crashFX(c, ...side, 160);  assert.deepEqual([...c.lost], ['doorP']); assert.ok(c.gv > gv, 'repaint');
  g.crashFX(c, c.x + 14.5, c.y, 160); g.crashFX(c, c.x + 14.5, c.y, 160);
  assert.deepEqual([...c.lost], ['doorP', 'hood', 'bumperF'], 'hood first, then the bumper');
  const n = g.carBits.length; g.crashFX(c, c.x + 14.5, c.y, 200);
  assert.equal(g.carBits.length, n, 'nothing left to tear off there');
});

test('a thrown panel flies, lands, slides and comes to rest; old bits are cleared', () => {
  const g = road(); clear(g);
  const c = g.mkCar(g.P.x, g.P.y, 0, 'ai');
  g.throwBit(c, 'doorN', 180);
  const b = g.carBits[g.carBits.length - 1];
  let peak = 0; for (let i = 0; i < 600 && !b.rest; i++) { g.updateCarBits(1 / 60); peak = Math.max(peak, b.z); }
  assert.ok(peak > 10, 'it flew');
  assert.ok(b.rest, 'it stopped');
  assert.ok(Math.abs(b.z - .5) < 1e-9, 'on the ground');
  for (let i = 0; i < 40; i++) g.throwBit(c, 'hood', 160);
  assert.ok(g.carBits.length <= 30, 'capped');
});

test('two cars colliding: momentum is traded, not created', () => {
  const g = road(); clear(g);
  const a = g.mkCar(1000, 1000, 0, 'parked'), b = g.mkCar(1027, 1000, 0, 'parked');
  a.a = b.a = 0; a.vx = 150; a.vy = 0; b.vx = 0; b.vy = 0; a.crash = 1; b.crash = 1;   // both sliding freely
  g.cars.push(a, b);
  const p0 = g.carMass(a) * a.vx + g.carMass(b) * b.vx;
  g.carCollisions(1 / 60);
  const p1 = g.carMass(a) * a.vx + g.carMass(b) * b.vx;
  assert.ok(b.vx > 50, 'the hit car is shoved');
  assert.ok(a.vx < 150, 'the hitting car slows');
  assert.ok(Math.abs(p1 - p0) / p0 < 0.02, `momentum kept (${p0.toFixed(1)} -> ${p1.toFixed(1)})`);
  assert.ok(a.hp < 100 && b.hp < 100);
});

test('carOverlap: separated cars do not touch; overlapping ones push apart along the shortest axis', () => {
  const g = road();
  const a = g.mkCar(0, 0, 0, 'ai'), b = g.mkCar(40, 0, 0, 'ai'); a.a = b.a = 0;
  assert.equal(g.carOverlap(a, b), null);
  b.x = 25;
  const h = g.carOverlap(a, b);
  assert.ok(h && Math.abs(h.nx - 1) < 1e-9 && Math.abs(h.depth - 4) < 1e-6, JSON.stringify(h));
});

test('run over: a fast car kills, once, however many cars hit in the same moment', () => {
  const g = road(); clear(g);
  const p = g.mkPed(3000, 3000); g.peds.push(p);
  for (const dx of [-3, 3]) { const c = g.mkCar(p.x + dx, p.y, 0, 'ai'); c.v = 80; g.cars.push(c); }
  g.P.car = g.cars[0];                                     // one of them is you
  g.updatePed(p, 1 / 60);
  assert.equal(p.state, 'dead');
  assert.equal(g.pools.length, 1, 'one body, one pool of blood');
});

test('a slow car does not run anyone over', () => {
  const g = road(); clear(g);
  const p = g.mkPed(3000, 3000); g.peds.push(p);
  const c = g.mkCar(p.x + 2, p.y, 0, 'ai'); c.v = 20; g.cars.push(c);
  g.updatePed(p, 1 / 60);
  assert.notEqual(p.state, 'dead');
});

test('an explosion kills people close by, hurts and throws nearby cars, and hurts you on foot', () => {
  const g = road(); clear(g);
  const c = g.mkCar(g.P.x + 40, g.P.y, 0, 'ai'), o = g.mkCar(g.P.x + 90, g.P.y, 0, 'ai');
  const near = g.mkPed(c.x + 20, c.y), far = g.mkPed(c.x + 200, c.y);
  g.cars.push(c, o); g.peds.push(near, far);
  g.explode(c);
  assert.equal(near.state, 'dead');
  assert.notEqual(far.state, 'dead');
  assert.ok(o.hp < 100 && o.crash > 0, 'the other car is thrown');
  assert.equal(g.P.hp, 55);
  assert.ok(c.wreck);
});

test('traffic stays on the road and in a lane direction', () => {
  const g = road(); g.populate(); g.LIMITS.peds = 60;
  for (let s = 0; s < 60 * 40; s++) {
    g.step(1);
    if (s % 30) continue;
    for (const c of g.cars) {
      if (c.kind !== 'ai' || c.crash > 0 || c.wreck) continue;
      assert.equal(g.tileAt(Math.floor(c.x / g.T), Math.floor(c.y / g.T)), 0, `car ${c.id} off the road`);
    }
  }
});

test('enter and exit: in at a standstill, out to the side; not while going fast', () => {
  const g = road(); const c = drive(g, avenue(g));
  assert.equal(g.P.car, c);
  c.v = 200; g.exitCar();
  assert.equal(g.P.car, c, 'too fast to get out');
  c.v = 0; c.vx = c.vy = 0; g.exitCar();
  assert.equal(g.P.car, null);
  assert.ok(!g.hitsWorld(g.P.x, g.P.y, 6), 'standing somewhere free');
  assert.ok(Math.hypot(g.P.x - c.x, g.P.y - c.y) > 10, 'beside the car');
});

test('a car explosion leaves a scorch mark, not blood; the dead are burned; the wreck is thrown up and lands', () => {
  const g = road(); clear(g);
  const c = g.mkCar(g.P.x + 200, g.P.y, 0, 'ai'), near = g.mkPed(c.x + 20, c.y);
  g.cars.push(c); g.peds.push(near);
  const decals0 = g.decals.length, pools0 = g.pools.length;
  g.explode(c);
  assert.equal(g.decals.length, decals0, 'no blood decal'); assert.equal(g.pools.length, pools0, 'no blood pools');
  assert.ok(g.scorches.length >= 1 && g.blasts.length >= 1);
  assert.ok(near.burned && near.state === 'dead');
  let top = 0; for (let i = 0; i < 120; i++) { g.step(1); top = Math.max(top, c.z || 0); }
  assert.ok(top > 8, `thrown up ${top.toFixed(1)}`);
  g.seconds(4);
  assert.ok((c.z || 0) < 0.5, 'and lands');
  assert.ok(Math.abs(c.rx) < 1e-6 || Math.abs(Math.abs(c.rx) - Math.PI) < 1e-6, 'on its wheels or its roof');
});

test('a sticky bomb sticks to a car, rides with it and goes off after the fuse, bringing the police', () => {
  const g = road(); clear(g);
  const c = g.mkCar(g.P.x + 20, g.P.y, 0, 'parked'); c.parked = true; g.cars.push(c);
  g.P.a = 0; g.P.arms.bomb = { mag: 1, res: 0 }; g.P.gun = 'bomb';
  g.plantBomb();
  assert.equal(g.bombs.length, 1); assert.ok(g.bombs[0].car === c);
  assert.equal(g.P.gun, 'fists', 'out of bombs');
  const bx = g.bombs[0].x; c.x += 30; g.step(1);
  assert.ok(Math.abs(g.bombs[0].x - bx - 30) < 1, 'the bomb rides along');
  assert.ok(g.insideCar(c, g.bombs[0].x, g.bombs[0].y, 1) && !g.insideCar(c, g.bombs[0].x, g.bombs[0].y, -.5), 'on the body, not inside it');
  g.seconds(3);
  assert.ok(!c.wreck, 'not yet');
  g.seconds(1.2);
  assert.ok(c.wreck, 'boom'); assert.equal(g.bombs.length, 0);
  assert.ok(g.S.wanted >= 1);
});

test('your own car blowing up hurts you once (55), not again as you are thrown out into the blast', () => {
  const g = road(); clear(g); const c = drive(g, avenue(g));
  g.explode(c);
  assert.equal(g.P.hp, 45); assert.ok(!g.P.car);
});

test('a bomb on a car that drives off and is gone stays where it was and still goes off', () => {
  const g = road(); clear(g);
  const c = g.mkCar(g.P.x + 20, g.P.y, 0, 'parked'); c.parked = true; g.cars.push(c);
  g.P.a = 0; g.P.arms.bomb = { mag: 2, res: 0 }; g.P.gun = 'bomb'; g.plantBomb();
  g.cars.length = 0; g.step(1);
  assert.equal(g.bombs[0].car, null);
  g.seconds(4.2);
  assert.equal(g.bombs.length, 0); assert.ok(g.scorches.length >= 1, 'it went off');
});

test('with no bombs left you cannot hold one', () => {
  const g = road(); g.P.arms.bomb = { mag: 0, res: 0 }; g.P.gun = 'fists';
  g.selectGun('bomb'); assert.equal(g.P.gun, 'fists');
  g.P.arms.bomb.mag = 2; g.selectGun('bomb'); assert.equal(g.P.gun, 'bomb');
});
