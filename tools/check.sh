#!/bin/bash
# Every check, in order from fastest to slowest. Run before every commit (CLAUDE.md).
#
#   tools/check.sh          everything: build, lint, simulation tests, browser smoke test and e2e
#   tools/check.sh --fast   no browser (build, lint, simulation tests): about a minute
set -euo pipefail
cd "$(dirname "$0")/.."
step() { printf '\n== %s\n' "$1"; }

step "build is current and the JS parses";  ./build.sh --check
step "architecture lint";                     node tools/lint.js
step "simulation tests";                      node --test tools/test/*.test.js
[[ "${1:-}" == "--fast" ]] && { printf '\nfast checks passed\n'; exit 0; }
step "browser smoke test";                    node tools/smoke.js
step "browser end-to-end";                    node tools/e2e.js
printf '\nall checks passed\n'
