// Headless simulation harness: runs the game's real simulation code (src/core and src/sim) in Node, without a
// browser, a GPU or Three.js. Used by the tests in tools/test/.
//
// The files are pasted together in build.sh's FILES order inside one strict function scope, exactly as the
// shipped game.html does, so scoping and load order are the real ones. The render/ and ui/ files are NOT loaded:
// if simulation code ever calls into the renderer, these tests fail with a ReferenceError (that is the point;
// see "Data flow" in CLAUDE.md).
//
//   const { loadSim } = require('./harness');
//   const g = loadSim({ seed: 7 });     // a fresh game world; Math.random is seeded, so a run is repeatable
//   g.populate();                       // cars, cops and people around the start, as at boot
//   g.step(60);                         // 60 fixed 1/60 s steps
//   g.S.cash, g.P.hp, g.peds.length     // any top-level name of the game, read or written through g
//
// The DOM is a small stub (enough for core/viewport.js and core/input.js to load); localStorage is an in-memory map
// you can pass in to test saving and loading.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');

// The FILES list from build.sh, in order.
function buildFiles() {
  const sh = fs.readFileSync(path.join(ROOT, 'build.sh'), 'utf8');
  const block = sh.slice(sh.indexOf('FILES=(') + 7, sh.indexOf('\n)', sh.indexOf('FILES=(')));
  return block.split('\n').map(l => l.replace(/#.*/, '').trim()).filter(Boolean);
}

// The simulation: everything in core/ and sim/ (sim/player.js and sim/step.js included), nothing from render/ or ui/.
function simFiles() {
  return buildFiles().filter(f => f.startsWith('core/') || f.startsWith('sim/'));
}

// The same seeded generator as rng() in core/util.js (mulberry32).
function seeded(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fakeElement(id) {
  const el = {
    id, textContent: '', innerHTML: '', hidden: false, className: '', value: '',
    style: {}, children: [], dataset: {},
    addEventListener() {}, removeEventListener() {}, appendChild(c) { this.children.push(c); return c; },
    querySelector() { return null; }, querySelectorAll() { return []; }, focus() {}, click() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 1100, height: 680 }; },
    getContext() { return new Proxy({}, { get: () => () => {} }); },
  };
  el.firstElementChild = { style: {} };
  return el;
}

function fakeStorage(init) {
  const m = new Map(Object.entries(init || {}));
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
    dump: () => Object.fromEntries(m),
  };
}

let bundleCache = null;
function bundle() {
  if (bundleCache) return bundleCache;
  const parts = ["(()=>{\n'use strict';\n"];
  for (const f of simFiles()) parts.push(`\n/* ==== src/${f} ==== */\n` + fs.readFileSync(path.join(ROOT, 'src', f), 'utf8'));
  // The way in for the tests: any top-level name, by name. (A direct eval inside the game's own scope.)
  parts.push(`
globalThis.__get=k=>eval(k);
globalThis.__set=(k,v)=>{globalThis.__v=v;eval(k+'=globalThis.__v');};
globalThis.__run=code=>eval(code);
})();`);
  bundleCache = new vm.Script(parts.join(''), { filename: 'sim-bundle.js' });
  return bundleCache;
}

/**
 * A fresh, independent game world.
 * @param {object} [o]
 * @param {number} [o.seed=1]       seed for Math.random (gameplay randomness); the city itself is always the same
 * @param {object} [o.storage]      initial localStorage contents, e.g. {cc_save: JSON.stringify({...})}
 * @param {object} [o.stubs]        extra globals to provide (names the simulation needs from outside it)
 */
function loadSim(o = {}) {
  const els = {};
  const storage = fakeStorage(o.storage);
  const document = {
    getElementById: id => els[id] || (els[id] = fakeElement(id)),
    createElement: () => fakeElement(''),
    createTextNode: t => ({ textContent: t }),
    addEventListener() {},
  };
  const sandbox = {
    document, localStorage: storage, console,
    addEventListener() {}, removeEventListener() {},
    devicePixelRatio: 1, innerWidth: 1100, innerHeight: 680,
    setTimeout: () => 0, clearTimeout() {}, requestAnimationFrame: () => 0,
    performance: { now: () => 0 },
    ...(o.stubs || {}),
  };
  sandbox.window = sandbox;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(`Math.random=(${seeded.toString()})(${o.seed ?? 1});`, ctx);
  bundle().runInContext(ctx);

  const get = k => ctx.__get(k);
  let proxy = null;                      // what callers hold (below); the chainable methods return it
  const g = {
    ctx, storage, els,
    get, set: (k, v) => ctx.__set(k, v), run: code => ctx.__run(code),
    /** Fill the streets as boot() does (sim/step.js populateWorld), and unpause. */
    populate() { ctx.__run('populateWorld()'); ctx.__get('S').paused = false; return proxy; },
    /** n fixed steps of 1/60 s. */
    step(n = 1) { const f = ctx.__get('stepOnce'); for (let i = 0; i < n; i++) f(1 / 60); return proxy; },
    /** Seconds of game time, in fixed steps. */
    seconds(s) { return g.step(Math.round(s * 60)); },
    /** Hold or release a key (the names core/input.js uses: 'w', 'a', ' ', 'Shift', 'ArrowUp'...). */
    hold(k, on = true) { ctx.__get('keys')[k] = on; return proxy; },
    /** A key pressed this step (what core/input.js records on keydown). */
    press(k) { ctx.__get('pressed')[k] = true; ctx.__get('keys')[k] = true; return proxy; },
    release() { const keys = ctx.__get('keys'); for (const k in keys) keys[k] = false; return proxy; },
  };
  // Every top-level name of the game, as a property: g.S, g.P, g.cars, g.hurtPed(...)
  proxy = new Proxy(g, {
    get(t, k) { if (k in t || typeof k === 'symbol') return t[k]; return get(k); },
    set(t, k, v) { if (k in t) t[k] = v; else ctx.__set(k, v); return true; },
  });
  return proxy;
}

module.exports = { loadSim, buildFiles, simFiles, seeded, ROOT };
