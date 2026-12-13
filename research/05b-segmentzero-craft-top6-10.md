# 05b — Segment Zero: Animation Craft, Shorts Ranked #6–#10 (frame-by-frame, 30 fps)

Researched 11 December 2026. This pass is about **how things move**, not pacing or palette. Cut counts, caption style, palette and the hook formula are already in `04-reference-videos.md`, so they are not repeated here. Videos were downloaded without login or cookies, analysed, then deleted. Only the sheets in `ref-frames/` are kept.

## Videos

Ranking: every one of the channel's 44 Shorts was looked up for its view count, then sorted by views. Ranks 1–5 went to the other agent.

| Rank | ID | Title | Views | Length | Topic type |
|---|---|---|---|---|---|
| 6 | UmNxiv1XK-k | 80 Victories in a Plane Nobody Could See (Red Baron) | 3.96 M | 59.8 s | Machine + biology (eye) |
| 7 | xsw_2Xz0bIQ | Why This Town Removed Every Traffic Light | 3.79 M | 59.4 s | Engineering (traffic) |
| 8 | 0onFRmC_qJ8 | Russia Guarded an Empty Lawn for 60 Years | 3.61 M | 50.9 s | History, character comedy |
| 9 | E-gp4pJgPIc | AI Refuses to Shut Down | 3.52 M | 59.8 s | Tech explainer |
| 10 | UnAZfyqz26w | Why Did This Tank Drive Into a Ditch? (Churchill ARK) | 3.06 M | 54.7 s | Machine / mechanism |

## Method

- **Source files.** All five are 608×1080 AV1 at 30 fps; that is the best YouTube offers. They were decoded on the GPU (`-hwaccel cuda`) and re-encoded with NVENC for OpenCV.
- **Per-frame measurements** (`analyze.py`):
  - Farneback optical flow at 304×540. The caption band and the watermark are masked out. Reported as mean and 90th-percentile magnitude in px/frame. **Multiply by 2 for 1080p pixels.**
  - Global camera motion from LK feature tracking plus a RANSAC similarity fit: scale, rotation and translation per frame. This gives push-in % and pan px/s.
  - HSV histogram distance for cuts. Laplacian-variance sharpness for the top band, the centre and the bottom band.
  - Caption-band white-text bounding box, used for caption pop scale.
- **Word timing** from YouTube auto-subs (`en-orig`, json3, per-word offsets).
- **Checked by eye.** Every number was checked against consecutive-frame sheets that I looked at frame by frame.
- **Limit:** Farneback *under-reads* the fastest whip frames, because heavy motion blur leaves no texture to track. Treat measured whip peaks as minimums. The curve *shapes* (when the speed rises and falls) are reliable.

### Sheets saved (`ref-frames/`)

| File | Shows |
|---|---|
| `sz-deep-b-whippan-flowcurve-UnAZfyqz26w.jpg` | Every frame of a 14-frame whip-pan, with its flow curve |
| `sz-deep-b-skybridge-whip-UmNxiv1XK-k.jpg` | Whip up to the sky → sky hold (hidden cut) → whip down into the next shot, with flow curves |
| `sz-deep-b-dollhouse-pullback-E-gp4pJgPIc.jpg` | 37-frame ease-out pull-back revealing a cross-section building, with flow curve |
| `sz-deep-b-mechanism-eye-aperture-UmNxiv1XK-k.jpg` | Push into the pupil → iris-open → pupil-as-porthole → aperture closes to a pinhole |
| `sz-deep-b-mechanism-ramp-drop-UnAZfyqz26w.jpg` | Tank ramp drops under gravity, impact dust and debris, every frame |
| `sz-deep-b-reaction-faceswap-0onFRmC_qJ8.jpg` | Character reaction: instant eye swap, rifle snap, return to stern, partner blink |

---

## Per-video notes

### #6 Red Baron — "80 Victories in a Plane Nobody Could See" (UmNxiv1XK-k)

