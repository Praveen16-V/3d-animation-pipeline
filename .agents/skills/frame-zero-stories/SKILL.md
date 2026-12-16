---
name: frame-zero-stories
description: Use for Frame Zero Stories Tamil Shorts animation direction, scripting, modelling, lighting, camera work, captions, audio and preview review in this pipeline. Applies to new episodes, rebuilds and delegated shots for this channel.
---

# Frame Zero Stories visual & production direction

Work from the pipeline root, three levels above this folder. Follow [.claude/skills/director/SKILL.md](../../../.claude/skills/director/SKILL.md), [channel decisions](../../../channels/frame-zero-stories/channel.md), [Segment Zero Tamil style spec](../../../channels/frame-zero-stories/style.md), and [Emden integration notes](../../../channels/frame-zero-stories/integration-notes.md). Reference Episode 1 ("எம்டன்") lives read-only at `M:\001 - My Youtube Channels\namaku deriyathathu\work\2026-12-13-segment-zero-style\`. Never modify anything in that source folder.

## Starting a new episode

1. Check [story ideas](../../../channels/frame-zero-stories/story-ideas.md) or verify a new surprising true history topic (avoid Ulagam Arivom's machine/engineering niche). Every fact and number must be verified and sourced on `script-sheet.md`.
2. Copy `channels/frame-zero-stories/episode-template/` to `episodes/frame-zero-stories/<episode-id>/`, update `episode.json`, and create `out/frame-zero-stories/<episode-id>/`.
3. Follow the three Director approval gates in order: **Hook & script** → **Gate A look & shots** → **Gate B browser preview**. Never render an MP4 before owner approval of Gate B.

## Story & voice rules

- **Language:** Spoken Tamil (`pechu tamizh`), never textbook Tamil.
- **Structure (~55 s, hard max 59 s):** Hook at 0.0 s (person + absurd/clever act, no greeting or channel intro) → Stakes (5–14 s) → Act (14–26 s) → Test/tension (26–32 s) → Time skip/twist (32–36 s) → `"ஏன் தெரியுமா?"` / `"காரணம்…"` turn (36–46 s, macro/hologram/abstract reveal) → Reversal (46–50 s) → Payoff + callback (50–54.3 s).
- **Ending:** No CTA, no subscribe button, no outro card. Land the final callback word ~0.9 s before the end with a sub-boom (~45 Hz) and fade to black over 8 frames (`8/30 s`).
- **Voice:** Build with `python .claude/skills/director/scripts/build_voice.py episodes/frame-zero-stories/<episode-id> narration.json` using `channels/frame-zero-stories/voice-settings.json` (`ta-in-assistant-3`, `speechTempo: 1.2` max, gaps 0.25–0.32 s, never > 0.6 s dead air, never `ta-in-csagent-6`). Time animation to `voice-check.json`.

## Visual direction (Segment Zero Tamil style — simpler worlds)

- **Characters:** Use `channels/frame-zero-stories/lib/toon.js`. Large cream sphere head (`#FFFAEE` / `#FEEAAF`) with thick plum-black inverted-hull outline (`#2A232D`), 2D canvas brush-ink faces swapped per expression, 3D outlined period costumes/hats, thin black stick limbs.
- **Simpler worlds (owner decision, 2026-12-14):** Build sparse sets with few hero props while keeping the full recognizable Segment Zero layer (toon characters, golden-hour/night presets, DOF + bloom + warm filmic grade + motion blur, always-moving camera, hologram boxes/pills, captions, watermark). Reuse and grow `channels/frame-zero-stories/lib/`.
- **Stage & post stack:** Use `lib/stage.js` (`makeStage`, `setPreset`, `fitShadow`, `aim`, `setDOF`, `render`, `renderAccum`, `renderLayers`) and `lib/presets.js`. Call `renderer.compile(scene, camera)` early. Check `integration-notes.md` for fog density, bloom blowout, and ship/night lighting fixes.
- **Camera & transitions:** 1080×1920 at 30 fps. Always moving; new setup every **1.2–3.0 s** (mean ~1.67 s; no shot > 3 s; first motion at 0.1 s). Use 8-frame motion-blur whip-pans (`renderAccum`), 5–6 frame cross-dissolves (`renderLayers`), hard cuts on action, and brief white flashes.
- **Infographics:** Cyan holographic wireframe boxes (`#6BD9D0`, edges `#92F7E6`, additive glow — `lib/holo.js`) and dark pill labels (`#2B312C`, text `#DAFFEC`, icon `#D8B04D`).

## Captions, watermark & sound

- **Captions:** `Montserrat, Catamaran` weight 800, 70 px Tamil (~74 px Latin), fill `#FDFCFD`, `-webkit-text-stroke: 14px #0D0908; paint-order: stroke fill`, all white (no highlight colour), single line centred at `x = 540`, band `y = 1284–1394`. Scale-pop `110% → 100%` over ~0.085 s, hard switch, hidden during pauses. **1 Tamil word per card by default** (2 only if both short, ≤ 620 px; hard max 860 px; auto-scale down to min 60 px; never split a Tamil word).
- **Watermark:** `@theframezerostories` (white ~66% opacity, 25 px), alternating between top-left (`120, 262`) and top-right (`right: 96, top: 214`) across shots.
- **Sound mix:** Master to −14 LUFS, true peak ≤ −1.5 dBTP, LRA ≈ 2 LU. Beatless stereo pad 15–18 dB under voice (swells on first whip, brief drop-outs before big beats, +4 dB in second half). Dense Foley-led SFX (~0.6/s): click on frame 0, whoosh only on whip-pans, 6–7 booms including sub-boom on last word, audio fades with picture over final 0.25 s.
