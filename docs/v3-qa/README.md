# V3: see what changed

[**Same rider, same pose: V2 and V3 side by side**](side-by-side.jpg) · [**Unretouched road and ramp crops**](surface-crops.jpg) · [**Full comparison data**](comparison-metrics.json)

The 13 paired views use the same fixed-step rider inputs, distance, 1200 × 675 viewport, camera position/orientation and field of view. The road, handling and helmet model are unchanged. These are original frames from the playable renderer, not images from the reference video. The V2 images under [before](before/) are a historical control; [after](after/) is V3.

| Feature | V2 | V3 |
| --- | --- | --- |
| Weathered bank: grain, plank edges and hardware | [435 m](before/egl-0435.jpg) | [435 m](after/egl-0435.jpg) |
| Timber launch into the colored lane | [735 m](before/egl-0735.jpg) | [735 m](after/egl-0735.jpg) |
| Green, ochre and warm red residential frontages | [790 m](before/egl-0790.jpg) | [790 m](after/egl-0790.jpg) |
| Rose entrance on the old creuza | [1,194.5 m](before/egl-1194p5.jpg) | [1,194.5 m](after/egl-1194p5.jpg) |
| Repaired urban asphalt | [1,318 m](before/egl-1318.jpg) | [1,318 m](after/egl-1318.jpg) |
| Crowds, timber and the descent | [1,710 m](before/egl-1710.jpg) | [1,710 m](after/egl-1710.jpg) |

**Rendering checks.** The [full](after/egl-stats.json), [compact portrait](portrait/egl-stats.json) and [1080p](hero/egl-stats.json) suites total 31 native views. Each loaded 76 maps, linked 21 programs / 42 shader stages, with no GL, shader or material-load errors. In the specified 790 m facade crop, mean CIELAB chroma rose from 8.42 to 15.83; in the rose arch crop, from 17.20 to 30.28. No tested region clipped white. These measurements describe the images, not a real-world color calibration.

**Motion.** The [preview verification manifest](preview.json) records 360 fixed-step game frames and original game audio, with four cuts, 15.0 seconds in total. In the fast segment the bike reaches 79.0 km/h; on the dark Pratone bank 24 of 112 captured frames are airborne. The full-size preview is delivered separately to avoid bloating source history. [Route / architecture checks](architecture-audit.json) and [road / ramp audit](surface-audit.json).

**Limits.** Native EGL/Mesa software-driver rendering exercises the actual WebGL shaders, but does not establish performance, color accuracy or sensor behavior on a particular phone. The [Canvas 2D fallback](fallback/report.json) is tested independently and intentionally has less detail. [Release artwork provenance](../cover/README.md).

### Reproduce

Follow the [offline capture harness setup](../../tools/native-qa/README.md). Set `QA_V2_ROOT` to the V2 release checkout and `QA_CANVAS_MODULE` to the local canvas decoder. Run `bash tools/native-qa/v3-release.sh before`, then `bash tools/native-qa/v3-release.sh`, then `python3 tools/native-qa/v3-evidence.py`. The media tool `tools/native-qa/assemble-preview.py` accepts the frame-work directory and an output MP4; `AUDIO_QA_MODULE` should resolve to the specified native audio test dependency. `npm test` runs the gameplay and control regressions.