**Shots and structure**
- 19 hard cuts plus 8 fast moves. The camera behaves like an aerial camera that is always flying.
- The science point is that the sun blinds you because your pupils shrink. It is taught with **two analogies**:
  1. a phone photo against a sunset (the friend comes out as a black blob);
  2. a mechanical metaphor: the pupil as a brass ship porthole with a "PUPIL" gauge, whose opening closes like a **camera aperture iris** down to a pinhole.

**First 3 s (90 frames)**
- **f0:** head-on triplane, silhouetted against the sun. The caption "The deadliest" is up from frame 0.
- **f1:** motion starts at once. The plane rushes at the lens: the scale grows about 7.5 % per frame, which is ×1.67 in 15 frames.
- **f3:** muzzle flash, with bloom.
- **f15:** hard cut to a point-of-view shot from behind our pilot's head. Enemy biplanes ahead, glowing tracer streaks.
- **f42:** hard cut to a side shot of an enemy plane being hit. Debris chips fly off.
- **f63–71:** a flat yellow-orange toon fireball, 8 frames.
- **f72–79:** whip-follow to the other plane.
- **f80:** hard cut to a black cel-shaded smoke column falling.
- That is **4 shots and 3 "events" in 3 s**, and every visual is literally the narration: "deadliest… pilot… sky… one rule".

**Transitions**
- **Sky-bridge whip** (f419–451, sheet saved):
  - whip-tilt *up* off the characters into blue sky: **8 frames** (accelerate 1, peak 2, decelerate 5);
  - **hold on the sky for 19 frames**, with a hidden hard cut at f437 (sky to sky);
  - whip *down* into the next shot: **6 frames**. The new shot starts already in motion (blurred), decelerates over 2 frames, and lands with a slow drift (about 3 px/frame at 1080p).
- **Push-through-pupil** (f1395–1416):
  - extreme close-up of the eye, then the camera pushes into the pupil until it fills the frame: **about 12 frames**;
  - pure black: **3 frames**;
  - a bright circle iris-opens: **about 6 frames**;
  - we land in the metaphor world.
- **White flash at f513:** a hard cut to a near-white sun-glare frame (brightness V 150 → 234 in 1 frame).

**Camera**
- Fast flying moves:
  - pushes of +15–22 %/s;
  - several shots of ×1.3–×3.2 total zoom (f1361–1554: ×3.16 over 6.5 s, mostly done in the first 36 frames);
  - lateral tracking at 100–330 px/s;
  - fast whip-follows up to 670–830 px/s.
- The opening hold behind the pilot still creeps in at +17 %/s.

**Acting** (pilot under fire, f570–660)
- Wide shock eyes held f576–585 (10 frames).
- At "fire" the mouth swaps to a screaming open mouth (f586). There are no in-between frames.
- Explosion f588–612. **The only camera shake in all 5 videos:** ±4–6 px (1080p) jitter for 6 frames, plus a 1 % zoom-punch over 2 frames.
- Shock face holds to f634.
- At "How is that possible?" (f638) the face swaps to droopy eyes and a wavy mouth, held 20+ frames.
- **No lip-sync.** The mouth shape changes only on emotion beats.

**Mechanism: eye aperture** (sheet saved)
- The pupil is shown as a brass porthole with a sky behind it.
- Pull back (f1434–1440): a wall of portholes plus a small brass gauge labelled PUPIL.
- At "shrank" (f1515–1533) the round opening becomes a polygon of **aperture blades closing over about 18 frames**, eased, down to a pinhole.
- The camera then pushes into the pinhole.

**Render**
- Backlit, very hazy golden light with heavy bloom around the sun (the topic *is* the sun).
- Toon fireball: flat yellow and orange shapes.
- Smoke: clusters of dark cel-shaded spheres.

### #7 Traffic lights — "Why This Town Removed Every Traffic Light" (xsw_2Xz0bIQ)

**Structure**
- **Only 2 hard cuts in 59 s.** It is a single continuous camera journey through one town set.
- 11 long eased camera moves of 30–90 frames carry every beat.
- Explainer devices:
  - a model of the town on a table, with the camera pushing into it (f195–230);
  - a supermarket car-park analogy (f1035–1180);
  - a "CRASHES — BEFORE / NOW" signboard with car icons (f1440–1475).
