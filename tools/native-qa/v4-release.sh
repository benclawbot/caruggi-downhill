#!/bin/bash
# V4 native evidence. Source geometry/physics is fingerprinted per capture.
# The separately muxed audio graph/files are fingerprinted when mixed.
set -euo pipefail
: "${QA_CANVAS_MODULE:?set to a local installation of @napi-rs/canvas}" "${QA_V3_ROOT:?set to the approved V3 root}"
P=$(cd "$(dirname "$0")/../.." && pwd);cd "$P";M="$P/docs/v4-qa";MEDIA="${QA_MEDIA:-/tmp/caruggi-v4-media}"
mkdir -p "$M"/{riding,hand-landscape,hand-portrait,hero,inspection-v3,inspection-v4} "$MEDIA"/{sequence,logs}
export QA_VISUAL_HASHES=1 LP_NUM_THREADS=${LP_NUM_THREADS:-2}
gfx(){ local dir=$1 w=$2 h=$3;shift 3;QA_WIDTH=$w QA_HEIGHT=$h QA_OUTPUT=$dir node tools/native-qa/render.mjs "$@"; }
if [[ ${1:-} == before ]];then QA_INSPECT=1 QA_MODEL_STUDY=1 QA_GAME_ROOT="$QA_V3_ROOT" gfx "$M/inspection-v3" 1100 660 872.7 884.8 1198.1 1198.2 2199 2200;exit;fi
(
 QA_BRAKE_STUDY=1 QA_POSE=ride gfx "$M/hand-landscape" 1600 900 790
 QA_POSE=ride gfx "$M/riding" 1200 675 25 435 738 873 1194.5 1222 1585 1711.5 1912 2142
 QA_POSE=ride gfx "$M/hero" 1920 1080 735 1585 1710 1711.5
) >"$MEDIA/logs/landscape" 2>&1 & a=$!
(
 QA_BRAKE_STUDY=1 QA_POSE=ride gfx "$M/hand-portrait" 520 960 790
 QA_INSPECT=1 QA_MODEL_STUDY=1 gfx "$M/inspection-v4" 1100 660 872.7 884.8 1198.1 1198.2 2199 2200
) >"$MEDIA/logs/portrait" 2>&1 & b=$!
(
 QA_BRAKE_TRACE=1 QA_POSE=ride QA_CLIP_START=780 QA_FRAMES=144 QA_FPS=24 gfx "$MEDIA/sequence" 1024 576
) >"$MEDIA/logs/sequence" 2>&1 & c=$!
ret=0;for j in $a $b $c;do wait $j||ret=1;done;exit "$ret"
