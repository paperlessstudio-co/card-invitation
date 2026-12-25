#!/bin/bash
# shots.sh out-dir scale n… — quick front + back + one video frame of each design, 4 at a time
cd "$(dirname "$0")"; O=$1; S=$2; shift 2; mkdir -p $O; export O S
one(){ case $2 in v) timeout 100 node render.mjs $1 still --t ${T:-6} --out $O;; *) timeout 100 node render.mjs $1 $2 --scale $S --out $O;; esac; }; export -f one
for n in "$@"; do for m in ${MODES:-front back v}; do echo $n $m; done; done | xargs -P4 -L1 bash -c 'one $0 $1'
