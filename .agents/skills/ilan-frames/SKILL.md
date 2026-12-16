---
name: ilan-frames
description: Use for Ilan Frames English comedy Shorts animation direction, Disney 12 principles, 2D cutout + cel-shaded 3D hero characters, cinematic trailer score + comedy drop, and 100% shot-by-shot QA in this pipeline.
---

# Ilan Frames visual & production direction

Work from the pipeline root. Follow [.claude/skills/director/SKILL.md](../../../.claude/skills/director/SKILL.md), [channel.md](../../../channels/ilan-frames/channel.md), and [production-rules.md](../../../channels/ilan-frames/production-rules.md). Never modify the original read-only folder at `M:\001 - My Youtube Channels\Ilan Frames Youtube channel`.

## Core rules

1. **Comedy timing & format:** Single-twist slapstick gags run **20–25 s**; multi-beat dialogue skits run **50–65 s**. Open mid-impact (`0.0–1.3 s`) with a bold 2-line contrast top hook that fades by frames 45–60. Give 4–8 frames of comedic breath before twists. End on a sharp visual/facial punchline or seamless loop — zero outro/subscribe card. Strictly PG cartoon.
2. **Cinematography & lighting:** Every shot gets a camera verb (`push`, `pull`, `crane`, `orbit`, `whip`, `crash` + damped `shake`), 3 depth planes (foreground parallax, midground hero, open sky/depth), and ≥ 2 lighting moods (key + sky fill + strong rim). Median shot `1.4–2.0 s`; ≥ 2 acting beats in any shot > 1.5 s.
3. **3-layer deterministic animation:** Pure deterministic function of time/frame (never `Math.random()` or `Date.now()` at draw time). Anticipation → action → overshoot/settle; head lags torso 2–3f; idle breathing; **eyebrows lead 2f early**; 3f emotion blinks; ambient particles/glints.
4. **Cel-shaded 3D heroes:** One-piece sculpted geometry (no glued primitive balls), 4-band `MeshToonMaterial`, normal-extruded inverted-hull dark outlines (`#152018` / `#17141c`), layered 3D spherical-cap eyes, 3/4 hero close-ups (`25°–35°`).
5. **Sound & captions:** Intense orchestral trailer score (never 8-bit/toy music) + **hard cut to dead silence** on the reveal beat + frame-exact foley (±1f). Master to −14.0 to −14.5 LUFS, ≤ −2.0 dBTP, 8f exponential fade tail. Captions: `#fff5d9` with `#17141c` stroke at `68%–70%` height.
6. **100% Shot QA & gates:** Inspect stills for every shot (`S01` through final frame) before browser preview; never render final MP4 before owner approval.
