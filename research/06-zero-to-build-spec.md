# 06 — Zero-to-Build Explainer: Screen & Format Spec (draft v1)

**Status:** draft for approval, 11 Dec 2026. Built from our 022 hit (8.5 lakh Instagram views) + the reference study (`04-reference-videos.md`). The Segment Zero 30 fps craft study (`05a`/`05b`) will add exact motion numbers in section 7.

---

## 1. Format at a glance

| Item | Old (022–025) | New standard |
|---|---|---|
| Length | 80–121 s | **60–75 s** (hard max 90 s) |
| Build steps | 6 | **4 steps + 1 surprise step** |
| Words (Tamil) | 230–300 | **~150–190** (at ~2.55 words/s) |
| New framing | every 10–14 s | **every 1.5–3 s** (~25–35 framings) |
| Camera | slides in and stops | **always moving** (≥ 70% of frames) |
| Character | none | **our mascot in every step** |
| Captions | none | **one Tamil word at a time** (A/B test vs none) |
| Assets | code primitives | **real 3D models from our library** |
| Light | flat daylight | **golden-hour key, soft shadows, depth of field** |
| Voice | Gemini `ta-in-assistant-3` | **same, unchanged** (see section 6) |

Why shorter: every top reference sits at 55–65 s, and each of our old steps lasted ~13 s on one slow shot. Fewer, faster steps keep the 022 structure but remove the dead time.

## 2. Beat sheet (70 s example, using the 022 train topic)

| Time | Beat | What's on screen | Voice (idea) |
|---|---|---|---|
| **0–3 s** | **Hook: the funny naive setup** | Mascot proudly plugs a home table fan's cable into a 130 km/h electric train. Subject + absurdity both in frame 0. 2+ motions by 3 s. | "வீட்டு ஒயரால 130 km/h ட்ரெயின் ஓடுமா?" |
| 3–7 s | **Naive attempt fails** | Train pulls away, cable snaps with sparks, red ✕, mascot sweat drop. | "அப்படியே முடியாது!" |
| 7–18 s | **Step 1** | ✕ problem (3 s) → part assembles (5 s) → proof it works (3 s) | "ஏன்னா… அதனால… இது OHE Wire." |
| 18–29 s | **Step 2** | same pattern; number chip (e.g. "1,000 kg") | "ஆனா தமிழ்நாட்டு வெயில்ல…" (local detail) |
| 29–40 s | **Step 3** | same pattern; x-ray mode if the part is inside | |
| 40–51 s | **Step 4** | same pattern | |
| **51–63 s** | **Surprise step** | "பலருக்கு தெரியாத விஷயம்!" — follow-the-energy camera (current glows blue through motor → wheels → rails → substation) | the twist people share |
| 63–70 s | **Payoff + loop** | Wide golden-hour shot of the finished machine running; final framing rhymes with frame 0 (same fan, now laughing at itself). Comment prompt in voice; small "Comment 👇" pill only in the last ~1 s. | "வாழ்த்துக்கள்… அடுத்தது என்ன மெஷின்? கமெண்ட் பண்ணுங்க!" |

**Inside every step (≈ 11 s, 4–5 framings):**
1. **Problem (≈ 3 s):** the failure happens on screen: red pulsing glow on the failing part, red ✕ chip, mascot reaction (hold 0.5–1 s).
2. **Fix (≈ 5 s):** the new part flies in / assembles with overshoot and settles; when the voice says "இது X", a label pops on the part.
3. **Proof (≈ 3 s):** it works: number chip ("25,000 V", "70 N"), checklist tick ✓, short whip-pan to the next problem.

## 3. Screen layout (1080 × 1920)

Existing safe zones stay: top 10.5% (202 px), bottom 23.5% (451 px), right 18% (194 px), left 5% (54 px).

