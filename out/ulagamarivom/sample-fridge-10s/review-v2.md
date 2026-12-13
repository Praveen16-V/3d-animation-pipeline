# Director review: fridge sample v2 (11 Dec 2026)

*Stage B of the proposed director stage, done after animation and before any render. Checked on 15 to 23 frames across the whole 10 s.*

## Fixed since v1 (owner's 8 points)

1. **Mascot removed.** The story is now told by the objects: ice drops onto the curd, the doors slam, and the fridge opens up.
2. **Render locked.** `render.mjs` refuses to run without `--approved`. Review happens in the browser preview player.
3. **No see-through x-ray.** The fridge side and top panels lift off and fly away. Everything inside stays opaque at full colour, and the cut edges show yellow PU foam.
4. **Realistic objects.** Modelled from real proportions with PBR materials and small parts (see the look cards). A floral single-door fridge, a welded compressor with copper stubs, a wire-and-tube condenser, a Godrej-style almirah.
5. **Handles.** YouTube icon + @UlagamArivom3D, Instagram icon + @ulagamarivom, top-left.
6. **Other v1 problems:**
   - Smoke and stink waves drew as dark boxes. The ambient-occlusion pass was shading the sprite quads. Effects are now hidden from that pass.
   - The x-ray turned the compressor cyan and washed out the inner colours. The x-ray is gone.
   - Camera framing was too tight on the mascot. The fridge shot is now framed as a 3/4 view.
   - The ice rendered as a solid white box and the puddle as a white plate. Both have new materials, plus droplets and a last sliver.
   - Film grain removed (the reference channels have none). Depth of field added.
   - The push to the compressor now pans first and then moves in, so it no longer smears through the fridge.
7. **Speed.** Static parts are merged (1,306 → 658 draw calls per frame). The NVIDIA GPU is forced and checked. Parallel workers pipe frames straight to NVENC, with shader and segment caches. Measured: 150 frames in 21.7 s on 1 worker versus 11.4 s on 3 workers (about 2× faster).

## Still open (my notes for the next pass)

- The fridge interior still reads a bit pale and white. More colourful food or a cooler interior light would help.
- In the hook, the falling ice has no visible cause (no hand). A hand-only shot or a steel tumbler tipping the ice in would fix it.
- The arrow overlaps the copper pipes for about 0.3 s in the compressor close-up.
- Shapes are still built in code. A GLB model library (Blender / Poly Haven, CC0) would push realism further. Downloads need your OK.
- The frame rate is held back by Chrome's screenshot step (about 100 ms per frame), not by the GPU. Drawing the captions into the WebGL canvas would remove that step later.

## v2.1 look pass (Segment Zero study, research/08)

- Matte paint everywhere (roughness ≥ 0.5, almost no clear-coat). A shader adds soft colour mottling, lighter top faces and a dirt band near the floor.
- Golden-hour light: a low warm sun from the window side, a blue sky fill, a cool rim light, and a warmer fog.
- Grade: +14% saturation, cool shadows, warm highlights, more contrast. A deeper almirah green and a brighter maroon fridge.
