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
- Every change must pass `tools/check.sh` (build, lint, simulation tests, browser smoke and e2e; see below).
  A change to a game rule comes with a test of that rule in `tools/test/`.
- Behavior changes (game feel, balance, story text) are design decisions: make them only when
  asked. Refactors must keep gameplay identical.

## Build and test

```bash
./build.sh                    # writes game.html from src/
tools/check.sh                # every check below, fastest first (also: npm run check)
tools/check.sh --fast         # no browser: build, lint, simulation tests (~1 min)
```

What runs, and what each catches:

| Check | Command | What it proves |
|---|---|---|
| Build | `./build.sh --check` | All JS parses; `game.html` matches `src/` |
| Architecture lint | `node tools/lint.js` | `sim/` uses no Three.js, DOM or name from `render/`/`ui/`; no function declared twice; no local `S`/`P`/`T`/`W`/`H`/`$`; no `console.log`; no docs files but this one; no code swallowed by a line comment (a lost line break: it still parses, so nothing else catches it) |
| Simulation tests | `node --test tools/test/*.test.js` | The game rules, in Node without a browser (below) |
| Smoke | `node tools/smoke.js out.png` | The real page loads, starts, walks, drives, shoots with no JS error |
| End-to-end | `node tools/e2e.js [shots/]` | Every feature drawn in a real browser without error: car explosions, the police tackle and BUSTED, the bank and bomb shop, the beach and swimming, crash damage, gangs, bodies and the ambulance, bones, rooms, the shop and settings menus, HUD, walking through a door, the Z inventory, the spray shop and courier depot, WASTED; no blank picture at any quality |

