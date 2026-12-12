# Crimson City — agent instructions

A single-page 3D open-city game (Three.js r128 from a CDN, plain JavaScript, no framework,
no npm dependencies). The player, Rook, is a courier; Pidge the pigeon narrates. The game
ships as **one file, `game.html`**, built from the parts in `src/`.

## Rules for this repo

- **Never edit `game.html` by hand.** Edit `src/`, then run `./build.sh`. Commit both.
- **No README or other docs files.** This file is the only documentation. Put explanations
  in code comments or here.
- Keep the game a single self-contained HTML file that opens by double-click (`file://`).
  No build step beyond `build.sh`, no bundler, no npm packages in the shipped game.
- Every change must pass `./build.sh --check` and `node tools/smoke.js` (see below).
- Behavior changes (game feel, balance, story text) are design decisions: make them only when
  asked. Refactors must keep gameplay identical.

## Build and test

```bash
./build.sh            # writes game.html from src/
./build.sh --check    # node syntax check of all JS + fails if game.html is stale
node tools/smoke.js out.png   # headless Chromium: start, walk, drive, shoot; fails on any JS error
```

The smoke test needs Playwright with Chromium and network access to cdnjs/jsdelivr (Three.js).
With a software GPU it runs at ~10 FPS and the game drops itself to LOW quality; that is normal.
Look at the screenshot after visual changes.

## How the code is put together (read before editing)

`build.sh` pastes every file in its `FILES` list, **in that order**, into one `<script>` inside
one `(()=>{ 'use strict'; ... })()`. There are no imports: **all files share one scope** and use
each other's top-level names directly.

- **Order matters.** Top-level code runs at load time (e.g. the map is generated in
  `core/world.js`, the renderer is created in `render/scene.js`, meshes are created at the top
  of `render/sync.js`). It may only use names from *earlier* files. Functions can use anything,
  because `boot()` in `main.js` runs after everything is defined.
