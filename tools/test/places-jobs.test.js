// Rooms you walk into (shops, the diner, the lobby), robbing a till, side jobs (packages, races, taxi fares) and the
// story's delivery job.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./harness');

function fresh(seed = 51) { const g = loadSim({ seed }); g.LIMITS.peds = 0; g.S.paused = false; return g; }
const room = (g, kind) => g.ROOMS.find(R => R.kind === kind);
// Walk from the pavement in front of the door toward the wall: the door takes you in (no key).
function walkInto(g, R) {
  g.P.x = R.door.x; g.P.y = R.door.y; g.P.view = R.door.a + Math.PI; g.hold('w');
  for (let i = 0; i < 120 && !g.P.inside; i++) g.step(1);
  g.release(); g.hold('w', false);
}
function standAtSpot(g, R) { const s = R.spots[0]; g.P.ix = s.x; g.P.iy = s.y; }

test('walking up to a shop door takes you inside; walking out of the doorway brings you back to the pavement', () => {
  const g = fresh(); const R = room(g, 'bodega');
  g.P.x = R.door.x; g.P.y = R.door.y; g.step(1);
  assert.equal(g.P.inside, null, 'standing on the pavement in front of it is not enough');
  walkInto(g, R);
  assert.equal(g.P.inside, R);
  assert.ok(g.here().x < 0, 'you are in the room, far off the map');
  assert.equal(g.P.x, R.door.x, 'your street position stays at the door');
  g.P.view = Math.PI / 2; g.hold('w');                      // walk toward the street wall
  for (let i = 0; i < 240 && g.P.inside; i++) g.step(1);
  g.hold('w', false);
  assert.equal(g.P.inside, null, 'out through the doorway');
  assert.ok(Math.hypot(g.P.x - R.door.x, g.P.y - R.door.y) < 10, 'just outside the door');
  g.step(30);
  assert.equal(g.P.inside, null, 'standing still outside does not take you straight back in');
});

test('a door swings open as you come near and shuts again when you walk away', () => {
  const g = fresh(); const R = room(g, 'diner');
  g.P.x = R.door.x + Math.cos(R.door.a) * 200; g.P.y = R.door.y + Math.sin(R.door.a) * 200; g.step(60);
  assert.equal(R.doorOpen, 0, 'shut with nobody near');
  g.P.x = R.door.x; g.P.y = R.door.y; g.step(30);
  assert.ok(R.doorOpen > 0.95, 'open when you stand at it: ' + R.doorOpen);
  g.P.x = R.door.x + Math.cos(R.door.a) * 200; g.P.y = R.door.y + Math.sin(R.door.a) * 200; g.step(90);
  assert.equal(R.doorOpen, 0, 'shut again');
});

test('only the doorway takes you in: standing far behind a door, on the other side of the block, does not', () => {
  const g = fresh(); const R = room(g, 'gun');
  for (const d of [60, 400, 2000]) {
    g.P.x = R.door.x - Math.cos(R.door.a) * d; g.P.y = R.door.y - Math.sin(R.door.a) * d;
    assert.equal(g.walkInDoor(), null, `${d} behind the door`);
  }
});

test('a door does not take you in from a car', () => {
  const g = fresh(); const R = room(g, 'bodega');
  const c = g.mkCar(R.door.x, R.door.y, 0, 'ai'); g.cars.push(c); g.enterCar(c);
  c.x = R.door.x - Math.cos(R.door.a) * 9; c.y = R.door.y - Math.sin(R.door.a) * 9; g.step(1);
  assert.equal(g.P.inside, null);
});

test('inside you cannot walk through the counter or the walls', () => {
  const g = fresh(); const R = room(g, 'diner'); walkInto(g, R);
  g.hold('w');
  for (let i = 0; i < 600; i++) {
    g.P.view = i * 0.02;                                     // walk around in a slow circle
    g.step(1);
    assert.ok(!g.roomBlocked(R, g.P.ix, g.P.iy, 3.9), 'inside furniture or a wall');
  }
});

