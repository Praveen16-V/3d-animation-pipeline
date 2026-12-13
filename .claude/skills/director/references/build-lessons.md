# Build lessons (how we fixed things, fridge full episode, 11 Dec 2026)

Practical fixes from building `samples/fridge-full`. Read this before building a new scene; the Gate B
checklist (`review-checklist.md`) says *what* must be true, this file says *how* we got there.
Shared engine & starter code: `engine/` (`materials.js`, `look.js`, `hud.css`, `preview.js`, `server.mjs`, `stills.mjs`, `contact-sheet.mjs`, `render.mjs`), `assets/` (`catalog.json`, `procedural/`), and `episodes/_template/`. Reference full episode: `samples/fridge-full/scene.js`.

## Preview and voice
- Scrub bar: set its max from the frame count (`$('scrub').max = N - 1`), or the preview stops at 10 s (already handled by `engine/preview.js`).
- Preview audio: `<audio id="voice" src="/voice.mp3" preload="none">`, played and seeked with Play. `engine/server.mjs` falls back to `out/<channel>/<episode>/audio-v2/voice.mp3` automatically. A big WAV with preload makes the director checker time out.
- Build the voice first (`python .claude/skills/director/scripts/build_voice.py <project> <narration.json>`), then time
  every shot, caption and label to the line times in `voice-check.json`.
- Use the shared renderer after owner approval (`node engine/render.mjs <project> --approved`), which automatically muxes `audio-v2/mix.wav` into the final MP4.

## Camera
- Shot table: `KEYS = [[start, shot, ease-in s], …]`. One entry per subject in the voice. Inside a subject use
  `M(shotA, shotB, orbit)`, a slow eased glide from A to B over the whole subject; no extra cuts (owner rule).
- A still shot (no glide) gets a slow push-in (≤ 12 %) and a small orbit so it never freezes.
- Whips (ease 0.12–0.6 s) go around the object, never through it. Check frames either side of every whip;
  a solid single-colour frame means the camera passed through a wall or panel. Move the shot, not the object.
- Open doors swing on a real hinge (`doorPivot` at the hinge edge), and the camera sits on the open side.
- Keep the camera out of the path of moving parts (lifting panels hit the lens at 43.4 s until moved).

## Light and colour (Segment Zero targets, research/09)
- Starting values that measured inside the Segment Zero range: exposure 0.72; hemisphere `#a9c6ff`/`#8a7c6c`
  0.95; low warm sun `#ffbf80` 3.4; warm rim; cool back fill `#c9d8ff`; fog for depth.
  Grade: saturation `mix(vec3(l), c, 1.55)`, cool shadows/warm highlights
  `c *= mix(vec3(.86,.97,1.18), vec3(1.04,1.0,.95), smoothstep(.1,.55,l))`, lift `c*0.95+0.03`, contrast 1.06.
- Matte paint everywhere (roughness ≥ 0.55, no clear-coat). Put a light painted-steel panel behind dark parts
  (grey back panel behind the black condenser).
- Per-shot exposure: bright white interiors (fridge liner + lamp + coloured light + mist) blow out. Set
  `renderer.toneMappingExposure` per time range (0.47 for the cold-inside hook) and keep coloured lights low.
- Measure, don't guess: dump frames (`STILLS_DIR=dir node stills.mjs …`), run `scripts/analyze.py --frames dir 3`
  and `scripts/seconds-changing.py dir`.

## Showing the parts
- Labels: `pointAt()` with the SVG `#pointer` (line + ring + dot on the part), "இது <part>", up for several
  seconds while the part is framed.
- Edge line: three.js `OutlinePass` (edgeStrength 3.2, glow 0.2, thickness 1.2, `#ffd23f`), selection switched
  by time to the part being explained. Exclude instanced meshes, or the whole coil turns gold.
- Problems are a red pulse on the part, not a text tag.
- Flow dots: 170 small spheres (radius 0.0062) on the loop at `FLOW_SPEED = 0.03` loops per second. 0.08 looked
  like racing; viewers must be able to follow one dot. Colour by position: hot orange → warm → cold blue.
- Big turns: white flash overlay (`#white`, 0.85 → 0 over 0.25 s) at panels-off and the surprise.
- Cold: blue point light + 16 drifting mist sprites at the open door. Heat: orange wavy sprites off the coil.

## Literal visuals for each phrase (owner, 11 Dec 2026)
- Phrase times: the voice has no word timings, so find the pauses: `ffmpeg -i narration.wav -af silencedetect=noise=-35dB:d=0.12 -f null -`
  and match them to the commas and full stops of each line.
