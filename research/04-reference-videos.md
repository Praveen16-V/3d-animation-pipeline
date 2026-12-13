# 04 — Reference Videos: Frame-by-Frame Study of Top Shorts (Ricks Clips, Segment Zero, Zelva, Zack D Films)

Researched 10 December 2026. 11 Shorts were downloaded with no login and no cookies, analysed at 30 fps, then deleted. Only the contact sheets in `ref-frames/` are kept. View counts are a snapshot from the research date.

**Goal.** Learn the craft (pacing, camera, captions, light, colour, story) of the best channels in our genre, and turn it into measurable rules for Ulagam Arivom 3D.

## Method (and its limits)

- **Choosing videos.** Each channel's Shorts tab was listed with `yt-dlp --flat-playlist`. View counts were then read for every Short (Ricks Clips 152, Segment Zero 44, Zelva 19) and sorted. **Zack D Films has 4,305 Shorts**, so only the **600 most recent** were read (uploads Aug–Dec 2026). Its top 2 are "top of the last ~4 months", not all-time.
- **Download.** 1080p is not offered, so every video is 608×1080 AV1. They were decoded on the GPU (`ffmpeg -hwaccel cuda`), resampled to 30 fps and re-encoded with NVENC for OpenCV. Zelva is natively **24 fps**; the others are 30 fps.
- **Measured per frame (OpenCV):**
  - **Hard cuts:** HSV content-difference spikes.
  - **Whip transitions:** eased optical-flow bursts that are 2.5× above the local baseline, at least 4 frames long, and peak above 15 px/frame at 1080p scale.
  - **Beats** = hard cuts + whips, at least 0.6 s apart.
  - **Camera moving %:** non-transition frames with mean flow above 1.5 px/frame.
  - **Caption swaps:** XOR changes in the bright-text-with-dark-edge mask in the 60–86 % height band.
  - **Palette:** k-means (k=8, Lab colour space) on 1 frame per second.
  - **Words/sec:** from YouTube auto-captions (`en-orig`).
- **Limits.**
  - The detectors are approximate. They **undercount** new framings inside one continuous camera move (Segment Zero "Tank trap" is the worst case), and on Zack's always-moving camera they can count a fast dolly as a whip.
  - I checked every number against the 2 fps timeline sheets by eye. Visually, a new framing comes every 2–3 s in all four channels.
  - Words per caption = transcript words ÷ caption swaps. Fade-ins on Zelva make it read slightly below 1.
- **Not done.**
  - **Instagram `maro_games_dev`:** yt-dlp marks its Instagram extractor as broken and fails without login ("Unable to extract data"), so it was skipped.
  - **Zack "How Electrical Outlets Work":** it has no captions and no auto-subtitles (music and SFX only), so there are no words/sec for it.
- **Tooling note for next time.** Avast's HTTPS scanning breaks yt-dlp's certificate check on this PC. `--compat-options no-certifi` makes yt-dlp use the Windows certificate store and fixes it, without turning verification off. Fetching subtitles for many videos in parallel triggers HTTP 429, so download one at a time.

## Videos studied

| Channel | ID | Title | Views | Length |
|---|---|---|---|---|
| Ricks Clips | VS1Z_Q-Klt8 | The Ancient Jar That Warned an Empire | 36.2 M | 64.8 s |
| Ricks Clips | 7xS87iActkU | Why Perfect Railroads Don't Work | 33.7 M | 65.2 s |
| Ricks Clips | 0m6G8pDtzNs | The Job Nobody Wants in Japan | 19.5 M | 60.5 s |
| Segment Zero | pesHEx2iVts | The Jar That Hid Two Nobel Prizes | 6.4 M | 60.1 s |
| Segment Zero | t62JpTmUGNs | Why Every Train Carries Sand | 4.8 M | 61.7 s |
| Segment Zero | v6CeIQoC_Po | Why Can't a Tank Crush This Czech Trap? | 4.5 M | 64.1 s |
| Zelva | TeyquR714aM | Why Millions Cheer A Real Killer | 3.3 M | 105.5 s |
| Zelva | J7AQB3W_VWY | He Paid To Feed His Killers | 2.5 M | 90.5 s |
| Zelva | RJj3416ss34 | How He Became California's First Millionaire | 1.9 M | 100.2 s |
| Zack D Films | 0BZ1C83I2R4 | How Electrical Outlets Work | 79.3 M | 24.2 s |
| Zack D Films | MSPVq-5sbCg | Toucan Gets A Custom Artificial Beak | 77.2 M | 37.8 s |

