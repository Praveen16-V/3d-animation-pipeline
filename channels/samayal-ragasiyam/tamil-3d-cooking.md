---
name: tamil-3d-cooking
description: Build 30–45s viral Tamil 3D Cooking YouTube Shorts (1080×1920 @ 30 fps) in Remotion + Three.js / React Three Fiber (@remotion/three). Covers scroll-stopping food hooks, 3D exploded-view ingredient stacks, fast step-by-step South Indian/Indian cooking animations ("Hotel Style Sambar Secret", "Crispy Ghee Roast"), appetizing food materials/shaders, Spoken Tamil (பேச்சுத் தமிழ்) Gemini TTS narration, tactile cooking ASMR foley, and Tamil safe-zone typography.
---

# Tamil 3D Cooking Animation — Cooking Ragasiyam Craft Playbook

**Channel:** **Cooking Ragasiyam** (`@cookingragasiyam`, repo `Mindflat Films`, publisher key `mindflat`).
Every episode (both **YouTube Shorts** `1080×1920` @ `30 fps`, 30–45 s, AND **Long-Form videos** `1920×1080` @ `30 fps`) delivers a **fast-paced 3D viral recipe breakdown in Spoken Tamil (`பேச்சுத் தமிழ்`)** — built in our locked **Style #3: Paper Cut-Out 3D Diorama** aesthetic (real photographic food textures with crisp white die-cut cardstock borders, 12 fps stop-motion craft cadence on props inside smooth 30 fps camera moves, deep studio drop shadows on a warm South Indian vintage-tiled miniature kitchen, dashed cream cardstock Tamil recipe cards, and multi-shot animated cooking action).

Read [threejs-food-recipes.md](references/threejs-food-recipes.md) when constructing 3D cookware, ingredients, glossy liquids, crispy crusts, tadka particles, and steam shaders, and read `.claude/memory/cooking-ragasiyam-brand-and-style.md` for brand palette, logo/banner kit, and Ep20v2 lessons. Pair with `.claude/skills/video-director/SKILL.md` for timing discipline and `.claude/skills/director/SKILL.md` for Gate 1/2/3 checks.

---

## 1. Format Ranking & Content Pillars

| Rank | Format Key | Hook Formula | Example Episodes | Target Length |
|---|---|---|---|---|
| **1** | `hotel-secret` | *"ஏன் ஹோட்டல் `<Dish>` மட்டும் இவ்வளவு டேஸ்டா இருக்கு?"* (Home vs. Hotel secret paste/tadka) | Hotel Style Arachuvitta Sambar, Saravana-style Coconut Chutney, Degree Filter Coffee | 34–40 s |
| **2** | `crispy-roast` | Thermal/fermentation physics + texture close-ups | Crispy Ghee Roast, Madurai Kari Dosa, Fluffy Malligai Idli Batter Ratio | 30–38 s |
| **3** | `exploded-biryani` | 3D cross-section pot cutaway showing exact layering & dum steam | Bhai Veetu Mutton Biryani, Ambur Star Biryani, Dindigul Thalappakatti Masala | 38–45 s |
| **4** | `street-food` | High-energy tawa/parotta action + rhythmic kothu/flaky layers | Madurai Bun Parotta, Road-side Kalan Masala, Crispy Vazhakkai Bajji | 32–38 s |
| **5** | `sweet-mithai` | Glossy sugar/ghee transformation & caramelized sheen | Tirunelveli Iruttu Kadai Halwa, Ghee Mysore Pak Pores, Pal Payasam | 32–40 s |

---

## 2. The 4-Beat Viral Recipe Architecture (30–45 s @ 30 fps)

Never open with a slow kitchen establishing shot or "வணக்கம் நண்பர்களே". Every Short follows four tight beats:

### Beat 1 — Scroll-Stopping Appetite Hook (`0.0 – 3.0 s`)
- **Frame 0 (`f0`):** Hero dish fills **65–80% of frame width** in active motion (golden ghee roast lifting with rising steam, glossy sambar pouring over fluffy idlis, or 3D cutaway pot opening) + bold Tamil hook question + immediate sizzle/pour foley at `t = 0.0 s`.
- **Narrator Line 1:** Poses the curiosity gap in Spoken Tamil (*"ஹோட்டல் சாம்பார் மட்டும் ஏன் தெரு முனை வரைக்கும் மணக்குது தெரியுமா?"*).

### Beat 2 — 3D Exploded-View Ingredients Breakdown (`3.0 – 11.0 s`)
- Camera pulls/tilts into a crisp **3D Exploded Ingredient Stack** above the cooking vessel (`Kadai`, `Manchatti`, `Dosa Kallu`, or `Uruli`).
- 5–8 hero ingredients float in vertical or diagonal 3D tiers with gentle deterministic rotation/bobbing, snapping into view on each spoken word cue.
- Each ingredient displays a clean high-contrast pill (`1/6 துவரம்பருப்பு`, `2/6 சின்ன வெங்காயம்`, `3/6 புளி கரைசல்`...) and an on-screen counter (`INGREDIENTS 1/6 → 6/6`).
- Ends with a satisfying gravity drop / cascade into the vessel on the transition beat.

### Beat 3 — Fast Step-by-Step 3D Cooking + "The Secret" (`11.0 – 34.0 s`)
- **6–9 dynamic macro shots** (`2.0–3.2 s` per shot max; camera never stops moving):
  1. **Tempering / Tadka (`தாளிப்பு`):** Shimmering hot oil/ghee (`roughness: 0.08`), mustard seeds popping upward on parabolic arcs, curved green curry leaves & red chillies crisping with micro-splatter rings.
  2. **Roasting / Grinding / Batter Physics:** Dry spices toasting from pale tan to warm roasted brown (`interpolateColors`), mixer/stone-grinder vortex turning spices into velvety paste, or ladle spreading spiral dosa rings.
  3. **🔑 The Culinary Secret Beat (`~20–28 s`):** Spotlight shift + gold badge (`ரகசியம் #1 / HOTEL SECRET`) showing the exact game-changer (e.g., *freshly roasted coriander + fenugreek + coconut ground paste added in the final 3 minutes, never boiled to death*, or *casting water droplets on hot iron before pouring batter*).
  4. **Simmer & Aroma:** Procedural boiling bubbles rising and popping on liquid surface + layered translucent rising steam ribbons.

### Beat 4 — Glossy Payoff + Viewer Debate + Seamless Loop (`34.0 – 45.0 s`)
- **Hero Plating:** Slow-motion macro pour/garnish (fresh chopped coriander rain + a spoon of melted golden ghee hitting the hot dish).
- **Comment Hook:** Narrator + on-screen card asks a quick food preference question in Tamil (*"உங்களுக்கு இட்லி சாம்பாரா? பொங்கல் சாம்பாரா? கமெண்ட்ல சொல்லுங்க!"*) — exact match placed in `Publish.md` Pinned Comment.
- **Loop Seam:** Final 12–15 frames push/whip back into the exact framing and pose of `f0` so Shorts auto-replay feels seamless.

---

## 3. Remotion + Three.js (`@remotion/three`) Engineering Rules

1. **Stack:** `remotion` `4.0.530` + `@remotion/three` + `three` `0.186.1` + `@react-three/fiber` `9.8.2` inside `<ThreeCanvas width={1080} height={1920}>`.
2. **100% Deterministic Frame Math:**
   - **NEVER** use `useFrame()`, `Math.random()`, `Date.now()`, or `requestAnimationFrame`.
   - Compute every mesh position, liquid level, colour roast transition, bubble pop, mustard seed jump, steam UV offset, and camera orbit purely from `const frame = useCurrentFrame()` and `const {fps} = useVideoConfig()`.
   - Use a deterministic seeded PRNG (e.g., `mulberry(seed)` from `studio/src/ricks3d/rig/random.ts`) for particle layouts (`InstancedMesh` rice grains, spice specks, bubbles, coriander leaves).