- `updateLiteral(t)` in `samples/fridge-full/scene.js` holds the examples: an open box with the fan inside (air
  sprites orbit inside it, orange heat sprites bounce in it, an orange point light, a 30°C chip); a wall panel
  that slides to the back coil and glows red (emissive) while heat waves squash and redden, then slides back
  as the waves rise; a hair (thin tube) beside the capillary, slanted so it does not hide among the wires;
  bubbles on the evaporator tubes on the side facing the camera; heat wisps that turn orange → blue as they
  rise into the evaporator; liquid drops (bigger flow dots) after the condenser.
- Additive glows vanish on light backgrounds (cream wall): use normal blending or an emissive tint instead.
- Put effects on the camera side of a part; bubbles inside a plate the camera sees from outside are hidden.
- Each literal visual that changes the subject gets its own camera shot (it is a new subject), and the
  wall shot is front-right and high so the fridge, the wall and the gap all show.

## Ending
- `#sub` HTML card: red SUBSCRIBE pill + white bell, pops in 2 s before the end, presses to "SUBSCRIBED" and the
  bell rings (`sin((t-t0)*30)*22*exp(-(t-t0)*2.2)` degrees). Place it clear of the handles (top 470 px).

## Traps we hit
- A rotated mesh with uneven scale shears into a stray diagonal stick (the door gasket torus). Find strays with
  a ray-pick (`window.debugPick(x, y, t)` in the scene, called from puppeteer) and remove or rebuild them.
- Background glows draw through solid objects unless hidden by time (`visible` only while needed).
- Files with Windows line endings break scripted replacements: convert to LF first (`sed -i 's/\r$//'`).
- `contact-sheet.mjs` needs bare file names, run from inside the previews folder.
- Copy `scene.js`/`assets.js` to a `*.vN-before-*.js` backup before every big edit.
- Two materials with the same variable name in one function (capMat) silently break the module: rename.

## EP29 railway points (13 Dec 2026): mistakes and the fixes that worked

**X-ray look (owner: "x ray is like a fog")**
- Wrong: cyan glass as a semi-transparent emissive `MeshStandardMaterial`, `FogExp2` navy fog, a full lens blur, and a shiny navy floor (low sun put a pale lavender band across it).
- Right: EP28's Fresnel rim shader (`ghostShell` in `episodes/ulagamarivom/ep28-sewing-machine/mechanism.js`, reusable copy in `episodes/ulagamarivom/ep29-railway-points/xray.js` as `rimGlass()` and `navyBackdrop()`). No fog over the subject (at most a faint `.011` far fog), matte `MeshLambertMaterial` navy floor and blocks, lens blur at half strength.
- Grammar: fixed parts as rim glass, moving parts as solid brass, background world hidden, clutter (clips, pads, plates) dropped out. Swap materials with one `setXray(on)` that stores the originals.

**Readability on mute**
- The hook must show the outcome. One high wide camera, reused in the replay, makes the branch and the straight look different (EP29: camera at the mid-point between the routes, 10 m up, looking back at the split).
- The contact part and the guiding part must differ in colour. A gold flange ring on a gold or brass blade merges: use red, like EP28's thread, plus a small white glint at the contact.
- Show gaps from 35–40° above, not at rail level.
- Make highlight rings and edges 9–11 mm thick at real scale, never 4 mm hairlines.

**Daylight objects that looked like toys**
- A vehicle from stacked boxes reads as a toy. Extrude one side profile (rounded nose, raked windscreen, arch cut-outs via `absarc`) with a bevel, then add dark open-ended half cylinders as wheel wells.
- Bevelled bodies grow outward by the bevel size, so put windscreen, lamps and grille on the bevelled surface (front x + bevel), or they vanish inside it.
- Trees: smooth noisy lumps (`mergeVertices` before `computeVertexNormals`, or they stay faceted) plus instanced alpha leaf cards (canvas texture, `alphaTest`) to break up the silhouette.
- Anything that hangs (route indicator) needs a visible arm or bracket.

**Dark shots**
- A camera under a coach looks into a black underframe. Put it outside, low beside the lit wheel, looking along the rails into the sun, and add a spotlight fill from the camera (`fill` on the shot).

**Engineering checks the reviewer caught**
- Nothing may move the points while a train is over them: hide or clear the train before the motor shot.
- Time each mechanical throw to its spoken verb (word starts from `timing.json`), not to the line start.

**Process**
- Get word-level timing (`episodes/ulagamarivom/ep29-railway-points/word-timing.py`) before cutting shots, so every cut, label and throw lands on its word.
- Pull frames from the bible episode's finished MP4 (`ffmpeg -ss t -frames:v 1`), lay them beside our frames on one contact sheet, and compare before showing the owner.
