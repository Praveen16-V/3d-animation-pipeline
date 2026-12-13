---
name: nali-director
description: Nali Animations' approval gates (script, look, preview, render) for Segment Zero-style Shorts. Use for every Nali episode, with nali-script and nali-look. Not for other channels.
---

# Director: Nali Animations

Nali's own director. The Nali skills are `../nali-script/` (topics, hooks, script), `../nali-look/` (characters, sets, light, camera, captions — the Segment Zero rules) and this one (gates). For Nali episodes use these, `references/` here, and `../../episode-template/`. Never use Ulagam Arivom's rules here.

The shared **tools** are not copied; run them from the pipeline root: `build_voice.py`, `review-frames.mjs`, `analyze.py`, `motion.py`, `seconds-changing.py` (all in `.claude/skills/director/scripts/`), and the `engine/` server, stills and renderer.

The director owns how a video looks and plays. The builder owns the code. Self-scored reviews have passed weak visuals before, so the owner approves each gate.

Three gates, in this order:

1. **Hook, script and narration**, before any look work.
2. **Gate A, look and shots**, before animation.
3. **Gate B, preview review**, before render.

No animation code before the script sheet and Gate A are approved. Nothing is rendered before Gate B is approved. The owner's approval is a message from the owner in the thread; a high review score is not approval.

## Before any gate

1. Read `../../channel.md` (brand, format) and `../nali-look/SKILL.md` (the 8 laws).
2. Read `../../../../research/11-segmentzero-look-study-nali.md`, `05a-segmentzero-craft-top1-5.md`, `05b-segmentzero-craft-top6-10.md` and `09-segmentzero-light-colour-30fps.md`.
3. Copy `../../episode-template/` to `episodes/nali-animations/<episode-id>/` and create `out/nali-animations/<episode-id>/`. Keep that episode's documents, previews and video in the output folder.
4. Topics are Nali's own. Never remake a Segment Zero story.

## Hook, script and narration gate (first)

Offer three genuinely different hooks and recommend one:
- **A. A strange physical action, as a statement** ("He poured a ton of sand into a new locomotive."). This is the Segment Zero pattern and the default.
- **B. A question** everyone has had.
- **C. A visual shock or failure** first.

For each: the spoken line, what frame 0 shows (subject and stake together), and what happens by 3 s. A general "script looks good" does not confirm a hook; if the owner has not named one, ask. If the hook changes later, confirm it again before rebuilding frame 0.

Write `<episode folder>/script-sheet.md` from `references/script-sheet-template.md`, using the shape in `../nali-script/SKILL.md`. Offer a short voice sample of the hook, because narration style is hard to judge on paper. If the owner changes a line later, update the sheet and get that line approved before re-timing.

### Voice-over
- Shared voice engine and this channel's `../../voice-settings.json`:
  `python .claude/skills/director/scripts/build_voice.py <project> <narration.json>`
  It writes `audio-v2/mix.wav`, `voice.mp3` and `voice-check.json`. Never build the narration with a hand-made ffmpeg mix.
- **Speed 4.0–4.4 words per second**, the Segment Zero pace. Check `wordsPerSecond` in `voice-check.json` and tune `rate` or `speechTempo`.
- Each line is one flowing thought. **No gaps:** a line's slot is its speech plus about 0.2 s. Never give lines fixed beat slots.
- **Voice first, then animation.** Read line times from `voice-check.json` and time beats, captions and chips to the spoken words (acting 0–6 frames early). Do not stretch the voice to fit the animation.
- No reference episode yet. The first approved Nali episode becomes it.
- The preview's `<audio>` must play on Play and seek with the scrub bar (small MP3, `preload="none"`). The render must carry the mix.

## Gate A: look and shot bible (after the script is approved, before animation)

Read `references/build-lessons.md` first. Write `<episode folder>/look-and-shot-bible.md` from `references/bible-template.md`:

- **Beat sheet** timed to the script, one row per beat, saying what visibly changes.
- **Colour script**: per beat, the mood, light, key colours and the single strong glow.
- **Character cards**: each character's role prop or hat, colours, face set, and acting beats.
- **Object look cards**: for each hero object, the real thing it copies, the must-have small parts, the materials, and whether it is built in code or downloaded. Downloads need the owner's OK.
- **Shot list**: a new framing every 1.5–3 s, each with camera move, transition (fly-to, blur whip, dissolve, white flash), chips and captions. The camera never holds. Name the voice words that trigger each change.
- **Literal visual for every phrase** that names a thing, comparison or action, shown while it is said, with phrase times.
- **Explaining modes**: where the cutaway, hologram, particles, HUD chips, progress map, time skip and the 2 s everyday analogy go.

Check every shot against the 8 laws in `../nali-look/SKILL.md`. Then build only the frame-0 still and the climax still (`node engine/stills.mjs <project>`), show them in the browser preview (`node engine/server.mjs <project>`), and ask the owner to approve.

## Gate B: preview review (after animation, before render)

1. `node .claude/skills/director/scripts/review-frames.mjs <project>` writes `<episode folder>/review/sheet.jpg`, `frame0.jpg` and `checks.json`: page errors, determinism, text outside safe zones, how much is moving, the longest still stretch. It never writes a video.
2. Get a fresh pair of eyes if a subagent is available and the owner wants it: give it only the bible, `../../channel.md`, `../nali-look/SKILL.md`, `references/review-checklist.md`, the sheet, `frame0.jpg` and `checks.json`. Otherwise self-review and mark the report **self-graded**.
3. Measure look and motion against Segment Zero (`analyze.py`, `motion.py`, `seconds-changing.py`) and put the numbers in the report.
4. Go through **every** item of `references/review-checklist.md`, with a time for each failure. Add new owner feedback to that checklist the same day.
5. Fix what fails, run the checker again, and report what is still open.
6. Show the live preview with the sheet and ask the owner to approve. Only after that approval run `node engine/render.mjs <project> --approved`.

## What a project must provide
The shared server, checker and renderer rely on this (`../../episode-template/` has it):
- `episode.json` with `channel: "nali-animations"` and `episode`.
- `index.html` using the episode's own `/hud.css`, `/engine/preview.js`, and an importmap for `/node_modules/three/...`, with `#stage` at 1080×1920.
- `scene.js` exposing `window.sceneReady`, `window.renderAt(seconds)`, `window.DURATION`, `window.FPS` and `window.gpuInfo`. `renderAt` must give the same picture for the same time.
- `data-hud="name"` on every on-screen text element.