## Measured numbers (all 11)

| Video | Hard cuts | Whips | Beats | Median beat (s) | First beat (s) | Beats in first 10 s | Camera moving % | Words/s | Words per caption | Caption changes/s | Caption centre (% height) | Warm-pixel share | Mean brightness V / saturation S (0–255) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ricks · Jar | 9 | 9 | 17 | 1.9 | 0.7 | 6 | 73 % | 3.67 | 1.3 | 2.9 | 70 % | 0.56 | 142 / 102 |
| Ricks · Railroad | 10 | 15 | 23 | 2.4 | 2.5 | 3 | 89 % | 3.37 | 1.0 | 3.2 | 70 % | 0.58 | 158 / 122 |
| Ricks · Japan job | 3 | 14 | 17 | 2.7 | 0.0 | 4 | 93 % | 3.80 | 1.1 | 3.6 | 70 % | 0.25 | 174 / 110 |
| SZ · Nobel jar | 24 | 6 | 29 | 1.7 | 1.6 | 5 | 74 % | 4.40 | 1.4 | 3.2 | 70 % | 0.87 | 182 / 114 |
| SZ · Train sand | 17 | 10 | 27 | 1.7 | 3.6 | 3 | 91 % | 4.17 | 1.3 | 3.1 | 70 % | 0.43 | 120 / 85 |
| SZ · Tank trap | 3 | 8 | 11* | 2.5 | 4.1 | 3 | 93 % | 4.04 | 1.4 | 2.9 | 70 % | 0.56 | 134 / 78 |
| Zelva · Pistol Pete | 44 | 35 | 59 | 1.6 | 2.0 | 6 | 74 % | 2.82 | ~1–2 | 3.1 | 80 % | 0.46 | 134 / 114 |
| Zelva · Sultan dogs | 38 | 22 | 47 | 1.8 | 1.2 | 6 | 72 % | 2.80 | ~1–2 | 2.9 | 80 % | 0.43 | 163 / 134 |
| Zelva · Shovels | 56 | 24 | 61 | 1.5 | 0.2 | 9 | 66 % | 2.70 | ~1–2 | 2.7 | 80 % | 0.49 | 178 / 113 |
| Zack · Outlets | 1 | 7 | 8 | 2.1 | 0.3 | 4 | 99 % | none (no VO) | no captions | 0 | none | 0.24 | 121 / 110 |
| Zack · Toucan | 8 | 6 | 13 | 2.6 | 0.5 | 3 | 91 % | 3.04 | 2.4 | 1.2 | 78 % | 0.25 | 148 / 71 |

\* Detector undercount: by eye, the Tank-trap video gets a new framing every 2–3 s through continuous camera moves.

**Things that hold for all four channels:**
- Narration starts at **0.0–0.2 s**.
- Captions are on screen from **frame 0** and stay up for **90–100 %** of the runtime.
- The camera or subject moves in **66–99 %** of frames. There are almost no locked-off static shots.
- **No channel uses coloured keyword highlighting.** Captions are one colour throughout.

---

## Ricks Clips (13–36 M views)

Sheets: [first 3 s at 30 fps — Japan job](ref-frames/01-ricksclips-hook-first3s-0m6G8pDtzNs.jpg) · [2 fps timeline — Ancient Jar](ref-frames/02-ricksclips-timeline-2fps-VS1Z_Q-Klt8.jpg)

**Look.** White round-head 2D characters (dot eyes, one-line brows, small mouth, thin stick limbs, role shown by a hat or costume) are cel-shaded into **highly detailed, warmly lit 3D sets**: throne rooms, canyons, Japanese offices. Simple characters in a rich world keep the eye on faces while the set does the "wow".

**What they do well**
- **Hook = a strange action, shown literally in frame 0.**
  - Railroad: "He sawed gaps into a railroad every 39 ft." Frame 0 shows him sawing, with a train's headlight already coming at him from behind. The danger is in the same frame.
  - Japan job: frame 0 is a big red **FIRE** button. By f36 a hammer smashes it, and by f39 an ejector seat launches the worker.
  - That is **3 visual gags in the first 1.3 s**, each one a literal picture of the word being spoken.
