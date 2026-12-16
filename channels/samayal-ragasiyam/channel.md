# Channel: Samayal Ragasiyam / Cooking Ragasiyam (சமையல் ரகசியம்)

Viral **Tamil 3D Cooking Animation** channel (`@cookingragasiyam`, publisher key `mindflat`) delivering fast-paced South Indian/Indian recipe breakdowns in **Spoken Tamil (`பேச்சுத் தமிழ்`)** using the locked **Style #3: Paper Cut-Out 3D Diorama** aesthetic.

Set up from `G:\Youtube Channels\Samayal Ragasiyam` (read-only reference — do not modify that folder). Local copies of `tamil-3d-cooking.md` and `IDEAS.md` live in this channel folder.

## Brand & Palette
- **Handle:** `@cookingragasiyam`
- **Locked Palette:**
  - Deep Spice Espresso: `#2A160E`
  - Cream Cardstock: `#FDF4E3`
  - Brass / Turmeric Gold: `#E5A93C` / `#F7BC3E`
  - Sambar / Terracotta: `#C84B21` / `#B85525`
  - Banana / Curry Leaf Green: `#2D7A47`

## Format & 4-Beat Viral Recipe Architecture
- **Canvas:** Shorts `1080×1920` @ `30 fps` (**30–45 s**) and Long-Form `1920×1080` @ `30 fps`.
- **Content pillars (ranked):**
  1. `hotel-secret` (34–40 s) — *"ஏன் ஹோட்டல் `<Dish>` மட்டும் இவ்வளவு டேஸ்டா இருக்கு?"*
  2. `crispy-roast` (30–38 s) — Thermal/fermentation physics & texture close-ups
  3. `exploded-biryani` (38–45 s) — 3D cross-section pot cutaway & dum steam
  4. `street-food` (32–38 s) — High-energy tawa/parotta action
  5. `sweet-mithai` (32–40 s) — Glossy sugar/ghee transformation
- **4-Beat Structure (never open with a slow kitchen establishing shot or "வணக்கம் நண்பர்களே"):**
  1. **Appetite Hook (`0.0–3.0 s`):** Hero dish fills **65–80% of frame width** in active motion + bold Tamil hook question + immediate sizzle/pour foley at `t = 0.0 s`.
  2. **3D Exploded-View Ingredients (`3.0–11.0 s`):** 5–8 hero ingredients floating in vertical/diagonal 3D tiers above the vessel (`Kadai`, `Manchatti`, `Dosa Kallu`, `Uruli`) with numbered pills (`1/6 → 6/6`), dropping into the vessel on the transition beat.
  3. **Fast Step-by-Step 3D Cooking + 🔑 The Hotel/Paatti Secret (`11.0–34.0 s`):** 6–9 dynamic macro shots (`2.0–3.2 s` max each; camera never stops). Tadka/tempering, roasting/grinding, spotlight shift + gold `ரகசியம் #1 / HOTEL SECRET` badge, boiling bubbles & steam.
  4. **Glossy Payoff + Comment Debate + Seamless Loop (`34.0–45.0 s`):** Slow-motion garnish/ghee pour, Tamil food-preference comment question (matched in pinned comment), final 12–15 frames push/whip back into frame 0.

## Look & Craft Rules (Style #3 Paper Cut-Out 3D Diorama)
- **Paper Cut-Out Diorama:** Real photographic food textures with crisp white die-cut cardstock borders, **12 fps stop-motion craft cadence** on props inside smooth 30 fps camera moves, deep tabletop drop shadows on a warm South Indian vintage-tiled miniature kitchen, dashed cream cardstock Tamil recipe cards (`STEP 1/N..N/N`).
- **Full hands only:** Every hand enters cleanly from frame edge showing full wrist + colourful South Indian glass bangles — never floating fingertips.
- **Rim occlusion & glossy food:** Mask simmering/dropped ingredients behind vessel rims so pieces stay inside the pot/pan. **Every pot, pan, and bowl must show glossy, readable food — never pale, matte, or empty interiors.**
- **Appetite lighting:** Warm golden key (`#fff1d6`), specular backlight/rim behind the pot (`#ffb36b` / `#ffdcb8`) so steam glows and oil sparkles, warm counter fill, pulsing stove flame glow. Never flat grey.

## Narration & Sound
- **Voice settings:** `voice-settings.json` in this channel folder (**Female `Kore`** via Gemini TTS, Spoken Tamil `பேச்சுத் தமிழ்`, never textbook Tamil).
- **Build voice:** `python .claude/skills/director/scripts/build_voice.py episodes/samayal-ragasiyam/<episode-id> narration.json`
- **Audio:** Spoken Tamil narration + tactile cooking ASMR foley (sizzle, mustard pop, pour, crunch), mastered to −14.0 LUFS.

## Layout, Metadata & Gates
- **Safe zones:** Keep 3D-projected ingredient pills inside `x ≤ 950` and Tamil captions inside safe area (`x 54–886`, `y 202–1469`).
- **YouTube tags:** Fill to **460–495 / 500** chars (counting quotes around multi-word tags + commas) using `Cooking Ragasiyam`.
- **Approval:** Hook & Tamil script → Gate A stills → Gate B browser preview. Never render final MP4 before owner approval.

## Episodes
- Source projects: `../../episodes/samayal-ragasiyam/<episode-id>/`
- Outputs: `../../out/samayal-ragasiyam/<episode-id>/`
