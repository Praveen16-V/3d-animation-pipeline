# Gate B review checklist: Nali Animations (Segment Zero style)

Nali's own copy. Judge what is on screen, not what the code intends. For every failure, give the time, what is wrong, and a concrete fix (which object, light, camera or line). "Looks fine" without a time is not evidence. Run every item, every video. How things were fixed before: `build-lessons.md`.

Tools (shared, from the pipeline root):
- `node .claude/skills/director/scripts/review-frames.mjs <project> --port 5190` → `out/nali-animations/<episode>/review/sheet.jpg, frame0.jpg, checks.json`.
- Look and motion: dump frames at 3 fps (`STILLS_DIR=<dir> node engine/stills.mjs <project> <times…>`), then `python .claude/skills/director/scripts/analyze.py --frames <dir> 3` and `python .claude/skills/director/scripts/seconds-changing.py <dir>`.
- Ray-pick a stray object: add a `window.debugPick(x, y, t)` raycaster in the scene.

## Before Gate B (script and voice)
1. The owner approved the hook, the script sheet and the voice wording, in the thread, in their own words.
2. English narration at 4.0–4.4 words per second (`voice-check.json`), built with `build_voice.py` and this channel's `voice-settings.json`, line slots sized to speech plus about 0.2 s, no gap longer than a breath, −14.5 LUFS.
3. Captions are 1–2 words, hard-swapped on the spoken word (frame-locked, at most 1 frame early), centred at 70% height (y 1344), white heavy text with a black stroke and shadow.

## Hook (first 3 s)
4. Frame 0 and the first 3 s match the hook the owner confirmed. Frame 0 shows the subject and the stake together, already mid-action. Caption and voice start at frame 0.
5. The first 3 s hold 3–5 visual events (push, whip, gag, face swap, x-ray). Motion starts on frame 1 and the first event lands by frame 3–15.
6. Every action has a visible cause (nothing moves "by magic").
7. No glow, effect or part shows through solid objects. Frame 0 is not brighter than the rest (mean brightness ≤ about 0.65, no blown white).

## Pacing and camera
8. A new framing every 1.5–3 s (median beat about 1.7–2.5 s). Each change names the voice words that cause it.
9. The camera or subject moves in at least 70% of frames, and the picture changes in 84–100% of seconds. Nothing is fully still for more than 4 s (locked shots only for a punchline or reaction hold, 0.6–1.1 s).
10. Transitions use the Segment Zero set: fly-to (about 18 frames, long ease-in, fast stop), blur whip (8–14 frames, motion blur on), 6-frame dissolve for time or place change, 15-frame white-out or short white flash for a big turn. Every landing keeps a slow drift.
11. No camera path passes through a solid object or moving part. Check the frames either side of every whip; a solid single-colour frame means the camera went through a wall.
12. No blurred or confusing frames mid-move that hide the subject beyond the 3–4 whip frames.
12b. Flow dots and particles move slowly enough to follow one dot.
13. Optional but strong: one bright 2–4 s macro insert inside the subject.

## Look (Segment Zero, research/08 and research/09)
14. Measured: brightness about 0.46 (0.40–0.55), crushed-black pixels ≤ 7% (median 2.4%), saturation about 0.41 (0.33–0.45), shadow brightness about 0.21, highlights warm (+0.08 to +0.22). Say so if a hero colour shifts the shadows.
15. One setting colour per video plus one strong accent on the hero. Warm practical lights glow against a cooler base. Night stays deep blue, never black.
16. Matte surfaces (roughness 0.5+, no clear-coat); gloss only on glass, chrome and water. Machines have painted trim lines and panel seams, not black outlines.
17. Each hero object has the small parts on its look card and reads as the real thing at phone size.
18. Cutaways are opaque; the cyan hologram or x-ray is allowed. A hologram arrow pops first, the object fades to translucent cyan (`#4FD0FF` at about 40%) over 6–8 frames, the key part glows yellow, and characters stay opaque.
19. Only the hero part carries a strong glow; the colour script is followed.
20. No stray objects: every visible shape belongs to a model (sticks, floating bits, sheared meshes).

## Characters
21. Flat 2D round-head characters, role shown by one prop or hat, near-black warm outline (about 3% of head width), tinted by the scene light, casting soft shadows.
22. Rigid-capsule bodies with thin stick limbs and mitten hands; no squash and stretch. Face changes are whole-face swaps in 1 frame (or a 2-frame dissolve). No lip-sync.
23. Reactions: 2–5 frames anticipation, 5–6 frames main action, hold 15–20 frames. Acting starts 0–6 frames before its word. A shock face holds about 10 frames.

## Reading it
24. Show what the voice says, when it says it: every phrase that names a thing, comparison or action gets that thing on screen during the phrase, timed from the pauses in the voice.
25. The story is clear with the sound off.
26. Labels live inside the 3D world (signs, boards, floor labels) or are HUD chips. Chips pop in about 6 frames (35 → 80 → 100 → 107 → 100%), land on their word or up to 5 frames early, and share the camera shake. Counters tick one step every 2 frames.
27. Every step's shot frames its own subject clearly and large.
28. No text outside the safe zones (x 54–886, y 202–1469) or overlapping other text; chips and the subscribe pill do not cover the handles.

## Ending
29. The last line is a callback punchline and the last frame rhymes with frame 0.
30. A small red subscribe pill shows for the last 1–1.5 s while the shot keeps moving. No other end card.

## Channel rules
31. Handles as on the channel page (YouTube and Instagram, top-left, no Facebook). No channel name badge.
32. Every fact is true and sourced on the script sheet. No gore or jokes about real victims.
33. The idea is Nali's own, not a remake of a Segment Zero video.

## Render (only after the owner says "render" or "approved" in the thread)
34. `render.mjs --approved`, frame count = duration × 30, and the voice mix is muxed in. Save to `out/nali-animations/<episode>/`.

## Report format

```
# Director review: <project> (<date>) — independent | self-graded
Verdict: READY FOR OWNER | FIX FIRST
| # | Pass/Fail | Time | What is wrong | Fix |
Measured: brightness, crushed %, saturation, shadow tint, highlight warmth, % seconds changing, words per second
Still open: ...
```
