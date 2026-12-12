// The city: generated from a fixed seed, so it must be the same on every visit and on every machine.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { loadSim } = require('./harness');

const g = loadSim();
const hash = x => crypto.createHash('sha1').update(x).digest('hex').slice(0, 16);
const tileOf = (x, y) => g.tileAt(Math.floor(x / g.T), Math.floor(y / g.T));
const ROAD = 0, WALK = 1, BUILDING = 2, PARK = 3, WATER = 4, SAND = 5;

test('the city is the same every visit (golden hashes)', () => {
  // If you meant to change the city (a new park, a different seed), update these hashes in the same commit.
  assert.equal(hash(Buffer.from(g.tile)), 'c30763cd47d6b26c', 'tile grid changed');
  assert.equal(hash(JSON.stringify(g.blocks)), '30d72efa3769ddc2', 'block layout changed');
  assert.equal(hash(JSON.stringify(g.PACKAGES)), '36483c3aa091251c', 'hidden packages moved');
  assert.equal(hash(JSON.stringify(g.RACES.map(r => r.route))), 'cf2c7df3057ab8e1', 'race routes changed');
});

test('two loads build the identical city', () => {
  const h = loadSim({ seed: 99 });
  assert.deepEqual(Buffer.from(h.tile), Buffer.from(g.tile));
  assert.equal(JSON.stringify(h.turfs.map(t => [t.x0, t.y, t.gang.name])), JSON.stringify(g.turfs.map(t => [t.x0, t.y, t.gang.name])));
});

test('map shape: 20x20 blocks of 12 tiles, the river is water except the bridges', () => {
  assert.equal(g.W, g.BW * g.BS);
  assert.equal(g.tile.length, g.W * g.H);
  for (let ty = 0; ty < g.H; ty++) {
    const bj = Math.floor(ty / g.BS), bridge = g.BRIDGES.includes(bj) && ty % g.BS < 2;
    const t = g.tileAt(g.RIVER * g.BS + 5, ty);
    assert.equal(t, bridge ? ROAD : WATER, `river tile at row ${ty}`);
  }
  assert.equal(g.tileAt(-1, 5), BUILDING, 'outside the map is solid');
  assert.ok(g.solidAt(-10, -10));
});

test('every tile kind is one of the six', () => {
  for (const t of g.tile) assert.ok(t >= ROAD && t <= SAND);
});

test('the start, the shop doors and the rooms are on the pavement, facing the street', () => {
  assert.equal(tileOf(g.START.x, g.START.y), WALK);
  for (const R of g.ROOMS) {
    assert.equal(tileOf(R.door.x, R.door.y), WALK, R.name + ' door');
    const behind = tileOf(R.door.x - Math.cos(R.door.a) * g.T, R.door.y - Math.sin(R.door.a) * g.T);
    assert.equal(behind, BUILDING, R.name + ' has a building behind its door');
    const front = tileOf(R.door.x + Math.cos(R.door.a) * g.T, R.door.y + Math.sin(R.door.a) * g.T);
    assert.notEqual(front, BUILDING, R.name + ' door opens onto open ground');
  }
  const doors = g.ROOMS.map(R => R.door);
  for (let i = 0; i < doors.length; i++) for (let j = i + 1; j < doors.length; j++)
    assert.ok(Math.hypot(doors[i].x - doors[j].x, doors[i].y - doors[j].y) >= 4 * g.T - 1e-6, 'shop doors keep apart');
});

test('rooms are built far off the map and do not overlap', () => {
  for (const R of g.ROOMS) {
    assert.ok(R.ox + R.w < 0 && R.oy + R.d < 0, R.name + ' is off the map');
    assert.ok(!g.roomBlocked(R, R.exit.x, R.exit.y - 6, 4), R.name + ': you can stand inside the door');
  }
  const xs = g.ROOMS.map(R => [R.ox, R.ox + R.w]).sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i][0] >= xs[i - 1][1], 'rooms overlap');
});

test('twenty hidden packages, on open ground, far apart', () => {
  assert.equal(g.PACKAGES.length, 20);
  for (const k of g.PACKAGES) {
    const t = tileOf(k.x, k.y);
    assert.ok(t === WALK || t === PARK, 'package on walkable ground');
  }
  for (let i = 0; i < 20; i++) for (let j = i + 1; j < 20; j++)
    assert.ok(Math.hypot(g.PACKAGES[i].x - g.PACKAGES[j].x, g.PACKAGES[i].y - g.PACKAGES[j].y) >= 900);
});

