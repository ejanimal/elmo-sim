#!/bin/bash
# Builds the one playable page, game.html, from the parts in src/.
#
#   ./build.sh          write game.html
#   ./build.sh --check  build to a temp file, syntax-check the JS with node,
#                       and fail if the committed game.html is out of date
#   ./build.sh --test OUT.html
#                       a build for the browser tests (tools/e2e.js): the same game plus
#                       window.__game, a way in to every top-level name. Never shipped.
#
# Every .js file is pasted, in the order below, into ONE <script> inside one
# function scope. Files share variables directly (no imports), so ORDER MATTERS:
# code that runs at load time may only use names defined in earlier files.
set -euo pipefail
cd "$(dirname "$0")"

FILES=(
  # core: helpers, input, the map, sound
  core/util.js
  core/viewport.js
  core/input.js
  core/world.js
  core/audio.js
  # simulation: game state and rules (no Three.js here)
  sim/state.js
  sim/cars.js
  sim/peds.js
  sim/pedmind.js
  sim/bodies.js
  sim/gangs.js
  sim/crime.js
  sim/story.js
  sim/weapons.js
  sim/police.js
  sim/interiors.js
  sim/jobs.js
  sim/beach.js
  ui/minimap.js
  # rendering: scene, city, models, effects
  render/scene.js
  render/geom.js
  render/ground.js
  render/facades.js
  render/buildings.js
  render/furniture.js
  render/train.js
  render/outfits.js
  render/car-models.js
  render/person-builder.js
  render/person-rig.js
  render/person-v2.js
  render/person-crowd.js
  render/ragdoll.js
  render/sync.js
  render/interiors.js
  render/jobs.js
  render/beach.js
  render/bodies.js
  render/explosions.js
  render/sky-post.js
  render/atmos.js
  render/perf.js
  render/camera.js
  # per-frame logic, HUD, game loop and start-up (must stay last)
  sim/player.js
  sim/step.js
  ui/hud.js
  ui/shop.js
  ui/inventory.js
  ui/settings.js
  main.js
)

js() {
  printf "(()=>{\n'use strict';\n"
  for f in "${FILES[@]}"; do
    printf '\n/* ==== src/%s ==== */\n' "$f"
    cat "src/$f"
  done
  if [[ "${TEST_BUILD:-}" == 1 ]]; then
    # read or write any top-level name by name, from inside the game's scope (tests only)
    printf '\nwindow.__game=new Proxy({},{get:(_,k)=>eval(k),set:(_,k,v)=>{window.__v=v;eval(k+"=window.__v");return true}});\n'
  fi
  printf '})();\n'
}

page() {
  cat src/shell.html
  printf '<script>\n'
  js
  printf '</script>\n'
}

# every file in src/ must be listed above (catches new files that were never added)
for f in $(cd src && find . -name '*.js' | sed 's|^\./||' | sort); do
  printf '%s\n' "${FILES[@]}" | grep -qx "$f" || { echo "build.sh: src/$f is not listed in FILES" >&2; exit 1; }
done

if [[ "${1:-}" == "--test" ]]; then
  out="${2:?usage: ./build.sh --test OUT.html}"
  TEST_BUILD=1 page > "$out"
  echo "built test build $out"
elif [[ "${1:-}" == "--check" ]]; then
  tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
  js > "$tmp/game.js"
  node --check "$tmp/game.js"
  page > "$tmp/game.html"
  if ! cmp -s "$tmp/game.html" game.html; then
    echo "game.html is out of date: run ./build.sh" >&2; exit 1
  fi
  echo "ok: syntax valid, game.html up to date"
else
  page > game.html
  echo "built game.html"
fi