```
┌──────────────────────────────┐  0
│   (YouTube top overlay)      │
├──────────────────────────────┤  202 px (10.5%)
│ ▶ உலகம் அறிவோம்        [chip]│  brandmark top-left · number chip / gauge top-right (inside right margin)
│ ✓ OHE Wire                   │  build checklist top-left (chips, ✓ green / ? amber)
│ ✓ Counterweight              │
│ ? Pantograph                 │
│                              │
│      FULL-BLEED 3D SCENE     │  hero object in the centre, mascot nearby
│      (always moving camera)  │  in-world labels sit ON the part, not in a box
│                              │
│         [ இது Pantograph ]   │  part-name pop on the spoken cue (~1.8 s)
│                              │
│          தண்டவாளம்            │  ← ONE-word caption, centre at 70% (y ≈ 1344 px)
├──────────────────────────────┤  1469 px (76.5%)
│   (YouTube bottom overlay)   │
└──────────────────────────────┘  1920
```

**Elements and rules:**

| Element | When | Style |
|---|---|---|
| Brandmark `▶ உலகம் அறிவோம்` | always | small, top-left (unchanged) |
| Hook title (2 lines) | 0–2.75 s only | white + yellow, outlined, upper quarter (unchanged) |
| **One-word captions** | whole video, from frame 0 | Noto Sans Tamil Black, 72–80 px, white, 5–6 px black outline + hard shadow, no box, `letter-spacing: normal`; one colour (keyword colour = A/B test) |
| Build checklist | from Step 1 | top-left chips: amber `?` while solving → green `✓` with a pop when solved |
| Number chips / gauge | when a number is spoken | small dark rounded pill, icon + big number, top-right inside safe zone, pops in over ~6 frames |
| Part-name label | on "இது X" | pill attached to the part, Tamil + English, ~1.8 s |
| Problem marker | when the problem is named | translucent red glow pulsing ~2 Hz on the failing part + ✕ |
| X-ray mode | for anything inside a machine | translucent cyan (~40%), key part yellow, white force/flow arrows |
| Comment pill | last ~1 s only | small; the ask is in the voice |
| **Never** | | progress bar, subtitle block, stat bar, English step pill, end card |

## 4. What the 3D world must look like

- **Real models, not primitives.** Train, pantograph, poles, insulators, Chennai buildings, trees: all from the asset library (made once, reused forever).
- **Mascot character** in every step: round-head explorer (from our brand art), with one role prop per topic (railway cap, hard hat, lab coat). Reacts, points, tries, fails, celebrates.
- **Light:** warm low golden-hour key from upper-left, long soft shadows, cool blue fill/sky. Chapter colour by time of day (e.g. the heat step = harsh noon orange; the surprise step = blue dusk with glowing current).
- **Depth:** shallow depth of field on close-ups, a blurred foreground object in ~1 of 3 shots, light haze in wide shots.
- **Accent rule:** one accent colour and the only glow effect reserved for the science "hero" (the current, the carbon strip).
- **VFX (toon style):** sparks, dust, smoke puffs and electric arcs in stepped colours (Wing It look), not realistic particles.

## 5. Camera & motion (summary; exact numbers in section 7)

- New framing every 1.5–3 s; nothing static for more than 4 s.
- Default move: slow eased push-in, ~5% scale per second. **No focus pulls** (Segment Zero never uses them; depth of field stays fixed per shot).
- Main transition: a continuous 3D **fly-to** (18–21 frames) or a **blur-cut whip** (9 frames). Dissolve 6 frames. White-out for time jumps.
- Machines get weight from gravity eases, impact dust and props reacting, not from camera shake.
- Mascot: snappy, not smooth. Instant face swaps, 3–4 frame gestures, holds of ~17 frames.

## 6. Voice (unchanged from the channel)

Exactly what episodes 022–025 use (`episodes/<id>/voice-settings.json`):
- Engine: Gemini TTS via `scripts/tamil_tts.py`, voice **`ta-in-assistant-3`** (warm female Tamil teacher), Edge fallback `ta-IN-PallaviNeural`.
- Style prompt: *"Calm, warm, crystal-clear conversational spoken Tamil (pechu tamizh) female teacher explaining smoothly at a brisk natural flow (~155 words per minute, ~2.55 words per second), crisp articulation, minimal pauses between clauses, never slow or overly dramatic"*.
- `speechTempo: 1.2`, `bedStyle: "calm"`, mastered to −14.5 LUFS.
- **10 Gemini keys:** the script already supports them: set `GEMINI_API_KEY` and `GEMINI_API_KEY_1` … `GEMINI_API_KEY_9` as environment variables. On a quota/overload error (HTTP 429/503) it moves to the next key automatically. Keys stay in environment variables, never in files.
- New: word-level timestamps from the final narration (WhisperX + Tamil alignment model) drive the one-word captions, label pops and ✕/✓ cues.

