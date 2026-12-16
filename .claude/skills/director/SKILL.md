---
name: director
description: >-
  Shared creative director for every video built with this 3D pipeline (all YouTube channels and Instagram).
  Use it BEFORE writing any scene or animation code (to get the owner's approval of the script, narration
  style, colours, object looks and shots) and AFTER animating but BEFORE any render (to review the browser preview). Use it whenever a new video, Short,
  reel, sample, scene or episode is being started, restyled, reviewed or about to be rendered, even if the
  owner does not say the word "director".
---

# Director

The director owns how a video looks and plays. The builder owns the code. Keeping those apart matters here:
earlier self-scored reviews passed weak visuals, and the owner then had to catch the problems.

There are three gates, in this order, and the owner approves each one:

1. **Hook, script and narration**, before any look work.
2. **Gate A, look and shots**, before animation.
3. **Gate B, preview review**, before render.

No animation code is written until the script sheet and Gate A are both approved, and nothing is rendered until
Gate B is approved. Words are cheap to change; a finished animation timed to the wrong words is not. The owner's approval is a message from the owner; a high review score
is not approval.

## Before any gate

For Ulagam Arivom only, read and apply [the channel realism skill](../../../.agents/skills/ulagamarivom-realism/SKILL.md) before visual planning, building or review. Include it in delegated briefs and independent review materials. Carry its visual evidence into both Gate A and Gate B.

For any other channel (`frame-zero-stories`, `nali-animations`, `dei-porambokku`, `ilan-frames`, `samayal-ragasiyam`, `topple-lab`, `one-rule-fights`), read `AGENTS.md`, `channels/<channel>/channel.md`, and its matching skill in `.claude/skills/<channel>/SKILL.md` (mirrored in `.agents/skills/<channel>/SKILL.md`) before Gate 1, and use `channels/<channel>/episode-template/` when present.

1. Read the channel page `channels/<channel>/channel.md` at the pipeline root (brand, audience, targets,
   banned things). For a new channel, copy `channels/_template/` to `channels/<channel>/` and fill in `channel.md` and `voice-settings.json`.
   Every episode has its own source folder under `episodes/<channel>/<episode-id>/` (copy `episodes/_template/` to start) and its own output folder `out/<channel>/<episode-id>/`. Create
   the output folder first and keep that episode's documents, previews and video there.
2. Read `research/00-LEARNINGS.md`, then the look standard `research/08-segmentzero-vehicle-look.md`.
   Layout and motion numbers are in `research/06-zero-to-build-spec.md` and `research/04-reference-videos.md`.
3. If an old rule in those files conflicts with the channel page, the channel page wins, because it records
   the owner's latest decisions (for example, Ulagam Arivom uses Episode 28 V2 selective X-rays and has no mascot).

## Hook, script and narration gate (first)

For Ulagam Arivom, begin with the channel's story selection review in `research/14-ulagamarivom-topic-and-hook-review.md`. Compare candidate premises and give a reasoned choice before writing the script. If the owner already chose the subject, compare angles within it. Keep the selection notes in the episode script sheet. Test the first frame and first Tamil line separately. Use the channel's Episode 28 V2 visual standard and spoken recap for production.

Start with the hook and get it confirmed by name. Offer three genuinely different hooks (a statement of a
strange action, a question, and a visual failure), each with the spoken line, what frame 0 shows and what
happens by 3 s, and recommend one. A general "script looks good" does not confirm a hook; if the owner has not
named one, ask. Write the rest of the script to follow the confirmed hook. If the hook changes later, confirm
it again before rebuilding frame 0.

Write `<episode folder>/script-sheet.md` from `references/script-sheet-template.md`: topic, hook, ending,
sourced facts, the full spoken script line by line with timing, the narration style (voice, tone, language,
speed), captions, music and sound, and the title and pinned comment drafts.

Show it to the owner and ask for approval of the script, the narration style and the other choices. Offer a
short voice sample of the hook if the channel's text-to-speech is available, because narration style is hard
to judge on paper. If the owner changes any line later, update the sheet and get that line approved before
re-timing the animation.

### Voice-over: match the channel's reference episode

Owners judge a voice-over by ear against their best episode, so copy that episode's whole sound, not just the
voice name. The channel page names the reference episode (Ulagam Arivom: episode 022).

- **Same tool and settings as the reference.** Use the shared voice engine (`engine/voice/tts.py`) and each channel's
  `channels/<channel>/voice-settings.json` (voice, style text, tempo, lead-in, background bed, accent cues, loudness).
  Do not build the narration with a hand-made ffmpeg mix. Run from the pipeline root:
  `python .claude/skills/director/scripts/build_voice.py <project> <narration.json>` (its header explains
  the `narration.json` format; it writes `<episode folder>/audio-v2/mix.wav`, `voice.mp3`, and `voice-check.json`).
