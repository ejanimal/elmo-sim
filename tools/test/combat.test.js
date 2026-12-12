// Combat rules: where a bullet lands decides how many it takes (head 1, chest 3, arm 4, a leg drops them crawling),
// bullets are real projectiles, six punches knock someone out for good, and the gun shop sells what it says.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./harness');
const { openLane, standAt, personAhead } = require('./helpers');

function arena(seed = 3) {
  const g = loadSim({ seed });
  g.LIMITS.peds = 0;                       // nobody else wanders in
  g.S.paused = false;
  const lane = openLane(g, 70);
  standAt(g, lane);
  return { g, lane };
}

// One bullet into a zone, the way updateBullets does it (one step apart, so hits don't add up into a knock-down)
function shootZone(g, p, zone, gun = 'pistol') {
  const G = g.GUNS[gun];
  const b = { trav: 10, range: G.range, power: G.power };
  g.hurtPed(p, g.zoneDamage(p, zone, b), g.P, { a: 0, f: 0.1, zone });
  g.step(1);
}

for (const [zone, hits] of [['head', 1], ['chest', 3], ['arm', 4]]) {
  test(`${zone}: ${hits} pistol hit(s) to kill, not one fewer`, () => {
    const { g, lane } = arena();
    const p = personAhead(g, lane, 30);
    for (let i = 0; i < hits - 1; i++) shootZone(g, p, zone);
    assert.ok(p.hp > 0, `alive after ${hits - 1}`);
    shootZone(g, p, zone);
    assert.ok(p.hp <= 0, `dead after ${hits}`);
    g.seconds(2);
    assert.equal(p.state, 'dead', 'down for good');
  });
}

test('a leg hit drops them crawling, and they drag themselves away', () => {
  const { g, lane } = arena();
  const p = personAhead(g, lane, 30);
  shootZone(g, p, 'leg');
  assert.equal(p.state, 'crawl');
  assert.ok(p.hp > 0);
  const d0 = Math.hypot(p.x - g.P.x, p.y - g.P.y);
  g.seconds(5);
  assert.equal(p.state, 'crawl', 'still crawling');
  assert.ok(Math.hypot(p.x - g.P.x, p.y - g.P.y) > d0, 'crawled away from the shooter');
});

test('a hard shove (several pellets at once) knocks someone off their feet for good', () => {
  const { g, lane } = arena();
  const p = personAhead(g, lane, 30);
  for (let i = 0; i < 4; i++) g.hurtPed(p, 1, g.P, { a: 0, f: 0.32, zone: 'chest' });   // one shotgun blast: same step
  assert.ok(p.hp <= 0, 'hitF >= 1.1 means down, and down means dead');
});

test('bodyHit: the zone depends on the height and the side of the body', () => {
  const { g, lane } = arena();
  const p = personAhead(g, lane, 30); p.a = 0;
  const at = (z, side = 0) => g.bodyHit(p, { x: p.x, y: p.y + side, z });
  assert.equal(at(12), 'head');
  assert.equal(at(8), 'chest');
  assert.equal(at(3), 'leg');
  assert.equal(at(8, 2.5), 'arm');
  assert.equal(at(14), null, 'over the head');
  assert.equal(g.bodyHit(p, { x: p.x + 5, y: p.y, z: 8 }), null, 'beside them');
});

test('a fired pistol round flies, hits the chest of the person in front and bleeds', () => {
  const { g, lane } = arena();
  const p = personAhead(g, lane, 40);
  g.P.gun = 'pistol'; g.P.arms.pistol = { mag: 12, res: 24 };
  g.set('aimX', p.x); g.set('aimZ', p.y); g.set('aimH', 8);
  g.shoot();
  assert.equal(g.P.arms.pistol.mag, 11, 'one round fired');
  assert.equal(g.bullets.length, 1);
  g.step(3);
  assert.equal(g.bullets.length, 0, 'the bullet is spent');
  assert.ok(p.hp < 30 && p.hp > 0, `hit once in the chest (hp ${p.hp})`);
  assert.ok(g.debris.some(d => d.blood), 'blood drops fly');
  assert.ok(g.S.heat[g.bk(p.x, p.y)] > 0, 'the block remembers');
});