## 7. Animation craft numbers (measured on Segment Zero's top 10 at 30 fps)

Sources: [05a-segmentzero-craft-top1-5.md](05a-segmentzero-craft-top1-5.md), [05b-segmentzero-craft-top6-10.md](05b-segmentzero-craft-top6-10.md). Frames are at 30 fps; px at 1080 width. Flow under-reads the most blurred frames, so peak speeds are minimums.

**Transitions**
| Move | Frames | Shape |
|---|---|---|
| Fly-to (main transition) | 18–21 | one continuous 3D camera flight: accelerate 12–17 f to 35–60 px/f, stop in 2–4 f, keep drifting |
| Blur-cut whip | 9 | 1 f accel → 3 f streak blur (15–25% of width) → hard cut hidden in blur → 4 blurred f on new shot → 1 f settle |
| Whip-pan (general) | 8–14 | front-loaded: ease-in 1–5 f, peak 2–7 f (30–40 px/f), ease-out 3–9 f; next shot may land already moving |
| Sky-bridge | 33 | whip up 8 f → hold on empty sky 19 f (cut hidden) → whip down 6 f |
| Dissolve | 6 (4–8) | usually while the camera keeps moving |
| White-out (steam/flash) | ~15 | 2–3 up, 8–9 hold, 4–5 reveal; glint-to-white match cut 14 f |

**Camera**
- Push-in on every hold: **5%/s** (2–8), eased at both ends. Opening push-in ×1.55 easing out over 33 f.
- Punch-in: 30 f, ×2–4, ease-in-out. Reveal pull-back: 20–37 f, starts at full speed, half done by ~f9, ends 1.7–4× wider.
- Long continuous takes are allowed: some top videos use only 2–4 cuts in 60 s, travelling through one set (town, dollhouse cutaway) with 30–100 f eased moves. **Good fit for "inside the machine" tours.**
- Shake only for effort/impact (1–3 px/f, or one 2–3 px bump); explosions ±5 px for 6 f.
- No rack focus anywhere.

**Character (mascot)**
- Stiff capsule body, straight stick limbs, no squash and stretch.
- Face expressions swap in 1 frame (sometimes 2 f crossfade). Blink 2–3 f closed.
- Gestures 3–4 f, no anticipation; actions start 0–6 f before the matching word.
- Anger: pink tint ramps 6 f → snaps red 1–2 f → holds ~17 f → fades ~10 f.
- Walk cycle 12 f (stride ~23 f at slower pace). Jump airtime 14–15 f. Laugh: head rocks every 11 f.
- No lip-sync (at most a 2-shape mouth flap).

**Machines & props**
- Gravity drops ease in over 10–13 f. Impact dust starts 1 f after contact, grows ~40 f.
- Vibration shown through props (a sliding cup), not camera shake.
- Mechanism reveal: push into target 12 f → black 3 f → circular opening 6 f; a closing aperture takes 18 f.
- Hologram/x-ray: highlight or arrow pops first, then the object fades to cyan over 8 f (ease-out); characters stay solid.
- In-world props and signs appear fully in 1 frame. Counters tick every 2 f; icon rows stagger 2–3 f.

**HUD & captions**
- Chip pop: 6 f, ~35 → 80 → 100 → 105 → 100%.
- Captions: each word hard-swaps in ~1 frame before it's spoken. Some videos add a tiny settle (118 → 105 → 100% over 3 f). Use the 3-frame settle.

## 8. Decisions (11 Dec 2026)

1. **Length: 60–75 s.** Approved.
2. **Captions: on** (one Tamil word at a time).
3. **Mascot: create a new one, as a trial.** Concern raised: viewers want to see how the machine *really* works, so close-up working shots matter most. Plan: the mascot carries the hook, the failures and the reactions; the mechanism close-ups (x-ray, cutaways, flows) carry the explanation. Decide after the sample whether the mascot stays.
4. **First test:** a 10 s fridge sample with no voice (captions only) to judge the look.
