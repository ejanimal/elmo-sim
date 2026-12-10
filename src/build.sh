#!/bin/bash
# Glues the parts together, in order, into one playable page: ../game.html
cd "$(dirname "$0")"
OUT=../game.html
cat a3.html b3.js > $OUT
printf 'let aimA=0,aimX=0,aimZ=0;\n' >> $OUT
cat c1.js c2.js c3_3d.js mini.js r1.js helpers.js ground.js cityA.js cityB.js furn.js r3.js cars3.js pb.js px1.js px2.js r3b.js fx.js atmos.js perf.js e3.js >> $OUT
echo "built $OUT"
