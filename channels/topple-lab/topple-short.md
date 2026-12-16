---
name: topple-short
description: Make a complete Topple Lab (@topplelab) satisfying 3D physics YouTube Short for Praveen — idea + series choice from the channel strategy, Babylon.js animation in the studio, live preview, render, upload kit (Publish.md, thumbnail, pinned comment) and the ready-to-post folder. Use this whenever he asks for a new Topple Lab short/episode/video/idea, wants to redo or improve an episode, asks what to make or post next, or names a concept — even if he just says "next video".
---

# Topple Lab Short

Channel: **Topple Lab** (@topplelab, Studio id UCEuFvxRHQolsHP5k78-JvdA). Faceless, satisfying 3D physics Shorts, 1080×1920, 60 fps, built in **Babylon.js** in this repo. Praveen (non-technical, Thanjavur) gives concepts and wants an honest view of whether viewers will keep watching. Talk in short, plain sentences.

**Before every episode, read `references/craft.md` (§6 first: our 28 Nov 2026 channel review; then §4, the 15 Nov 2026 "3d simulation 2026" study, and §5, the 22 Nov 2026 kinetic fruit-slicing & 30/60 fps satisfaction study) and `references/lighting.md`** (the 9 Nov 2026 data benchmark, bright studio mandate, softbox/refraction/food lighting playbook, -14 LUFS audio mastering, close-up macro framing, and two core formats).

## 1. Idea & Format Selection

Formats are ranked by **our own channel results** (review 28 Nov 2026, `references/craft.md` §6). Our data beats competitor data: when they disagree, follow ours.

| Rank | Format | Our result | Title Template | Target Length | Core Hook |
|---|---|---|---|---|---|
| **1** | **Fruit Cut Ladder** | **43K median** (watermelon 45.6K, dragon fruit 40.8K) | "1 Cut vs 100 Cuts: ___ 🍉" | 18–25 s | Real fruit, cuts climb 1 → 2 → 4 → 10 → 100; open on the 100-cut fan; wet crunch ASMR (craft §5) |
| **2** | **Destruction Ladder** (glass / chocolate / crunchy targets) | 12–18K on glass & chocolate | "Which One Breaks ALL 10 ___?" / "What Speed Breaks All 10 ___?" 💥 | 15–18 s | 5 escalating hits on stacked targets that shatter or snap; slow-mo finale |
| **3** | **"Can X Lift / Wrap Y?" challenge** | 7–10K (duck wrap 9.9K, magnet 7.4K) | "Can a ___ Lift All 5,000 ___?" 🧲 | 15–18 s | One big yes/no question with a precise number; the answer lands at the end |
| 4 | Viscosity & Material Wrap | 3.7K median | "Which ___ Coats It Best?" 🍯 | 22–26 s | Thick glossy food fluids over recognisable objects. Use sparingly |

Mix: about every 2nd or 3rd upload is a fruit cut ladder (kiwi, pomegranate, orange, mango, pineapple, avocado, coconut). Fill the rest with rank 2–3.

**Retired (do not propose unless Praveen asks by name):**
- Endless loops: 3 tries, max 2.8K.
- One-variable ladders (softness, strings, growing ball) and marble/probability machines (bell curve, marble tune) from the 15 Nov study: 6 tries, all under 2.5K.
- "Which ___ would you pick?" choice videos (pillow, bath, car wash, soup): median 2.7K.
- Destruction on dull targets (ceramic plates 1.2K, light bulbs 2.3K): pick targets that give shards and crunch.
- Long videos and live streams: L02 408 views, LIVE01 1.5K. Wait until the channel is much bigger.

Rules:
- Propose 3–5 ideas from ranks 1–3, recommend one with our channel numbers as the reason.
- **Success gate (YouTube Studio):** a Short needs **stayed to watch ≥ 55%** and **average viewed ≥ 95%**. Every Short above 9K passed both. Design frame 0 for the first number (motion + recognisable object at once) and the length for the second (non-fruit videos over 22 s dropped to 65–70% viewed).
- Fruit cut ladders brought 67% of all subscribers; destruction ladders bring views but almost no subs.
- Titles: Clean question, under 50 characters, one emoji, **NO `#shorts` in titles**.
- Put a precise number in the title ("100 Cuts", "5,000 Steel Balls"). Never "Wait for the End" — the same video got 590K with a number title vs 114K with that one.
- Food and everyday materials (watermelons, light bulbs, caramel, honey, chocolate, waffles, rubber ducks) beat abstract 3D jargon.

## 2. Studio Build Rules (Babylon.js)

1. **Bright Studio Backdrops Only (`Y = 150–205`):** Use `pastel` (Pastel Sky `#E6F3FF` → `#9BC2F2`), `cream` (Warm Studio `#FAF3E8`), `slate`, or `mint`. Never pitch-black or dark navy/dim.
2. **Close-Up Macro Framing:** Main subject must fill **60–80% of screen width**. Use `stage.aimCamera` with subtle drift and impact punch-ins.
3. **Pacing:**
   - Fruit cut ladder: 18–25 s, telephoto macro, every round has approach → blade glide → peel-open rest → snappy rewind (craft §5).
   - Destruction ladder: 15–18 s. Fast cuts, big physics hits, escalating weights, slow-mo 5th round.
   - Viscosity line-up: 22–26 s (5 rounds × 4.5 s: drop 0.8s, viscous fold 2.3s, settled payoff 1.4s).
4. **Character:** Use the bright glossy **Articulated Dummy** (`studio/dummy.js`) in mango yellow `#FFD54F`. Never uncanny realistic humans.
5. **HUD:** Montserrat Black (900) with dark outline stroke and drop halo; kept high (above y ≈ 350).
6. **Audio:** Mastered automatically through `studio/recorder.js` to **`-14.0 LUFS` / `-1.5 dBTP`** with zero dead air. Use real recorded tactile foley samples.

## 3. Preview & Render

- Run studio via `node server.js` (port 5174). Open live preview for Praveen before rendering.
- Verify contact sheets (fps=1 tiled) for framing, brightness, and resolution.
- Render supersampled H.264 via NVENC using the studio RENDER button.

## 4. Packaging & Publishing

- Output folder in `G:/Youtube Channels/out/Topple Lab/<date>_EP<nn>_<slug>/`.
- Generate `EPxx_upload-kit.md` and `Publish.md`.
- Ask Praveen before uploading via `python yt_publish.py topple <ep>`.
