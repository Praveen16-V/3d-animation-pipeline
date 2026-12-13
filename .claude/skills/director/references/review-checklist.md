# Gate B review checklist

Judge what is on screen, not what the code intends. For every failure, give the time, what is wrong, and a
concrete fix (which object, light, camera or line). "Looks fine" without a time is not evidence.
Run every item, every video. How each was fixed before: `build-lessons.md`. The owner asked (11 Dec 2026) that every lesson from past episodes lives here.

Tools:
- Automatic checks: `node .claude/skills/director/scripts/review-frames.mjs <project> --port 5190`
  → `out/<channel>/<episode>/review/sheet.jpg, frame0.jpg, checks.json`.
- Look and motion against Segment Zero: dump the preview at 3 fps (`STILLS_DIR=<dir> node stills.mjs <times…>`),
  then `python .claude/skills/director/scripts/analyze.py --frames <dir> 3` and `python .claude/skills/director/scripts/seconds-changing.py <dir>` (% seconds with a big picture change). `scripts/stills-template.mjs` is a copy of the fridge stills tool to start from.
- Ray-pick a stray object: add a `window.debugPick(x, y, t)` raycaster in the scene, call it from puppeteer.

## Before Gate B (script and voice)

For Ulagam Arivom, verify the script sheet records the topic comparison, the viewer's prediction and the matching visual proof. Check the closing Tamil recap and subscribe request over moving footage. Use the channel's current caption baseline and safe bounds.
1. The owner approved the hook, the script sheet and the voice wording, in the thread, in their own words.
2. Voice matches the channel's reference episode (Ulagam Arivom: episode 022) in voice, speed and loudness:
   built with `build_voice.py --ref episode-022`, line slots sized to speech plus a 0.22 s breath, no gaps
   longer than a breath, −14.5 LUFS.
3. Every caption word lands on its spoken word (one Tamil word per beat, low and centred).

## Hook (first 3 s)
4. Frame 0 and the first 3 s match the hook the owner confirmed. Frame 0 shows the subject and the stake,
   already mid-action. Caption and voice start at frame 0.
5. A contrast hook is shown, not told: when the line says "cold inside, but hot behind", the picture shows the
   cold inside first (open door, blue light, mist) and whips to the hot part on the word "but".
6. At least two visual events by 3 s. Every action has a visible cause (nothing moves "by magic").
7. No background glow, effect or part shows through solid objects (check frame 0 closely). Frame 0 is not
   brighter than the rest of the video (mean brightness ≤ about 0.65, no blown white): white interiors, lamps
   and mist stack up, so lower the exposure for that shot (owner found the fridge v6 opening too bright).

## Pacing and camera
8. For Ulagam Arivom follow the Episode 28 V2 pacing rule, changing angle as each new action begins, typically every 1.5–3 s. Otherwise the camera changes position only when the subject changes (the voice moves to a new part or idea). Within
   one subject it makes one slow continuous move (glide, push-in or small orbit), never cuts or jumps between
   angles of the same thing (owner, 11 Dec 2026). Nothing is fully still for more than 4 s.
9. Camera or subject moves in at least 70 % of frames. Keep interest with motion in the scene (flow, parts
   working, effects) rather than extra camera cuts.
10. A short white flash (about 0.25 s) or whip marks each big turn (panels opening, the surprise). Each
    camera change in the plan names the voice words that cause it.
11. No camera path passes through a solid object or a moving part (doors, lifting panels). Check the frames
    either side of every whip.
12. No blurred or confusing frames mid-move that hide the subject.
12b. Flow dots and particles move slowly enough that a viewer can follow one dot (fridge loop: 0.03
    loops per second; 0.08 looked like racing, owner 11 Dec 2026).
13. Optional but strong: one bright 2–4 s close-up "inside" insert (molecules, gas, crystals) per video.

## Look (Segment Zero standard, research/08 and research/09)
14. Measured: brightness about 0.46 (0.40–0.55), crushed-black pixels ≤ 7 % (median 2.4 %), saturation about
    0.41 (0.33–0.45), shadow brightness about 0.21, highlights warm (+0.08 to +0.2). A hero colour (a maroon
    fridge) may make shadows read warm; say so rather than greying the hero.
15. One setting colour per video plus one strong accent on the hero; colour from practical lights (lamps,
    windows, cold interior light) glowing against a cooler base. Night stays deep blue, never black.
16. Matte painted surfaces (roughness 0.5+, no clear-coat); gloss only on glass, chrome, water. Painted
    trim lines or pinstripes break up large single-colour panels.
17. Each hero object has the small parts on its look card and reads as the real thing at phone size.
    Back panels behind dark parts are light (grey steel), so the dark part stands out.
