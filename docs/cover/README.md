# Release artwork

**The wide repository cover** is 1920 × 640, with the game title and an elevation profile sampled from the playable course. Its right panel is an actual native frame from the game. The cover is an editorial composition, not an untouched screenshot.

**The Project House Games cover** is an unlettered 16:9 real-time-engine capture in the same landscape format as its neighboring FPV and Rift Rush artwork. The gallery JPEG is the native capture, byte for byte; the WebP is its optimized derivative. No source-video frames or other games’ artwork are used.

See [artwork.json](artwork.json) for the source frame(s), route station, scene, dimensions and SHA-256 values. For unembellished play views, see [the screenshot gallery](../v4-qa/README.md).

The harbor background, when visible, incorporates **Porto di Genova dal Righi**, photographed by Al*from*Lig ([original](https://commons.wikimedia.org/wiki/File:Porto_di_Genova_dal_Righi.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)); in-game texture adapted by cropping, scaling and color matching as [specified](../../dist/assets/materials/HARBOR-LICENSE.txt). The cover image files may also be reused under CC BY-SA 4.0. Other material, spectator and font credits remain in the game distribution.

To regenerate from an approved native capture:

    python tools/build_cover.py docs/v4-qa/hero/egl-0735.jpg --station 735 --gallery-frame docs/v4-qa/hero/egl-1710.jpg --loading-frame docs/v4-qa/hero/egl-1585.jpg

No screenshot retouching or third-party video footage.

V4: the Games gallery uses the **1,710 m street, crowd and timber ramp**. The repository panel shows the **735 m board launch into a painted lane**. The loading cover is the **1,585 m residential street**. All three are genuine V4 frames with the closed building geometry and updated brake-hand rig.
