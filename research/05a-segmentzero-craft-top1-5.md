# 05a — Segment Zero: Animation Craft, Frame by Frame (Top 5 Shorts by Views)

Researched 11 December 2026. This pass is about **animation craft** (motion, timing, easing, acting, effects), not pacing or palette. Read [04-reference-videos.md](04-reference-videos.md) first: cut counts, caption style, colour and the hook formula are already there and are not repeated here. Ranks 6–10 are covered in a separate file (05b).

## Method

- **Videos.** All 44 Shorts on `@segmentzero/shorts` were listed and their view counts read one by one (no login, no cookies). The top 5 are below.
- **Download.** Each video was 608×1080 AV1 at 30 fps (1080p is not offered). They were decoded on the GPU with `ffmpeg -hwaccel cuda` to every frame (1,599–1,922 frames per video), then deleted after analysis. Word timings come from YouTube auto-captions (`en-orig`). Those timings come in 0.1 s steps (3 frames), so any sync number finer than ±2 frames is noise.
- **Measured with OpenCV:**
  - **Motion:** Farneback optical flow per frame, with the caption band masked out.
  - **Camera move per frame:** a global similarity transform (scale, x/y shift, roll) from LK feature tracking + RANSAC.
  - **Blur and sharpness:** motion-blur length (autocorrelation of the image derivative), and Laplacian-variance sharpness in a 3×3 grid.
  - **Captions:** caption-mask swaps.
  - **Sizes over time:** chip and caption bounding boxes, and the area of the cyan hologram tint, frame by frame.
  - I looked at every number against frame strips by eye.
- **Units.** All pixel numbers are converted to a **1080-wide frame** unless marked "(608)". 1 frame = 33 ms.
- **Limits.**
  - Optical flow can't measure motion inside heavily blurred frames. There, the curve comes from blur length and the drop in sharpness.
  - The camera-speed table mixes in character motion on busy shots. Treat single values as ±30 %.
  - I could not separate sound effects from narration reliably, so the audio notes are hints only.

| Rank | ID | Title | Views | Length |
|---|---|---|---|---|
| 1 | pesHEx2iVts | The Jar That Hid Two Nobel Prizes | 6.43 M | 60.1 s |
| 2 | t62JpTmUGNs | Why Every Train Carries Sand | 4.81 M | 61.7 s |
| 3 | v6CeIQoC_Po | Why Can't a Tank Crush This Czech Trap? | 4.54 M | 64.1 s |
| 4 | at0Zr2AVcMA | The Gym Class That Hid an Escape Tunnel | 4.09 M | 53.3 s |
| 5 | NZNwLGbbQi8 | Why Do Trains Climb a Hill Just to Stop? | 4.01 M | 59.2 s |

**Saved sheets** (in `ref-frames/`):
- [First 3 s, every frame, with flow graph — Nobel jar](ref-frames/sz-deep-a-first3s-pesHEx2iVts.jpg)
- [Blur-cut whip-pan, with flow and blur graph — Nobel jar](ref-frames/sz-deep-a-whip-blurcut-pesHEx2iVts.jpg)
- [Fly-to whip, with flow graph — Tank trap](ref-frames/sz-deep-a-whip-flyto-v6CeIQoC_Po.jpg)
- [Anger reaction, every frame — Tank trap](ref-frames/sz-deep-a-reaction-anger-v6CeIQoC_Po.jpg)
- [HUD chip pop-in, every frame — Train sand](ref-frames/sz-deep-a-chip-pop-t62JpTmUGNs.jpg)
- [Glint → white-flash match cut, and cyan hologram fade-in — Tank trap](ref-frames/sz-deep-a-glint-flash-hologram-v6CeIQoC_Po.jpg)

---

## Per-video notes

### 1. The Jar That Hid Two Nobel Prizes (pesHEx2iVts, 6.43 M)

**First 3 s (every frame):**

