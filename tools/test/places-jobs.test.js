// Rooms you walk into (shops, the diner, the lobby), robbing a till, side jobs (packages, races, taxi fares) and the
// story's delivery job.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./harness');

function fresh(seed = 51) { const g = loadSim({ seed }); g.LIMITS.peds = 0; g.S.paused = false; return g; }
const room = (g, kind) => g.ROOMS.find(R => R.kind === kind);
function walkInto(g, R) { g.P.x = R.door.x; g.P.y = R.door.y; g.press('e'); g.step(1); g.release(); }
function standAtSpot(g, R) { const s = R.spots[0]; g.P.ix = s.x; g.P.iy = s.y; }

test('E at a shop door takes you inside; E at the exit brings you back out on the pavement', () => {
  const g = fresh(); const R = room(g, 'bodega');
  walkInto(g, R);
  assert.equal(g.P.inside, R);
  assert.ok(g.here().x < 0, 'you are in the room, far off the map');
  assert.equal(g.P.x, R.door.x, 'your street position stays at the door');
  g.P.ix = R.exit.x; g.P.iy = R.exit.y; g.press('e'); g.step(1); g.release();
  assert.equal(g.P.inside, null);
  assert.ok(Math.hypot(g.P.x - R.door.x, g.P.y - R.door.y) < 10, 'just outside the door');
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
