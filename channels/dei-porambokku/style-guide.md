# Maami Toonz style guide (learned from 12 Ricks Clips Shorts, 2026-11-16)

Measured on 12 Shorts (1080×1920, 30 fps, 40–67 s, about 21,000 frames).

## Camera
- **The camera is moving in 97–99% of frames.** Only 0–7.6% of frames are still. Nothing ever freezes.
- **Almost no hard cuts.** 6 of 12 Shorts have **zero**. Shots change by:
  - a continuous camera flight from one subject to the next (whip, swoop or crane), with motion blur
  - a dissolve: an 8–12 frame crossfade, often with a push-in on both shots
- 4–24% of frames are fast moves or transitions (a swoosh every 2–4 s).
- Inside a shot there is always a slow push-in or drift (about 3–6% of frame size per second) plus slight handheld wobble.
- Lenses and angles vary: wide establishing shots from high or top-down, low "hero" angles looking up, extreme face close-ups that fill the frame, foreground objects passing the lens, insert shots of props (a button, a phone, a calendar), and dutch tilts for drama.
- Close-ups use **strong depth of field**: the background is blurred and the face is sharp.

## Characters (2D cards inside 3D)
- **Head:** big, about 45% of the character's height, a near-circle that's slightly egg-shaped. Off-white (#f6f3ec) with a thick black outline, about 7 px at 1080p. A soft shade crescent on the side away from the light.
- **Face:** minimal and black. Eyes are dots, half-lidded dashes, or wide circles when shocked (switching in 1 frame). Thick dash eyebrows do most of the acting. Mouths are filled black shapes: line, small "o", open oval, grin with teeth, frown.
- **Hair, hats and glasses** are separate flat shapes with the same black outline. They define who the character is.
- **Body:** a short rounded bean or capsule, about the same width as the head, wearing the clothes (colour, collar, buttons, tie, belt, badge). It has soft shading too.
- **Arms and legs:** thin black lines, "rubber hose" bends at elbows and knees. Hands are small outlined circles. Legs are long, about 1.3× the torso height.
- **Characters never stop moving:** a constant gentle sway from the feet, head bob, and an expression or pose change every 2–3 frames when the emotion changes. Lip-sync uses 4–5 mouth shapes.
- Characters are **lit by the scene** (warm or cool tint, rim light) and **cast shadows on the floor**.

## Sets
- Cartoon-shaded 3D with **black ink outlines** on furniture and walls, and many small props (posters, calendars, plants, lamps, clocks).
- **Lighting carries the mood:** strong coloured key light, sunbeams with dust, glowing lamps, deep blue nights, pink or red for drama.
- Glow on bright areas (doors, windows, lamps) and a soft vignette.

## Effects
- Particles (debris, sparkles, sweat drops, dust), shockwave rings, impact lines, camera shake on hits, cracks, light flashes.

## Captions
- Only **1–2 words at a time**, white bold text with a black outline and drop shadow, centred at about **70% of the height**, popping in on each word.
- No title card and no watermark covering the picture.
- Exception (our own, added 2026-11-21 at the user's request): a small YouTube icon + Instagram icon + "@deiporambokku" row, top-left about 10% down, on every frame. The engine draws it automatically (stage2.js drawBrand). It must never cover a face or a caption.

## Our own identity (do not copy their characters)
- Use the same construction rules, but our own people: Tamil clothing (lungi, veshti, saree, shirts with rolled sleeves), hair styles, moustaches, bindis and jasmine, and Tamil homes and streets (red-oxide floors, window grills, ceiling fans, steel almirahs, calendars, kolam).

## Tuned values from the Episode 1 test (Maami Toonz v2)
- **Head close-ups:** camera distance 1.7–2.2 m at fov 38–42. Below about 1.5 m the head overflows the 9:16 frame. Keep 1.5 m only for a crash-zoom punch.
- **Lying characters:** use a body shot (distance about 2.3–2.6 m) with `frameX` 0.4–0.5 so the head and phone stay in frame. Don't use rolled head close-ups: a sideways face with half-lidded eyes doesn't read.
- **Impact starburst:** show it for 4–5 frames only (`hold: 0.1`). It is drawn over the picture, so a longer burst hides the face.
- **Doorway entrance hook:** dim the door sun shaft to about 25% and cut bloom by about 0.4 for the first second, or the entering character washes out.
- **Wide two-shots:** put the camera off to the side (for example x ≈ 1.8) so both characters line up in depth. A 9:16 frame is only about 25° wide.
- **Stubble:** use a soft jaw crescent, not dots.
