#!/bin/bash
# All visuals come from simulation or from controlled comparisons at identical on-road camera poses.
set -euo pipefail
: "${QA_CANVAS_MODULE:?provide @napi-rs/canvas}" "${QA_V2_ROOT:?provide approved V2 project checkout}"
ROOT=$(cd "$(dirname "$0")/../.." && pwd);cd "$ROOT"
export QA_MEDIA=${QA_MEDIA:-/tmp/caruggi-v3-media} LP_NUM_THREADS=${LP_NUM_THREADS:-2} QA_POSE=ride
M="$ROOT/docs/v3-qa";mkdir -p "$M"/{before,after,portrait,hero,fallback} "$QA_MEDIA"/{logs,lane,fast,bank,facades}
gfx(){ local dest=$1 w=$2 h=$3;shift 3;QA_OUTPUT="$dest" QA_WIDTH="$w" QA_HEIGHT="$h" node tools/native-qa/render.mjs "$@"; }
poses=(25 122 431 435 735 790 1057 1194.5 1222 1318 1585 1710 2142)
if [[ ${1:-all} == before ]];then QA_GAME_ROOT="$QA_V2_ROOT" gfx "$M/before" 1200 675 "${poses[@]}";exit;fi
(
 gfx "$M/after" 1200 675 "${poses[@]}"
 QA_CLIP_START=774 QA_FRAMES=72 QA_FPS=24 gfx "$QA_MEDIA/facades" 960 540
) >"$QA_MEDIA/logs/full" 2>&1 & a=$!
(
 gfx "$M/hero" 1920 1080 431 435 735 790 1194.5 1318 1585 1710 2142
 QA_CLIP_START=1185 QA_FRAMES=88 QA_FPS=24 gfx "$QA_MEDIA/lane" 960 540
) >"$QA_MEDIA/logs/hero" 2>&1 & b=$!
(
 gfx "$M/portrait" 430 860 122 431 435 790 1194.5 1318 1585 1710 2142
 QA_CLIP_START=1057 QA_FRAMES=88 QA_FPS=24 gfx "$QA_MEDIA/fast" 960 540
) >"$QA_MEDIA/logs/portrait" 2>&1 & c=$!
(
 QA_CLIP_START=416 QA_FRAMES=112 QA_FPS=24 gfx "$QA_MEDIA/bank" 960 540
 QA_OUTPUT="$M/fallback" node tools/native-qa/fallback.mjs 25 435 790 1194.5 >"$M/fallback/report.json"
) >"$QA_MEDIA/logs/bank" 2>&1 & d=$!
ret=0;for job in $a $b $c $d;do wait "$job"||ret=1;done;exit "$ret"
