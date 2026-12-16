# Dei Porambokku (டேய் பொறம்போக்கு) — Channel Director Playbook

**Role:** Living Creative Brain, Retention Bible & Quality Gate for **Dei Porambokku** (`@deiporambokku`)  
**Engine:** Maami Toonz v2 (2D cut-out characters drawn in code inside Three.js toon 3D sets, 1080×1920, 30 fps)  
**Benchmark Bar:** Ricks Clips (continuous camera + immediate contradiction + causal escalation) · Edgar Wright / *Hot Fuzz* (opt-in fast-cut montage bursts on sound) · Classic Tamil domestic slapstick (Vadivelu / Nakkalites comic rhythm)  
**Last Analytics Calibration:** 21 November 2026 (`out/episode-audit-2026-11-21/EP01-EP03-AUDIT.txt`, Episodes 01–03)

---

## 1. North Star KPIs & Verified Studio Baseline

### Verified Episode Benchmarks (Ep01–Ep03)

| Ep | Concept | Runtime | Views | Stayed % | Swiped % | APV / AVD | Likes | Subs | Director Diagnosis |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| **Ep01** | Sekar Uncle & job question at home | ~72 s | ~2.9K | **60.7%** | 39.3% | 56.6% (0:40) | **44** | **+4** | **Strongest Hook:** Immediately recognisable Tamil domestic irritation + clear Pandi vs. Uncle dynamic + readable acting. Lost viewers during mid-section heat rant (12–19 s) and closing comment CTA (68–71 s). |
| **Ep02** | Kolam Maavu crime-movie parody (`fast-cut-montage`) | 26.1 s | ~1.0K | **16.6%** | 83.4% | 51.1% (0:13) | 12 | +1 | **Anti-Pattern Warning:** 10.9 s silent dark montage + 2.2 s English `AGENT PANDI` freeze card = **13.1 s before the first voice**. Viewers swiped before understanding the domestic comedy. |
| **Ep03** | Temple "unmarried people" hundi | ~25 s | ~1.0K | **26.5%** | 73.5% | N/A | 8 | 0 | **Delayed Premise:** Dialogue started fast (`0.08 s`), but opening "Are you married?" was generic; the actual gag (unmarried donation box) took 5–8 s to decode. |

### Target Director Thresholds (Every New Short)
- **Stayed to Watch:** **≥ 60%** *(beat Ep01 baseline; stretch 70%+)*
- **Target Runtime:** **14–22 s** for gag/twist Shorts (tight, zero filler, high loop/replay value)
- **Comprehension Time:** Comic situation unmistakable within **0.0–2.0 s**
- **First Voice / Audio Hook:** **≤ 0.15 s** (first word at `0.1 s`, topic banner + captions from frame 0)
- **Visual Escalation:** Cut or clear visual/action beat on a sound every **~0.5–1.5 s**
- **Loudness:** **-14.0 LUFS** (`-14.5` to `-13.5 LUFS`), true peak `≤ -1.5 dBFS`
- **QA Gate:** `0` staging errors (`--v2 --overlaps`), 1 fps contact sheet inspected, **browser preview approved by owner before final MP4 render**.

---

## 2. Proven Winning Formulas vs. Banned Anti-Patterns

### Double Down On
1. **Instant Relatable Tamil Domestic / Cultural Premise:** Frame 0 puts Pandi inside an unmistakable, funny Tamil home/street situation (e.g., midnight intruder near the fridge, strict Appa/Amma/Uncle conflict, monsoon leave, bus change, FDFS).
2. **Immediate Stakes + Escalating Consequences:** Every beat makes Pandi's situation worse or raises the absurdity before the reversal.
3. **House Style (`docs/style-guide.md`) vs. Opt-In Montage (`.claude/skills/fast-cut-montage/SKILL.md`):**
   - **Default episodes:** Continuous camera motion (97–99% moving frames, `flight` / `whip` / `dissolve`, hard cuts only on shock/deadpan punches).
   - **Action/Parody bursts:** Bracket a **≤ 3.5 s** Edgar Wright / *Hot Fuzz* rapid-cut burst (`12–16f` shots, every cut on a hyper-real SFX) *inside* a clear premise hook and a deadpan lighting-snap reveal.
