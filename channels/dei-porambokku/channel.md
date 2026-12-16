# Channel: Dei Porambokku (டேய் பொறம்போக்கு)

Tamil domestic slapstick comedy Shorts (`@deiporambokku`) built with 2D cut-out characters inside cartoon-shaded 3D Tamil domestic sets. Benchmark bar: Ricks Clips (continuous camera + immediate contradiction + causal escalation), opt-in Edgar Wright / *Hot Fuzz* rapid-cut montage bursts on sound, and classic Tamil domestic slapstick (Vadivelu / Nakkalites comic rhythm).

Set up from `M:\001 - My Youtube Channels\Dei porambokku` (read-only reference — do not modify that folder). Full local copies of `DIRECTOR-PLAYBOOK.md`, `style-guide.md`, `ideas.md`, and `qa-checklist.md` live in this channel folder.

## Brand
- **Top-left brand row:** Small YouTube icon + Instagram icon + `@deiporambokku` (~10% down from top). Must never obscure faces or captions.
- **Ending:** Hard exit on the final comic consequence. Zero subscribe cards, zero "comment below" outro drags.

## Format & Pacing
- **Canvas:** 1080×1920 at 30 fps.
- **Target runtime:** **14–22 s** for tight gag/twist Shorts (high loop/replay value).
- **Hook & comprehension:** Comic situation unmistakable within **0.0–2.0 s**; first voice/audio hook at **≤ 0.15 s** (first word at `0.1 s`, captions from frame 0). Never open with silent dark cold opens or generic small talk.
- **Camera:** Moving in **97–99% of frames** (slow push-in/drift + subtle handheld wobble). Almost no hard cuts in default episodes — use continuous camera flights/whips with motion blur and 8–12 frame dissolves. Hard cuts only on shock/deadpan punches or inside opt-in **≤ 3.5 s** `fast-cut-montage` bursts (`12–16f` shots, every cut on a hyper-real SFX).
- **Head close-ups:** Camera distance `1.7–2.2 m` at FOV `38–42°` (`1.5 m` only for crash-zoom punches). Strong DOF on close-ups.

## Characters & Sets
- **Hero:** **Pandi (`ilan`)** — messy hair, faded terracotta t-shirt, checked blue lungi, soft jaw-crescent stubble (never dots).
- **2D-in-3D construction:** Big off-white round/egg head (`#f8f3ea` / `#f6f3ec`) ~45% of height, thick black ink outline (~7 px at 1080p), minimal black expressive face (dots/dashes/wide circles, thick dash eyebrows), rounded bean torso with Tamil clothing (lungi, veshti, saree, rolled-sleeve shirts), thin black rubber-hose limbs, floor shadows, lit by scene mood light. Constant gentle sway/bob; lip-sync 4–5 mouth shapes.
- **Sets:** Cartoon-shaded 3D Tamil homes and streets with black ink outlines and dense domestic props (red-oxide floors, window grills, ceiling fans, steel almirahs, calendars, kolam). Use lighting shifts as a punchline (snap from dramatic/noir grade straight back to stark normal light + dead silence `≥ 0.3 s` on the reveal beat).

## Captions & Layout (1080×1920)
- **Captions:** 1–2 words per chunk, bold white with black outline and drop shadow, centred at ~70% height (`y ≈ 1344`), popping in on each spoken word (no chunk < `0.18 s`). Do not place captions over rapid-cut SFX bursts unless a line is spoken.
- **Safe zone:** Keep text inside `x 54–886` and `y 202–1469`.

## Narration & Sound
- **Voice settings:** `voice-settings.json` in this channel folder.
- **Language & voice:** Colloquial **Chennai Tamil** (`pechu tamizh`) via Gemini TTS (`Fenrir` for Pandi; cast voices in the source repo's `engine/cast.js`). Natural comedy sketch delivery, never a newsreader.
- **Build voice:** `python .claude/skills/director/scripts/build_voice.py episodes/dei-porambokku/<episode-id> narration.json`
- **Sound mix:** Mastered to **−14.0 LUFS** (`−14.5` to `−13.5 LUFS`), true peak `≤ −1.5 dBTP`. Cut all music/ambience to **dead silence (`≥ 0.3 s`)** right on the reveal snap, letting one tiny comedic SFX land cleanly. Never use copyrighted film BGM or movie clips.

## Targets & Approval
- **KPIs:** Stayed to Watch ≥ 60% (stretch 70%+), visual escalation every 0.5–1.5 s, zero staging/clipping errors.
- **Gates:** Hook → script & narration → Gate A look & shots → Gate B browser preview. No MP4 render before owner approval.

## Banned
Silent dark cold opens (> 2 s), mid-hook freeze cards, generic opening small talk, copyrighted film audio, graphic violence/gore (keep slapstick strictly cartoonish PG), static/cluttered staging, subscribe/outro drags.

## Episodes
- Source projects: `../../episodes/dei-porambokku/<episode-id>/`
- Outputs: `../../out/dei-porambokku/<episode-id>/`