| Frames | What happens |
|---|---|
| f0–45 | Wide street shot. Soldiers march toward the lens, with a lamp post in the left foreground. The camera barely moves (a slow drift back, about 1 %/s). **Motion from frame 0 is the soldiers' march cycle (about 12 frames per cycle), not the camera.** The caption "When" is up at f0. |
| f46 | One frame of acceleration: sharpness drops to 28 %. |
| f47–49 | **Vertical whip.** Streak blur 90–160 px (608 scale), about 15–25 % of frame width. The image is unreadable. |
| f49→50 | Hard cut, hidden inside the blur. |
| f50–53 | The new shot (a building facade) arrives blurred and still moving. |
| f54–55 | Sharp. |
| f55–86 | **Punch-in to the chemist in a window.** The scale speed follows a clean bell curve: 0.5 → 12 %/frame (peak at f68–71) → 0. Total ×4.4 in 31 frames, then a dead stop. A sweat drop is already on his face. |
| f87–89 | A red x-ray overlay cross-fades in over 3 frames, revealing the gold medals inside his coat. It lands 3 frames before the word "Nobel" (f90). |

So the hook stages **threat (0–1.5 s) → whip → punch-in to the hero → x-ray reveal**, all within 3 s.

**Transitions.**
- About 12 whip-cuts.
- **8 cross-dissolves of 5–8 frames** (typically 6): f169–175, f297–303, f1010–1015, f1493–1498, and others. They are plain linear dissolves, used when the time or place changes (jar label → Nobel ceremony; 1943 → 1944 → 1945 calendar).
- One sideways fly into the particle world (f1146–1158): 7 frames of acceleration, a 6-frame blurred dissolve at peak speed, and a static landing.

**Camera.**
- Held shots get a slow eased push of 6–8 %/s.
- The particle-world hold (f1162–1241) is a bell-shaped push: 0 → 0.4 %/frame → 0 over 80 frames (×1.16).
- The only truly locked shot is in the particle world (f1112–1144; jitter 0.0 px).

**Acting.** Nervous chemist, f353–397:
- **zig-zag mouth that "boils"** (the shape is redrawn every 2–3 frames) while the narrator speaks;
- pupils dart sideways;
- **no blink** in 45 frames;
- the sweat drop hangs at the temple and slides about 20 px over 1.5 s.

Behind the frosted door, **soldier silhouettes** appear (f370+). This is staging by shadow, not by cutting away.

**Particles.**
- Gold atoms are glossy orange spheres with closed sleepy eyes and floating "Z" letters.
- HNO₃ is a red angry ball and HCl a green one. Each has its formula printed on the body and tiny stick legs.
- The acid balls hop into frame along an arc (f1198–1210). A pull-back from a close-up to a wide shot (f1394–1427) shows one acid ball alone in a sea of gold.

**Render.** The most "flat toon" of the five:
- the environment props (filing cabinets, door) also have dark outlines and flat cel colour;
- pastel warm palette, a peach sky with low-sun haze in the street;
- a blue moonlit night segment with a blurred bright foreground lamp (bokeh) at f975+.

### 2. Why Every Train Carries Sand (t62JpTmUGNs, 4.81 M)

**First 3 s.**
- No cut for 4.4 s. One continuous **orbit/arc** around the engineer, who pours sand from a sack into the sand dome on the engine.
- The camera is already moving at f0 (flow 4–7 px/frame). Its speed pulses with the pouring loop, about once every 33 frames.
- **Star glints** sparkle on the gold sand dome at f48–56 (each glint lives 6–9 frames).
- First transition at 4.6 s: a vertical whip down to the wheels.

**Transitions.**
- **5 steam "white-outs"** (f470, f603, f728, f850, f1056). Each one:
  - **ramps up in 2–3 frames** to a cream white (V 236–244, not pure white);
  - **holds for 8–9 frames**, with the next shot faintly ghosted through;
  - **reveals over 4–5 frames**;
  - lasts about **15 frames** in total.
- **18 continuous fly-moves** between framings instead of cuts. Only 2 hard cuts in the whole video.

**Camera.**
- Truck along the hologram train, f201–221: the speed builds for 17 frames (flow 10 → 19 (608), about 18 → 34 px/frame), then **stops in 3 frames** and drifts at about 5 px/frame.
- A pull-back whip, f1591–1612: **hits peak speed in 2–3 frames**, then decelerates over 17 frames.
- The wheel-slip shots get a **small camera shake: 0.7–1.1 px/frame of high-frequency jitter**. Calm shots have about 0.1.