3. **Appetite Lighting Setup (Never Flat Grey):**
   - **Warm Golden Key Light:** `directionalLight` (`#fff1d6`, intensity `2.2–2.8`, casting soft shadows) angled at `[3.5, 6, 4]` to catch food texture.
   - **Specular Rim / Backlight:** Warm-orange or cool-kitchen rim light (`[-3, 4, -3]`, `#ffb36b` or `#ffdcb8`, intensity `1.6`) BEHIND the pot/tawa — essential so rising steam glows and oil/gravy surfaces sparkle!
   - **Warm Fill / Counter Bounce:** `hemisphereLight` (`#fff8eb` sky, `#4a2c18` warm wood/terracotta ground, intensity `0.75`).
   - **Stove Flame Glow:** Point light (`#ff6a1a` or `#3b82f6` gas-blue + `#ff8c2b` pan bounce) pulsing subtly under the vessel.
4. **Windows GPU Render:** Always render and snap stills with `--gl=angle` (`studio/remotion.config.ts` sets `angle` + NVENC).

### Style #3 Paper Cut-Out Reusable Kit & Ep20v2 Production Rules (Mandatory for Ep21+)
Always build new episodes on top of the battle-tested Ep20v2 kit in `studio/src/cooking3d/` and `studio/src/episodes/ep20v2/Cinema.tsx`:
- **Reusable Modules:**
  - `studio/src/cooking3d/PaperDiorama.tsx`: `PaperSticker3D`, `PaperStoveFlames`, `PaperCaption`, `PaperSambarStream`, `stopStep`/`stopTime` (12 fps craft cadence inside 30 fps render).
  - `studio/src/cooking3d/paper/Card.tsx` + `cardTexture.ts`: Die-cut `Card` and `PhotoCard` with crisp white sticker borders and studio drop shadows.
  - `studio/src/cooking3d/paper/PaperKitchen.tsx`: `PaperKitchenSet` (warm cream South Indian tiles + teal floral + terracotta border), `KitchenLights`, `Flame`, `SteamCurl`, `step12`, `jit`.
  - `studio/src/cooking3d/paper/PaperHands.tsx`: `PaperHand` + `HAND_PTS` grip coordinates (side-view craft hands with wrist + colourful South Indian glass bangles).
  - `studio/src/cooking3d/paper/PaperLiquid.tsx`: `Uruli` with rim cut-out occluder so vegetables/ingredients sit inside the vessel rim.
  - `studio/src/cooking3d/paper/Tools.tsx` & `TopDown.tsx`: `BRASS_LADLE`, `TADKA`, procedural bubble/seed/shimmer/powder/ghee/sprig/ring textures, and overhead tabletop setups.
  - `studio/src/cooking3d/TamilUI.tsx`: `useTamilFont()` loading local `studio/public/fonts/NotoSansTamil.ttf` + `nfc()`.
- **Cinematic Layer (`ep20v2/Cinema.tsx` pattern — include in every episode):**
  1. **`<Preload />` ALL photo textures up front** via `useLoader(THREE.TextureLoader, staticFile(src))` so `Suspense` never triggers brown blank frames on cuts.
  2. **Full hands only:** Every hand enters cleanly from frame edge showing wrist + bangles—never floating disembodied fingertips.
  3. **Rim occlusion:** Mask simmering/dropped ingredients behind vessel rims so pieces stay strictly inside the pot/pan.
  4. **Glossy, readable food always:** Never render pale, matte, or empty interiors in any pot, pan, or bowl.
  5. **Craft polish:** Recipe-card page turns + `STEP 1/N..N/N` chips, dolly zoom on the `🔑 SECRET` reveal, miniature `TiltShift` blur, 3–4 frame `ImpactFlash` + `pictureScale` punch-ins (and scale-up edge cover during whip blur), `LightLeak`, and 3D-projected ingredient pills kept inside `x ≤ 950` (Shorts).
