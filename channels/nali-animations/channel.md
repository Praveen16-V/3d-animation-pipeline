# Channel: Nali Animations

**Owner decision (11 Dec 2026): this channel follows the Segment Zero style exactly. Only the ideas are our own.** Topics and stories are Nali's, never remakes of Segment Zero's. Characters, sets and brand are built by us.

**Nali has its own skills** in `skills/` (nali-script, nali-look, nali-director). Read `skills/nali-look/SKILL.md` before any scene code. **Nali has its own copies of the shared director files** (see "This channel's own files"). Use those for Nali episodes, not the shared ones, which carry Ulagam Arivom's rules. This page also wins over the older research notes where they differ.

Set up from `G:\Youtube Channels\Nali Animations`. That folder's files and 68 existing episodes stay as they are. New episodes are made here, in this style.

## Brand
- Top-left badges: YouTube icon + `@nalianimations`, Instagram icon + `@nalianimations` (confirm; the brand guide's fallback is `@nali.animations`), small and quiet like Segment Zero's watermark. No Facebook badge. No channel name.
- Colours: Ink `#111A24`, Nali Yellow `#F6B821`, Cream `#F5EFE4`, Alert Red `#D8392D`.
- Fonts: Montserrat ExtraBold, lowercase as spoken, for captions (Segment Zero look); Outfit ExtraBold for titles and thumbnail words.
- Brand files: `G:\Youtube Channels\Nali Animations\out\brand\nali\`.

## Format
- 1080×1920 at 30 fps.
- Length: 55–65 s for a story with science; 25–40 s for one mechanism. (The older Nali episodes are 13–37 s.)
- 60 s beat sheet: 0–3 s strange action; 3–10 s context and stakes; 10–25 s a rival or authority mocks it; 25–45 s three counted escalation steps; 45–57 s the science shown as a cutaway or x-ray; 57–60 s a callback punchline.
- **Hook:** one statement, "He or she did one strange, specific, physical thing", and frame 0 shows exactly that. Voice and caption start at frame 0. Two or more visual events by 3 s.
- **Ending:** callback punchline, then a small red subscribe pill for the last 1–1.5 s while the shot keeps moving.

## Characters
- Flat 2D round-head characters in rich 3D worlds, role shown by one hat or prop. Near-black warm outline (about 3% of head width), tinted by the scene light.
- Rigid-capsule bodies, thin stick limbs, mitten hands. No squash and stretch.
- Whole-face expression swaps in 1 frame. No lip-sync. Acting starts 0–6 frames before its word.

## Camera and editing
- A new framing every 1.5–3 s. The camera or subject always moves; a slow push of about 5% per second on holds.
- Fly-to moves, blur whips, 6-frame dissolves for time or place changes, white flashes. Code the timings from the "Animation craft rules" tables in `../../research/05a-segmentzero-craft-top1-5.md` and `05b-segmentzero-craft-top6-10.md`.

## Explaining
- Opaque cutaways and the translucent cyan hologram/x-ray, with the key part in glowing yellow and force arrows.
- Particles with faces, HUD chips, a progress map, labels inside the 3D world, calendar or clock time skips, one 2 s everyday analogy.
- Every phrase that names a thing or action shows it while it is said.

## Look
- Targets in `../../research/09-segmentzero-light-colour-30fps.md`: brightness about 0.46, saturation about 0.41, crushed blacks 7% or less, warm highlights.
- Low warm sun, cool sky fill, haze, depth of field, motion blur, bloom on lights. No film grain, no vignette.
- One setting colour per video with one strong accent on the hero.
- Matte materials (`../../research/08-segmentzero-vehicle-look.md`); shared helpers in `../../engine/materials.js` and `../../engine/look.js`.

## Captions and layout
- 1–2 words at a time, lowercase as spoken with punctuation, swapped on the spoken word with no animation. White Montserrat ExtraBold ~84 px, thin dark stroke and soft shadow.
- Centre at 70% height (y 1344). The shared `hud.css` default is 1405, so override it per episode.
- Keep text inside x 54–886 and y 202–1469.

## Narration
- English (`en`). YouTube video, title and description language: `en`, not `en-US`.
- Speed: 4.0–4.4 words per second, as Segment Zero. Tune `rate` or `speechTempo` until `voice-check.json` shows it.
- Settings: `voice-settings.json` in this folder (Gemini 3.8 Flash TTS voice `Aoede`, the female voice Nali's recent hits use; Edge `en-US-AvaNeural` is the fallback. Confirm with a voice sample). Build with `python .claude/skills/director/scripts/build_voice.py <project> <narration.json>`.
- No reference episode yet; the first approved episode becomes it.
- Every fact is true and sourced on the script sheet. No gore or jokes about real victims.

## Approval
Hook → script and narration → Gate A look and shots → Gate B browser preview. No MP4 render before the owner approves Gate B.

## This channel's own files
| File | Replaces the shared |
|---|---|
| `skills/nali-director/SKILL.md` | `.claude/skills/director/SKILL.md` |
| `skills/nali-look/SKILL.md` | Nali-only: Segment Zero characters, sets, light, camera, captions (from `research/11`) |
| `skills/nali-script/SKILL.md` | Nali-only: topic filter, hooks, script shape from Nali's analytics |
| `skills/nali-director/references/review-checklist.md` | `review-checklist.md` |
| `skills/nali-director/references/build-lessons.md` | `build-lessons.md` |
| `skills/nali-director/references/bible-template.md`, `script-sheet-template.md` | the same two templates |
| `episode-template/` (`index.html`, `scene.js`, `hud.css`, `episode.json`) | `episodes/_template/` |
| `voice-settings.json` | `channels/_template/voice-settings.json` |

Start a Nali episode by copying `episode-template/` to `../../episodes/nali-animations/<episode-id>/`. The episode's own `hud.css` is served from its folder, so Nali's captions, handles and subscribe pill do not touch the shared `engine/hud.css`.

Still shared, because they are tools and not rules: `engine/` (server, stills, renderer, look and material helpers), `assets/`, and the scripts in `.claude/skills/director/scripts/`. Nali-only assets go in `assets/procedural/` and are registered in `assets/catalog.json` with `"channels": ["nali-animations"]`.

## Not built yet
The library has no characters, hologram mode, HUD chips with icons, progress map, whip blur or toon effects. These are needed before the first episode's Gate A. The starter scene has only a floor, a wall and three boxes. It was checked by rendering three still frames; no video was made.

## Episodes
- Source: `../../episodes/nali-animations/<episode-id>/`
- Outputs: `../../out/nali-animations/<episode-id>/`

## Open
- Voice (decide from a sample).
- Instagram handle.
- Posting time: the Nali notes say both 7:00 PM and 7:30 PM IST.
