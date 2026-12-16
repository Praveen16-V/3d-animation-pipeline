# Ilan Frames Channel — Project Knowledge & Production Rules

This file documents the core production rules, style guidelines, sound design formulas, thumbnail requirements, and publishing workflows for the **Ilan Frames** YouTube Shorts channel.

---

## 1. Output & Folder Structure
- **Target Output Directory**: `G:\Youtube Channels\out\Ilan Frames\`
- Every episode must be packaged in a date-stamped folder:
  `G:\Youtube Channels\out\Ilan Frames\YYYY-MM-DD_EP##_<Title>\`
  Contains:
  - `video.mp4` (1080×1920 portrait, 30 fps, AAC 48kHz stereo, −14 LUFS, −2 dBTP)
  - `thumbnail.jpg` (Vertical 9:16 AI-generated illustration with bold headline text)
  - `Publish.md` (Title, description, tags, pinned comment, schedule)
  - `youtube.json` (Created automatically upon API upload with videoId and schedule)
- Also copy root convenience files:
  - `G:\Youtube Channels\out\Ilan Frames\ep##-<slug>.mp4`
  - `G:\Youtube Channels\out\Ilan Frames\ep##-<slug>-thumbnail.jpg`

---

## 2. Thumbnails: Always AI Generated with Bold Text
- **Never just extract a raw video frame for the final thumbnail.**
- **Workflow**: Generate with the `image-generator` subagent in the established Ilan Frames style (see EP05 and EP06 reference thumbnails).
- **Art Style**:
  - 2D flat cartoon cutout characters, thick dark-navy outlines, soft cel shading, warm rim lighting, comedic high contrast.
  - Thin black stick limbs, round pale faces, vibrant saturated colors.
- **Headline Typography**:
  - Two lines of chunky, rounded cartoon display font (Lilita One style), tilted at −3°.
  - **Line 1 (Top)**: Crisp White with thick dark black stroke (e.g. `"FIRST TIME FLYING..."`).
  - **Line 2 (Highlight)**: Oversized vibrant warm gold/yellow (`#FFD84A`) with thick black stroke and 3D drop shadow (e.g. `"INSTANT REGRET!"`).
- **Safe Zone Rule**:
  - Keep headline text strictly in the top third (between 10% and 28% of canvas height).
  - Keep the bottom 25% completely clear for YouTube Shorts' native mobile UI overlay (channel handle, title, audio pill).
- **Upload / Update Command**:
  ```bash
  cd "G:\Youtube Channels\publisher"
  python yt_thumb.py ilan EP##
  ```

---

## 3. Background Music & Sound Design
- **No Video Game / 8-bit Music**: Avoid basic chiptune/sine/triangle waves, slapstick ragtime xylophones, bouncy arcade upright bass, and toy sound effects (slide whistles, spring boings) which make the short sound like an arcade game.
- **Score Style**: Intense, high-stakes cinematic action / suspense thriller trailer score (typically 140–144 BPM, D minor):
  - Heavy cinematic taiko war drums & sub-bass drops
  - Relentless 16th-note driving spiccato/staccato strings (Hans Zimmer style ostinato)
  - Hollywood trailer low brass horn "BRAAAM" power chords
  - High-tension tremolo suspense strings and ascending risers
  - Massive cinematic trailer impact hits (sub-drop + orchestral stab + crash cymbal) on dramatic beats
- **Voiceovers**:
  - **Lion**: Cute, high-pitched cartoon "little animal" voice (Kokoro `am_puck` with ~1.16× pitch shift via `asetrate=24000*1.16,aresample=24000,atempo=1/1.16`).
  - **Caveman**: As of 2026-11-23 (skit format), cavemen SPEAK dialogue: short, punchy, casual modern slang lines that deliver real facts, lip-synced. Still exclude filler lines like "here we are" and random unmotivated screams. See `.claude/skills/cartoon-2d-in-3d/reference/hoodie-guy-study.md`.
  - **Dialogue Ducking**: Apply −8.0 dB dynamic music ducking under spoken dialogue for 100% speech clarity.
- **Seamless Loop Mastering**:
  - Final impact placed ~14 frames before the end to allow natural room decay.
  - Smooth 8-frame exponential fade-to-zero tail on the master track to guarantee **zero clicks or pops** when YouTube Shorts continuously loops.
  - Loudness target: **−14.0 to −14.5 LUFS**, True Peak ceiling **≤ −2.0 dBTP**.

---

## 4. Visuals & On-Screen Typography
- **Top Caption / Title**:
  - Display during the first 2–3 seconds as a hook (frames 0–45), then smoothly fade out by frame 60 so airborne action, drops, and characters have 100% unobstructed screen space.
- **Dialogue Captions**:
  - Avoid thought bubbles for spoken lines.
  - Use bold animated cartoon subtitles with dynamic pop-in (`pop(voiceFrame, 3)`), styled with `CINE_FONT`, off-white text (`#fff5d9`), and heavy black stroke (`#17141c`).
  - Place dialogue captions at `top: 68%–70%` to remain strictly above YouTube Shorts' bottom mobile UI overlay.

---

## 5. YouTube Publishing Workflow
- Publisher script: `G:\Youtube Channels\publisher\yt_publish.py`
- Package directory: `G:\Youtube Channels\out\Ilan Frames\YYYY-MM-DD_EP##_<Title>\`
- Dry run:
  ```bash
  cd "G:\Youtube Channels\publisher"
  python yt_publish.py ilan EP## --dry-run
  ```
- Upload & Schedule (scheduled for 7:00 PM IST on release date):
  ```bash
  cd "G:\Youtube Channels\publisher"
  python yt_publish.py ilan EP##
  ```
- Replace / update thumbnail:
  ```bash
  cd "G:\Youtube Channels\publisher"
  python yt_thumb.py ilan EP##
  ```

---

## 6. Channel Director & Animation Quality Standards
- **Channel Director Skill**: Always load `.claude/skills/ilan-director/SKILL.md` (mirrored in `.agents/skills/ilan-director/SKILL.md`) before scripting, animating, or reviewing any episode.
- **Installed Companion Skills** (`.claude/skills/` & `.agents/skills/`):
  - `cartoon-2d-in-3d` (core Remotion + R3F pipeline & safe zones)
  - `remotion-best-practices`, `remotion-captions`, `remotion-render` (from `remotion-dev/skills`)
  - `threejs-animation`, `threejs-geometry`, `threejs-lighting`, `threejs-materials`, `threejs-react-three-fiber` (from `CloudAI-X/threejs-skills` — always override with Remotion `useCurrentFrame()`, never `useFrame()`)
  - `motion-design` (from `LottieFiles/motion-design-skill` — Disney's 12 principles & 3-layer motion)
- **Quality Gate**: Every episode must pass Director Gate 1–5 (script/comedy timing, open-sky 3-plane depth + lighting moods, spring anticipation/overshoot + secondary motion, cel-shaded normal-extruded 3D heroes with layered 3D eyes, cinematic audio + comedy drop, and **100% shot-by-shot visual inspection of rendered stills**) before Studio preview. Never run `remotion render` until the user approves the Studio preview.
- **Format Pacing**: Single-twist visual slapstick Shorts target **20–25 s** (with a frame-0 curiosity contrast hook); multi-beat dialogue skits target **50–65 s**. See `ilan-director/SKILL.md` for full 3D rig, camera, acting, and audio pipeline learnings.