test('race routes run along roads only, corner to corner', () => {
  for (const R of g.RACES) {
    assert.ok(R.route.length >= 3, R.name + ' has legs');
    for (let i = 1; i < R.route.length; i++) {
      const a = R.route[i - 1], b = R.route[i];
      assert.ok(a.x === b.x || a.y === b.y, 'legs are straight');
      assert.ok(g.roadBetween(a, b), `${R.name} leg ${i} is road all the way`);
    }
  }
});

test('gang turfs sit in alleys', () => {
  assert.ok(g.turfs.length > 20, 'there are turfs');
  for (const t of g.turfs) {
    assert.ok(t.b.alley);
    for (const x of [t.x0 + 8, (t.x0 + t.x1) / 2, t.x1 - 8]) {
      assert.equal(tileOf(x, t.y), WALK, 'turf line is the alley walkway');
      assert.ok(g.inAlley(x, t.y));
    }
  }
  assert.ok(!g.inAlley(g.START.x, g.START.y), 'the start is not an alley');
});

test('zone names and addresses', () => {
  const at = (bi, bj) => g.zoneName((bi * g.BS + 6) * g.T, (bj * g.BS + 6) * g.T);
  assert.equal(at(5, 5), 'Times Square');
  assert.equal(at(4, 4), 'Central Park');
  assert.equal(at(12, 3), 'Queens');
  assert.equal(at(2, 15), 'Brooklyn');
  assert.equal(at(g.RIVER, 3), 'East River Bridge');
  assert.match(g.crossStreet(g.START.x, g.START.y), /^.+ & \d+(st|nd|rd|th) St$/);
  assert.match(g.crossStreet(0, 11 * g.BS * g.T), /11th St|& \d+th St/);
});

test('helpers: angDiff, clamp, rng', () => {
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
  close(g.angDiff(0, Math.PI / 2), Math.PI / 2);
  close(g.angDiff(3, -3), 2 * Math.PI - 6);
  close(g.angDiff(-3, 3), 6 - 2 * Math.PI);
  for (let a = -10; a < 10; a += .7) for (let b = -10; b < 10; b += .9) {
    const d = g.angDiff(a, b); assert.ok(d >= -Math.PI - 1e-9 && d <= Math.PI + 1e-9);
  }
  assert.equal(g.clamp(5, 0, 3), 3); assert.equal(g.clamp(-1, 0, 3), 0); assert.equal(g.clamp(2, 0, 3), 2);
  const a = g.rng(5), b = g.rng(5), c = g.rng(6);
  const sa = [a(), a(), a()], sb = [b(), b(), b()];
  assert.deepEqual(sa, sb, 'same seed, same numbers');
  assert.notDeepEqual(sa, [c(), c(), c()]);
  for (const v of sa) assert.ok(v >= 0 && v < 1);
});

test('Coney Island: the south shore west of the river is street, boardwalk, sand and then the sea', () => {
  const bj = g.BEACH_ROW, ty0 = bj * g.BS;
  for (let bi = 0; bi < g.RIVER; bi++) {
    const tx = bi * g.BS + 6;
    assert.equal(g.tileAt(tx, ty0 + 1), ROAD); assert.equal(g.tileAt(tx, ty0 + 2), WALK, 'boardwalk');
    for (let ly = g.SAND_LY; ly < g.SEA_LY; ly++) assert.equal(g.tileAt(tx, ty0 + ly), SAND);
    for (let ly = g.SEA_LY; ly < g.BS; ly++) assert.equal(g.tileAt(tx, ty0 + ly), WATER);
    assert.equal(g.zoneName(tx * g.T, (ty0 + 4) * g.T), 'Coney Island');
  }
  assert.ok(g.seaAt(500, g.SEA_Y + 50) && !g.seaAt(500, g.SEA_Y - 50), 'the sea starts at the waterline');
  assert.ok(!g.seaAt((g.RIVER * g.BS + 5) * g.T, 3000), 'the river is not the sea');
  assert.ok(g.beachY(g.BEACH_Y0) > g.beachY(g.SEA_Y) && g.beachY(g.SEA_Y) > g.beachY(g.SEA_Y + 200), 'the ground slopes down into the sea');
});