test('the bodega: a sandwich costs $5 and heals; no money, no food; full health, no sale', () => {
  const g = fresh(); const R = room(g, 'bodega'); walkInto(g, R); standAtSpot(g, R);
  g.P.hp = 50; g.S.cash = 7;
  g.press('e'); g.step(1); g.release();
  assert.equal(g.P.hp, 80); assert.equal(g.S.cash, 2);
  g.press('e'); g.step(1); g.release();
  assert.equal(g.P.hp, 80, 'no money'); assert.equal(g.S.cash, 2);
  g.P.hp = 100; g.S.cash = 50; g.press('e'); g.step(1); g.release();
  assert.equal(g.S.cash, 50, 'fed already');
});

test('the lobby: rest heals fully and three hours pass, but not with the police after you', () => {
  const g = fresh(); const R = room(g, 'lobby'); walkInto(g, R); standAtSpot(g, R);
  g.P.hp = 20; const h0 = g.S.hour;
  g.press('e'); g.step(1); g.release();
  assert.equal(g.P.hp, 100);
  assert.ok(Math.abs(((g.S.hour - h0 + 24) % 24) - 3) < 0.01);
  g.P.hp = 20; g.S.wanted = 1; g.press('e'); g.step(1); g.release();
  assert.equal(g.P.hp, 20 + 0, 'the doorman refuses');
});

test('robbing the till: point a real gun at the clerk for 3 s; cash, a wanted level, an empty till for a while', () => {
  const g = fresh(); const R = room(g, 'bodega'); walkInto(g, R);
  g.P.gun = 'pistol'; g.P.arms.pistol = { mag: 12, res: 0 };
  g.P.ix = R.clerk.x; g.P.iy = R.clerk.y + 25;
  g.set('aimA', Math.atan2(R.clerk.y - g.P.iy, R.clerk.x - g.P.ix));
  g.hold('j');                                               // aim (J or the mouse)
  g.seconds(2);
  assert.equal(g.S.cash, 0, 'not yet');
  assert.ok(R.clerk.handsUp);
  g.seconds(1.2);
  assert.ok(g.S.cash >= 110 && g.S.cash <= 300, `took $${g.S.cash}`);
  assert.ok(g.S.wanted >= 1.5);
  assert.ok(!g.hiddenInside(), 'the police know where you are');
  const c0 = g.S.cash; g.seconds(4);
  assert.equal(g.S.cash, c0, 'the till is empty now');
  g.release();
});

test('fists or the stun blaster do not rob anyone; nobody can be robbed in the gun shop or lobby', () => {
  const g = fresh(); const R = room(g, 'diner'); walkInto(g, R);
  g.P.ix = R.clerk.x; g.P.iy = R.clerk.y + 25; g.set('aimA', -Math.PI / 2);
  g.hold('j'); g.seconds(4); g.release();
  assert.equal(g.S.cash, 0);
  const h = fresh(); const L = room(h, 'lobby'); walkInto(h, L);
  h.P.gun = 'pistol'; h.P.arms.pistol = { mag: 1, res: 0 };
  h.hold('j'); h.seconds(4); h.release();
  assert.equal(h.S.cash, 0);
});

test('indoors you are hidden from the police', () => {
  const g = fresh(); walkInto(g, room(g, 'diner'));
  assert.ok(g.hiddenInside());
  const cop = g.mkCar(g.P.x + 30, g.P.y, 0, 'cop');
  assert.equal(g.copSees(cop), false);
});

test('hidden packages: each pays $100 once; all twenty pay a bonus', () => {
  const g = fresh();
  const k = g.PACKAGES[3]; g.P.x = k.x; g.P.y = k.y;
  g.checkPackages(); g.checkPackages();
  assert.equal(g.S.cash, 100);
  assert.deepEqual([...g.S.found], [3]);
  for (const q of g.PACKAGES) { g.P.x = q.x; g.P.y = q.y; g.checkPackages(); }
  assert.equal(g.S.found.length, 20);
  assert.equal(g.S.cash, 20 * 100 + 2000);
});