- **A new file must be added to `FILES`** in `build.sh` (the build fails if it isn't).
- **Names are global to the whole game.** Before adding a top-level name, grep for it. Never
  name a local `S`, `P`, `T`, `W`, `H`, `$` or another global — it silently shadows the global.
- Coordinates: the simulation is 2D `(x, y)`. In 3D that is `(x, z)`; 3D `y` is height
  (`groundY(x,z)` gives the ground height). Angles: `a = atan2(dy, dx)`; meshes use
  `rotation.y = -a`.
- World units: tile `T=32`, a block is `BS=12` tiles, the map is `BW=12` blocks square.
  Tile kinds in `tile[]`: 0 road, 1 sidewalk, 2 building, 3 park, 4 water.

### File map (in build order)

| File | What it does |
|---|---|
| `src/shell.html` | Page, CSS, HUD markup, start card, Three.js `<script>` tags |
| `core/util.js` | `$`, random helpers (`rnd`, `ri`, `pick`, seeded `rng`), `clamp`, `dist`, `angDiff` |
| `core/viewport.js` | Canvas refs, view size `VW/VH`, `resize()` |
| `core/input.js` | `keys` (held), `pressed` (this frame, cleared by `updatePlayer`), `mouse` |
| `core/world.js` | Map constants (16×16 blocks; `RIVER` column, `BRIDGES` rows, `LANDMARKS`), block layout with parks and alleys (`b.alley`: a 1-tile walkway between a block's two rows of buildings), tile grid, `solidAt`/`hitsWorld`, `zoneName`, `findFree`, lanes |
| `core/audio.js` | WebAudio: engine, siren, rain, `burst()`, `thump()` |
| `sim/state.js` | `S` (world/game state), `P` (player), entity lists, save/load, `say`/`toast`/`puff` |
| `sim/cars.js` | Car creation, traffic AI, player driving physics, collisions, enter/exit, explosions |
| `sim/peds.js` | Pedestrian AI: walking, friends, fleeing, 911 calls, memory of your crimes; `hurtPed` (states `'dying'`, `'down'`, `'crawl'` after a leg hit, `'dead'`), punch stagger, blood drips and pools (`bodyDown`) |
| `sim/crime.js` | `crime()` (heat + witnesses), 911 reports, `addWanted()`, world events |
| `sim/story.js` | Mission steps and Pidge's lines |
| `sim/weapons.js` | `GUNS` table (fists, stun blaster, pistol, shotgun, SMG, rifle), `ZONES` (hits to kill: head 1, chest 3, arm 4; a leg hit makes them crawl), `bodyHit`, `punch` (6 punches knock someone down), the gun shop's place `SHOP` and `buyGun`, firing/reload/spread, bullets traced at real muzzle speed with gravity, blood drops and brass (`debris`), `markHit` (hit time/direction/force the renderer reads) |
| `sim/police.js` | Wanted level, being seen, cop cars and officers on foot, roadblocks, busted/wasted, respawn |
| `ui/minimap.js` | Minimap drawing |
| `render/scene.js` | Renderer, scene, camera, lights, `NIGHT(hour)` |
| `render/geom.js` | Glow sprite, `colBox`, `merge`, `addM` geometry helpers |
| `render/ground.js` | Roads, sidewalks, grass, river, road markings; `groundY`, `cvs`, `texOf` |
| `render/facades.js` | Facade/shop/roof textures, materials, `Acc` geometry collector |
| `render/buildings.js` | Turns blocks into rows of buildings, towers, landmarks, Times Square |
| `render/furniture.js` | Lamps, traffic signals, trees, hydrants, bins, bridges, billboards; `buildWorld`, `updateCity` |
| `render/outfits.js` | Pedestrian outfit list `ARCH`, skin tones, Pidge model |
| `render/car-models.js` | 14 car body types, car materials, `buildCar()` |
| `render/person-builder.js` | Skinned-body building tools (`PB`, `loft`, body profiles), `tc`, `shade` |
| `render/person-sculpt.js` | `personGeo()`: sculpts one person from an outfit |
| `render/person-rig.js` | Skeleton, police/player outfits, `buildPerson()`, walk cycle `animPerson()` |
| `render/person-v2.js` | Rook's model: real proportions, sculpted face, eyes/lids/jaw/finger bones, several materials with canvas textures; `buildPerson2()`, `animPerson2()` (pose blending, breathing, blinking, look-at, idle/walk/run/fall/aim plus talk/phone/flinch/wave poses not yet used by the sim) |
| `render/ragdoll.js` | Hit flinch, reeling when shot dead (`'dying'`), falling as a light ragdoll (tipping under gravity, bounce, limbs on springs), lying limp, getting back up from `'down'`, crawling (`rdCrawl`) |
| `render/sync.js` | Each frame: create/update/remove meshes to match `cars`, `peds`, particles, rain, labels |
| `render/sky-post.js` | Sky shader, `updateEnv()` (time-of-day colors), reflections, bloom + color grade |
| `render/atmos.js` | Ground AO in shaders, blob shadows, distant skyline |
| `render/perf.js` | FPS stats (P key), quality levels (O key), auto quality, dynamic resolution |
| `render/camera.js` | Chase camera, right-drag orbit, mouse aim (`updateAim` sets `aimA/aimX/aimZ`, and `aimH` when the mouse is over a body part) |
| `sim/player.js` | `updatePlayer()`: walking, driving, action keys (E car, F help, R reload, 1 fists / 2 stun / 3-6 guns, B shop, T jacket, Y weather, M, O, P) |
| `sim/step.js` | `stepOnce(dt)`: one fixed 1/60 s simulation step; spawning/despawning; audio levels |
| `ui/hud.js` | `hud()`: health, cash, stars, clock, weapon and ammo, Pidge messages, toasts |
| `ui/shop.js` | The gun shop menu (`S.shop` open pauses the simulation in `main.js`) |
| `main.js` | `frame()` game loop (fixed-step sim, then render), `boot()`, start button |

### Data flow each frame

`frame()` → up to 4× `stepOnce(1/60)` (simulation only; mutates `S`, `P`, `cars`, `peds`…) →
`updateCamera` → `updateEnv` (sky/lighting) → `syncAll` (3D meshes follow sim objects, matched
by `id`) → `renderFrame` → `drawMini` / `hud`.

Keep that split: **`sim/` should not create or touch Three.js objects**; `render/sync.js` reads
sim state and updates meshes. (Known exceptions to remove over time: `sim/player.js` calls
`updateAim`, `toggleQuality`, `togglePerf`; `sim/police.js` and `sim/crime.js` write HUD text
via `$('status')`.)

### Saving

`localStorage['cc_save'] = {heat, cash, arms}` (`arms`: guns bought and their rounds). After changing `S.heat`, `S.cash` or `P.arms`, call `markSave()`;
`flushSave()` writes it (every heat-decay tick, ~8 s, and on `pagehide`). Don't write
`localStorage` directly.

## Code style

The existing code is dense, minified-looking JS (short names, many statements per line).
When changing a function, it is fine — preferred — to expand it into readable multi-line code
with clear names. Don't reformat files you aren't otherwise changing (it buries real diffs);
a whole-repo reformat should be its own commit, verified by the smoke test.

- `'use strict'` is on for everything.
- Use the seeded `rng(seed)` for anything that shapes the city (so the city is the same every
  visit); `Math.random` is fine for gameplay.
- Reuse geometries/materials across instances; meshes removed from the scene in `sync.js` are
  not disposed, so per-instance `new THREE.*Geometry` in `buildCar`/`buildPerson` leaks.
- Comments explain *why* and the game rule, in plain language (the existing tone).

## Known issues / improvement backlog

Ordered roughly by value. Confirm with the user before changing game design.

1. **Story step 1 is unreachable**: `enterCar` jumps from step 0 straight to 2, so
   "Get into the nearby car (E)" never shows. After the delivery (step 4) there is no further
   mission even though the text says "earn $200 more".
2. **Traffic ignores the signals**: `updateSignals` in `render/furniture.js` is visual only, but
   Pidge says "Obey the lights". Signal phase belongs in sim state so AI cars can stop.
3. **Every crime looks like gunfire**: `crime()` always pushes a `'shot'` event, so any crime
   makes pedestrians within 140 units flee.
4. Shooting a police car damages it but adds no wanted level (only `'ai'` cars call `crime`).
5. Sim → render/DOM coupling listed under *Data flow*. Moving HUD text into `S` (e.g.
   `S.status`) and reading it in `ui/hud.js` removes most of it.
6. Hot-path allocations each frame (`cars.filter`, `peds.filter().sort()`, `new Set()` in
   `render/sync.js`). Fine at current counts (~25 cars, ~60 people); fix before raising them.
7. Three.js is pinned to r128 (2021) via CDN and the game needs network on first load.
   Upgrading past r128 breaks `skinning:true` on materials and the `examples/js` post-processing
   scripts; treat it as its own project.
8. Longer term: ES modules + a bundler (e.g. esbuild) emitting the same single `game.html` would
   replace shared-scope globals with explicit imports. Only with the user's agreement.