**HUD and props.**
- A hill-route map sits at the top centre all through the climb section, with a yellow progress fill and coloured pins for both trains.
- Chips: "1 TON", "PAID", "COAL", "WATER", "HILL 1/2/3", "GRIP ✗/✓".
- **Chip pop (measured): first visible frame about 35 % size → 80 % → 100 % → 105 % (2 frames) → 100 %. That is 5–6 frames in total.**
  - "1 TON" appears exactly on the spoken word "ton" (f237).
  - A high-frequency spike in the audio on the next frame (f238) suggests a pop/tick sound effect.
  - Chips are anchored in the world and shake with the camera.

**X-ray / hologram.**
- The train turns translucent cyan, with the yellow sand cargo kept opaque.
- The fade takes 6–8 frames (f189–196; tender f430–437) with an ease-out.
- Sand pipes are shown as glowing white lines (f1560).

**Acting.**
- The kitchen-socks analogy (f1245–1340) is a fast scurry. **A full walk cycle is 12.4 frames (6.2 frames per step)**, with stiff straight stick legs and a worried face.
- The rival "just grins" (f975): smug half-lid eyes and a big moustache grin, held still while the camera trucks.

### 3. Why Can't a Tank Crush This Czech Trap? (v6CeIQoC_Po, 4.54 M)

**First 3 s.**

| Frames | What happens |
|---|---|
| f0 | Two soldiers welding the hedgehog trap, in a medium shot. The camera pushes in slowly with a slight tilt (about 6 %/s). |
| f4 | **Welding sparks** start. They peak at f8–13 and are gone by f20 (16 frames). |
| f52–62 | The soldiers tip the hedgehog upright and it drops. |
| f63 | **Impact frame:** a 1–2 frame camera bump of about 3 px, and a dust-and-pebble ring that keeps spreading until f75. |
| f64–70 | One soldier's eyes go dizzy. The welder then stands up proud (f72–75). |
| f60–90 | The camera starts a crane-up/pull-back that reveals the tanks on the road behind (f81). |

So the stake (the tanks) arrives by about 2.7 s.

**Transitions.** This is the "long-take" video:
- a 15-second continuous shot as the tank column arrives (f557–1016);
- 7 continuous fly-moves;
- only 3 hard cuts;
- **one glint-to-white match cut** (f1446–1459, 14 frames):
  - a 4-point star glint grows on the tip of the toy jack for 5 frames;
  - white-out for 3 frames, with captions hidden;
  - 6-frame fade into a **top-down shot of the real hedgehog in the same pose**, a shape match.
- A binocular point-of-view shot (f555): a black mask with two circular holes.

**Fly-to whip (f227–244).** One continuous camera flight from the border post down into the trench:

| Stage | Frames | Flow, 608 scale (≈1080 scale) |
|---|---|---|
| Accelerate | f227–239 (12 frames) | 11 → 33 px/frame (≈20 → 59) |
| Peak | f239–240 | 33 px/frame (≈59) |
| Decelerate | f241–244 (**4 frames**) | 29 → 8 px/frame |
| Settle | after f244 | slow drift at 7 px/frame |

Blur streak length is about the same as the per-frame movement.

**Acting.**
- **Commander anger** (f1229–1272):
  - **blink of 2 closed frames** (f1234–35);
  - the face tints white → pink over 6 frames (f1237–1242);
  - then it **snaps to full red in 1–2 frames** (f1243–44). On the same frame the expression swaps to squinted ">  <" eyes and gritted teeth;
  - he ducks into the hatch over 5 frames;
  - red is **held for about 17 frames**, then fades back over about 10.
  - The visual leads the word "floors it" (f1248) by about 5 frames.
- **Toy-jack pain hop** (night bedroom, f1352–1395):
  - the foot comes down in close-up;
  - the man **rises into frame in 5 frames**, the whole rigid body tilted about 25° back, face red, eyes squeezed shut, mouth open;
  - the **pose is held for about 18 frames** with a small shake, then he falls out of frame over about 12 frames.
  - It lands exactly on the word "dark?" (f1356).
