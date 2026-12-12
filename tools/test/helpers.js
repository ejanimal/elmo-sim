// Small helpers shared by the tests: places to stand, people to test on, a fingerprint of the world.
'use strict';
const crypto = require('crypto');

/** A spot on the pavement with `len` units of open, walkable ground straight ahead along +x or +y. */
function openLane(g, len = 60, from = g.P) {
  const T = g.T, tileAt = g.tileAt;
  const walk = (x, y) => { const t = tileAt(Math.floor(x / T), Math.floor(y / T)); return t === 1 || t === 3; };
  for (let r = 0; r < 4000; r += 8) for (const [ox, oy] of [[r, 0], [0, r], [-r, 0], [0, -r]]) {
    const x = from.x + ox, y = from.y + oy;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      let ok = true;
      for (let s = -6; s <= len && ok; s += 2) ok = walk(x + dx * s, y + dy * s) && walk(x + dx * s - dy * 4, y + dy * s + dx * 4) && walk(x + dx * s + dy * 4, y + dy * s - dx * 4);
      if (ok) return { x, y, dx, dy, a: Math.atan2(dy, dx) };
    }
  }
  throw new Error('no open lane found');
}

/** Stand the player at lane start facing along it, on foot, outside. */
function standAt(g, lane) {
  const P = g.P; P.x = lane.x; P.y = lane.y; P.a = lane.a; P.car = null; P.inside = null;
  g.set('aimA', lane.a); return P;
}

/** A calm person `d` units ahead of the player along the lane. */
function personAhead(g, lane, d = 30) {
  const p = g.mkPed(lane.x + lane.dx * d, lane.y + lane.dy * d);
  p.a = lane.a + Math.PI; p.friend = null; g.peds.push(p); return p;
}

/** Everything that makes up the world's state, as a short hash: equal hashes mean identical worlds. */
function worldHash(g) {
  const r = v => Math.round(v * 1e4) / 1e4, S = g.S, P = g.P;
  const s = JSON.stringify({
    P: [r(P.x), r(P.y), r(P.a), r(P.hp), P.car && P.car.id, P.gun],
    S: [S.cash, r(S.wanted), S.over, JSON.stringify(S.heat), r(S.time), r(S.hour), S.weather],
    cars: g.cars.map(c => [c.id, c.kind, r(c.x), r(c.y), r(c.a), r(c.hp)]),
    peds: g.peds.map(p => [p.id, p.state, r(p.x), r(p.y), r(p.hp)]),
    corpses: g.corpses.map(b => [b.id, r(b.x), r(b.y)]),
  });
  return crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
}

module.exports = { openLane, standAt, personAhead, worldHash };