- Ends on the loop-back image: the man walking backwards through traffic. A "Subscribe for more" pill is shown for the last ~1 s.

**First 3 s**
- **f0:** low-angle hero shot of an angry man (gritted teeth, glasses, scarf) gripping the traffic-light pole. Caption "He ripped".
- **f0–14:** while he strains, the lights cycle red (f0–7) → amber (f8–13) → green (f14). It reads as a gag.
- **f15:** the pole base breaks, with debris.
- **f16–30:** pull-back whip with heavy blur: 3 frames up to peak, then a 15-frame decay. It reveals the whole crossing.
- **f33–44:** the pole topples (about 12 frames).
- **f37–60:** cars streak past with motion blur.
- **f72–100:** push-in to the man standing alone, ×2.0 zoom in 30 frames. The background falls out of focus.
- 0 cuts, at least 5 events in 3 s.

**Transitions and moves**
- Every scene change is a camera move.
  - The longest, f1199–1296, is 98 frames: a slow ramp up, peak at frame 57, then a 40-frame ease-out.
  - The tilt at f480–506 (sheet `w-traf1`) is a **symmetric ease-in-out over 27 frames** (13 up, 13 down), peaking at about 22 px/frame (1080p).
- Rule seen here: *repositioning* moves inside one set are symmetric; *whips* are front-loaded (see Rules below).

**Camera / depth of field**
- Background sharpness (top band) fell from about 1,400 to about 500 (Laplacian variance), to roughly 35 %, during the push-in at f72–100. Focus stays on the man.
- Wide shots have a **tilt-shift look**: the top and bottom of the frame are soft.

**Acting**
- Small group reactions in the square. Characters turn their heads with eye swaps.
- The "TOO DANGEROUS" placard mob holds open-mouth shouting poses; the mouths do not animate.

**VFX**
- "Took out the lights, the signs, the lines" (f474–490): the traffic lights burst into **coloured sparkle fireworks** in the colour of each lamp, and the signs fly off.
- Cars carry strong per-object motion blur.

**Light**
- First half: noon, clear blue sky.
- From f600 on: **golden sunset backlight** behind the buildings, with bloom. The mood shifts at the "town thought he'd lost his mind" turning point. Warm haze.

### #8 Lawn — "Russia Guarded an Empty Lawn for 60 Years" (0onFRmC_qJ8)

**Structure**
- The most "edited" of the five: 40 hard cuts, average shot 1.24 s, and only 3 fast moves.
- Two **quick montages**:
  - seasons at f602–614: winter / summer / autumn, **4 frames per shot**;
  - guards changing at f1317–1396: **7–10 frames per shot**.
- Ends on the same lawn framing as frame 0, so the loop feels natural.

**First 3 s**
- **f0:** a medium-wide soldier on the lawn, a lady beside him.
- **f1:** a push-in starts at **full speed** (+2 %/frame, about 60 %/s) and **eases out to zero by f35** (×1.55). After that it creeps at about +1.5 %/s.
- **f60:** reaction beat (see Acting).
- 0 cuts in the first 3.7 s.

**Camera**
- The typical shot is a **steady, near-linear push-in of +5–8 %/s**, for a total of ×1.05–×1.15 over 1–2 s.
- Faster accent pushes of +16–24 %/s.
- **Locked static shots (0 %/s)** are used only for the montages and for dialogue punchlines (f525–563, 614–646, 683–709, 1259–1288). Each lasts 0.6–1.1 s.
- Lateral pans of 30–230 px/s.

**Acting** (sheet saved)
- **Soldier alert** (f54–83):
  - stern face to f59;
  - **f60: the eyes swap instantly** to wide-open dot-in-circle eyes. There is no anticipation and no in-between;
  - **f63–66: rifle snapped to port-arms in 4 frames**, with 2 smeared frames;
  - **f69: brows swap back** to the stern squint;
  - the shocked state lasts 9 frames, then stern is held 15+ frames.
- **Lady** beside him:
  - half-lid eyes f66–68 (a 3-frame blink-like transition);
  - f71: a **2-frame cross-dissolve** between face textures (both eye shapes visible at once);
  - then wide eyes, held.