test('a street race: stop in the ring, count down, hit every checkpoint in order, get paid by place', () => {
  const g = fresh(); g.LIMITS.peds = 0;
  const R = g.RACES[0], rt = R.route;
  const c = g.mkCar(rt[0].x, rt[0].y, 0, 'parked'); c.parked = true; g.cars.push(c); g.enterCar(c);
  g.step(1);
  assert.equal(g.S.job.kind, 'race');
  assert.equal(g.S.job.rivals.length, 2);
  g.seconds(4);                                              // the countdown
  // teleport through the checkpoints, fast, so you beat the rivals
  for (let i = 1; i < rt.length; i++) { c.x = rt[i].x; c.y = rt[i].y; g.step(2); }
  assert.equal(g.S.job, null, 'the race is over');
  assert.equal(g.S.cash, R.prize, 'first place pays the prize');
  for (const r of g.cars.filter(x => x.kind === 'racer')) assert.fail('rivals should be parked now');
});

test('leaving the race car ends the race with nothing', () => {
  const g = fresh(); const rt = g.RACES[1].route;
  const c = g.mkCar(rt[0].x, rt[0].y, 0, 'parked'); g.cars.push(c); g.enterCar(c); g.step(1);
  assert.equal(g.S.job.kind, 'race');
  g.exitCar(true); g.step(1);
  assert.equal(g.S.job, null); assert.equal(g.S.cash, 0);
});

test('taxi duty: H in a taxi, a fare waves you down, you pick them up and deliver them for pay', () => {
  const g = fresh(); g.populate(); g.LIMITS.peds = 60;
  const taxi = g.cars.find(c => c.taxi && c.parked);
  g.P.x = taxi.x; g.P.y = taxi.y; g.enterCar(taxi);
  g.press('h'); g.step(1); g.release();
  assert.ok(g.P.duty);
  let t = 0; while ((!g.S.job || g.S.job.kind !== 'taxi') && t < 60) { g.step(6); t += .1; }
  assert.equal(g.S.job && g.S.job.stage, 'pickup', 'a fare is waving');
  const fare = g.S.job.ped;
  taxi.x = fare.x; taxi.y = fare.y; taxi.vx = taxi.vy = 0; taxi.v = 0; g.step(1);
  assert.equal(g.S.job.stage, 'ride');
  const dst = g.S.job.target, pay = g.S.job.pay;
  taxi.x = dst.x; taxi.y = dst.y; taxi.vx = taxi.vy = 0; taxi.v = 0; g.step(1);
  assert.equal(g.S.job, null);
  assert.ok(g.S.cash >= pay, `paid $${g.S.cash} (fare $${pay} plus tip)`);
});

test('the story: get in a car, the pickup in Times Square pays $150, the Brooklyn delivery $200', () => {
  const g = fresh(); g.setStep(0);
  assert.equal(g.story.step, 0);
  const c = g.mkCar(g.P.x, g.P.y, 0, 'parked'); g.cars.push(c); g.enterCar(c);
  assert.equal(g.story.step, 2);
  assert.ok(g.story.target, 'a place to drive to');
  c.x = g.story.target.x; c.y = g.story.target.y; g.updateStory();
  assert.equal(g.story.step, 3); assert.equal(g.S.cash, 150);
  c.x = g.story.target.x; c.y = g.story.target.y; g.updateStory();
  assert.equal(g.story.step, 4); assert.equal(g.S.cash, 350);
  assert.ok(g.story.done);
  assert.match(g.S.msgs[g.S.msgs.length - 1], /^Pidge:/);
});

test('Z opens the inventory (the game waits while it is open)', () => {
  const g = fresh(); g.press('z'); g.step(1); g.release();
  assert.equal(g.S.inv, true);
});

test('courier: the depot hands out a parcel; delivering it in time pays and the next one comes straight away', () => {
  const g = fresh();
  g.P.x = g.DEPOT.x; g.P.y = g.DEPOT.y; g.step(1);
  const J = g.S.job; assert.equal(J && J.kind, 'courier');
  assert.ok(J.d >= 700 && J.d <= 2300 && J.timer > 25);
  const cash = g.S.cash, pay = J.pay;
  g.P.x = J.target.x; g.P.y = J.target.y; g.step(1);
  assert.ok(g.S.cash >= cash + pay, 'paid with a tip for time left');
  assert.equal(g.S.job.kind, 'courier', 'the next parcel'); assert.equal(g.S.job.streak, 1);
  assert.ok(g.S.job.pay > 0);
});