- **Story template**, the same in all three videos:
  1. Strange action.
  2. "You see," plus the context.
  3. Authority or rival mocks him: "The whole court burst out laughing" / "his face goes purple."
  4. Time passes in counted steps: "In May… By July…"; "Weeks later… one night…"
  5. Disaster or vindication.
  6. The mechanism is shown last, as a cutaway: the pendulum inside the jar, the cross-section of earth layers with glowing faults.
  - **The science term itself is never said.** "Thermal expansion" never appears; you *see* the rails glow and buckle.
- **The science made visible.**
  - The rails change colour as they heat (purple → pink → yellow gradient) and the gaps shrink.
  - The jar's inside is revealed as an x-ray cutaway with a warm glow.
  - The finale is a ground cross-section in strata colours, with bright fault lines.
- **Lighting tells the time and the mood.**
  - Jar video: warm candle interior → sunrise god-rays when they drag the jar outside → blue moonlit night (comedy: frogs everywhere) → hazy morning ruins → sunset cutaway.
  - Warm-pixel share is 0.56–0.58 in the outdoor videos.
  - Lots of shallow depth of field and **blurred foreground objects** (the jar in the foreground, framing the emperor on his throne).
- **Camera.** It moves 73–93 % of the time. Fast eased **whip-pans of about 0.5 s, with heavy motion blur**, carry you between story beats in the same set (about 40–60 % of transitions). Hard cuts are kept for location jumps.
- **Acting.** Reaction faces are held for 0.5–1 s:
  - anger turns the whole face **purple**, with steam puffs;
  - sweat drops;
  - smug half-lid eyes.
  - Poses are clear silhouettes: arms up on the ejector seat, a hand on the chin.
- **Captions.**
  - **One word at a time** (1.0–1.3 words per caption, 2.9–3.6 changes/s).
  - Heavy grotesque font (Arial Black / Montserrat Black class), **white with a black stroke of about 5 px plus a hard drop shadow** (1080-wide scale).
  - Centred at **70 % of frame height**, cap height about 55 px on 1080×1920.

**Copy these:** a literal visual gag for each hook word; a counted time ladder; the mechanism shown as a cutaway in the last 10–15 s; heat shown as colour on the object; face colour-change for emotion; time-of-day lighting changes as chapter markers.

---

## Segment Zero (4.5–6.4 M views)

Sheets: [2 fps timeline — Nobel jar](ref-frames/03-segmentzero-timeline-2fps-pesHEx2iVts.jpg) · [2 fps timeline — Train sand](ref-frames/04-segmentzero-timeline-2fps-t62JpTmUGNs.jpg)

**Look.** Same family as Ricks Clips: 2D round-head characters in low-poly-but-rich 3D worlds (Copenhagen street, steam trains, Czech border). Colour is a bit more muted (S 78–114), but the **sun is low and warm** (Nobel jar warm share 0.87), with long soft shadows and autumn palettes.

**What they do well**
- **The same hook formula as Ricks Clips:**
  - "He poured a ton of sand into a brand-new locomotive."
  - "He set a steel star no heavier than a piano in the path of the Nazi tanks."
  - "When the Nazis marched into Copenhagen, a chemist hid two gold Nobel medals in a jar of acid."
  - The Nobel hook in the first 3 s: threat (marching soldiers, 0–1.5 s) → whip-pan → push-in to the chemist in a window (2.0 s) → a **red x-ray overlay reveals the hidden medals** (2.9 s).
- **Explainer modes** — this is their biggest lesson for us:
  - **Personified particles.** Gold atoms are sleepy yellow smiley balls ("zzz", "lazy"). Nitric acid is a red angry ball labelled HNO₃, hydrochloric acid a green one labelled HCl. Together they pry atoms loose one at a time. A whole chemistry idea, explained in about 12 s.
  - **Hologram or x-ray mode.** The object turns translucent cyan, the key part is highlighted in yellow, and **arrows show the force** (a tank climbing a hedgehog trap).
  - **HUD chips**, small dark rounded pills with an icon: "1 TON", "PAID", "HILL 1/2/3" with a mini route map, "GRIP ✗" / "GRIP ✓". They give the viewer a scoreboard.
  - **Labelled props** used as exposition: "AQUA REGIA HCl:HNO₃ 3:1"; a road sign "NO GOLD LEAVES GERMANY — PENALTY: PRISON".
  - **Time skips:** a calendar card flips APR 1940 → MAY 1945; a clock spins fast; seasons change from green to orange.
  - **Relatable analogy cutaway, about 2 s:** "running across a kitchen in socks" (wheel slip); stepping on a toy jack in the dark (why a hedgehog trap flips a tank).