- **End punchline** ("Sorry, it's just a hedgehog"):
  - smug half-lid eyes all the way through;
  - a hat-tip salute (f1870–1884) and a head turn of about 30° over 6 frames;
  - an open-palm gesture toward a real hedgehog that walks in;
  - the **mouth makes only a small 2-shape open/close flap** (every 3–4 frames). No real lip-sync.

**Hologram** (f1557–1567):
- a **yellow up-arrow pops in first** (f1557);
- then the tank fades to cyan from the bottom up over **8 frames with an ease-out** (coverage 4, 28, 48, 67, 80, 90, 94, 99, 100 %);
- at the same time the hedgehog turns translucent glowing yellow;
- the commander character is **not** x-rayed and stays opaque.
- It starts 3–5 frames after the word "harder".

**Render.** Bright midday-to-autumn exteriors:
- smooth-shaded low-poly terrain, no outlines on the environment;
- long soft shadows from a low sun behind the camera's right;
- blue aerial haze on distant hills.

### 4. The Gym Class That Hid an Escape Tunnel (at0Zr2AVcMA, 4.09 M)

**First 3 s.** This is the **fastest opening**: it **starts in the middle of a move**.

| Frames | What happens |
|---|---|
| f0 | A boy is already mid-vault over the "PARCEL" vaulting horse, and the camera is tilting down fast (flow 14–20 px/frame (608) from f0 to f14). |
| f12 | Hard cut to a buried microphone under the sand. **White sound-wave rings** keep expanding from it (each ring grows over about 30 frames). |
| f45–55 | Tilt up. |
| f55 | A 2-frame dissolve into a fast flight along the barbed-wire fence. |
| f70–88 | Crane up to reveal a guard in headphones, grimacing (the mouth shape changes every 2–4 frames). |
| f89 | Next whip. |

That is **5 framings in 3 s**.

**Transitions.**
- 11 short dissolves of 4–7 frames.
- A sepia flashback (f915–957).
- A **day/night "flicker" time-lapse** for "114 days" (f1148–1230). Brightness swings V 55 ↔ 187 with a **23-frame period** (about 0.77 s per day). Each swing is a smooth ramp, not a cut.

**Camera.** More trucks and pans than the other videos (53 % of steady frames). Pans run 100–400 px/s during the fly-alongs.

**Acting.** Vault (f383–406):
- run-in 4 frames;
- take-off 1 frame (motion-blurred);
- **14–15 frames in the air**, with the body pitched forward as one rigid capsule;
- landing settle 3–5 frames;
- no squash or stretch.

The escapee coming out of the hole (f1410–1470) has a **huge-eyes, gritted-teeth "caught" face** under a searchlight beam.

**Render.**
- Warm golden-hour camp and a hard yellow sand cross-section cutaway: the box above, the digger in the tunnel below.
- Dusk scene: pink-orange sky, a volumetric searchlight cone, and characters tinted by the warm light.
- The ending is a flat illustrated map, with a red route line that draws itself.

### 5. Why Do Trains Climb a Hill Just to Stop? (NZNwLGbbQi8, 4.01 M)

**First 3 s.**

| Frames | What happens |
|---|---|
| f0 | A man tosses a money bag to a worker at a station. The bag flies along an arc for about 18 frames (f4–22). |
| f25–45 | **Crane-up pull-back** on a bell curve: −0.3 → −2.9 %/frame → about 0, total ×0.63 in 20 frames, ending in a **1-frame stop**. It reveals the station sitting on top of a hill. |
| f45–89 | Then a slow drift back while the train climbs. |

**Transitions.**
- 12 whip-cuts.
- Several **moving dissolves of 4–8 frames**: the cross-fade happens *while* the camera keeps trucking, e.g. f659–667 into the "CITY RACE" sign.
- A sideways whip from the coal tender to the "No. 2" hillside (f315–341, 27 frames):
  - accelerate 8 frames;
  - 2-frame dissolve at the peak;
  - decelerate 11 frames;
  - a smaller second push of 6 frames;
  - 1-frame stop.
- Heavy motion blur all through it (sharpness 8–20 % of normal).

**Camera shake.** Shovel-scraping shots (f1007–1096): **3.4 px/frame horizontal jitter**, the strongest shake measured. It is used for effort and strain.