- **Head tilt** (f293–296): the soldier's head rotates about 10° in **3 frames** while his eyes swap to smug closed lines on "Those are my orders". The mouth and moustache do **not** move, even though this is his line.
- **Walk cycle** (Tsar and officer walking towards the camera, f160–198):
  - thin two-segment legs with a **knee bend**, rigid-ish line limbs, not curvy rubber hose;
  - legs pass each other every **about 11–12 frames**, so a full stride is **about 23 frames** (autocorrelation peak at lag 23). That is about 2.6 steps/s;
  - the torso is a rigid capsule with barely any bob.
- **Laugh** (Catherine, f1095–1130): a face swap to a big open-mouth laugh, held about 1 s.

**Props**
- The flower wilts: the stem bends over and turns from green to brown over about 10 frames (f1268–1277).
- The "died" portrait: a black mourning band slides in diagonally from the corner in about 5 frames (f1291–1295).

**Light**
- Bright high sun from upper-left. Shadows fall to the right.
- Low-poly **faceted trees**: flat-shaded triangles are clearly visible.
- Interiors are lit by warm practical lights (candles, window light).

### #9 AI — "AI Refuses to Shut Down" (E-gp4pJgPIc)

**Structure**
- **4 hard cuts in 60 s.** The whole video is **one dollhouse building** seen in cross-section.
- Each floor is one story beat, and the floors carry year labels ("3F · NOW" … "1F · 2016"), so going down the building is going back in time.
- The camera **cranes down between floors at about 16 frames per floor** (f237–285, motion-blurred).
- Rooms: the server room (present) → a chess hall → a boat-race pool → a Tetris arcade (basement).
- For the climax the camera pulls back out to reveal **all floors at once** (f1544–1580). Then it returns to the opening server-room framing for the loop.

**First 3 s**
- **f0:** a smug man beside a big red "PULL PLUG" switch, next to the AI (a blue glowing blob character) and server racks. The camera pushes in steadily (+11.8 %/s) the whole time.
- **f5–7:** the AI **blinks** (3 frames closed).
- **f39:** the AI's mouth swaps to a worried "o".
- **f47:** the man's face swaps to gritted teeth.
- **f54–58:** he leans his body sideways (about 4 frames).
- **f79:** he pulls the plug.
- **f80–82:** **blackout**: brightness V 140 → 42 over 2 frames.
- Dark hold of 6 frames.
- **f88:** a 1-frame flicker to full light.
- **f90–92:** the lights come back over 3 frames.

**Transitions**
- **Whip to the screen** (f1414–1421): a truck-and-push whip onto a wall panel.
  - **8 frames, symmetric: accelerate 3, peak 2, decelerate 3.** Peak about 27 px/frame mean and 85 px/frame at the 90th percentile (1080p).
  - Hold on the panel 15 frames, then whip back (about 12 frames, longer ease-out).
- **Dollhouse pull-back reveal** (f1544–1580, sheet saved):
  - starts **at full speed with no ease-in** (−7.3 % scale on frame 1);
  - **half of the zoom-out is done by frame 9**;
  - it keeps easing out to −1 %/frame by frame 37;
  - total zoom ×0.245 (4× wider) plus 650 px of drift. This is an expo or cubic ease-out.

**Props and graphics**
- **"PAUSE" neon sign** (f422): switches on **in 1 frame** with bloom. No scale animation.
- **Cobweb** grows out of the corner over **about 8 frames** (f450–458) while a wall calendar **ticks one number every 2–3 frames** (day 1 → 33). This is the time-skip gag.
- **"+100" score** pops at full size above the boat in 1 frame, then floats up and fades over about 25 frames.
- A RACE RESULTS board counts the AI score up 760 → 1,040 **one step every 2 frames**.
- The terminal text types itself on.
- The burning boat leaves a trail of dark toon smoke spheres.

**Light**
- The lighting changes per floor, like chapter colours:
  - white fluorescent office;
  - neon purple arcade;
  - warm checkerboard chess hall with arched windows;
  - bright pool hall.

