# Build lessons: Nali Animations

Nali's copy of the shared build lessons (from the fridge episode, 11 Dec 2026), keeping the technical fixes and dropping Ulagam-only choices. The checklist says *what* must be true; this file says *how* it was fixed before. Shared engine and starter code: `engine/` (`materials.js`, `look.js`, `preview.js`, `server.mjs`, `stills.mjs`, `contact-sheet.mjs`, `render.mjs`), `assets/`. This channel's starter: `../../episode-template/`. Reference scene for code patterns: `samples/fridge-full/scene.js`.

## Preview and voice
- Scrub bar: set its max from the frame count (`engine/preview.js` already does).
- Preview audio: `<audio id="voice" src="/voice.mp3" preload="none">`, played and seeked with Play. `engine/server.mjs` falls back to `out/nali-animations/<episode>/audio-v2/voice.mp3`. A big WAV with preload makes the checker time out.
- Build the voice first, then time every shot, caption and chip to the line times in `voice-check.json`.
- After owner approval, `node engine/render.mjs <project> --approved` muxes `audio-v2/mix.wav` into the MP4.

## Camera (Segment Zero editing)
- Shot table: `KEYS = [[start, shot, ease-in s], …]`, one entry per framing, a new one every 1.5–3 s. Between entries glide with `M(shotA, shotB, orbit)`; a held shot gets a slow push of about 5% per second.
- Transitions from `research/05a` and `05b`: fly-to (about 18 frames), blur whip (8–14 frames), 6-frame dissolve, white flash. Land every move still drifting.
- Whips go around the object, never through it. Check frames either side of every whip; a solid single-colour frame means the camera passed through a wall or panel. Move the shot, not the object.
- Open doors swing on a real hinge (`doorPivot` at the hinge edge) and the camera sits on the open side.
- Keep the camera out of the path of moving parts.

## Light and colour (research/09)
- Starting values that measured inside the Segment Zero range: exposure 0.72; hemisphere `#a9c6ff`/`#8a7c6c` 0.95; low warm sun `#ffbf80` 3.4; warm rim; cool back fill `#c9d8ff`; fog for depth.
  Grade: saturation `mix(vec3(l), c, 1.55)`, cool shadows and warm highlights `c *= mix(vec3(.86,.97,1.18), vec3(1.04,1.0,.95), smoothstep(.1,.55,l))`, lift `c*0.95+0.03`, contrast 1.06.
- Matte paint everywhere (roughness 0.55 or more, no clear-coat). Put a light panel behind dark parts so they stand out.
- Bright white interiors blow out. Set `renderer.toneMappingExposure` per time range and keep coloured lights low.
- Measure, don't guess: dump frames and run `analyze.py` and `seconds-changing.py`.

## Explaining
- Hologram or x-ray: the arrow pops first, then the object fades to translucent cyan (`#4FD0FF`, about 40%) over 6–8 frames, bottom to top, and the key part glows yellow. Characters stay opaque. Cutaways stay opaque panels that lift or slide off.
- Problems and key parts: a red or yellow pulse on the part, plus a HUD chip, not a long text tag.
- Labels live in the 3D world (signs, boards, floor labels). Chips pop in 6 frames and share the camera shake.
- Flow dots: small spheres on the loop, slow enough to follow one dot (fridge loop: 0.03 loops per second; 0.08 looked like racing). Colour by position, hot orange → warm → cold blue.
- Big turns: a short white flash overlay (`#white`, 0.85 → 0 over 0.25 s), or the 15-frame cream white-out wipe.
- Additive glows vanish on light backgrounds; use normal blending or an emissive tint there.
- Put effects on the camera side of a part; bubbles inside a plate the camera sees from outside are hidden.

## Literal visuals for each phrase
- The voice has no word timings, so find the pauses: `ffmpeg -i narration.wav -af silencedetect=noise=-35dB:d=0.12 -f null -` and match them to the commas and full stops of each line.
- `updateLiteral(t)` in `samples/fridge-full/scene.js` holds working examples (open box with a fan, a wall sliding up, a hair beside a tube, bubbles on tubes).
- Each literal visual that changes the subject gets its own camera shot.

## Ending
- Small red SUBSCRIBE pill for the last 1–1.5 s while the shot keeps moving (`#sub` in the episode starter), clear of the handles. Pop it in and press it; keep it small.

## Traps we hit
- A rotated mesh with uneven scale shears into a stray diagonal stick. Find strays with a ray-pick (`window.debugPick(x, y, t)`) and remove or rebuild them.
- Background glows draw through solid objects unless hidden by time.
- Windows line endings break scripted replacements: convert to LF first (`sed -i 's/\r$//'`).
- `contact-sheet.mjs` needs bare file names, run from inside the previews folder.
- Copy `scene.js` to a `*.vN-before-*.js` backup before every big edit.
- Two materials with the same variable name in one function silently break the module: rename.
