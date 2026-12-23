# Native rendering test

This is an optional **offline test of the production WebGL renderer**. It does not open a browser, use browser automation, relax a browser policy, replace the game's shading, or ship to players. `render.mjs` instantiates the actual `WorldRenderer`, generates its normal course chunks/cockpit, waits for its art, and calls its ordinary render method. Node supplies a local image/canvas decoder; a small synchronous adapter forwards the WebGL calls used by this game to an isolated Python process running native EGL/OpenGL ES. GLSL compilation, program links, uniform/attribute reflection, shadow passes, index-buffer draws, texture sampling, and readback are real native driver operations. The default capture is the stationary, HUD-free photo view; `QA_POSE=ride` instead runs the real fixed-step simulation with the regression-test pilot and captures its state at the named metre marks.

**Needs:** Linux with EGL 1.5, GLES3, a surfaceless implementation (tested with Mesa llvmpipe), Python with Pillow, Node 24 and `@napi-rs/canvas@0.1.100`. This is test tooling only, not a dependency for the served game.

From the checkout, install any missing development dependencies separately and provide the public Khronos type/constant registry, then run e.g.:

```sh
npm install --prefix /tmp/caruggi-qa-deps @napi-rs/canvas@0.1.100
curl -fLsS https://raw.githubusercontent.com/KhronosGroup/OpenGL-Registry/main/xml/gl.xml -o /tmp/caruggi-gl-registry.xml
mkdir -p docs/qa
QA_CANVAS_MODULE=/tmp/caruggi-qa-deps/node_modules/@napi-rs/canvas \
  node tools/native-qa/render.mjs 28 122 431 986 1840 1912 2191
```

Khronos XML SHA-256 used for these frames: `b9ca2cfa5c676e901c20d34af3407f1687cde0f1336a5ff7a8974d04c7494ad3` (Apache-2.0). `QA_GL_REGISTRY` can point to a stored copy. `QA_OUTPUT` must be an existing output directory. `QA_WIDTH` and `QA_HEIGHT` default to 1200 and 675; 430×860 is useful for portrait. Full-HD hero captures use `QA_WIDTH=1920 QA_HEIGHT=1080 QA_POSE=ride`. Make a separate output directory for different runs; the JSON report and matching frame names are overwritten there. The JSON includes runtime-bound map paths and file fingerprints, production-source hashes, per-station and cumulative draws, driver identity, compilation results and native errors. Instead of listing metre marks, pass `@proof`, `@portrait`, `@hero` or `@survey`. The 69 locations in `@survey` sample all 14 sectors; use `QA_POSE=ride` to capture actual moving physics states there.

**Limits:** Single-sample, sRGB native test frames. Landscape uses the high tier; by default a tall viewport uses the coarse-pointer adaptive tier at its initial undropped resolution. Override these with `QA_POINTER=fine|coarse` or `QA_QUALITY=auto|high|light`. Not an Android/WebGL-driver, touch, audio, timing, browser performance, hardware antialiasing or FPS certification. This game-specific adapter implements only the needed WebGL surface. It verifies the native shader/output path and can reveal visual issues; it does not prove the CPU fallback renders identically or that the course is an exact survey. The runtime CSS/HUD and browser chrome are deliberately absent. Reusing an image does not replace device testing.

See [visual QA](../../docs/qa/README.md) and [art credits](../../dist/assets/materials/CREDITS.txt).

### V2 release suite

Set QA_REFERENCE_COURSE to an absolute path to the licensed V1.1 dist/course.mjs, set QA_CANVAS_MODULE, then run *bash tools/native-qa/release-captures.sh*. The V1.1 image-fingerprint record supplies matched poses. A **course-local** camera from the reference road is reconstructed on the current road, never transplanted at absolute XYZ. QA_MEDIA chooses the video work directory. For continuous clips, QA_CLIP_START=416, QA_FRAMES=112 and QA_FPS=24 capture the fixed-step rider after that station. Production hashes are checked at both start and finish.

Supply AUDIO_QA_MODULE pointing to an installation of node-web-audio-api 2.3.0 and run *python3 tools/native-qa/assemble-preview.py /tmp/caruggi-v2-media /tmp/Caruggi-Downhill-V2.mp4*. Requires ffmpeg and ffprobe. This checks frame/timestamp continuity, consistent source hashes, native shader success, unclipped non-silent stereo audio and a full decode. Optional telemetry labels use the simulated bike’s actual speed.

*QA_OUTPUT=/existing/path node tools/native-qa/fallback.mjs 25 433 790 1194.5* exercises the separate Canvas2D renderer on an explicitly denied WebGL2 context. The expected Three.js lack-of-WebGL diagnostic is not a fallback failure. It is not a phone benchmark.