- **Locked Brand Palette (`Cooking Ragasiyam`):** Deep Spice Espresso `#2A160E`, Cream Cardstock `#FDF4E3`, Brass/Turmeric Gold `#E5A93C` / `#F7BC3E`, Sambar/Terracotta `#C84B21` / `#B85525`, Banana/Curry Leaf Green `#2D7A47`.

---

## 4. Spoken Tamil Narration (`பேச்சுத் தமிழ்`) & Audio Mix

1. **Write for the Tamil Ear (`பேச்சுத் தமிழ்`):**
   - Use natural, conversational everyday Tamil — warm, energetic, like a sharp chef friend sharing an insider kitchen secret.
   - **Good:** *"கடைசியா ஒரு ஸ்பூன் நெய்ல பெருங்காயம் தாளிச்சு கொட்டுனா... வாசனை சும்மா அள்ளும்!"*
   - **Bad (reject):** *"இறுதியாக ஒரு தேக்கரண்டி நெய்யில் பெருங்காயத்தைத் தாளித்துச் சேர்த்தால் நறுமணம் மிகுதியாக இருக்கும்."*
   - Keep culinary loanwords natural when Tamil speakers actually say them (*ஹோட்டல் ஸ்டைல்*, *நெய் ரோஸ்ட்*, *தம் பிரியாணி*), while naming classic Tamil ingredients warmly (*சின்ன வெங்காயம்*, *கறிவேப்பிலை*, *மல்லி விதை*, *வெந்தயம்*).
2. **Voice Generation (Audio Before Animation):**
   - **Primary:** `studio/tts/gemini_tts.py` (Gemini 3.8 Flash TTS with 5-key rotation `GEMINI_API_KEY.._4` + Gemini Transcribe word timestamps). Style prompt: *"Energetic, warm South Indian Tamil food storyteller on YouTube Shorts, crisp natural spoken Tamil pace (~195–210 wpm), mouth-watering enthusiasm on secret tips, zero dead air."*
   - **Fallback:** `studio/tts/tamil_voice.py` (`ta-IN-ValluvarNeural` / `ta-IN-PallaviNeural` @ 48 kHz with `studio_vocal_clean` DSP).
   - Cap inter-sentence pauses (`≤ 0.28 s`) so pacing never sags.
3. **Cooking ASMR Foley + Music Mix (`studio/public/epNN.wav`):**
   - Cooking Shorts live and die by **crisp diegetic foley**: hot oil sizzle bed, sharp mustard seed crackles (`tadka`), knife chop on wood, wet batter *shhhhh* across hot cast iron, bubbling gravy, metallic ladle clink, pressure cooker whistle.
   - Keep background music light and rhythmic (warm acoustic/percussive South Indian underscore ducked **−18 to −22 dB** under narration). No cheesy cartoon boings or cut whooshes.
   - Master final episode WAV to **−14 LUFS** (`loudnorm=I=-14:TP=-1.5:LRA=4`), matching video frame count exactly.

---

## 5. Tamil Typography & Shorts Safe Zones (`1080×1920`)

1. **Fonts (`@remotion/google-fonts`):**
   - Load **`Noto Sans Tamil`** (weights `700`, `800`, `900`) or **`Baloo Thambi 2`** / **`Mukta Malar`** for Tamil display hooks, karaoke/phrase captions, and exploded-view labels.
2. **Unicode Normalization (Critical for Tamil):**
   - Always pass Tamil strings through `.normalize('NFC')` and avoid splitting Tamil grapheme clusters (`Intl.Segmenter('ta', {granularity: 'grapheme'})`) if animating character-by-character — otherwise vowel signs (*கொ, கோ, கை, பி, ூ, ்*) detach from base consonants! Prefer **word-by-word or 2–3 word phrase pop-ins** synced to `timing.json`.