- **Same line shape.** Write each step as one flowing line the way the reference does (for Ulagam Arivom:
  problem, fix, "இது <English part>", proof), not many short sentences.
- **No gaps between lines.** Each line's slot is its own speech length plus a short breath (about 0.2 s).
  The next line starts straight after. Never give lines fixed beat slots: a 4 s line in an 11 s slot leaves
  long silences the owner hears at once (fridge v1, 11 Dec 2026).
- **Voice first, then animation.** Build the voice, read the line and cue times from its `voice-check.json`,
  and time the beats, labels and chips to the spoken words. Do not stretch the voice to fit the animation.
- **Check speed** against the reference (words per second), and hear it in the preview with the picture.
  The preview's `<audio>` must play on Play and seek with the scrub bar; use a small MP3 with
  `preload="none"`, because a large WAV that preloads stalls the headless checker.
- **The render must carry the mix.** If the project's `render.mjs` writes video only, mux the voice mix into
  the MP4 at render time.

## Gate A: look and shot bible (after the script is approved, before animation)

Before building, read `references/build-lessons.md`: the camera, light, label, flow, ending and
trap fixes from past episodes, with starting values that already meet the Segment Zero look.


Write `<episode folder>/look-and-shot-bible.md` from `references/bible-template.md`:

- **Beat sheet** timed to the script, one row per beat, saying what visibly changes.
- **Colour script**: per beat, the mood, light, key colours and the single glow.
- **Object look cards**: for each hero object, the real thing it copies, the must-have small parts, the
  materials, and whether it is built in code or downloaded. Downloads need the owner's OK.
- **Shot list**: camera, framing, transition, on-screen chips and captions. Visuals come first: each step
  gets a shot that shows its own part clearly and large, and the camera keeps moving (slow orbit or push).
  Change camera position only where the subject changes in the voice; one slow continuous move per subject,
  no extra angles of the same thing (owner, 11 Dec 2026).
  Plan a literal visual for every phrase that names a thing, comparison or action, shown while it is said
  (fan in a box, wall trapping heat, hair beside the tube, bubbles boiling); list them in the shot list
  with their phrase times (owner, 11 Dec 2026). How we built them: `references/build-lessons.md`.
  Labels are for parts only, placed next to the part with a pointer line and a ring on it (owner, 11 Dec
  2026).

Then build only the frame-0 still and the climax still (`node engine/stills.mjs <project>`), show them in the browser preview (`node engine/server.mjs <project>`), and ask the owner
to approve. These two frames expose a wrong look while it is still cheap to change.

## Gate B: preview review (after animation, before render)

1. Run the checker from the pipeline root:

   ```bash
   node .claude/skills/director/scripts/review-frames.mjs <project>
   ```

   It writes `<episode folder>/review/sheet.jpg` (24 frames), `frame0.jpg` and `checks.json`, and prints a
   summary: page errors, determinism (parallel rendering depends on it), text outside the safe zones or
   overlapping, how much of the video is moving, and the longest still stretch. It renders frames in memory
   and never writes a video.

2. Get a fresh pair of eyes. Start one independent reviewer subagent that gets only the bible, the channel
   page, `references/review-checklist.md`, the sheet, `frame0.jpg` and `checks.json`, not the build
   conversation. It writes `<episode folder>/review.md`. If no subagent is available or the owner wants to
   save usage, review it yourself and mark the report **self-graded** at the top.

3. Measure the look and motion against Segment Zero (checklist item 14, `scripts/analyze.py`, `scripts/motion.py`)
   and put the numbers in the report.

4. Go through **every** item of `references/review-checklist.md` (script and voice, hook, pacing, look,
   reading, ending, channel, render) with a time for each failure. The owner asked that every lesson from
   past episodes is kept there; when the owner gives new feedback, add it to that checklist the same day.

5. Fix what fails, then run the checker again. Report what is still open honestly.

6. Show the live preview (`node engine/server.mjs <project>`, then its local address) with the sheet, and ask the
   owner to approve. Only after that approval run the shared renderer: `node engine/render.mjs <project> --approved`.

## What a project must provide

The shared server, checker, and parallel renderer rely on this (copy `episodes/_template/` to start):

- `episode.json` with `channel` and `episode`, so outputs and voice settings resolve automatically.
- `index.html` using `/engine/hud.css`, `/engine/preview.js`, and an importmap for `/node_modules/three/...`, with `#stage` at 1080×1920 and `<canvas>` created with `preserveDrawingBuffer: true` (`setupStage()` in `/engine/look.js` handles this).
- `scene.js` exposing `window.sceneReady`, `window.renderAt(seconds)`, `window.DURATION`, `window.FPS`, and `window.gpuInfo`. `renderAt` must give the
  same picture for the same time, whatever was drawn before.
- `data-hud="name"` on every on-screen text element (captions, chips, tags, handle badges).

Shared engine & assets live at the pipeline root (`engine/` and `assets/`); `samples/fridge-full` and `episodes/_template` are working examples.