test('semi-automatic: holding the trigger fires once; the magazine empties and reloads', () => {
  const { g } = arena();
  g.P.gun = 'pistol'; g.P.arms.pistol = { mag: 2, res: 5 };
  g.shoot(); g.P.fire = 0; g.shoot();
  assert.equal(g.P.arms.pistol.mag, 1, 'trigger still held: no second shot');
  g.P.trig = false; g.P.fire = 0; g.shoot();
  assert.equal(g.P.arms.pistol.mag, 0);
  assert.ok(g.P.reloadT > 0, 'an empty magazine reloads by itself');
  g.seconds(g.GUNS.pistol.reload + .1);
  assert.equal(g.P.arms.pistol.mag, 5, 'all five spare rounds go in (a magazine holds 12)');
  assert.equal(g.P.arms.pistol.res, 0);
});

test('six punches: five rock them, the sixth (an uppercut) kills', () => {
  const { g, lane } = arena();
  const p = personAhead(g, lane, 8);
  const kinds = [];
  for (let i = 0; i < 6; i++) {
    p.x = lane.x + lane.dx * 8; p.y = lane.y + lane.dy * 8;   // keep them in reach (they try to run)
    p.stagger = 0; g.P.fire = 0;
    g.punch(g.GUNS.fists);
    kinds.push(g.P.punchKind);
    g.step(8);                                                   // the fist lands after PUNCH_LAND
    if (i < 5) assert.ok(p.hp > 0, `standing after punch ${i + 1}`);
  }
  assert.equal(kinds[5], 'upper', 'the knockout is an uppercut');
  assert.equal(JSON.stringify(kinds.slice(0, 4)), JSON.stringify(['jab', 'cross', 'hook', 'upper']), 'a combo');
  g.seconds(2);
  assert.equal(p.state, 'dead');
  assert.ok(g.S.slow > 0 || g.S.time > 0, 'slow motion was set on the knockout');
});

test('a punch at nobody is a swing at the air; a punch never reaches past arm length', () => {
  const { g, lane } = arena();
  const p = personAhead(g, lane, 25);
  g.punch(g.GUNS.fists); g.step(10);
  assert.equal(p.hp, 30);
  assert.equal(p.punches || 0, 0);
});

test('the gun shop: buying costs money, gives the gun and two magazines; ammo after that', () => {
  const { g } = arena();
  g.S.cash = 160;
  g.buyGun('pistol');
  assert.equal(g.S.cash, 10);
  assert.equal(JSON.stringify(g.P.arms.pistol), JSON.stringify({ mag: 12, res: 24 }));
  assert.equal(g.P.gun, 'pistol', 'the new gun is in your hand');
  g.buyGun('pistol');
  assert.equal(g.S.cash, 10, 'not enough cash for ammo: nothing happens');
  g.S.cash = 20; g.buyGun('pistol');
  assert.equal(g.P.arms.pistol.res, 48);
  assert.equal(g.S.cash, 0);
  g.buyGun('rifle');
  assert.equal(g.P.arms.rifle, undefined, 'no money, no rifle');
  g.buyGun('fists'); g.buyGun('nonsense');                     // free or unknown: ignored
});

test('you can only pick a gun you own', () => {
  const { g } = arena();
  g.selectGun('smg'); assert.equal(g.P.gun, 'fists');
  g.selectGun('stun'); assert.equal(g.P.gun, 'stun', 'the stun blaster is free');
  g.P.arms.smg = { mag: 30, res: 0 }; g.selectGun('smg'); assert.equal(g.P.gun, 'smg');
});

test('every gun in the table is complete and sane', () => {
  const { g } = arena();
  for (const id of g.GUN_IDS) {
    const G = g.GUNS[id];
    assert.ok(typeof G.key === 'string' && G.name && G.rate > 0, id);
    if (G.bomb) { assert.ok(G.price > 0 && G.mag > 0 && G.shop === 'bombs', id); continue; }   // thrown, not fired
    if (G.melee) continue;
    assert.ok(G.speed > 0 && G.pellets >= 1 && G.range > 0 && G.loud > 0, id);
    if (G.price) assert.ok(G.mag > 0 && G.reload > 0 && G.ammoPrice > 0 && G.power > 0, id);
  }
  const keys = g.GUN_IDS.map(id => g.GUNS[id].key);
  assert.equal(new Set(keys).size, keys.length, 'one key per gun');
});
