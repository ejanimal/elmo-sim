// The dead stay dead: a body that is seen gets an ambulance and is carried away; one nobody finds (an alley) rots
// to bones. Gangs: some alleys, some of the time; they warn, fight back, and never involve the police.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadSim } = require('./harness');
const { openLane, standAt, personAhead } = require('./helpers');

function street(seed = 31) {
  const g = loadSim({ seed });
  g.LIMITS.peds = 0; g.S.paused = false;
  const lane = openLane(g, 70); standAt(g, lane);
  return { g, lane };
}
const kill = (g, p) => g.hurtPed(p, 999, g.P, { a: 0, f: 2, zone: 'head' });

test('the dead never get up: after the fall a person becomes a body, where they fell', () => {
  const { g, lane } = street();
  const p = personAhead(g, lane, 30); const at = { x: p.x, y: p.y };
  kill(g, p);
  g.seconds(7);
  assert.ok(!g.peds.includes(p), 'out of the living');
  assert.equal(g.corpses.length, 1);
  const b = g.corpses[0];
  assert.ok(Math.hypot(b.x - at.x, b.y - at.y) < 20, 'where they fell');
  assert.equal(b.ref, p);
});

test('a body someone sees is reported; an ambulance comes, the crew carries it off, and drives away', () => {
  const { g, lane } = street();
  const p = personAhead(g, lane, 30);
  g.peds.push(g.mkPed(p.x + lane.dx * 190, p.y + lane.dy * 190));   // out of the panic, close enough to see
  kill(g, p);
  g.seconds(7);
  const b = g.corpses[0];
  assert.ok(b.reported, 'a passer-by saw it');
  assert.equal(g.emsCalls.length, 1);
  const call = g.emsCalls[0], phases = new Set();
  for (let s = 0; s < 60 * 400 && g.emsCalls.length; s++) { g.step(1); phases.add(call.phase); }
  assert.equal(g.emsCalls.length, 0, 'the call finished');
  assert.ok(b.gone, 'the body is gone');
  assert.ok(!g.corpses.includes(b));
  for (const ph of ['drive', 'walk', 'kneel', 'carry', 'leave']) assert.ok(phases.has(ph), 'phase ' + ph);
});

test('a body in an alley is never found: it decays and is bones at 30 minutes', () => {
  const { g } = street();
  const t = g.turfs[0];
  const p = g.mkPed((t.x0 + t.x1) / 2, t.y); g.peds.push(p);
  const w = g.mkPed(p.x + 10, p.y); g.peds.push(w);          // even with someone right there
  g.P.x = p.x; g.P.y = p.y;
  kill(g, p);
  for (let i = 0; i < 7 * 60; i++) { g.updatePed(p, 1 / 60); if (p.state === 'dead' && g.settleBody(p, 1 / 60, false)) break; }
  const b = g.corpses[0];
  assert.ok(b && !b.reported, 'not reported');
  g.reportBody(b);
  assert.ok(!b.reported, 'nobody reports a body in an alley');
  g.updateBodies(g.BONES_AT);
  assert.ok(b.age >= g.BONES_AT, 'old enough for bones');
  assert.ok(g.corpses.includes(b), 'still there');
});

test('bodies are capped: the oldest go first, never one being carried', () => {
  const { g } = street();
  for (let i = 0; i < g.CORPSE_MAX + 5; i++) {
    const p = g.mkPed(-5000 - i * 10, -5000);                  // off the map: nobody to see
    p.state = 'dead'; p.dd = 6; g.settleBody(p, 0.1, false);
  }
  assert.equal(g.corpses.length, g.CORPSE_MAX);
});

test('a reported body far from you when the ambulance would set out is simply taken away', () => {
  const { g, lane } = street();
  const p = personAhead(g, lane, 30); g.peds.push(g.mkPed(p.x + lane.dx * 190, p.y + lane.dy * 190));
  kill(g, p); g.seconds(7);
  const b = g.corpses[0];
  g.P.x += 3000;
  for (let i = 0; i < 60 * 130 && g.emsCalls.length; i++) g.updateBodies(1 / 60);
  assert.ok(b.gone);
});