### #10 Tank — "Why Did This Tank Drive Into a Ditch?" (UnAZfyqz26w)

**Structure**
- 11 cuts and 4 whips. The camera is mostly on long, slow orbits around vehicles.
- **Mechanism-first story:** the ARK bridging tank drops into the ditch → its two ramps drop → it becomes a bridge → a Sherman drives over it → an interior cutaway with a dancing teacup.
- Other devices:
  - a binocular **circular-mask point-of-view shot** (f885);
  - a **white flash into an archival-style B&W photo** (f1395);
  - an end callback to the German gunners who did not notice.

**First 3 s**
- **f0:** low-angle shot of the tank tipping over the ditch edge. The big ramps fill the frame and a blurred foreground ramp frames the shot. Caption "He drove" is up from frame 0.
- **f9–22:** the tank pitches nose-down. The camera cranes down with it, the foreground goes into motion blur.
- **f22–40:** mud splash of dark chunky particles.
- **The camera barely reacts to the impact:** at most 4 px of settle and no shake.
- **f81–89:** the camera starts an orbit to the side.

**Transitions** (sheets saved)
- **Whip-pan f268–281:** 14 frames.
  - accelerate **5 frames** → **plateau 7 frames** → sharp decelerate **3 frames** → slow drift (about 4 px/frame).
  - Peak 38 px/frame mean and 74 px/frame at the 90th percentile (1080p). Heavy directional blur on f270–280.
- **Whip-pan f327–345:** 19 frames.
  - accelerate **4** → plateau **6** → decelerate **9**.
  - Peak 33 px/frame mean and 72 px/frame at the 90th percentile (1080p).
  - It lands on the waiting German guns.
- **Flash** at f1395: hard cut to white (V 226), then fades to the photo over **4 frames** (V 201 → 173 → 143 → 114).

**Camera**
- Long orbits and arcs: rotation 1–4°/s, pans 40–145 px/s.
- Push-ins of +4–17 %/s.
- A 9.9 s shot that is one continuous move with ×5.5 zoom overall (f378–674: the doormat tank introduction, eased).

**Mechanism: ramp drop** (sheet saved)
- The near ramp rotates down in **about 10 frames, accelerating like it is falling under gravity** (ease-in, no ease-out), f1078–1088.
- At impact:
  - a soft beige **dust cloud starts 1 frame later**;
  - small dark flake debris flies out;
  - the dust keeps expanding for **about 40 frames**.
- The second ramp drops about 8 frames later.
- **No camera shake.** The slow pull-back (−0.4 %/frame) continues unchanged through the impact.

**Mechanism: Sherman over the cutaway** (f1275–1370)
- The ARK's interior is shown with the front wall removed: a radio wall, the crewman sitting with a teacup.
- Above him, the Sherman's road wheels and tracks roll across the roof with motion blur.
- The **teacup slides across the floor in small jittery steps**.
- The camera keeps a steady +0.2 %/frame push. **The vibration is sold by the prop alone, not by camera shake.**

**Light**
- Low warm sun from the left, long hard-edged shadows.
- Blue aerial haze on the distant hills.
- Strong depth of field, often with a blurred foreground element (the ramp, the gun barrel).
- Muted olive-and-ochre palette.

---

## Cross-video findings

### 1. Two editing models

| Model | Videos | Cuts / 60 s | How beats change |
|---|---|---|---|
| **One-take world** | Traffic (2 cuts), AI (4 cuts) | 2–4 | Eased camera moves of 30–100 frames through one continuous set (town, dollhouse building). Floors and areas work as chapters. |
| **Cut-driven** | Lawn (40), Red Baron (19), Tank (11) | 11–47 | Hard cuts plus a few whips. Montages at 4–10 frames per shot. |

**For a "how a machine works" topic, the one-take model is the stronger fit.** Build the machine or building as a single cross-section set, and let the camera travel between its parts.

### 2. Whip and move easing (measured)