- **Ending.** A callback one-liner from the winner: "Sorry, the sand is for the cat." / "Sorry, it's just a hedgehog." On the Nobel video, the final shot callbacks the soldiers who walked right past the jar. A "Subscribe for more" pill shows for the last ~1 s.
- **Pacing.**
  - **Fastest narration of the four: 4.0–4.4 words/s.**
  - Beats: median 1.7 s on the Nobel and Train videos.
  - Camera moves 74–93 % of the time.
  - White flash / light-leak frames are used as scene transitions on the trains video.
- **Captions.** Same style as Ricks Clips (white, heavy, black stroke + shadow, **1.3–1.4 words per caption, at 70 % height**). A small "Ø SEGMENT ZERO" watermark sits at the top right.

**Copy these:** personified molecules/particles; cyan hologram mode with yellow highlight and arrows; HUD chips and progress maps; labelled props instead of explaining aloud; calendar or clock time skips; one 2-second everyday analogy (Tamil home or street); a callback punchline.

---

## Zelva (1.9–3.3 M views)

(No sheet saved, to keep within 5. The style is 2D, but its cinematography lessons transfer to 3D.)

**Look.** Inked graphic-novel 2D: thick black outlines, hatching, grotesque expressive faces. Layered 2.5D camera moves with real depth of field and atmosphere. Strict **2–3-colour schemes**:
- salmon or pink skin and sky against **cobalt blue** shadows and walls;
- one accent: green coat, yellow gold;
- golden **sparkle** reserved for the "hero" object (gold dust).

Palettes measured:
- Shovels: `#ee929b` 27 %, `#4761a2` 18 %, `#c06b5b`, `#9aa1cc`.
- Sultan: `#cf6565`, `#4067ae`, `#1b4c95`, `#d5af5e`.

**What they do well**
- **The most "cinema" shot grammar of the four.** It cuts hardest: 38–56 hard cuts, median beat 1.5–1.8 s. It also uses every shot size:
  - extreme close-up of eyes;
  - point of view down a gun barrel at the lens;
  - over-the-shoulder;
  - low-angle hero shot;
  - insert shots of hands, coins, bottles;
  - wide shot with silhouettes against the sunset.
- **The hook is motion toward the lens.** The Sultan video tilts down from the condemned man to a dog that **lunges into the lens**. The dog's body wipes the frame as the transition (f43–f60).
- **Countdown structure:** "Two down, four to go… Three down… Five down, one left." The count builds escalation the viewer can track.
- **Twist ending tied to today:** "Today millions cheer for Pistol Pete… almost none know…"; "The real gold wasn't in the river."
- **Captions.** **Mustard yellow `#DFA802`**, heavy rounded sans, lowercase, about 2 px black stroke + shadow. Centred at about **80 % height**, 1–3 words, **fading** in.
- **Slower, story-driven narration:** 2.7–2.8 words/s with dialogue lines from characters. Length 90–105 s. That length is too long for our science topics.

**Copy these:** limited palette (warm skin or warm key vs cobalt shadows + one accent), with **sparkle VFX reserved for the hero object** (for us: the science "answer" object); varied shot sizes, with an extreme close-up on every big emotion; something lunging toward the lens as a transition; countdown escalation.

---

## Zack D Films (77–79 M views, genre benchmark)

Sheet: [2 fps timeline — Outlets](ref-frames/05-zackdfilms-timeline-2fps-0BZ1C83I2R4.jpg)

**Look.**
- Near-photoreal 3D: realistic humans and animals, PBR materials, soft global-illumination light.
- **Seamless cyan studio-gradient backdrops** (`#78acbd`, 35 % of the toucan frames) for "process" steps.
- Heavy shallow depth of field.
- Cooler palette (warm share only 0.24–0.25), low saturation (S 71) on the toucan video.

