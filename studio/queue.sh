#!/bin/bash
# run builds one after another: ./queue.sh "1 video" "3" ...
cd "$(dirname "$0")"
for job in "$@"; do ./build.sh $job >> ../output/queue.log 2>&1; echo "== finished $job" >> ../output/queue.log; done
