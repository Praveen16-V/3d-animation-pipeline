---
name: nali-look
description: Nali Animations' Segment Zero look and build kit — characters, sets, light, camera, captions, HUD, at 30 fps. Use for every Nali shot before writing or changing scene code. Not for Ulagam Arivom or any other channel.
---

# Nali look: exactly Segment Zero

Owner rule (11–12 Dec 2026): Nali looks and moves **exactly like Segment Zero**; only the ideas are ours. The first Nali preview was rejected for looking like the Ulagam Arivom pipeline (bare walls, abstract diagrams, big uppercase captions). This skill is Nali's own; never mix in Ulagam rules.

Evidence: `research/11-segmentzero-look-study-nali.md` (what the picture is made of, top 10 Shorts), `05a` + `05b` (motion frame counts at 30 fps), `09` (light/colour numbers). Re-read 11 before Gate A of every episode.

## The 8 laws (check every shot against them)

1. **No empty frame.** Every shot is inside a dense, specific, real set with its everyday clutter. If a background is a flat colour, the shot fails.
2. **Explain inside the world.** Cutaways cut the real object open where it stands; holograms turn the real object cyan in place. The set stays visible around it. Never an abstract diagram on a blank field. A metaphor world (sea of molecules) must be filled edge to edge.
3. **Segment Zero characters** (spec below), several per scene, extras doing small loops.
4. **Camera close, low and always flying**, with a blurred foreground layer and depth of field.
5. **Golden-hour or warm practical light**, bloom on lights/brass/sun, lifted shadows, one accent glow on the hero part.
6. **Captions lowercase as spoken**, heavy geometric sans, white with thin stroke and soft shadow, centre y 1344.
7. **30 fps, every timing in frames** from 05a/05b (tables below).
8. **Hero object is the richest model** in the video: trim lines, rivets, labels, small parts.

## Characters — `assets/procedural/nali-puppet.js` (v2)

Units: head diameter `H` (default 0.42 m).
- Head: flat-faced disc (a sphere squashed to 0.55 depth), cream `#F2EDE3`, lit (Lambert/toon) so it takes the scene light; ink hull outline 3 % of H, colour `#1B0F08`. Sits on the body, no neck. Turns up to ±30°.
- Face: canvas texture swapped whole in 1 frame: `neutral, smug, angry, shock, worry, grin, sleep, laugh, think, blink, point`. Eyes small black ovals 0.33 H apart at mid-height, short brows, small low mouth. Glasses / moustache drawn into the texture (`glasses`, `moustache` options).
- Hair: drawn shape on the head texture plus a thin dark cap mesh that breaks the outline (`hair: 'short'|'spiky'|'swept'|'bald'|'bun'`, `hairColor`). Hats are 3D with outlines (`hat: 'hardhat'|'cap'|'pilot'|'top'|'none'`).
- Body: rounded bean block, width 0.95 H, height 1.5 H, wider at the hem; costume painted on a canvas texture: `shirt|labcoat|hoodie|uniform|vest|dress|pilot|attendant` with collar, tie, buttons, pockets, belt, badge. Lit, outlined.
- Limbs: black sticks 0.04 H thick; legs 1.0 H with small black oval shoes; arms 0.9 H from the top third with tiny round hands. Two-segment legs for walking.
- Acting (frames at 30 fps): face swap 1 f; body gesture 3–4 f no anticipation; shock held ~10 f; settled emotion 15–60 f; blink 2–3 f closed, rare; walk 12 f per cycle (comic) or 23 f stride (normal); laugh head rock ±6 % H, 11 f period; no lip-sync; acting starts 0–6 f before its word (target −3 f).

## Sets — build kits in `assets/procedural/`