| Event | Total frames | Accelerate | Peak / plateau | Decelerate | Peak speed (1080p, mean / 90th pct) | Notes |
|---|---|---|---|---|---|---|
| Baron whip up to sky | 8 | 1 | 2 | 5 | ≥38 / ≥97 px/f | Then 19-frame sky hold with hidden cut |
| Baron whip down from sky | 6 | 0 (starts mid-motion) | 1 | 2 + drift | ≥27 / 66 px/f | New shot lands moving |
| AI whip to panel | 8 | 3 | 2 | 3 | 27 / 85 px/f | Symmetric |
| Tank whip 1 | 14 | 5 | 7 | 3 | 38 / 74 px/f | Then a slow drift |
| Tank whip 2 | 19 | 4 | 6 | 9 | 33 / 72 px/f | Long ease-out |
| Traffic opening pull-back | 18 | 3 | 1 | 14 | 32 / – px/f | Front-loaded |
| Traffic crane/tilt (reposition) | 27 | 13 | 1 | 13 | 22 px/f | Symmetric ease-in-out |
| AI dollhouse pull-back | 37 | 0 | 1–4 | 33 | 43 px/f; scale −7 %/frame at start | Expo ease-out; half done by frame 9 |
| Lawn opening push-in | 35 | 0 | 1 | 34 | +2 %/frame → 0 | Ease-out, then creep |

- **Pattern:** *transitions* are front-loaded. They have a short acceleration (0–5 frames) and a deceleration 1–3× longer. *Repositioning moves inside a scene* are symmetric ease-in-out.
- Whips stay inside one world. They are not used to hide location changes, apart from the sky-bridge.
- **Motion blur** is heavy (it looks like a 180°+ shutter). Frames at peak speed are smeared beyond recognition.

### 3. Depth of field and focus
- **No rack-focus pulls** were found in any locked shot (a search for top-vs-centre sharpness changes on static frames found only cuts).
- Focus stays locked on the subject. **Background blur grows naturally as the camera pushes in**: background sharpness fell to about 35 % over the 30-frame push in the Traffic video.
- Wide town shots have a **tilt-shift look** (top and bottom soft).
- Many shots have a blurred foreground object (tank ramp, gun barrel, pole).

### 4. Character acting
- **Rig = 2D face-texture swaps** on a round head plus rigid line limbs with joints.
  - Face changes are **instant (0 in-betweens)**, or sometimes a **2-frame cross-dissolve**.
  - **No anticipation frames, no squash and stretch** on faces.