18. Follow the channel's reveal style. For Ulagam Arivom, check the Episode 28 V2 cyan X-ray, solid moving parts, action-led camera changes and spoken recap with animated subscribe ending. For channels without X-ray approval, open, lift or cut away the housing.
18b. **Inner parts live INSIDE the hero machine in tight closeup (owner, 12 Dec 2026):** Never detach a machine's own parts (pumps, valves, rams, tanks) onto separate outside tabletop benches. Mount them inside the real machine's bays, lift/slide the opaque outer cover completely off-screen (zero mid-frame disappearance), clear any obstructing wheels/arms, and frame every inner part in tight phone-readable closeup (~65–80% of portrait width). Use smooth exterior whips between bays on the same machine.
19. Only one glow on screen at a time; the colour script is followed.
20. No stray objects: every visible shape belongs to a model (look for sticks, floating bits, sheared
    meshes; rotated and unevenly scaled meshes shear).

## Reading it
20b. Show what the voice says, when it says it: every phrase that names a thing, comparison or action gets
    that thing on screen during the phrase ("fan in a box" → a box with a fan inside; "don't keep it against
    the wall" → a wall slides up and the heat is trapped; "thin like a hair" → a hair beside the tube; "boils"
    → bubbles). Time them from the pauses in the voice. A long shot that only shows the part while the voice
    explains fails (owner, 11 Dec 2026). The caption word changes with each phrase.
21. The story is clear with the sound off.
22. Labels name parts only ("இது <part>"), sit next to the part and point at it (line to a ring on the part),
    stay up several seconds while the part is on screen. No text tags for problems; a red pulse on the part
    shows the problem instead.
23. The part being explained has a thin edge line (yellow outline) only while it is explained; nothing else
    is outlined. Outlines stay readable on silver parts and do not fill whole instanced meshes.
24. Every step's shot frames its own part clearly and large: in each frame of the step a viewer can say which
    part is being explained. A shot of only the fridge's side, or a wall of flow dots, fails.
25. No text outside the safe zones (x 54–886, y 202–1469 on 1080×1920) or overlapping other text. Chips,
    tags, arrows and the subscribe button do not cover the handles or the thing they point at.

## Ending
26. Last 2 s: red SUBSCRIBE pill plus a bell that rings when pressed ("SUBSCRIBED"), placed clear of the
    handles, while the camera keeps gliding slowly (no still end, no extra cuts).
27. The payoff line and the comment question are on screen with the voice.

## Channel rules
28. Brand and handles as on the channel page (top-left, both handles); none of its banned things appear
    (no mascot).

## Render (only after the owner says "render" or "approved" in the thread)
28b. **Native 30 fps frame-by-frame audit (owner, 12 Dec 2026):** Before rendering, scan all `duration × 30` frames at 30 fps (`0` errors, `0` flats, `0` freezes, `0` safe-zone issues) and visually inspect 30 fps contact strips of every panel lift-off, mechanism closeup, and physics transition (no tire/bar occlusion, no 1-frame snaps, real parabolic releases, open-front `DoubleSide` cutaway pipes cradling flow beads).
29. `render.mjs --approved`, frame count = duration × 30, and the voice mix (`audio-v*/mix.wav`) is muxed in:
    the renderer has no audio of its own. Save to `out/<channel>/<episode folder>/`.

## Ulagam Arivom only

Apply [the channel realism tests](../../../../.agents/skills/ulagamarivom-realism/SKILL.md). Cite the opening, contact and replay frames, compare the finish to EP28 V2, and record what remains clear on mute with labels hidden. A toy-like model, unreadable mechanism or physically broken contact means **FIX FIRST** even with a clean technical report.

**EP28 sewing machine is the bible (owner, 13 Dec 2026).** Put a contact sheet of the episode's frames beside frames pulled from `out/ulagamarivom/ep28-sewing-machine/ep28-sewing-machine-yt.mp4` and match its grammar:
- daylight context only for the opening, comparisons and the ending
- every mechanism shot in navy X-ray, with fixed parts as cyan glass, the moving parts solid brass or gold, and the background world removed
- hero parts and highlights magnified so they read at phone size (thick gold rings and edges, not hairlines)
- strong colour coding: one colour per role, saturation near EP28 (about 0.5), not a muted 0.3
- each leader ends on a small ring at the named part
- the ending goes back to the solid exterior, then subscribe and bell
A shot that keeps a mechanism in busy daylight where EP28 would go navy means **FIX FIRST**.

**X-ray must be crisp, not foggy (owner, 13 Dec 2026).**
- Use EP28's Fresnel rim glass: the `ghostShell` shader in `episodes/ulagamarivom/ep28-sewing-machine/mechanism.js`, also copied to `ep29-railway-points/xray.js`. Glass is almost clear in the middle with a bright cyan silhouette.
- Never use semi-opaque emissive cyan materials.
- No navy fog over the subject, at most a faint fog far away.
- Use EP28's radial navy backdrop.
- Use matte (Lambert) navy for floors and blocks, so low sun can't put a pale glare band across them.
- Keep only light lens blur in X-ray shots.

## Report format

```
# Director review: <project> (<date>) — independent | self-graded
Verdict: READY FOR OWNER | FIX FIRST
| # | Pass/Fail | Time | What is wrong | Fix |
Measured: brightness, crushed %, saturation, shadow tint, highlight warmth, % seconds changing
Still open: ...
```