- Each episode needs **one main set** built as a kit with its clutter, reused across shots from different angles. Example: `nali-cabin.js` (airliner cabin: 3-3 seat rows with headrests, armrests, tray tables, seat-back pockets, overhead bins with latches, reading lights, call buttons, window row with shades, aisle carpet, galley curtain, wing and clouds outside, passengers).
- Analogy and metaphor scenes are full small sets too (a kitchen counter, a snack tray on a seat-back table).
- Matte PBR materials (roughness ≥ 0.55), low-poly faceted foliage, no ink outlines on the world, AO in corners. Labels are in-world signs and printed text.

## Light presets (`setupGoldenHourLights` + per-set practicals)

- Exterior: low warm sun `#ffbf80` behind-side, cool hemisphere fill, haze/fog for distance, bloom on the sun.
- Interior: bright neutral base, warm sun shafts through windows (additive soft quads), warm practical lamps, the hero part's own coloured glow on nearby surfaces.
- Grade targets (09): brightness 0.42–0.52 (median 0.46), saturation 0.35–0.45, crushed blacks ≤ 7 %, warm highlights +0.08…+0.22, shadows neutral. Measure with `analyze.py`; don't guess.
- Bokeh on every medium/close shot (background soft, focus on the subject); a blurred foreground object in many shots.

## Camera — `assets/procedural/nali-camera.js`

Shots are `{pos, look, fov, roll}`; a shot table `SHOTS=[[startFrame, shot, move]]`.
- Hold: slow push 5 %/s (2–8), eased at both ends; never a frozen frame.
- Punch-in (hook/hero): 30 f, ×2–×4, bell velocity, dead stop.
- Fly-to inside one set: 18 f — ease-in 13 f, stop in 3–4 f, then drift.
- Repositioning inside a set: 25–30 f symmetric ease-in-out.
- Blur whip between sets: 9–14 f — accel 1–5 f, streak blur 15–25 % of width, hidden hard cut, 4 f of blurred incoming shot, settle.
- Reveal pull-back: 35–40 f, no ease-in, expo ease-out (half done by f9), ×0.25.
- Opening push (frame 0): starts at full speed +2 %/f, eases to 0 by f30–35, then creeps +1.5 %/s.
- Dissolve for time/place: 6 f linear while moving. White flash: 1 f near-white then 4 f fade; cream white-out 15 f.
- Shake only for effort/impact (0.7–3 px/f; impact one 2–3 px bump). Static shots only for punchline dialogue, ≤ 1.1 s.
- New framing every 1.5–3 s; picture changes in ≥ 84 % of seconds.
- Framing: close-ups fill 40–60 % width with the head; low angles on machines; over-shoulder and POV shots; always 3 depth layers.

## Explaining tools

- Hologram/x-ray: arrow or highlight pops 2 f early; object fades to translucent cyan `#4FD0FF` ~40 % over 8 f ease-out bottom-to-top; key part glowing yellow; characters stay opaque.
- Cutaway: the real object sliced in place (front half removed or a section box), interior lit, world visible around.
- Particles with faces (glossy spheres; villains carry a label and tiny legs), hopping on arcs.
- Chips: small dark pill with coloured icon dot and short UPPERCASE text, world-anchored, 6 f pop (35→80→100→107→103→100 %), 1–3 per idea, never long sentences.
- Progress map top centre when counting steps. Calendar/clock skips for time.

## Captions and HUD (`hud.css` in the episode)

- Font: Montserrat ExtraBold (fallback Poppins ExtraBold / Arial Black), lowercase as spoken, keep punctuation, 1–2 words, ~84 px, white, 4 px dark stroke `#1B0F08` + soft shadow `0 6px 10px rgba(0,0,0,.35)`, centre y 1344, hard swap 1 f before the word, hidden on white flashes.
- Handles: Nali's YT + IG handles top-left, small (about 26 px text) and 70 % opacity, like the Segment Zero watermark.
- Subscribe: small red pill "+ subscribe for more" top centre for the last ~1.4 s while the shot keeps moving.

## Before showing anything

Render stills at 0 s, the climax and 4–6 more; put them beside a Segment Zero reference frame of a similar shot (watch in the browser, pause, compare) and fix every law that fails. Then the browser preview. No MP4 before the owner approves.