**Acting.** The rival laughs (f390–427):
- he holds still for 20 frames, then **rocks his head back and forth with an 11-frame period**, about ±7 px (≈ ±6 % of head width);
- it **starts on the word before "laughs"** (6 frames early).

The stunned rival at the end (f1620–1650) and the roller-coaster analogy (f1380–1485) use the same rigid-body acting.

**Props and labels.**
- 3D lettering "No. 2" planted on the hillside.
- Signs: "HILLTOP", "CITY RACE", "10 STATIONS".
- "Subscribe for more" pill in the last 1 s, with a confetti burst.

**Render.**
- Saturated green hills, blue sky, toy-like trains with brass parts that bloom.
- Strong background depth of field on close-ups (the rival on the engine).
- The final act moves to warm golden hour.

---

## Cross-video measurements

### Transitions

| Type | Where | Duration | Shape |
|---|---|---|---|
| **Blur-cut whip** (2D streak + hidden cut) | Nobel f46–54 | **9 frames** | 1 frame accel → 3 frames of full streak (blur 160–280 px at 1080 width, i.e. 15–25 % of frame width) → cut → 4 frames of blurred incoming shot → sharp by frame 9 |
| **Fly-to** (continuous 3D camera flight, no cut) | Tank f227–244; Train f201–221, f415–433 | **18–21 frames** | Long ease-in (12–17 frames) → peak 35–60 px/frame (1080) → **fast stop in 2–4 frames** → slow drift continues. Motion blur ≈ the per-frame movement |
| **Whip-out and settle** | Train f1591–1612; Hill f622–634 | 13–22 frames | Fast attack (2–5 frames) → long ease-out (7–17 frames) |
| **Fly + dissolve at peak** | Nobel f1146–1158; Hill f315–341; Gym f55 | 13–27 frames | Accelerate 7–8 frames, 2–6-frame dissolve at peak speed, then decelerate or land static |
| **Cross-dissolve** (time/place change) | Nobel ×8, Gym ×11, Hill ×4 | **4–8 frames, typically 6** | Linear; often while the camera keeps moving |
| **Steam white-out** | Train ×5 | **about 15 frames** | 2–3 frames up → 8–9 frames cream-white hold (next shot ghosted through) → 4–5 frames reveal |
| **Glint flash match cut** | Tank f1446–1459 | **14 frames** | 5-frame star glint grows → 3-frame white → 6-frame fade into a shape-matched shot |
| **Hard cut** | 2–9 per video | — | Most are hidden inside blur or motion |

Every fly or whip **lands with the camera still drifting slowly**. The next shot is never fully frozen, except in the particle world.

### Camera (steady shots only, transitions excluded)

| Move | Measured | Typical use |
|---|---|---|
| Slow push-in on holds (2–4 s) | **2–8 %/s, median about 5 %/s**, eased start and end | Default for every held shot |
| Punch-in (1–1.5 s) | **15–45 %/s average**; bell curve, peak 5–12 %/frame mid-move; ×2–×4.4 total | Hook beat, landing on the hero or key object |
| Pull-back / crane-up reveal | **3–6 %/s slow**; fast reveal −2.9 %/frame peak over 20 frames (×0.63) | Revealing the stake: tanks behind, station on the hill |
| Pan/truck | median **50–120 px/s**; fly-alongs 300–400 px/s | Following trains and fences |
| Orbit/arc | Train opener: 4.4 s continuous arc around the subject | Opening "hero" shot |
| Shake | 0 (calm) → 0.7–1.1 px/frame (wheel slip) → 3.4 px/frame (shovelling). An impact gives a single 2–3 px bump for 1–2 frames | Effort, power, impact |
| Locked static | Rare: only in the particle world, at most 1 s | — |

- **25–66 % of steady frames (about 50 % on average) have some push-in.** 19–45 % have a pull-back.
- The similarity fit often shows a small roll of 1–4°/s. That comes from arcing moves; there are no Dutch tilts.
- **Focus pulls: none found.** Every sharpness change that looked like one turned out to be motion blur from a move. Depth of field is **fixed per shot**: a soft background on close-ups, a blurred foreground object (a lamp, the jar) on some shots.

### Character acting