**What they do well**
- **Shortest videos: 24–38 s.** One mechanism per video.
- **Fantasy "how it works" world.** "How outlets work" pushes the camera *through* the wall socket into a miniature room. Inside, a cowboy whips a hamster on a wheel → a generator → **blue electric arcs travel the cable** → the phone shows a charge of 25 %. It has no narration and no captions; the gag carries the whole video.
- **One continuous camera journey.**
  - The camera is moving in **99 % of frames**.
  - There is only **1 hard cut**. Everything else is fly-through, push-through and whip.
  - It **follows the energy** from source to destination.
- **Pain or problem highlight.** On the toucan video a translucent **red glow pulses on the injured beak** as the club hits, so you instantly see *where* the problem is.
- **Process ladder.** Scan → compare to a healthy beak → CAD wireframe on a monitor → 3D print (green supports) → glue and pin → eats fruit again. Each step gets about 2.5 s on screen (median beat 2.6 s).
- **Captions** (toucan): smaller **white text with a soft shadow, no heavy stroke**, 2–3 words, at 78 % height. Narration 3.0 words/s.
- **Loop.** The video starts mid-action ("It swung down and smashed…") and ends on the happy result. That makes it feel replayable.

**Copy these:** "follow the X" continuous camera through the inside of a thing (electricity, water, blood, heat); a red or orange glow on the problem area; a clean gradient studio backdrop for step-by-step process shots; 25–40 s for single-mechanism topics.

---

## Rules for Ulagam Arivom

These rules are distilled from the 11 videos. Numbers come from the tables above. Where the channels differ, the rule follows **Ricks Clips and Segment Zero**: same character style, closest to our explainer format, and the highest views among the four reference channels.

### Length and pacing
1. **Length:**
   - **55–65 s** for story-plus-science topics (Ricks Clips and Segment Zero: 60–65 s).
   - **25–40 s** for a single "how X works" mechanism (Zack: 24–38 s).
   - Never above 70 s. Zelva's 90–105 s only works for drama.
2. **New framing every 1.5–3.0 s** (median beat measured 1.5–2.7 s). **No framing is held longer than 4 s unless the camera is moving.** That gives about **20–30 beats per 60 s**.
   **Owner override (11 Dec 2026):** do not add camera angles inside one subject. Change camera position only when the voice moves to a new part or idea; keep each subject in one slow continuous move.
3. **The camera is always moving.** At least 70 % of frames should have camera or subject motion (measured 66–99 %). The default is a slow push-in of 2–5 % scale per second. A locked-off shot is used only for a gag or reaction hold, and only for 0.5–1 s.
4. **Transitions:**
   - Use **eased whip-pans of 0.3–0.6 s with motion blur** between beats in the same set. These are about half of all transitions.
   - Use **hard cuts** for location jumps.
   - Use a **white flash of 2–4 frames** for time jumps.
5. **First 3 s:**
   - narration and caption start at **frame 0**;
   - at least **2 visual events** by 3.0 s (push-in, whip, prop gag, x-ray reveal);
   - the subject **and** the stake are both in frame 0 (the train behind the man sawing the rail; soldiers + chemist + hidden gold).

### Narration and script
6. **Opening line pattern:** "He/She [did one strange, specific, physical thing]." It is **one sentence, no question**, and frame 0 shows exactly that action. In Tamil, for example: "இவர் புது ரயில் இன்ஜினுக்குள் ஒரு டன் மணலை கொட்டினார்."
7. **60-s beat sheet** (Ricks Clips / Segment Zero template):

   | Time | Beat |
   |---|---|
   | 0–3 s | Strange action |
   | 3–10 s | "இதோ பாருங்க…" ("You see…") context and stakes |
   | 10–25 s | A rival or authority mocks it |
   | 25–45 s | Three counted escalation steps (Hill 1/2/3, May → July, Day 1/5/10) |
   | 45–57 s | **The science shown as a cutaway or x-ray** — don't name the jargon, *show* it |
   | 57–60 s | A callback punchline line from the winner |

8. **Speed:**
   - English references run at 3.4–4.4 words/s (about 230–260 words a minute).
   - For Tamil, target **5–6 syllables per second** (roughly 2.3–2.8 Tamil words/s, since Tamil words are longer).
   - Measure it on the final TTS track.