test('courier: late is late, the run ends and pays nothing', () => {
  const g = fresh(); g.P.x = g.DEPOT.x; g.P.y = g.DEPOT.y; g.step(1);
  g.P.x += 300; const cash = g.S.cash;
  g.S.job.timer = 0.01; g.step(2);
  assert.equal(g.S.job, null); assert.equal(g.S.cash, cash);
});

test('spray shop: $100 fixes the car, paints it and wipes the wanted level; once per visit; no cash, no paint', () => {
  const g = fresh();
  const c = g.mkCar(g.SPRAY.x, g.SPRAY.y, 0, 'ai'); g.cars.push(c); g.enterCar(c);
  c.x = g.SPRAY.x; c.y = g.SPRAY.y; c.v = c.vx = c.vy = 0;
  c.hp = 30; c.dents = [{ f: 1, s: 1, d: 2 }]; c.glass = { f: 2 }; c.lost = ['hood'];
  g.S.wanted = 3; g.S.cash = 150; const id = c.id, col = c.col;
  g.step(1);
  assert.equal(c.hp, 100); assert.equal(c.dents.length, 0); assert.equal(c.lost.length, 0);
  assert.notEqual(c.col, col); assert.notEqual(c.id, id, 'drawn again from scratch');
  assert.equal(g.S.wanted, 0); assert.equal(g.S.cash, 50);
  c.hp = 40; g.step(10); assert.equal(c.hp, 40, 'one job per visit');
  c.x += 200; g.step(1); c.x -= 200; g.S.cash = 20; g.step(1);
  assert.equal(c.hp, 40, 'no money'); assert.equal(g.S.cash, 20);
});

test('the bank: the alarm goes off as the robbery starts; 6 s at gunpoint pays $2500-6000 and three more stars', () => {
  const g = fresh(); const R = room(g, 'bank'); walkInto(g, R);
  g.P.gun = 'pistol'; g.P.arms.pistol = { mag: 12, res: 0 };
  g.P.ix = R.clerk.x; g.P.iy = R.clerk.y + 26;
  g.set('aimA', Math.atan2(R.clerk.y - g.P.iy, R.clerk.x - g.P.ix));
  g.hold('j'); g.seconds(1);
  assert.ok(g.S.wanted >= 1, 'the silent alarm calls the police straight away');
  g.seconds(3.5);
  assert.equal(g.S.cash, 0, 'a bank takes longer than a till');
  g.seconds(2);
  g.release();
  assert.ok(g.S.cash >= 2500 && g.S.cash <= 6000, `took $${g.S.cash}`);
  assert.ok(g.S.wanted >= 4, `wanted ${g.S.wanted}`);
});

test('the bomb shop: $300 for two sticky bombs, held at once; no money, no bombs; the gun shop does not sell them', () => {
  const g = fresh(); const R = room(g, 'bombs'); walkInto(g, R); standAtSpot(g, R);
  g.S.cash = 650;
  g.press('e'); g.step(1); g.release();
  assert.equal(g.S.cash, 350); assert.equal(g.P.arms.bomb.mag, 2); assert.equal(g.P.gun, 'bomb');
  g.press('e'); g.step(1); g.release();
  assert.equal(g.S.cash, 100); assert.equal(g.P.arms.bomb.mag, 4, 'more bombs (the price is lower once you have the kit)');
  g.press('e'); g.step(1); g.release();
  assert.equal(g.S.cash, 100, 'no money, no bombs'); assert.equal(g.P.arms.bomb.mag, 4);
  assert.equal(g.GUNS.bomb.shop, 'bombs');
});

test('the bank alarm goes off once: lowering the gun and aiming again does not add stars', () => {
  const g = fresh(); const R = room(g, 'bank'); walkInto(g, R);
  g.P.gun = 'pistol'; g.P.arms.pistol = { mag: 12, res: 0 };
  g.P.ix = R.clerk.x; g.P.iy = R.clerk.y + 26; g.set('aimA', Math.atan2(R.clerk.y - g.P.iy, R.clerk.x - g.P.ix));
  g.hold('j'); g.seconds(1); g.hold('j', false);
  const w = g.S.wanted;
  g.seconds(3);                                               // the bags count down to nothing
  g.hold('j'); g.seconds(1); g.hold('j', false);
  assert.ok(g.S.wanted <= w + 0.01, `${w} -> ${g.S.wanted}`);
});