| Action | Anticipation | Main action | Overshoot / settle | Hold |
|---|---|---|---|---|
| Anger (tank commander) | blink 2 frames | pink ramp 6 frames → **red snap 1–2 frames** + expression swap on the same frame; duck 5 frames | fade back about 10 frames | **red held about 17 frames** |
| Pain hop (toy jack) | foot-down close-up 4 frames | rise 5 frames, body tilts about 25° | small shake during the hold | **about 18 frames**, then exit 12 frames |
| Laugh (rival) | 20 frames still | head rocks ±6 % of head width, **11-frame period** | — | about 37 frames (3 rocks) |
| Nervous (chemist) | — | zig-zag mouth redrawn every 2–3 frames, pupils dart, sweat drop | — | 45 frames under a push-in |
| Vault | run-in 4 frames | take-off 1 frame (blurred), **airtime 14–15 frames** | landing 3–5 frames | — |
| Walk / scurry | — | **full cycle 12–13 frames** (6 frames per step), both the march and the socks scurry | — | — |
| Hat-tip + head turn | — | head turn about 30° in 6 frames, arm raise about 6 frames | — | hat-tip held about 12 frames |

**How the characters are built:**
- **Bodies:** each body is one **rigid capsule** that tilts or bobs as a whole. **No squash and stretch** was seen on any character.
- **Limbs:** **straight thin stick lines pivoting at hip and shoulder**, with mitten hands and tiny shoes. No rubber-hose bending.
- **Faces:** they are swapped as whole **expression sets**: smug half-lid, angry squint, worried zig-zag, shocked "O", gritted teeth, sleeping closed eyes. A swap happens on a single frame, usually on the frame the face colour snaps.
- **Mouths:** **mouths do not lip-sync** to the narrator. Even the one spoken punchline shows only a 2-shape flap.
- **Blinks:** 2 closed frames, rare (one seen in about 45 s of close-ups).
- **Emotion symbols:**
  - The sweat drop is already present when the shot opens and slides slowly.
  - Anger is shown by face colour (pink → red), not steam.
  - Dizziness by spiral eyes.
  - Sleep by floating "Z"s.
  - No scale-in "pop" was observed on any emotion symbol in these five videos.
- **Timing against the voice:** acting beats land **0–6 frames before** the matching word (laugh 6 frames early, anger about 5 frames early, pain hop on the word).

### Props, effects and overlays

| Element | Measured behaviour |
|---|---|
| HUD chip ("1 TON", "GRIP ✗") | Pops in from the first visible frame at **about 20–35 % → 65–80 % → 95–100 % → 105–110 % (1–2 frames) → 100 %**. That is **5–6 frames in total**, a back-out curve with about 5–10 % overshoot. Anchored in the world, shakes with the camera, lands on or 0–5 frames before its word. A pop SFX seems to fall on the frame after the first visible frame. |
| Persistent HUD map | Top centre, dark rounded panel with a cyan rim. A progress fill and pins update as the story moves. |
| Hologram / x-ray | **Arrow or highlight pops in 2 frames before**; the object fades to translucent cyan over **6–8 frames with an ease-out**, bottom to top. The key part goes glowing yellow. Characters stay opaque. The red "x-ray" in the Nobel video takes 3 frames. |
| Sparks / glints | Welding sparks 16 frames (peak at frames 4–9 of the burst); 4-point star glints live 6–9 frames on shiny "hero" objects (sand, brass, toy jack). |
| Impact | Camera bump of 2–3 px for 1–2 frames + a dust or debris ring expanding over about 12 frames. |
| Sound-wave rings | White arcs grow continuously from the source, about 30 frames per ring, overlapping. |
| Personified particles | Glossy spheres with faces. The "villain" particles get a label printed on the body and tiny legs, and hop along arcs. |
| Time-lapse | Day/night brightness swing, 23 frames per day. Calendar cards change through dissolves. |

### Captions (adds to file 04)

- **No pop, scale or fade animation.** The bounding-box width is exactly 1.00× from the first frame to frame 6 after every swap, across about 500 swaps. Each word or word pair simply **hard-swaps in at full size and full opacity**.
- **Sync:** the swap comes **1 frame before** the auto-subtitle word time (median −1 frame; 72 % within ±2 frames, which is the precision limit).
- **Time on screen per caption:** median 8–19 frames.
- **Captions vanish during full white flashes** (tank glint) and come back on the next shot.
- Caption centre measured at **67–69 % of frame height**.

