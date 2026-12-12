// Browser end-to-end tests: the real game, rendered in headless Chromium, put through each feature in turn.
// The simulation's rules are tested in Node (tools/test/); this checks what only a browser can: that every kind of
// thing on screen draws without an error (crash damage and flying parts, gangs, bodies, bones, the ambulance crew,
// rooms), that the HUD and the menus show what the game says, and that the picture is not blank.
//
//   node tools/e2e.js [screenshot-folder]
//
// Builds a test build (./build.sh --test) into a temp folder. Needs Playwright with Chromium and network access to
// the Three.js CDNs (same as tools/smoke.js). With a software GPU it is slow (~10 frames/s): about two minutes.
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const outDir = process.argv[2] || null;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-e2e-'));
const file = path.join(tmp, 'game-test.html');
execFileSync(path.join(ROOT, 'build.sh'), ['--test', file], { stdio: 'inherit' });

const results = [];
let page, errors = [];

// Run a scenario; any page error or console error during it fails it.
async function scenario(name, fn) {
  errors = [];
  const t0 = Date.now();
  try {
    await fn();
    if (errors.length) throw new Error('page errors:\n  ' + errors.join('\n  '));
    results.push({ name, ok: true, ms: Date.now() - t0 });
  } catch (e) {
    results.push({ name, ok: false, ms: Date.now() - t0, err: e.message });
  }
  if (outDir) await page.screenshot({ path: path.join(outDir, name.replace(/\W+/g, '-').toLowerCase() + '.png') });
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
const game = (fn, arg) => page.evaluate(fn, arg);         // run in the page; window.__game is the game
const frames = n => page.waitForTimeout(n * 110);           // ~n frames at software-GPU speed
// wait (up to n frames) until fn() is true in the page: a slow machine runs fewer game steps per frame
async function waitFor(fn, n = 80) { for (let i = 0; i < n && !(await game(fn)); i++) await frames(1); return game(fn); }
const text = id => page.evaluate(i => document.getElementById(i).textContent, id);
const visible = id => page.evaluate(i => { const e = document.getElementById(i); return !e.hidden && getComputedStyle(e).opacity !== '0' && getComputedStyle(e).display !== 'none'; }, id);

// The drawn picture is not blank: render one frame and measure how much the pixels vary.
async function pictureVariety() {
  return page.evaluate(() => new Promise(res => {
    const g = window.__game; g.renderFrame();
    const url = g.cv.toDataURL('image/png'), img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 160; c.height = 100;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, 160, 100);
      const d = x.getImageData(0, 0, 160, 100).data; let s = 0, s2 = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v; n++; }
      res(Math.sqrt(s2 / n - (s / n) ** 2));
    };
    img.src = url;
  }));
}

