# Channel: Ilan Frames

Pixar/Shorts-grade English comedy animation combining 2D flat cartoon cutout puppets and sculpted cel-shaded 3D heroes inside rich 3D environments. Built around Disney's 12 principles of animation, cinematic trailer scores vs. dead-silence comedy drops, and razor-sharp visual punchlines.

Set up from `M:\001 - My Youtube Channels\Ilan Frames Youtube channel` (read-only reference — do not modify that folder). Full local copy of `production-rules.md` lives in this channel folder.

## Brand & Format
- **Canvas:** 1080×1920 at 30 fps.
- **Runtime:** **20–25 s** for single-twist visual slapstick gags (>100% APV); **50–65 s** for multi-beat fact/dialogue skits.
- **Hook (0.0–1.3 s):** Instant mid-action physical impact + bold two-line contrast top hook (`"HE PRAYED FOR RAIN..."` / `"BIG MISTAKE!"`) that fades out cleanly by frames 45–60 so the full screen is unobstructed.
- **Ending:** Razor-sharp facial/visual punchline button or seamless loop back to frame 0. Zero outro, zero subscribe card. Strictly PG cartoon slapstick.

## Animation & 3D Craft
- **Three motion layers:** Primary action (anticipation 2–4f → action 4–10f → overshoot/settle 6–10f), secondary overlap (head lags torso 2–3f, idle breathing ±1.5–2.5%, **brow-lead 2f early**, 3f emotion blinks), and ambient life (rain/splashes, dust, swaying foliage, eye glints).
- **2D cutout puppets + sculpted 3D heroes:**
  - 3D heroes use **one-piece vertex-sculpted geometry** (never glued-on primitive spheres), 4-band `MeshToonMaterial` cel-shading, **normal-extruded inverted-hull ink outlines** (`#152018` / `#17141c`), and **layered 3D spherical-cap eyes** (no equirectangular iris distortion).
  - Shoot long-snouted 3D characters at a charismatic 3/4 angle (`25°–35°`), never dead-on.
- **Cinematography & lighting:** Every shot has a camera verb (`push`, `pull`, `crane`, `orbit`, `whip`, `crash` + damped `shake`). Always stage 3 depth planes (foreground parallax, crisp midground hero, open sky/atmospheric background) and at least 2 distinct lighting moods per Short (key + sky fill + strong warm/cool rim). Median shot length `1.4–2.0 s`; any shot > 1.5 s needs ≥ 2 acting beats; identical consecutive frames < 2%.

## Captions & Safe Zones (1080×1920)
- **Dialogue captions:** Bold animated cartoon subtitles (`#fff5d9` off-white with heavy `#17141c` black stroke), pop-in on voice frame, positioned at `top: 68%–70%` (above Shorts bottom UI). Avoid thought bubbles for spoken lines.
- **Safe zones:** Keep faces and text outside top 10%, bottom 20%, and lower-right 12%; ground/props still fill 100% of canvas.

## Narration & Sound
- **Voice settings:** `voice-settings.json` in this channel folder (English punchy comedy delivery; Lion = high-pitched cute cartoon voice; Caveman = short casual modern slang).
- **Score:** Intense cinematic orchestral / trailer score (140–144 BPM D minor: taiko drums, spiccato strings, low brass hits) — **never 8-bit/arcade/toy music**.
- **The Comedy Drop:** Cut music hard to **dead silence** (tiny ambience only) right on the twist/reveal beat. Frame-exact foley within ±1 frame.
- **Mastering:** −8 dB music ducking under dialogue, **−14.0 to −14.5 LUFS**, true peak **≤ −2.0 dBTP**, smooth 8-frame exponential fade-to-zero tail for click-free looping.

## Thumbnails & QA
- **Thumbnails:** Always 9:16 AI-generated cartoon illustration (thick dark-navy outlines, warm rim light) with two-line −3° tilted chunky headline in top third (Line 1 white, Line 2 `#FFD84A` gold), bottom 25% clear.
- **100% Shot QA:** Inspect at least 1 keyframe still for EVERY shot before browser preview, and get owner approval before final MP4 render.

## Episodes
- Source projects: `../../episodes/ilan-frames/<episode-id>/`
- Outputs: `../../out/ilan-frames/<episode-id>/`