9. **One everyday analogy insert of about 2 s per video** (Segment Zero's socks on a kitchen floor). Use Tamil-home or street analogies: a wet bathroom floor, a pressure cooker, a bus pulling away.

### Captions
10. **1 word per caption** (at most 2 short words). That is **about 3 caption changes per second**, in sync with each word (measured 2.7–3.6 changes/s, 1.0–1.4 words per caption).
11. **Position:** caption centre at **70 % of frame height** (y ≈ 1344 px on 1920). Max width 80 % of the frame.
12. **Style:**
    - heavy Tamil font at weight 800–900 (Noto Sans Tamil Black / ExtraBold);
    - **72–80 px on 1080×1920**;
    - **white `#FFFFFF`**;
    - **5–6 px black stroke + hard drop shadow** (4 px offset down-right, 60 % black);
    - **one colour, no keyword highlighting** — none of the four channels use it;
    - no box behind the text.
    - Alternative (Zelva look): mustard yellow `#DFA802` with the same stroke.
13. Captions stay on **100 % of the runtime**. Small channel watermark top-right at about 20 px and 60 % opacity (as Segment Zero does).

### Character and acting
14. **Simple character, detailed world.** Flat round-head characters with an outline, in richly modelled, warmly lit 3D sets. A role is shown by **one prop or hat**.
15. **Hold every reaction 0.5–1.0 s** (15–30 frames) on a clear face. Emotion symbols:
    - anger: the face turns red or purple, with steam puffs;
    - fear: a sweat drop;
    - shock: a sudden zoom to an extreme close-up.
    - One extreme close-up per big emotion (Zelva).

### Making science visible (the core of our channel)
16. **At least one "explainer mode" per video:**
    - **(a) x-ray or hologram:** translucent cyan `#4FD0FF` around 40 % opacity, key part in yellow `#FFD23F`, white arrows for force or flow;
    - **(b) personified particles:** molecules, electrons or heat with faces and moods;
    - **(c) colour-coded property:** heat glows purple → pink → yellow as temperature rises;
    - **(d) cutaway or cross-section reveal** in the last 15 s.
17. **"Follow the X" camera** (Zack). For energy, water, blood or signal topics, one continuous camera move travels with the thing from source to destination. Use **glowing particles or arcs** for invisible flows.
18. **Problem highlight:** a translucent red or orange glow pulsing at 2 Hz on the broken or hot or failing part as soon as the problem is named.
19. **HUD chips** for numbers and progress: small dark rounded pills with an icon and a big number ("1 டன்", "100°C", "HILL 2", "✗ / ✓"), top third of the frame, popping in over 6 frames. **Labelled props and signs** instead of saying numbers aloud.
20. **Time skips:** a calendar card flip, a fast-spinning clock, or a palette change (green → orange season, day → night).

### Lighting and colour
21. **Key light:** warm low sun (golden hour, colour temperature about 3,500–4,500 K) from upper-left or side. Long soft shadows. Cool blue fill or sky.
    - Target **about 45–60 % warm pixels** across the video (Ricks Clips/Segment Zero outdoor: 0.43–0.87).
    - Saturation **S ≈ 100–120 / 255**, brightness **V ≈ 140–180 / 255**.
22. **Use time of day as chapter colour:**
    - interior warm practical lights (candles, lamps) for the setup;
    - **blue moonlight night** for the problem or comedy;
    - sunrise or sunset god-rays for the turning point.
23. **Limited palette per scene:** one warm main colour, one complementary cool shadow colour (cobalt or teal), plus **one accent reserved for the science "hero" object**, which also gets the only sparkle or glow VFX (Zelva's gold).
24. **Depth:** shallow depth of field on every close-up, a **blurred foreground object** in 1 of every 3 shots, and light haze or fog in wide shots.
25. **Process shots** (steps of a mechanism): a seamless gradient studio backdrop (cyan `#78ACBD` to white) so only the object reads (Zack).

### Ending
26. **Last 3 s:**
    - a callback punchline, or a twist tied to everyday life today;
    - the final image rhymes with frame 0, so the loop feels natural;
    - an optional "Subscribe" pill for the last 1 s.
    - Do not use an end card or a black outro.

## Sources

- Videos: https://www.youtube.com/shorts/{ID} for each ID in the table above.
- Channels: https://www.youtube.com/@RicksClips3000 · https://www.youtube.com/@segmentzero · https://www.youtube.com/@ZelvaStudio · https://www.youtube.com/@zackdfilms
- Scripts used (scratchpad, not kept): `analyze.py` (shots, flow, palette, sheets), `analyze2.py` + `detect.py` (whips, beats, caption swaps), `refsheet.py` (labelled sheets with palette bar).