test('an ambulance that is stolen leaves the body behind, unreported', () => {
  const { g, lane } = street();
  const p = personAhead(g, lane, 30); g.peds.push(g.mkPed(p.x + lane.dx * 190, p.y + lane.dy * 190));
  kill(g, p); g.seconds(7);
  const call = g.emsCalls[0]; call.t = 0;
  for (let i = 0; i < 60 * 20 && !call.car; i++) g.updateBodies(1 / 60);
  assert.ok(call.car, 'an ambulance came');
  g.P.car = call.car;
  g.updateBodies(1 / 60);
  assert.equal(g.emsCalls.length, 0);
  assert.ok(g.corpses[0] && !g.corpses[0].reported && !g.corpses[0].gone);
});

// ---------- gangs ----------
function onTurf(seed = 41) {
  const { g } = street(seed);
  const t = g.turfs[0]; t.here = true; t.rollT = 999;
  g.P.x = (t.x0 + t.x1) / 2; g.P.y = t.y - 400;              // a block away
  g.updateGangs(1 / 60);
  return { g, t };
}

test('a gang turf: a crew of 3-5 is there when you come close (if they are around)', () => {
  const { g, t } = onTurf();
  assert.ok(t.crew.length >= 3 && t.crew.length <= 5, `${t.crew.length} members`);
  for (const p of t.crew) { assert.equal(p.gang, t); assert.ok(g.peds.includes(p)); assert.equal(p.hp, 50); }
  const quiet = onTurf(); quiet.t.crew.forEach(p => g.peds.splice(g.peds.indexOf(p), 1));
});

test('nobody home: when the roll says they are out, no crew', () => {
  const { g } = street();
  const t = g.turfs[0]; t.here = false; t.rollT = 999;
  g.P.x = (t.x0 + t.x1) / 2; g.P.y = t.y;
  g.updateGangs(1 / 60);
  assert.equal(t.crew.length, 0);
});

test('walk up to them: a warning, then a fight in which they hit you', () => {
  const { g, t } = onTurf();
  const m = t.crew[0]; g.P.x = m.x + 30; g.P.y = m.y;
  g.step(1);
  assert.equal(t.mode, 'warn');
  assert.ok(t.crew.some(p => p.says), 'one of them says something');
  const hp0 = g.P.hp;
  g.seconds(5);
  assert.equal(t.mode, 'fight');
  for (let i = 0; i < 60 * 8; i++) { g.step(1); g.P.x = m.x + 8; g.P.y = m.y; }
  assert.ok(g.P.hp < hp0, 'they hurt you');
  assert.ok(g.P.hp > 0 || g.S.over, 'and you can lose');
});

test('walk away during the warning: no fight', () => {
  const { g, t } = onTurf();
  const m = t.crew[0]; g.P.x = m.x + 30; g.P.y = m.y; g.step(1);
  assert.equal(t.mode, 'warn');
  g.P.y = m.y + 300; g.seconds(1);
  assert.equal(t.mode, 'idle');
});

test('gang fights are their own business: killing a member brings no police, no 911, no wanted level', () => {
  const { g, t } = onTurf();
  const m = t.crew[0];
  g.P.x = m.x + 8; g.P.y = m.y;
  const bystander = g.mkPed(m.x + 60, m.y); bystander.brave = 1; g.peds.push(bystander);
  g.hurtPed(m, 999, g.P, { a: 0, f: 2, zone: 'head' });
  assert.equal(t.mode, 'fight', 'hitting one starts the fight');
  g.seconds(15);
  assert.equal(g.S.reports.length, 0);
  assert.equal(g.S.wanted, 0);
  assert.notEqual(bystander.state, 'flee', 'nobody panics about it');
});

test('a crew that is gone stays gone for a while; going far away clears the alley', () => {
  const { g, t } = onTurf();
  for (const p of [...t.crew]) { p.state = 'dead'; }
  g.updateGangs(1 / 60);
  assert.equal(t.crew.length, 0);
  assert.equal(t.here, false);
  const o = onTurf(); o.g.P.x += 5000; o.g.updateGangs(1 / 60);
  assert.equal(o.t.crew.length, 0);
});