**Simulation tests** (`tools/test/`, Node's built-in runner, no npm packages). `harness.js` pastes
`src/core` and `src/sim` together exactly as `build.sh` does and runs them in a Node `vm` with a tiny
DOM stub and a **seeded `Math.random`**, so a run is repeatable. `render/` and `ui/` are not loaded:
if simulation code calls the renderer, the tests fail. `loadSim({seed})` returns a world where every
top-level name is a property (`g.S`, `g.P`, `g.hurtPed(...)`); `g.populate()` fills the streets,
`g.step(n)` / `g.seconds(s)` advance fixed 1/60 s steps, `g.hold('w')` / `g.press('e')` are input.

- `world` — golden hashes of the city (tiles, blocks, packages, race routes): **if you meant to change
  the city, update the hashes in the same commit**; doors, rooms, turfs, routes on valid tiles.
- `combat`, `crime`, `cars`, `bodies-gangs`, `places-jobs`, `beach`, `save` — one test per rule (hits per zone,
  six punches, 911 delay, third car theft, crash thresholds, momentum, ambulance phases, alley bodies
  rot, gangs never call the police, robbery, races, fares, walk-in doors, courier runs, the spray shop, tampered saves...).
- `system` — **soak**: a scripted random player drives, shoots and dies for minutes on several seeds (and once at the beach, swimming)
  while invariants are checked every second (no NaN, nobody inside walls, every list bounded);
  `SOAK_MINUTES=20` for a long run. **Determinism**: same seed and inputs give the same world.
  **Performance**: a simulation step stays under budget.

The browser tests need Playwright with Chromium and network access to cdnjs/jsdelivr (Three.js).
With a software GPU the game runs at ~10 FPS and drops itself to LOW quality; that is normal.
`./build.sh --test OUT.html` makes the e2e build (adds `window.__game`; never shipped).
Look at the screenshots after visual changes. CI (`.github/workflows/ci.yml`) runs all of it.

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
  Tile kinds in `tile[]`: 0 road, 1 sidewalk, 2 building, 3 park, 4 water, 5 sand.

### File map (in build order)

| File | What it does |
|---|---|
| `src/shell.html` | Page, CSS, HUD markup, start card, Three.js `<script>` tags |
| `core/util.js` | `$`, random helpers (`rnd`, `ri`, `pick`, seeded `rng`), `clamp`, `dist`, `angDiff` |
| `core/viewport.js` | Canvas refs, view size `VW/VH`, `resize()` |
| `core/input.js` | `keys` (held), `pressed` (this frame, cleared by `updatePlayer`), `mouse` |
| `core/world.js` | Map constants (the city's seeded generator is `cityRng`) (20×20 blocks; `RIVER` column, `BRIDGES` rows, `BROOKLYN` first Brooklyn row, `EL_COL` elevated-train avenue, `LANDMARKS`), block layout with parks and alleys (`b.alley`: a 1-tile walkway between a block's two rows of buildings), tile grid, `solidAt`/`hitsWorld`, `zoneName`, `crossStreet` (a corner as an address), `findFree`, `storefront` (a shop door on a sidewalk), lanes; Coney Island: the south block row west of the river is a beach (`b.kind==='beach'`, set after the random draws): street, boardwalk, sand (`BEACH_Y0`), the sea from `SEA_Y` (`seaAt`, open out to `SEA_REACH` past the map's edge), ground height `beachY`, calm water `SEA_LEVEL` |
| `core/audio.js` | WebAudio: engine, siren, rain, `burst()`, `thump()` |
| `sim/state.js` | `S` (world/game state), `P` (player), `LIMITS`, entity lists, save/load (`readSave` checks a save), `say` (Pidge)/`toast`/`subtitle`/`puff` |
| `sim/cars.js` | Car creation, traffic AI, cars parked at the curb (`spawnParked`, `c.street`), player driving (`playerDrive`: bicycle-model steering, tyre slip, `c.spin` yaw from hits; sets `c.yr`/`c.acc` for the body roll), crashes (`carCollisions`: box-vs-box contact with impulses at the contact point, mass per car, damage and `c.dents`; `wallHit` for walls; a hard-hit AI car slides and spins on its own while `c.crash>0`, `slideCar`), enter/exit, explosions (throw nearby cars, kill people near); `crashFX`: a hard hit cracks then smashes the glass on that side (`c.glass`) and a very hard one tears off a door, the hood or a bumper (`c.lost`) as a flying part in `carBits` (`updateCarBits`); a big crash of yours sets `S.slow` (slow motion). Kind `'ems'` is the ambulance; `explode()` throws the wreck into the air (`wreckTick`: it flips and lands on its wheels or roof, burning), and `blastAt()` makes the blast: `blasts` (fireball, for the renderer), a `scorches` mark (no blood), people close by burned dead (`p.burned`), people further off flee, cars thrown, you hurt on foot. An AI car knocked off the road goes back to the last road tile it was on (`c.lrx/c.lry`) |
| `sim/peds.js` | Pedestrian AI (`pedSay`: words over a head; `upright`: can still react): states (a calm one hands over to `pedThink`), spawning (some step out of a shop door), fleeing, 911 calls, memory of your crimes; `hurtPed` (states `'dying'`, `'crawl'` after a leg hit, `'dead'`; nobody gets back up: knocked down, run over or hit hard means dead), punch stagger, blood drips and pools (`bodyDown`); a gang member (`p.gang`) hands over to `gangThink` |
| `sim/pedmind.js` | What calm people do (`pedThink`): needs (food, shopping, rest, company) pick an activity in `p.act` — stroll, errand (into a shop door: `indoors`, or into a real room as one of `R.guests`), sit on a bench (`BENCHES`, filled by `render/furniture.js`), hang out and talk (`CONVOS`); friends walk together; walking routes along the sidewalks and crosswalks (`routeTo`, waits for a gap: `roadClear`); onlookers at crashes and bodies (a passer-by who sees a body reports it: `reportBody`), dodging cars, hands up at a pointed gun. Sets `p.pose`/`p.look` for the renderer |
| `sim/crime.js` | `crime()` (heat + witnesses; only crimes of severity `SERIOUS` or more scare people and get reported), 911 reports (arrive after a delay), `noteTheft` (a third stolen car in a short time brings a wanted level), `addWanted()`, world events |
| `sim/bodies.js` | The dead stay where they fell (`corpses`, at most `CORPSE_MAX`; `settleBody` turns a dead ped or officer into one). A body someone sees is reported: after a delay an ambulance (`emsCalls`) drives over, a medic and a cop kneel, carry it on a stretcher to the van and drive off. An unreported body (alleys are never found) darkens from `DECAY_START` and is bones at `BONES_AT` (30 min) |
| `sim/gangs.js` | Gangs (`GANGS`) in about 40% of the alleys (`turfs`, seeded), there only some of the time. Get close and they warn you, then fight: they surround you, two swing at a time, one draws a pistol once shots are fired. They never call the police and killing them is not reported (`gangHurt`, `gangThink`, `hurtPlayer`) |
| `sim/story.js` | Mission steps and Pidge's lines |
| `sim/weapons.js` | `GUNS` table (fists, stun blaster, pistol, shotgun, SMG, rifle), `ZONES` (hits to kill: head 1, chest 3, arm 4; a leg hit makes them crawl), `bodyHit`, `punch` (a jab/cross/hook combo; the 6th punch is an uppercut that kills; `punchTick` lands the hit a moment later with hit-stop `S.hitstop`), the gun shop's place `SHOP` and `buyGun`, firing/reload/spread, bullets traced at real muzzle speed with gravity, blood drops and brass (`debris`), `markHit` (hit time/direction/force the renderer reads); `GUNS.bomb` (key 7, sold only at the bomb shop: `shop:'bombs'`, never in the gun shop menu): `plantBomb` sticks a bomb to the car in front of you (or drops it), `updateBombs` beeps faster and blows it after `BOMB_FUSE` (a wanted level) |
| `sim/police.js` | Wanted level, being seen, cop cars and officers on foot, roadblocks, busted/wasted, respawn; a dead officer becomes a body, officers walk off when the wanted level ends; an officer on foot who gets close dives at you (`tackleStep`, `TACKLE_RANGE`): you go down (`P.downT`), he kneels on you, and after `TACKLE_CUFF` you are BUSTED; a missed dive (`o.cool`) can be dodged; no tackles at a car, indoors or in the sea |
| `sim/interiors.js` | Buildings you walk into (`ROOMS`: gun shop, bodega, diner, apartment lobby), built far off the map. Inside, `P.inside` is the room, `P.ix/P.iy` your spot, `P.x/P.y` stay at the street door; `here()` gives where you really are. Doors are walked through, no key: walking up to the wall in front of a door takes you in (`walkInDoor`), walking out of the doorway brings you out; each door swings open as someone comes near (`R.doorOpen`, `updateDoors`). Counter actions (E), robbing a till, hidden from the police; also the bank (FIRST CITY BANK: teller counter, vault; robbing it takes 6 s, sounds the alarm at once and pays $2500–6000, `R.rob`) and the bomb shop (BOOM TOWN: E buys sticky bombs). A till robbery's rule is `TILL` or the room's `rob`. Only the doorway takes you in (`DOOR_IN`..`DOOR_DEEP`) |
| `sim/beach.js` | The beach: the waves (`WAVES`, `waveH`; render/beach.js draws the same ones), wading and swimming (`updateSwim`, `P.wade`/`P.swim`, `footSpeed`; on foot `footBlocked` lets you into the sea, cars and the river stay solid; no guns or cars in the water), towels (`BEACH_SPOTS`, seeded), beachgoers (`p.beach`, `spawnBeachPed`/`beachSpawn` while you are near; `beachThink`: lie on a towel, swim out and bob, walk the waterline, look at the sea) |
| `sim/jobs.js` | Side jobs in `S.job`: taxi fares (H in a taxi), street races (`RACES`, rivals of kind `'racer'`), hidden packages (`PACKAGES`, found ones saved), courier runs from the depot (`DEPOT`, `courierParcel`: a streak pays more), the spray shop (`SPRAY`, `respray`: $100 fixes and repaints the car and wipes the wanted level) |
| `ui/minimap.js` | Minimap drawing |
| `render/scene.js` | Renderer, scene, camera, lights, `NIGHT(hour)` |
| `render/geom.js` | Glow sprite, `colBox`, `merge`, `addM` geometry helpers |
| `render/ground.js` | Roads, sidewalks, grass, river, road markings; `groundY`, `cvs`, `texOf`; `groundY` also gives the sand and the sea floor |
| `render/facades.js` | Facade/shop/roof textures, materials, `Acc` geometry collector |
| `render/buildings.js` | Turns blocks into rows of buildings, towers, landmarks, Times Square; 3D window trim (sills, lintels, jambs on the texture's windows; fins on glass towers: `windowTrim`, in `DETAIL_MESHES`, drawn only near the camera by `syncDetail`, hidden on LOW) |
| `render/furniture.js` | Lamps, traffic signals, trees, hydrants, bins, benches, trees (leaf-card crowns `crownGeo` with `leafTex`, forked trunks `trunkGeo`), newspaper boxes, mailboxes, trash bags, sidewalk sheds, bridges, billboards; `buildWorld`, `updateCity` |
| `render/train.js` | The elevated train: viaduct, pillars, two trains moved by the clock (scenery only) |
| `render/outfits.js` | Pedestrian outfit list `ARCH`, skin tones, Pidge model, gang outfits (`gangLook`); swimwear for beachgoers (`BEACH_ARCH`, `beachLook`) |
| `render/car-models.js` | 14 car body types, car materials, `buildCar()` (also the ambulance, kind `'ems'`); door handles, wipers, grille, mirrors, tyre sidewalls and lug nuts, number plates (`plateMat`); the windows are a material group of their own (`carGlassMat`); the paint is clear-coated (`carMat`, a `MeshPhysicalMaterial`; the coat is off on LOW) and darker low on the body |
| `render/person-builder.js` | Skinned-body building tools (`PB`, `loft`, body profiles), `tc`, `shade` |
| `render/person-rig.js` | Police outfits `COPS`, the gun in the hand (`addGun`), walk cycle `animPerson()` for crowd bodies, their poses (`crowdPose`: sit, text, talk, lean, film, kneel, hands up, hail, fists, carry) and head turning; on the beach: `lie` (on a towel) and `swim` (breaststroke; a swimmer floats at the wave height, `SWIM_SINK` under) |
| `render/person-v2.js` | Rook's model (its skeleton `mkSkel2` is shared with everyone): real proportions, sculpted face, eyes/lids/jaw/finger bones, several materials with canvas textures; `buildPerson2()`, `animPerson2()` (pose blending, breathing, blinking, look-at, idle/walk/run/fall/aim plus talk/phone/flinch/wave poses not yet used by the sim) |
| `render/person-crowd.js` | Everyone except Rook (people, police, clerks) on Rook's v2 skeleton: `crowdGeo()` sculpts a body and face from an `ARCH`/`COPS` outfit (sloped shoulders `PRO2C`, a smaller nose and squarer jaw than Rook's through `headPt`'s `nose`/`jaw`, varied per person; female profile, eyes, lids, hair styles, sleeves, skirts, vests), cached per outfit and skin; `buildCrowd()`, blinking, `dropCrowd()` |
| `render/ragdoll.js` | Hit flinch, reeling when shot dead (`'dying'`), falling as a light ragdoll (tipping under gravity, bounce, limbs on springs), lying limp, getting back up from `'down'`, crawling (`rdCrawl`) |
| `render/sync.js` | Each frame: create/update/remove meshes to match `cars`, `peds`, particles, rain, labels; crumples a car's body where it was hit (`dentCar`, from `c.dents`); cracked/smashed glass and holes where parts were torn off (`paintDamage`), the flying parts (`syncCarBits`); Rook's boxing stance and punches (`rookFight`) |
| `render/interiors.js` | Draws the room you are in (one off-map box per room), its clerk and customers (`syncGuests`), two shared room lamps; door signs outside; the 3D doors, street side and room side, swinging with `R.doorOpen` (`syncDoors`) |
| `render/jobs.js` | The job ring, race start flags, hidden package boxes, the courier depot and spray shop (signs, garage door, rings: `syncSpots`) |
| `render/beach.js` | The sand (sloping into the sea), the sea (`makeSeaMat`: a standard material whose shader moves the surface with `WAVES` and adds per-pixel ripples, crest foam, breaking surf lines and the swash on the sand), the boardwalk, towels, umbrellas, lifeguard towers, foam rings round swimmers (`updateBeach`) |
| `render/explosions.js` | Car explosions drawn from `blasts` (by age, no state of its own): fireball, smoke column, embers, shock ring, flying debris, a flash of light; flames and smoke on burning wrecks; `scorches` on the ground (`syncBlasts`, `syncScorches`) |
| `render/bodies.js` | Bodies (`corpseMesh`, taking over the person's mesh), decay tint, bones, the ambulance crew and stretcher; burned bodies are charred black |
| `render/sky-post.js` | Sky shader, `updateEnv()` (time-of-day colors), reflections, bloom + color grade |
| `render/atmos.js` | Ground AO in shaders, blob shadows, distant skyline |
| `render/perf.js` | FPS stats (P key), quality levels (O key or the T menu, `setQuality`), auto quality, dynamic resolution |
| `render/camera.js` | Chase camera (`roomCamera` indoors), right-drag orbit, mouse aim (`updateAim` sets `aimA/aimX/aimZ`, and `aimH` when the mouse is over a body part) |
| `sim/player.js` | `updatePlayer()`: walking, driving, action keys (E car / counter, Z inventory, H taxi duty, R reload, 1 fists / 2 stun / 3-6 guns, B shop, T settings, G jacket, Y weather, M sound; O and P are screen keys in `ui/settings.js`) |
| `sim/step.js` | `stepOnce(dt)`: one fixed 1/60 s simulation step; spawning/despawning; audio levels; `populateWorld()` (the streets at boot); counts down WASTED/BUSTED to the respawn |
| `ui/hud.js` | `hud()`: health, cash, stars, clock, weapon and ammo, Pidge messages, toasts; shows what the simulation put in state: `S.status`, `S.over`, toasts |
| `ui/shop.js` | The gun shop menu (`S.shop` open pauses the simulation in `main.js`) |
| `ui/inventory.js` | The Z inventory: fists, the stun blaster and the guns (not bought: locked); picking one calls `selectGun` (`S.inv` open pauses the simulation); sticky bombs (7) are a slot of their own |
| `ui/settings.js` | `screenKeys()` (O, P). The T settings menu: graphics AUTO/HIGH/MEDIUM/LOW (`setQuality`), sound, performance numbers (`S.settings` open pauses the simulation in `main.js`) |
| `main.js` | `frame()` game loop (fixed-step sim, then render), `boot()`, start button; slow motion (`S.slow`) and hit-stop (`S.hitstop`) |

### Data flow each frame

`frame()` → up to 4× `stepOnce(1/60)` (simulation only; mutates `S`, `P`, `cars`, `peds`…) →
`updateCamera` → `updateEnv` (sky/lighting) → `syncAll` (3D meshes follow sim objects, matched
by `id`) → `renderFrame` → `drawMini` / `hud`.

Keep that split (`tools/lint.js` enforces it): **`sim/` never touches Three.js, the DOM, or anything
in `render/`/`ui/`**; `render/sync.js` reads sim state and updates meshes, `ui/hud.js` reads it and
updates the page. What the simulation needs from outside, `main.js` hands it before stepping:
`P.view` (the camera's heading; walking is relative to it) and the aim (`updateAim` sets
`aimA/aimX/aimZ/aimH`). What the simulation wants shown, it puts in state: `S.status` (the line under
the stars), `S.over`/`S.overKind` (WASTED/BUSTED; `S.overT` counts down to the respawn in game time,
never `setTimeout`), `toast()` (`S.toastText`, `S.toastN`). Keys that change the screen, not the game
(O quality, P performance), are handled in `ui/settings.js` `screenKeys()`. `LIMITS` (in
`sim/state.js`) holds the people cap (lowered by `render/perf.js` on weak machines) and the particle cap.
`populateWorld()` (sim/step.js) fills the streets at boot.

### Saving

`localStorage['cc_save'] = {heat, cash, arms, found}` (`arms`: guns bought and their rounds; `found`: hidden packages picked up).
A save is checked field by field when loaded (`readSave`): junk is dropped, never trusted. `SAVE_GUNS` must
list the guns the shop sells (a test checks it). After changing `S.heat`, `S.cash`, `P.arms` or `S.found`, call `markSave()`;
`flushSave()` writes it (every heat-decay tick, ~8 s, and on `pagehide`). Don't write
`localStorage` directly.

## Code style

The existing code is dense, minified-looking JS (short names, many statements per line).
When changing a function, it is fine — preferred — to expand it into readable multi-line code
with clear names. Don't reformat files you aren't otherwise changing (it buries real diffs);
a whole-repo reformat should be its own commit, verified by the smoke test.

- `'use strict'` is on for everything.
- Every field of `S` and `P` is declared, with a comment, in `sim/state.js`. Add new ones there.
- Time in the simulation is game time (`S.time`, `dt`): no `setTimeout`/`setInterval` in `sim/`.
- Three.js comes from CDNs pinned with `integrity` hashes in `src/shell.html`; recompute them if a URL changes.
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
3. **Serious crimes all look like gunfire**: `crime()` pushes a `'shot'` event for every crime of
   severity `SERIOUS` or more (a robbery, a hit cop), so people flee as if from shots.
4. Shooting a police car damages it but adds no wanted level (only `'ai'` cars call `crime`).
5. The number of people (`LIMITS.peds`) follows the graphics quality, so a weak machine gets a quieter
   city: a gameplay difference by hardware. Decide whether that is wanted.
6. Hot-path allocations each frame (`cars.filter` in `copTick` and the siren level in `stepOnce`,
   `crew.slice().sort()` per gang member in `gangThink`, `peds.filter().sort()`, `new Set()` in
   `render/sync.js`). Fine at current counts (`system.test.js` measures a step); fix before raising them.
   Parked cars add up to 18 more cars; street clutter is instanced in neighborhood chunks.
7. Three.js is pinned to r128 (2021) via CDN and the game needs network on first load.
   Upgrading past r128 breaks `skinning:true` on materials and the `examples/js` post-processing
   scripts; treat it as its own project.
8. Longer term: ES modules + a bundler (e.g. esbuild) emitting the same single `game.html` would
   replace shared-scope globals with explicit imports. Only with the user's agreement.
9. `render/person-v2.js` is no longer a "v2" of anything (everyone uses it): `person-body.js`,
   `buildPerson`, `animPerson` would read better. A rename touching many files; its own commit.
10. Rendering has no automated visual check beyond "not blank": a reference-image comparison needs a
   stable GPU (CI's software one varies). The e2e screenshots are for eyes.