- **Body moves are fast, 3–4 frames** (rifle snap, head tilt of about 10°, body lean), with 1–2 smeared frames. There is no visible overshoot.
- **Holds:** a shock face lasts 9–10 frames before the next swap; a settled emotion is held 15–60 frames.
- **Blinks:** about 3 frames closed. Seen on side characters and the AI blob during the opening beats.
- **No lip-sync anywhere.** Even when a character "speaks" a line (the soldier's "Those are my orders"), the mouth or moustache is static. The mouth shape only changes on emotion beats.
- **Walk cycle:** about 23-frame stride (step every 11–12 frames), thin two-segment legs with a knee bend, almost no torso bob.
- **Emotion symbols** (sweat drops, steam): **none in these 5 videos.** Emotion comes from eye and mouth swaps, extreme close-ups (the Red Baron eye) and the lighting (the AI blob's blue glow).
- Characters are **2D but lit**. The round heads get a soft light-to-shadow gradient from the scene sun, and they cast 3D shadows.

### 5. Machines and mechanisms
- **Gravity drops ease in** (accelerate to impact, no slow-down): ramp about 10 frames, traffic pole about 12 frames, tank nose-dive about 13 frames.
- **Impacts are sold by particles, not camera shake:**
  - dust starts 1 frame after contact and expands for about 40 frames;
  - dark flake debris and mud chunks.
  - Camera shake appeared once (an explosion): ±5 px for 6 frames plus a 1 % zoom punch over 2 frames.
- **Vibration is shown through props.** The teacup jitter-slides while the camera stays smooth.
- **Revealing a mechanism**, three patterns:
  1. **Cutaway** with the front wall removed (the ARK interior), shown live while the action happens on top.
  2. **Dollhouse cross-section** of the whole building, with floors labelled; revealed by a 37-frame ease-out pull-back.
  3. **Push-through into a metaphor world.** The camera pushes into the pupil (12 frames) → black (3 frames) → circular iris-open (6 frames) → the pupil as a brass porthole with a gauge → aperture blades close (18 frames).
- **Secondary motion:** debris chips, tracers, muzzle bloom, cars with per-object motion blur, a slow drift after every move. Vehicles in level flight bob gently.

### 6. Props, labels and graphics
- **Mostly hard-on in 1 frame**, not scale-pops: the PAUSE neon, the "+100" score, signs.
- Exit animations do the work instead: "+100" floats up and fades over about 25 frames.
- **Counters tick one step every 2 frames** (calendar day, race score).
- **Icon rows stagger in every 2–3 frames** (the green car icons on the CRASHES board).
- **Growth animations** of about 8–10 frames: the cobweb, the flower wilting (with a colour change), the mourning band sliding in.
- Labels live **inside the 3D world** (wall signs, floor labels "3F · NOW", boards). They are not flat UI overlays.

### 7. Captions
- **Pop:** each new caption appears **at full opacity, about 115–125 % size on frame 1, about 104–107 % on frame 2, 100 % on frame 3.** There is no undershoot and no fade.
  - Measured width ratios (median per video): 1.14–1.17 on frame 1 for the three cleanest videos. By eye, "ditch" measured 115 % → 108 % → 101 % → 100 %.
- **Sync:** median caption onset is **−1 to +0.4 frames** from the spoken word onset, with an interquartile range of about ±2 frames, over 31–79 caption changes per video. In other words, captions are **frame-locked to the word**, appearing at most 1 frame early.
- Centre at 69.7–70.0 % of frame height. 1–2 words per caption.

### 8. Light and render
- **Characters:** flat cel 2D. Black outline about 6 px on close-up heads (1080 tall), 2–3 px in wides. They receive a soft scene-light gradient and cast soft shadows.
- **World:** smooth shading with physically-based-looking materials. Foliage is **low-poly and faceted**. Shadows are soft (wide penumbra) when the sun is high, longer and harder when it is low. Bloom on the sun, on neon and on fire. Aerial haze on distant terrain. Strong depth of field. **No visible film grain.** Heavy camera motion blur.
- **VFX style is toon:**
  - smoke = clusters of dark cel-shaded spheres;
  - fire and explosions = flat yellow and orange shapes with a glow, about 8 frames;
  - dust = soft beige volume plus small dark flakes;
  - sparkles and fireworks = coloured glints.
- **Light direction per scene:**
  - Lawn: high sun upper-left.
  - Tank: low warm sun from the left.
  - Traffic: noon, then a backlit sunset at the story's turn.
  - Red Baron: backlit sun with heavy haze.
  - AI: a different light per floor.
  - Power-cut gag: dim over 2 frames, dark hold 6, 1-frame flicker, back on over 3.

---

## Animation craft rules (measured) — ready to code

All frame counts are at **30 fps**; px are at **1080×1920**.

| # | Element | Rule (code this) |
|---|---|---|
| 1 | **Transition whip-pan** | 8–14 frames total. Ease-in 1–5 f → peak/plateau 2–7 f → ease-out 3–9 f. Peak 30–40 px/frame mean flow (80–100 px/f on fast edges). Motion blur ON (shutter ≥ 180°). Next shot may start mid-motion and settle over 2 f, then drift ~3 px/f. |
| 2 | **Whip easing shape** | Front-loaded: deceleration 1–3× longer than acceleration (e.g. `easeOutCubic` with a 2–4 f lead-in). Default 12 f = in 3 / peak 3 / out 6. |
| 3 | **Sky-bridge** (scene change in the same world) | Whip up 8 f → hold empty sky 15–20 f (hard cut hidden here) → whip down 6 f into the new shot. |
| 4 | **Repositioning move** inside a scene | Symmetric ease-in-out, 25–30 f (13 up / 13 down), peak ~20 px/f. |
| 5 | **Reveal pull-back** (cutaway / dollhouse) | 35–40 f, no ease-in, expo ease-out: scale −7 %/frame at start, half the move done by frame 9, ends at −1 %/frame; total ×0.25 (4× wider). |
| 6 | **Opening push-in** (frame 0) | Starts at full speed, +2 %/frame, eases out to 0 by frame 30–35 (×1.5–1.6), then creeps at +1.5 %/s. |
| 7 | **Default shot camera** | Near-linear push-in of **+5–8 %/s** (×1.1 per 1.5 s shot). Accent pushes +15–22 %/s. Lateral pans 30–230 px/s. Orbits 1–4°/s. |
| 8 | **Static shots** | Only for punchline dialogue and montages, 0.6–1.1 s each. |
| 9 | **Montage** | 4 f per shot (season flips), 7–10 f per shot (repeated-action montage). |
| 10 | **Depth of field** | Focus locked on the subject. Aperture wide enough that background sharpness drops to ~1/3 during a 2× push-in. Tilt-shift on wide shots. No rack focus. |
| 11 | **Face swap** | Instant (0 in-betweens), or a 2-frame cross-dissolve. Shock face held ~10 f, settled emotion 15–60 f. |
| 12 | **Body gesture** (arm snap, head tilt ~10°, lean) | 3–4 f, 1–2 smear frames, no anticipation, no overshoot. |
| 13 | **Blink** | 3 frames closed. 1 blink on a side character per 3–4 s. |
| 14 | **Lip-sync** | None. Change the mouth only on emotion beats. |
| 15 | **Walk cycle** | 23-frame stride (passing pose every 11–12 f), stick legs with a knee, near-zero torso bob. |
| 16 | **Gravity drop** (ramp, pole, vehicle tip) | 10–13 f, ease-IN only (accelerate into impact). |
| 17 | **Impact** | Dust burst starts 1 f after contact, expands for 40 f; 10–20 dark flake particles; **no camera shake**. |
| 18 | **Explosion** | Toon fireball ~8 f, dark-sphere smoke column after it. Camera shake ±5 px for 6 f + 1 % zoom punch over 2 f (explosions only). |
| 19 | **Vibration** | Animate the props (jitter-slide 2–4 px/frame), keep the camera smooth. |
| 20 | **Push-through into a metaphor or inside of a machine** | Push into the target 12 f → black 3 f → circular iris-open 6 f → new world. |
| 21 | **Aperture / valve closing** | 18 f eased, polygon blades. |
| 22 | **Label / sign / neon appear** | Hard-on in 1 f with bloom. Exit = float up ~40 px and fade over 25 f. |
| 23 | **Counters** | Tick 1 step every 2 f. |
| 24 | **Icon rows** | Stagger 2–3 f per icon. |
| 25 | **Growth props** (cobweb, wilt, band slide) | 5–10 f. |
| 26 | **Caption pop** | Opacity 100 % on f1; scale 118 % → 105 % → 100 % over 3 frames; onset on the word's frame (0–1 f early). Centre at 70 % height. |
| 27 | **White flash** (time or archive jump) | 1 frame at V ≈ 226 (near white), fade to the new shot over 4 f. |
| 28 | **Power-cut / lighting gag** | Dim over 2 f → dark 6 f → 1 f flicker → restore over 3 f. |
| 29 | **First 3 s** | Motion by frame 1 (push or subject move); first "event" (flash, gag, swap) by frame 3–15; 3–5 events in 90 frames; caption on frame 0. |
| 30 | **Lighting per chapter** | One key-light change at the story's turn (noon → sunset); a distinct light per room or floor. |

## Sources

- Videos: https://www.youtube.com/shorts/UmNxiv1XK-k · /xsw_2Xz0bIQ · /0onFRmC_qJ8 · /E-gp4pJgPIc · /UnAZfyqz26w
- Channel: https://www.youtube.com/@segmentzero/shorts
- Scripts (scratchpad, not kept): `analyze.py` (per-frame flow, camera similarity fit, sharpness, caption box), `detect.py`, `shotcam.py`, `rng.py`, `capsync.py`, `period.py`, `strip.py`, `sheet.py`, `stepsheet.py`.