### Light and render

| Item | Observation |
|---|---|
| Shading | **Two looks.** (a) Trains, tank, hill and gym: smooth-shaded low-poly environments with PBR-like brass and metal, bloom on highlights, and **no outlines on the environment**. (b) Nobel: flat toon/cel environment **with dark outlines on props too**. Characters are always flat 2D with outlines. |
| Character outline | Near-black warm brown (about RGB 18, 7, 3), **about 3 % of head width**. It scales with distance (world-space outline). |
| Character shading | Flat fill with a very soft gradient or 2-tone (the uniform is lighter on the lit side). **Characters are tinted by scene light**: orange at sunset, cool at night. |
| Shadows | Long and soft-edged from a low sun. Contact shadows under characters. |
| Atmosphere | Aerial haze (blue-grey) on distant hills. Volumetric light cone (searchlight, window light). Steam used as a white-out wipe. |
| Depth of field | Moderate background blur on medium and close shots; foreground bokeh objects at night. **No rack focus.** |
| Bloom | On sparks, brass, lamps and glints. |
| Grain / vignette | **No film grain** (high-frequency noise 0.2–0.3 grey levels on sky). No consistent vignette. |
| Light direction | Mostly a **low warm key from behind-side** (long shadows toward camera-left or toward the camera), a cool sky fill, and a warm rim on characters. Interiors: soft window light. Night: blue moonlight plus a warm practical light (candle, lamp). |

### Sound (hints only)

- Small high-frequency spikes line up with the chip pop (1 frame after the first visible frame) and with the hedgehog landing (impact frames f62–64).
- No clear "whoosh" could be isolated under the narration during whips.

---

## Animation craft rules (measured)

Numbers are at **30 fps**. These are ready to code into three.js camera rigs and Remotion components.

### Transitions
1. **Fly-to transition (default between framings in the same set):**
   - one continuous camera move of **18 frames**;
   - **ease-in for 13 frames** (cubic), peak speed **40–60 px/frame at 1080 width**, then **stop in 3–4 frames** (quick ease-out, no overshoot);
   - then keep a slow drift (about 5 %/s push) into the next shot;
   - motion blur length = about 1× the per-frame movement (accumulate 4–8 subframes, or use a velocity blur).
2. **Blur-cut whip (between different sets):**
   - **9 frames** in total: 1 frame accel + 3 frames of directional streak blur (**160–280 px, 15–25 % of frame width**) on the outgoing shot;
   - hard cut;
   - 4 frames of the same-direction streak on the incoming shot, decaying to sharp, then 1 settle frame.
3. **Whip-out reveal:** hit peak speed in **2–3 frames**, then decelerate over **12–17 frames** (easeOutExpo).
4. **Dissolve for time or place change:** **6 frames linear** (range 4–8), ideally while the camera keeps moving.
5. **White-out wipe** (steam, smoke, flash): **2–3 frames up → 8–9 frames of cream white `#F3EBDD` (not pure white) with the next shot ghosted at 10–20 % → 4–5 frames reveal. About 15 frames in total.**
6. **Glint match cut:** a 4-point star glint grows on the object for **5 frames** → **3 frames of white** → **6-frame fade** into a shot where the new object has the same silhouette. Hide captions during the white frames.
7. **Start every transition and every hook mid-motion.** Never land on a frozen camera; keep a 2–5 %/s drift.

### Camera
8. **Slow push on every hold:** **5 %/s** (allowed range 2–8 %/s), with a velocity bell (ease in and out over the first and last 15 % of the shot).
9. **Punch-in for the hook or hero beat:** **30 frames, ×2–×4 scale**, bell velocity (sine ease-in-out), peak 5–12 %/frame at the midpoint, dead stop at the end.
10. **Reveal pull-back / crane-up:** **20 frames, ×0.6 scale**, peak −3 %/frame, 6-frame ease-in, 6-frame ease-out, then a slow −4 %/s drift.
11. **Pan and truck speed:** 50–120 px/s on holds; 300–400 px/s on fly-alongs.
12. **Shake only for effort or impact:**
    - effort: 0.7–1.1 px/frame high-frequency jitter (engine strain);
    - heavy effort: 3 px/frame (shovelling);
    - impact: a single **2–3 px bump for 1–2 frames**.
    - Calm shots get 0.