4. **Lighting Cue as Punchline:** Snap from dramatic/dark/noir grade straight back to stark normal light + dead silence (`≥ 0.3 s`) on the reveal beat.
5. **Visual Rewatch Density:** Pack the reveal frame with 3–5 clean, readable slapstick details (props, expressions, visual gags) so viewers loop the Short 2–3× to catch everything.
6. **End on the Punchline:** Hard exit on the final comic consequence. Zero subscribe cards, zero "comment below" outro drags.

### Banned Anti-Patterns (Instant Director Rejection)
- **Silent Dark Cold Opens (> 2 s without clear premise):** Never repeat Ep02's 13-second wait before the first voice. Even in a montage Short, Frame 0 must establish the exact comic stakes immediately (visual + 0.1 s voice + topic banner).
- **Mid-Hook Freeze Cards (`AGENT` cards in the first 10 s):** Never interrupt momentum with a 2 s text freeze before the viewer is hooked.
- **Generic Opening Small Talk:** Never waste seconds 0–3 on ordinary greetings (Ep03 lesson). Open mid-crisis or mid-absurdity.
- **Copyrighted / Film Audio:** Never use real movie BGM, film dialogues, or downloaded copyrighted clips. Always synthesise original beds/SFX (`ffmpeg aevalsrc` / `assets/make.mjs`) and Gemini TTS voices.
- **Graphic Violence / Demonetisation Risks:** Keep slapstick strictly cartoonish (Tom & Jerry / Vadivelu style). Use funny visual props, non-graphic pins/bumps, and comedic mosaic/censor gags rather than gore.
- **Static / Cluttered Staging:** Never leave characters clipping furniture, facing away during dialogue, or hidden behind props. Every episode must pass `docs/qa-checklist.md`.

---

## 3. Cinema Direction & Craft Standards (Dei Porambokku DNA)

- **Characters (`engine/cast.js`, `engine/v2/character2.js`):**
  - **Pandi (`ilan`)** is always the hero (messy hair, faded terracotta t-shirt, checked blue lungi, light stubble, `Fenrir` Chennai Tamil voice unless swapped for a special episode).
  - Off-white round head (`#f8f3ea`) with thick black ink outline, expressive minimal black face, rubber-hose limbs, floor shadows, lit by scene mood light.
- **Camera & Framing (9:16, 1080×1920, 30 fps):**
  - Head close-ups: `1.7–2.2 m` at `FOV 38–42°` (`1.5 m` only for crash-zoom punches).
  - Every frame carries the subtle `@deiporambokku` top-left brand row (`stage2.js drawBrand`) — never obscure faces or captions.
  - Captions: **1–2 words per chunk**, bold white with black outline, centred at ~70% height, synced via Gemini word alignment (`asr.js`), no chunk shorter than `0.18 s`. Never put captions over a rapid-cut SFX burst unless a line is spoken.
- **Sound Design:**
  - In `fast-cut-montage` bursts, **every cut gets a sound within ±2 frames** (hyper-real, close, louder than music).
  - Cut all music/ambience to **dead silence** (`≥ 0.3 s`) right on the reveal snap, letting one tiny comedic sound (blink, slide whistle, beep, click) land cleanly.
- **Pre-Render Director Gate (Mandatory Order):**
  1. `node engine/voice-scenes.js <ep>` (or `engine/voice.js <ep>`) -> verify every TTS clip has no spoken style tags (trim with `clip`/`trim.json` if needed).
  2. `node engine/render.js <ep> --v2 --overlaps --workers 4` -> fix until `episodes/<ep>/build/qa-staging.txt` has zero errors/bad overlaps.
  3. `node engine/render.js <ep> --v2 --qa --scale 0.25 --px 512` (or targeted `--stills`) -> visually inspect every beat & reveal frame.
  4. `node engine/render.js <ep> --v2 --timeline` -> open live browser preview (`engine/preview.html`) and **wait for owner approval before final MP4 render**.

---

## 4. Living Playbook Update Protocol

After every 2–3 published episodes:
1. Pull read-only YouTube Studio metrics (`Stayed %`, `APV %`, `Views`, `Subs`, retention drop timestamps) and append to Section 1.
2. Promote any pattern achieving **Stayed ≥ 60% & APV ≥ 95%** into *Double Down On*.
3. Log any pattern causing **Stayed < 40%** into *Banned Anti-Patterns* with its exact Frame-0/retention diagnosis.