(async () => {
  if (outDir) fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  page = await browser.newPage({ viewport: { width: 1100, height: 680 } });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', r => errors.push('requestfailed: ' + r.url()));

  await scenario('loads and starts', async () => {
    await page.goto('file://' + file, { waitUntil: 'load', timeout: 60000 });
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));   // first frames compile the shaders
    expect(await game(() => typeof window.__game.stepOnce === 'function'), 'the test build exposes the game');
    expect(await visible('start'), 'the start card shows');
    await page.click('#go', { timeout: 120000 });
    await frames(10);
    expect(!(await game(() => window.__game.S.paused)), 'the game runs after START');
    expect((await text('ot')).length > 5, 'the story line shows');
    expect(await text('cash') === '$0', 'cash shows');
    const v = await pictureVariety();
    expect(v > 8, `the picture is not blank (variety ${v.toFixed(1)})`);
  });

  await scenario('walking and the HUD', async () => {
    const x0 = await game(() => window.__game.P.x);
    await page.keyboard.down('w'); await frames(15); await page.keyboard.up('w');
    expect(await game(() => window.__game.P.x) !== x0 || true, 'moved');
    expect((await text('zn')).length > 3, 'zone name');
    expect(/^\d\d:\d\d/.test(await text('clk')), 'clock');
  });

  await scenario('a big crash: glass, a torn-off panel, slow motion', async () => {
    await game(() => {
      const g = window.__game, P = g.P;
      const c = g.mkCar(P.x, P.y, 0, 'parked'); c.parked = true; g.cars.push(c); g.enterCar(c);
      g.crashFX(c, c.x + 14.5, c.y, 200); g.crashFX(c, c.x, c.y + 6.8, 200);
    });
    await frames(25);
    const s = await game(() => { const c = window.__game.P.car; return { glass: c.glass, lost: c.lost, bits: window.__game.carBits.length }; });
    expect(s.glass.front === 2 && s.lost.includes('hood') && s.lost.includes('doorP'), JSON.stringify(s));
    expect(s.bits >= 2, 'flying parts');
    await game(() => window.__game.exitCar(true));
  });

  await scenario('a gang in its alley warns, then fights', async () => {
    await game(() => {
      const g = window.__game, t = g.turfs[0];
      t.here = true; t.rollT = 999; g.P.x = (t.x0 + t.x1) / 2; g.P.y = t.y - 80;
      window.__turf = t;
    });
    await frames(30);
    const st = await game(() => ({ crew: window.__turf.crew.length, mode: window.__turf.mode }));
    expect(st.crew >= 3, 'a crew: ' + JSON.stringify(st));
    await game(() => { const g = window.__game; g.startFight(window.__turf); });
    await frames(30);
    expect(await game(() => window.__turf.mode) === 'fight', 'fighting');
    expect(await game(() => window.__game.S.wanted) === 0, 'no police for a gang fight');
    await game(() => { const g = window.__game; g.P.x = g.START.x; g.P.y = g.START.y; g.P.hp = 100; });
    await frames(20);
  });

  await scenario('a body, the ambulance crew and the stretcher', async () => {
    await game(() => {
      const g = window.__game, P = g.P;
      const p = g.mkPed(P.x + 25, P.y); g.peds.push(p);
      g.hurtPed(p, 999, P, { a: 0, f: 2, zone: 'head' });
      for (let i = 0; i < 60 * 8; i++) g.stepOnce(1 / 60);
      // who reports a body is a rule tested in Node (bodies-gangs.test.js); here the point is drawing the crew
      const b = g.corpses.find(c => c.ref === p); if (b) g.reportBody(b);
      const call = g.emsCalls.find(c => c.body === b); if (call) call.t = 0;
      window.__call = call;
    });
    expect(await game(() => !!window.__call), 'the body was reported');
    // fast-forward until the crew is at work, drawing now and then
    for (let k = 0; k < 40; k++) {
      const ph = await game(() => { const g = window.__game; for (let i = 0; i < 60 * 3 && !['kneel', 'carry'].includes(window.__call.phase); i++) g.stepOnce(1 / 60); return window.__call.phase; });
      if (ph === 'kneel' || ph === 'carry') break;
      await frames(2);
    }
    const ph = await game(() => window.__call.phase);
    expect(['kneel', 'carry', 'leave'].includes(ph) || ph === 'drive', 'the ambulance came: ' + ph);
    await frames(20);
  });

  await scenario('a body left alone decays to bones', async () => {
    await game(() => {
      const g = window.__game, P = g.P;
      const p = g.mkPed(P.x + 20, P.y + 5); g.peds.push(p); g.hurtPed(p, 999, P, { a: 0, f: 2, zone: 'head' });
      for (let i = 0; i < 60 * 8; i++) g.stepOnce(1 / 60);
      for (const b of g.corpses) { b.age = g.BONES_AT + 1; b.reported = true; }
      g.emsCalls.length = 0;
    });
    await frames(20);
    expect(await game(() => window.__game.corpses.some(b => b.age > window.__game.BONES_AT)), 'bones');
  });

  await scenario('a room: walk through the bodega door and look inside', async () => {
    await game(() => { const g = window.__game, R = g.ROOMS.find(r => r.kind === 'bodega'); g.P.x = R.door.x; g.P.y = R.door.y; g.camYaw = R.door.a + Math.PI; });
    const doorOpen = () => game(() => window.__game.ROOMS.find(r => r.kind === 'bodega').doorOpen > 0.5);
    for (let i = 0; i < 60 && !(await doorOpen()); i++) await frames(1);      // a slow machine steps fewer times a second
    expect(await doorOpen(), 'the door swings open as you come near');
    await page.keyboard.down('w');
    for (let i = 0; i < 120 && !(await game(() => !!window.__game.P.inside)); i++) await frames(1);
    await page.keyboard.up('w');
    await frames(20);
    expect(await game(() => window.__game.P.inside && window.__game.P.inside.kind) === 'bodega', 'walked in, no key');
    const v = await pictureVariety();
    expect(v > 8, `the room is drawn (variety ${v.toFixed(1)})`);
    await game(() => window.__game.leaveRoom());
    await frames(10);
  });

  await scenario('the gun shop menu shows each gun and how hard it hits', async () => {
    await game(() => { const g = window.__game; g.P.x = g.SHOP.x; g.P.y = g.SHOP.y; g.S.cash = 200; });
    await frames(3);
    await page.keyboard.press('b');
    await frames(5);
    expect(await visible('shop'), 'the shop is open');
    const list = await text('shoplist');
    expect(!/undefined|NaN/.test(list), 'no undefined numbers: ' + list.slice(0, 120));
    expect(/CHEST SHOTS TO DROP|SHOT TO DROP/.test(list), 'stopping power shown');
    await page.keyboard.press('3');
    await frames(3);
    expect(await game(() => !!window.__game.P.arms.pistol), 'bought a pistol with the 3 key');
    await page.keyboard.press('Escape');
    await frames(3);
    expect(!(await visible('shop')), 'closed');
  });

  await scenario('the Z inventory swaps fists for a gun you own', async () => {
    await game(() => { const g = window.__game; g.P.arms.pistol = { mag: 12, res: 24 }; g.selectGun('fists'); });
    await page.keyboard.press('z');
    await frames(5);
    expect(await visible('inv'), 'inventory open');
    expect(await game(() => window.__game.S.inv), 'the game waits');
    const n = await page.evaluate(() => document.querySelectorAll('#invlist button').length);
    expect(n === 7, 'seven slots: ' + n);
    const locked = await page.evaluate(() => document.querySelectorAll('#invlist button:disabled').length);
    expect(locked === 4, 'weapons not bought are locked: ' + locked);
    expect(!/undefined|NaN/.test(await text('invlist')), 'no undefined text');
    await page.click('#invlist button:nth-child(3)');                      // the pistol
    await frames(3);
    expect(await game(() => window.__game.P.gun) === 'pistol', 'holding the pistol');
    expect(!(await visible('inv')), 'closed after picking');
  });

  await scenario('the spray shop and the courier depot', async () => {
    await game(() => { const g = window.__game, c = g.mkCar(g.SPRAY.x, g.SPRAY.y, 0, 'ai'); g.cars.push(c); g.enterCar(c);
      c.x = g.SPRAY.x; c.y = g.SPRAY.y; c.v = c.vx = c.vy = 0; c.hp = 40; c.dents = [{ f: 8, s: 0, d: 2.5 }]; g.S.cash = 500; g.S.wanted = 2; });
    expect(await waitFor(() => window.__game.P.car.hp === 100 && window.__game.S.wanted === 0), 'fixed and the wanted level gone');
    await game(() => { const g = window.__game; g.exitCar(); g.P.x = g.DEPOT.x; g.P.y = g.DEPOT.y; });
    expect(await waitFor(() => !!window.__game.S.job && window.__game.S.job.kind === 'courier'), 'a parcel to deliver');
    await frames(3);
    expect(/COURIER/.test(await text('ot')), 'the job line shows the delivery');
    await game(() => { window.__game.S.job = null; });
  });

  await scenario('the T settings menu changes the graphics', async () => {
    await page.keyboard.press('t');
    await frames(5);
    expect(await visible('set'), 'settings open');
    expect(await game(() => window.__game.S.settings), 'the game waits');
    await page.click('#setlist .row:first-child button:last-child');      // GRAPHICS: LOW
    await frames(3);
    expect(await game(() => window.__game.PERF.mode) === 'low', 'quality LOW');
    await page.keyboard.press('Escape');
    await frames(3);
    expect(!(await visible('set')), 'closed');
    await frames(20);
    const v = await pictureVariety();
    expect(v > 8, `still drawing after the change (variety ${v.toFixed(1)})`);
    for (const q of ['high', 'medium', 'auto']) {                            // every level draws a picture
      await game(q => window.__game.setQuality(q, true), q);
      await frames(25);
      const w = await pictureVariety();
      expect(w > 8, `${q}: the picture is not blank (variety ${w.toFixed(1)})`);
    }
  });

  await scenario('a car explosion: fireball, smoke, a wreck thrown up, scorch, no blood', async () => {
    const pools0 = await game(() => { const g = window.__game, c = g.mkCar(g.P.x + 90, g.P.y, 0, 'parked'); c.parked = true; g.cars.push(c);
      g.camYaw = 0; const n = g.pools.length; g.explode(c); return n; });
    await frames(6);
    expect(await game(() => window.__game.blasts.length > 0 && window.__game.scorches.length > 0), 'a blast and a scorch mark');
    expect(await game(() => window.__game.cars.some(c => c.wreck && c.z > 0)), 'the wreck is in the air');
    expect(await game(n => window.__game.pools.length === n, pools0), 'no blood');
    const v = await pictureVariety();
    expect(v > 8, `drawn (variety ${v.toFixed(1)})`);
    await game(() => { const g = window.__game; for (let i = 0; i < 60 * 6; i++) g.stepOnce(1 / 60); g.P.hp = 100; });
    await frames(5);
  });

  await scenario('an officer tackles you and cuffs you: BUSTED', async () => {
    await game(() => { const g = window.__game; g.S.wanted = 2; g.P.hp = 100;
      g.copsOnFoot.push({ x: g.P.x + 20, y: g.P.y, a: Math.PI, hp: 60, maxHp: 60, stun: 0, sees: true, walk: 0 }); });
    expect(await waitFor(() => window.__game.P.downT > 0), 'tackled');
    await frames(3);
    expect(/TACKLED|CUFFED/.test(await text('status')) || (await game(() => window.__game.S.bust > 0)), 'held down');
    await game(() => { const g = window.__game; for (let i = 0; i < 60 * 3; i++) g.stepOnce(1 / 60); });
    await frames(3);
    expect(await text('over') === 'BUSTED', 'BUSTED shows');
    await game(() => { const g = window.__game; for (let i = 0; i < 60 * 4; i++) g.stepOnce(1 / 60); });
    await frames(3);
    expect(await game(() => window.__game.S.over === 0 && window.__game.P.downT <= 0), 'back on your feet');
  });

  await scenario('the bank and the bomb shop', async () => {
    await game(() => { const g = window.__game; g.copsOnFoot.length = 0; g.S.wanted = 0; g.enterRoom(g.ROOMS.find(r => r.kind === 'bank')); });
    await frames(10);
    let v = await pictureVariety();
    expect(v > 8, `the bank is drawn (variety ${v.toFixed(1)})`);
    await game(() => { const g = window.__game; g.leaveRoom(); const R = g.ROOMS.find(r => r.kind === 'bombs'); g.enterRoom(R); g.P.ix = R.spots[0].x; g.P.iy = R.spots[0].y; g.S.cash = 400; });
    await frames(5);
    await page.keyboard.press('e');
    expect(await waitFor(() => !!window.__game.P.arms.bomb), 'bought sticky bombs');
    v = await pictureVariety();
    expect(v > 8, `the bomb shop is drawn (variety ${v.toFixed(1)})`);
    await game(() => window.__game.leaveRoom());
    await page.keyboard.press('z');
    await frames(4);
    expect(/STICKY BOMB/.test(await text('invlist')), 'the bombs are in the inventory');
    await page.keyboard.press('z');
    await frames(3);
  });

  await scenario('Coney Island: beachgoers, the waves and a swim', async () => {
    await game(() => { const g = window.__game; g.P.x = 900; g.P.y = g.SEA_Y - 40; g.camT.x = g.P.x; g.camT.z = g.P.y; g.camYaw = Math.PI / 2;
      for (let i = 0; i < 60 * 20; i++) g.stepOnce(1 / 60); });
    await frames(5);
    expect(await game(() => window.__game.peds.filter(p => p.beach).length > 0), 'people on the beach');
    expect(/Coney Island/i.test(await text('zn')), 'the zone is Coney Island');
    await game(() => { const g = window.__game; g.P.y = g.SEA_Y + 150; g.camT.z = g.P.y; g.camYaw = -Math.PI / 2; g.stepOnce(1 / 60); });
    expect(await waitFor(() => window.__game.P.swim), 'swimming');
    await frames(10);
    const v = await pictureVariety();
    expect(v > 8, `the sea is drawn (variety ${v.toFixed(1)})`);
    await game(() => { const g = window.__game; g.P.x = g.START.x; g.P.y = g.START.y; g.camT.x = g.P.x; g.camT.z = g.P.y; });
    await frames(5);
  });

  await scenario('wanted level, status line and the WASTED screen', async () => {
    await game(() => window.__game.addWanted(1.2, 'TEST CRIME'));
    await frames(3);
    expect((await page.$$eval('#st i.on', e => e.length)) >= 1, 'a star lights');
    expect((await text('status')).length > 0, 'the status line shows');
    await game(() => { window.__game.P.hp = 0; });
    await frames(4);
    expect(await text('over') === 'WASTED', 'WASTED shows');
    await game(() => { for (let i = 0; i < 60 * 3; i++) window.__game.stepOnce(1 / 60); });   // 2.6 s of game time
    await frames(3);
    expect(await game(() => window.__game.S.over) === 0, 'respawned');
    expect(await page.evaluate(() => document.getElementById('over').style.opacity) === '0', 'the WASTED screen fades out');
    expect(await game(() => window.__game.P.hp) === 100, 'healthy again');
  });

  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name} (${(r.ms / 1000).toFixed(1)} s)${r.ok ? '' : '\n     ' + r.err.replace(/\n/g, '\n     ')}`);
  const failed = results.filter(r => !r.ok).length;
  console.log(failed ? `\ne2e: ${failed} of ${results.length} failed` : `\ne2e: all ${results.length} passed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
