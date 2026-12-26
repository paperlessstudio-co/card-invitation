#!/bin/bash
# prints.sh [design numbers] — A4 front and back PNGs, 2480x3508, tagged 300 dpi
cd "$(dirname "$0")"; export OUT=${OUT:-$PWD/../output}; mkdir -p "$OUT"
one(){ node render.mjs $1 $2 --out "$OUT" && python3 - "$OUT/Design$1_${2^}_Watermark.png" <<'P'
import sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB'); assert im.size==(2480,3508),im.size; im.save(sys.argv[1],dpi=(300,300),compress_level=6)
P
}
export -f one; [ $# = 0 ] && set -- $(seq 28) $(seq 30 35)
for n in "$@"; do echo "$n front"; echo "$n back"; done | xargs -P${JOBS:-4} -L1 bash -c 'one $0 $1 || echo "FAIL $0 $1"'
