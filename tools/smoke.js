// Smoke test: loads game.html in headless Chromium, starts a shift, walks,
// gets in a car, drives, shoots, and fails on any page error or console error.
//
//   node tools/smoke.js [screenshot.png]
//
// Needs Playwright with Chromium (require('playwright')) and network access to
// the Three.js CDN. A software GPU is fine: it is slow but works.
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const shot = process.argv[2];
  const file = path.resolve(__dirname, '..', 'game.html');
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1100, height: 680 } });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', r => errors.push('requestfailed: ' + r.url()));

  await page.goto('file://' + file, { waitUntil: 'load', timeout: 60000 });
  // Wait until the page has drawn two frames: the first ones compile every shader, which takes a long time on a
  // software GPU (CI), and a click sent meanwhile waits for it.
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForTimeout(500);
  await page.click('#go', { timeout: 120000 });
  await page.keyboard.down('w'); await page.waitForTimeout(2500); await page.keyboard.up('w');
  await page.keyboard.press('e'); await page.waitForTimeout(300);
  await page.keyboard.down('w'); await page.keyboard.down('a'); await page.waitForTimeout(1500);
  await page.keyboard.up('a'); await page.keyboard.up('w');
  await page.mouse.click(550, 300); await page.waitForTimeout(500);
  await page.keyboard.press('p'); await page.waitForTimeout(1500);

  const hud = await page.evaluate(() => ({
    job: document.getElementById('ot').textContent,
    zone: document.getElementById('zn').textContent,
    cash: document.getElementById('cash').textContent,
    perf: document.getElementById('perf').textContent,
  }));
  if (shot) await page.screenshot({ path: shot });
  await browser.close();

  console.log(JSON.stringify({ hud, errors }, null, 2));
  if (errors.length || hud.job === '…') { console.error('SMOKE TEST FAILED'); process.exit(1); }
  console.log('smoke test passed');
})().catch(e => { console.error(e); process.exit(1); });