3. **YouTube Shorts Safe Zone:**
   - **Top keep-out:** `y < 192` (status/search bar)
   - **Bottom keep-out:** `y > 1480` (channel handle, Subscribe pill, video title)
   - **Right keep-out:** `x > 960` for `y > 800` (Like / Comment / Share / Remix stack)
   - Place main Tamil captions in the lower-third sweet spot (`y: 1260–1440`, centered `x: 100–960`) with dark rounded backdrop pill or thick `#1a0f0a` stroke + warm gold (`#ffd54f`) highlight on active keyword.

---

## 6. Verification & Packaging Workflow

1. **Script Gate (Gate 1):** Draft `episodes/epNN-<slug>/script.md` with 2–3 Frame-0 options + Spoken Tamil script → score Gate 1 → get Praveen's OK.
2. **Build & Contact Sheet (Gate 2):**
   - `npx --prefix studio tsc --noEmit -p studio`
   - `node tools/snap_sheet.mjs <CompositionId>` → inspect `director/sheets/<CompositionId>_sheet.jpg` (check all 20 frames, Tamil ligatures, safe zones, 3D food gloss/steam).
3. **Live Studio Preview:** Show the `Ship` cut in **Remotion Studio** with sound and wait for Praveen's approval.
4. **Render, AI Thumbnail & Upload Kit (only after Praveen says yes):**
   - Render `1080×1920` (Shorts) or `1920×1080` (Long-Form) @ `30 fps` with `--gl=angle`.
   - **2-Stage AI Thumbnail with Crisp Tamil Text:**
     1. Generate pure **Style #3 Paper Cut-Out 3D Diorama** art with `image-generator` (**ZERO text/letters** — AI models garble Tamil ligatures!), matching `thumbnail-refs/frame-000-hook.png` + `frame-616-secret.png`, keeping top ~28% clean/warm-dark for headline contrast and bottom ~15% clean for Shorts UI overlays.
     2. Composite bold Tamil hook text + crimson dashed `🔑 இந்த 1 ரகசியம்!` cardstock badge via **Headless Chrome (`chrome.exe --headless=new --screenshot`)** using local `studio/public/fonts/NotoSansTamil.ttf` and `studio/public/fonts/nunito-var.woff2` (native HarfBuzz Tamil shaping). Export as **JPEG (`quality=93`, strictly < 2 MB)** at `1080×1920` (Shorts) or `1280×720` (Long-Form).
   - **YouTube SEO Tags (460–495 / 500 char budget):** Pack **20–24 unique tags** mixing English dish searches, Tanglish (`recipe in tamil`, `seivathu eppadi`), Tamil script (`ஹோட்டல் சாம்பார்`, `இட்லி சாம்பார்`), and channel name **`Cooking Ragasiyam`** (never `Mindflat Films`). Validate YouTube API quote-adjusted length before saving/pushing: `sum(len(t) + (2 if ' ' in t else 0) for t in tags) + len(tags) - 1 <= 495`.
   - Package into `G:/Youtube Channels/out/Mindflat Films/YYYY-MM-DD_EpNN_<Slug>/` with `video.mp4`, `Publish.md` (**Title:**, **Description:**, **Tags:**, **Pinned comment:** in Tamil + English search keywords, YouTube language `ta`), `.srt`, `thumbnail-epNN-*.jpg` (< 2 MB), `thumbnail-prompt.md`, and `thumbnail-refs/`.
   - Upload defaults (`G:/Youtube Channels/publisher/channels.json`, key `mindflat`): language `ta` (title, description and audio), category **Howto & Style** (`26`), not made for kids, no altered/synthetic-realistic flag (stylised animation). Write `Category: Howto & Style` in `Publish.md`. Schedule: 6:00 PM IST weekdays, 9:00 AM IST weekends.
