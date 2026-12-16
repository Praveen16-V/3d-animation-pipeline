# Channel: Frame Zero Stories

Tamil Shorts channel telling surprising true history in the **Segment Zero** visual language (copied visual language only — never their footage, frames, characters, music, scripts, or asset library). Avoid overlap with Ulagam Arivom's machine/engineering explainers; lean on surprising true history, forgotten events, and clever real-world stories.

Set up from `M:\001 - My Youtube Channels\namaku deriyathathu` (read-only reference — do not modify that folder). Reference Episode 1 ("எம்டன்") lives there under `work\2026-12-13-segment-zero-style\` (`emden-final.mp4`, `story-emden.md`, `scenes-emden.md`).

The shared director skill (`../../.claude/skills/director/`) handles approval gates, voice building, preview checking, and rendering. Channel-specific direction lives here, in `style.md`, and in `../../.agents/skills/frame-zero-stories/SKILL.md` (mirrored at `../../.claude/skills/frame-zero-stories/SKILL.md`). Where older pipeline research notes differ, this channel page and `style.md` win.

## Brand & Watermark
- **Channel name:** Frame Zero Stories (`frame-zero-stories`)
- **Watermark:** `@theframezerostories` — small white text (~66% opacity, `Montserrat, Catamaran` 700, 25 px, subtle drop shadow), switching cleanly between top-left (`left: 120px; top: 262px`) and top-right (`right: 96px; top: 214px`) across shots like Segment Zero.
- **Ending:** No CTA, no subscribe card, no follow prompt, no outro card. End on the payoff/callback word (~0.9 s before the end) with a sub-boom (~45 Hz) and an 8-frame fade to black (`8/30 s`).

## Format & Pacing
- **Canvas:** 1080×1920 at 30 fps.
- **Length:** ≤ 59 s (target ~55 s).
- **Camera:** Always moving (push-ins, tracking, cranes, orbits). New camera setup every **1.2–3.0 s** (target mean ~1.67 s; no shot longer than 3 s; first motion at 0.1 s).
- **Transitions:**
  - Whip-pans with heavy motion blur (~8-frame sub-frame accumulation via `stage.renderAccum`).
  - Short cross-dissolves (5–6 frames via `stage.renderLayers`).
  - Hard cuts on action and brief white flashes.
  - 8-frame fade to black at the end.

## Story Formula (Tamil)
- **Topic filter:** True stories that sound made up — surprising Tamil Nadu / Indian / world history with a concrete object, contradiction, or clever human act. Every fact must be verified and sourced on `script-sheet.md` (no unverified myths, no sensitive religious/communal claims). See `story-ideas.md` for the researched backlog.
- **55 s beat template:**
  1. **Hook (0–5 s):** Frame 0 starts mid-action/hook with a person doing something absurd or clever, or a surprising connection (e.g., `"யாரையாவது 'பெரிய எம்டன்'னு சொல்லியிருக்கீங்களா? அது ஒரு ஜெர்மன் போர்க்கப்பலோட பேரு!"`). First caption at 0.0 s, first motion at 0.1 s. No greeting, no intro, no channel name.
  2. **Stakes (5–14 s):** Who, when, and why it mattered.
  3. **The act (14–26 s):** Concrete steps shown literally in 3D.
  4. **Test / tension (26–32 s):** Escalation, danger, or close call.
  5. **Time skip / twist (32–36 s):** Unexpected turn or disguise/trick.
  6. **"ஏன் தெரியுமா?" / "காரணம்…" turn (36–46 s):** Hidden mechanism or clever reason (macro / hologram / cutaway world).
  7. **Reversal (46–50 s):** Consequence or climax.
  8. **Payoff + callback (50–54.3 s):** Tie back to the opening image/word; end on the punchline word and fade to black.

## Characters & World (Owner decision, 2026-12-14: simpler worlds)
- **Toon "ink-face" 3D characters** (`lib/toon.js`): Large cream sphere head (`#FFFAEE` neutral / `#FEEAAF` warm) with thick plum-black inverted-hull outline (`#2A232D`), 2D canvas brush-ink facial features swapped per expression, 3D outlined period costumes/hats, thin black stick limbs with small dark mitts/boots.
- **Simpler, sparse 3D worlds:** Keep the full recognizable Segment Zero layer (toon characters, golden-hour/night lighting, DOF + bloom + warm filmic grade + motion blur, always-moving camera, captions, cyan hologram boxes & dark pill labels, watermark) while building **sparse sets with few hero props**. Grow the reusable prop/material library in `lib/` episode by episode.
- **In-world infographics:** Cyan holographic wireframe boxes (`#6BD9D0`, edges `#92F7E6`, additive glow — `lib/holo.js`) and dark rounded pill labels (`#2B312C`, text `#DAFFEC`, icon `#D8B04D` — `lib/overlay.js`).
- **Look & lighting:** Presets in `lib/presets.js` and post stack in `lib/stage.js` (soft shadows, Bokeh DOF, UnrealBloom, warm filmic grade, sub-frame motion blur). See `integration-notes.md` for verified lighting/fog/shader fixes from Episode 1.

