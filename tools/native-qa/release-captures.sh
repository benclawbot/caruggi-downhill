#!/bin/bash
# The game code stays frozen for all these offline native renders.
# Usage: QA_CANVAS_MODULE=<path> QA_REFERENCE_COURSE=/absolute/v1.1/dist/course.mjs
#        QA_MEDIA=/tmp/caruggi-v2-media bash tools/native-qa/release-captures.sh
set -euo pipefail
: "${QA_CANVAS_MODULE:?supply @napi-rs/canvas}" "${QA_REFERENCE_COURSE:?supply the licensed V1.1 course}"
ROOT=$(cd "$(dirname "$0")/../.." && pwd);cd "$ROOT"
export QA_MEDIA=${QA_MEDIA:-/tmp/caruggi-v2-media} QA_REFERENCE_COURSE LP_NUM_THREADS=${LP_NUM_THREADS:-2}
mkdir -p "$QA_MEDIA"/{logs,bank,lane,fast,facades} docs/qa/{portrait,detail,hero} docs/v2-qa/v2-matched
gfx(){ local dest=$1 w=$2 h=$3;shift 3;QA_OUTPUT="$dest" QA_WIDTH="$w" QA_HEIGHT="$h" node tools/native-qa/render.mjs "$@"; }
(
 QA_POSE=ride gfx docs/qa 1200 675 @proof 790 1585 2142 1195 1230
 QA_POSE=ride gfx docs/qa/detail 1280 720 1195 1220 1223 790
 QA_POSE=ride QA_CLIP_START=774 QA_FRAMES=72 QA_FPS=24 gfx "$QA_MEDIA/facades" 960 540
) >"$QA_MEDIA/logs/landscape" 2>&1 & a=$!
(
 QA_POSE=ride gfx docs/qa/hero 1920 1080 @hero 25 790 1194.5 1222 2142 1585 344
 QA_POSE=ride QA_CLIP_START=1185 QA_FRAMES=88 QA_FPS=24 gfx "$QA_MEDIA/lane" 960 540
) >"$QA_MEDIA/logs/hero" 2>&1 & b=$!
(
 QA_POSE=ride gfx docs/qa/portrait 430 860 25 122 431 790 1194.5 1222 1912 2191
 QA_MATCH_POSES=../docs/v2-qa/v1-matched/egl-stats.json gfx docs/v2-qa/v2-matched 960 540 25 33 110 433 438 977 1194.5 1222
 QA_POSE=ride QA_CLIP_START=1057 QA_FRAMES=88 QA_FPS=24 gfx "$QA_MEDIA/fast" 960 540
) >"$QA_MEDIA/logs/portrait" 2>&1 & c=$!
(
 QA_POSE=ride QA_CLIP_START=416 QA_FRAMES=112 QA_FPS=24 gfx "$QA_MEDIA/bank" 960 540
) >"$QA_MEDIA/logs/bank" 2>&1 & d=$!
ret=0;for job in $a $b $c $d;do wait "$job"||ret=1;done;exit "$ret"