13. **Depth of field fixed per shot** (no rack focus): f/2.8-look background blur on close-ups. Put a blurred bright foreground object in night shots.

### Character acting
14. **Rigid-capsule bodies with straight stick limbs.** Animate by rotating the whole body (tilt up to 25–30°) and by swapping expressions. **No squash and stretch on characters.**
15. **Expression swap = 1 frame**, timed together with a colour snap. **Emotion colour:** ramp **6 frames** to 40 % tint, **snap to full colour in 1–2 frames**, **hold 17–20 frames**, fade back over **10 frames**.
16. **Reaction timing:** anticipation of **2–5 frames** (a blink or a small dip), main action **5–6 frames**, **hold 15–20 frames** (0.5–0.67 s), exit or recover over 10–12 frames.
17. **Blink:** 2 closed frames, at most once every few seconds.
18. **Walk / run cycle: 12 frames per full cycle (6 frames per step)** for brisk, comedic walking.
19. **Laugh:** a head rock of ±6 % of head width with an **11-frame period**, 3 rocks.
20. **Jump or vault:** take-off 1 frame (blurred), **airtime 14–15 frames**, landing 3–5 frames.
21. **Nervous idle:** redraw the zig-zag mouth every 2–3 frames ("line boil"); a sweat drop at the temple sliding about 2 % of frame height per second.
22. **No lip-sync needed** for narration. For a character's own line, a 2-shape mouth flap every 3–4 frames is enough.
23. **Sync acting to the narration:** start the visible action **0–6 frames before** its word (target −3 frames).

### Props and effects
24. **Chip or label pop: 6 frames, scale 0 → 35 → 80 → 100 → 107 → 103 → 100 %** (back-out easing, about 7 % overshoot). Land it on its word or 0–5 frames early. Add a short "tick" sound effect on frame 2. Anchor it in world space so it shares the camera shake.
25. **X-ray / hologram in:**
    - the arrow or highlight pops first (**2 frames early**, same 6-frame pop as rule 24);
    - then the object fades to translucent cyan (**`#4FD0FF` at about 40 %**, the colour from file 04) over **8 frames with an ease-out** (bottom-to-top wipe), and the key part turns glowing yellow;
    - characters stay opaque.
26. **Sparks:** 16-frame burst (peak at frames 4–9). **Glints:** 4-point star, 6–9 frames, only on the hero object.
27. **Impact:** a debris or dust ring expanding over **12 frames** + the camera bump from rule 12.
28. **Sound-wave or signal rings:** about 30 frames per ring, a new ring every 8–10 frames.
29. **Day-night time-lapse:** one day = **23 frames** (a brightness swing of about 3×).

### Captions
30. **No caption animation:** a hard swap at full size and full opacity, **1 frame before** the word. 1–2 words per caption, about 8–19 frames each. Hide captions on full-white frames.

### Render
31. **Characters:** flat 2D with a **near-black warm outline at about 3 % of head width**, tinted by the scene's key light colour. **Environments:** smooth-shaded low-poly with bloom on metal and lights, aerial haze, long soft low-sun shadows, a warm rim on characters. No film grain, no vignette.

## Sources

- https://www.youtube.com/shorts/pesHEx2iVts · https://www.youtube.com/shorts/t62JpTmUGNs · https://www.youtube.com/shorts/v6CeIQoC_Po · https://www.youtube.com/shorts/at0Zr2AVcMA · https://www.youtube.com/shorts/NZNwLGbbQi8
- Channel: https://www.youtube.com/@segmentzero (view counts read 11 Dec 2026).
- Scripts (scratchpad, not kept):
  - `analyze.py`: per-frame flow, similarity transform, sharpness grid, caption mask;
  - `detect.py`: cuts, flashes, whips;
  - `whip.py`: per-frame flow, phase correlation, blur length, sheets with graphs;
  - `camera.py`: per-shot move classification;
  - `captions.py`: swap sync and pop check;
  - `crop.py` and `sheet.py`: frame strips.