## Captions & Layout (1080×1920)
- **Fonts:** `Montserrat` 800 (Latin & digits) + `Catamaran` 800 (Tamil) via `font-family: Montserrat, Catamaran`. Local font files live in `fonts/`.
- **Style:** Fill `#FDFCFD`, outside stroke `14px #0D0908` (`-webkit-text-stroke: 14px #0D0908; paint-order: stroke fill`), all white (no highlight colour), 70 px Tamil (~74 px Latin), single line centred at `x = 540` in band `y = 1284–1394` (centre ≈ 1339).
- **Motion:** Scale-pop `110% → 100%` over ~2–3 frames (`0.085 s`), hard switch with no fade, hidden during pauses.
- **Words per card:** **1 Tamil word per card by default**; 2 only if both are short (≤ 620 px together, hard max 860 px; auto-scale down to min 60 px if one word exceeds 860 px). Never split or hyphenate a Tamil word.
- **Safe zone:** Keep faces/action in the upper 2/3 and all text inside `x 54–886`, `y 202–1469`. Nothing important below `y = 1650` (Shorts UI).

## Narration & Sound
- **Voice settings:** `voice-settings.json` in this channel folder.
- **Voice:** Gemini TTS `ta-in-assistant-3` (`gemini-3.8-flash-tts`, fallback `gemini-3.8-flash-lite-tts`; Edge fallback `ta-IN-PallaviNeural` at `+8%`). **Never use `ta-in-csagent-6`** (hallucinated long rambles).
- **Language & tone:** Spoken Tamil (`pechu tamizh`), never textbook Tamil. Crisp, warm, brisk conversational teacher flow (~155 wpm / ~2.55 wps).
- **Tempo & gaps:** `speechTempo: 1.2` (never above 1.2 — shorten the Tamil script instead). Gaps 0.25–0.32 s (default `0.28 s`), never > 0.6 s dead air.
- **Build voice:**
  `python .claude/skills/director/scripts/build_voice.py episodes/frame-zero-stories/<episode-id> narration.json`
- **Sound mix target:** −14 LUFS integrated, true peak ≤ −1.5 dBTP, LRA ≈ 2 LU. Beatless stereo cinematic pad 15–18 dB under voice (swells on first whip, brief drop-outs before big beats, +4 dB in tension half). Dense Foley-led SFX (~0.6/s): click on frame 0, whoosh only on whip-pans, 6–7 booms including a sub-boom (~45 Hz) on the final word, audio fades with picture over the last 0.25 s.

## Approval Gates
Hook → script and narration → Gate A look and shots → Gate B browser preview. No MP4 render before owner approves Gate B.

## This Channel's Files
| File / Folder | Purpose |
|---|---|
| `channel.md` | Channel rules, brand, format, voice, and workflow (this file) |
| `voice-settings.json` | TTS voice, tempo, gap, and loudness settings for `build_voice.py` |
| `style.md` | Full Segment Zero → நமக்குத் தெரியாதது measured style spec |
| `story-ideas.md` | Researched Tamil history episode backlog with sources |
| `integration-notes.md` | Three.js lighting, fog, bloom, and shader lessons from Episode 1 |
| `fonts/` | `Catamaran[wght].ttf`, `Montserrat[wght].ttf`, and OFL licenses |
| `lib/` | Reusable Segment Zero 3D modules (`core.js`, `stage.js`, `presets.js`, `toon.js`, `holo.js`, `overlay.js`, `fx.js`, `sky.js`, `sea.js`, `ship.js`, `sets.js`, `sets/`) |
| `episode-template/` | Starter episode (`episode.json`, `index.html`, `hud.css`, `scene.js`) compatible with `engine/server.mjs`, `engine/stills.mjs`, `review-frames.mjs`, and `engine/render.mjs` |

## Episodes
- Start a new episode by copying `episode-template/` to `../../episodes/frame-zero-stories/<episode-id>/` and updating `episode.json`.
- Source projects: `../../episodes/frame-zero-stories/<episode-id>/`
- Outputs (scripts, bibles, previews, audio, final MP4): `../../out/frame-zero-stories/<episode-id>/`

## Banned
Calm establishing shot at frame 0, greeting/intro/channel-name opening, textbook Tamil, subscribe/CTA outro card, static holds > 3 s, highlight colours in captions, splitting Tamil words across cards, `ta-in-csagent-6` voice, tempo > 1.2×, unverified historical claims.
