# Style spec: Segment Zero (Shorts) → "நமக்குத் தெரியாதது" (Tamil Shorts)

Reference channel: **[Segment Zero](https://www.youtube.com/@segmentzero)**. We copy the *visual language* only: shapes, palette, type, layout, light, camera, transitions and pacing. We never copy its footage, frames, characters, music, scripts or asset library.

Stages 0–1 written 2026-12-14, then updated the same day from **one full Short with sound** (the channel's biggest hit, see below). Feasibility: **🟢 drawable in code with three.js.** This is the high end of what REV has done: rich environments plus a post-processing stack.

## Sources and caveats (read first)

YouTube rate-limited this machine during stage 1. The first pass was measured on clips from the creator's own site codedshorts.com, downloaded with the user's OK (originals in scratch `cs-media/`). Afterwards the main agent obtained **one full Short with audio**: `pesHEx2iVts`, "The Jar That Hid Two Nobel Prizes" (6.44M views, 2026-10-24, 1080×1920, 30 fps, 60.15 s, AAC stereo, plus `info.json` with the 100-point heatmap; no subtitles). Numbers from it are marked **[full Short]**. The original and all its frames stay in scratch (`sz-orig/`, `cs-keys/jar/`, `cs-work/jar-*`).

| Clip | What it is | Size | Scale to 1080×1920 | Audio |
|---|---|---|---|---|
| `hook_720` | Editor hook demo: 14.6 s of the opening of "Why WW1 Trenches Were Never Straight?" (inferred from content, 2026-12-07) | 720×1280, 30 fps | ×1.5 | no |
| `top1` | First 7 s of "The Jar That Hid Two Nobel Prizes" (inferred, 10-24) | 360×640 | ×3 | no |
| `top2` | First 7 s of "Why Every Train Carries Sand" (inferred, 11-19) | 360×640 | ×3 | no |
| `top3` | First 7 s of "Why Can't a Tank Crush This Czech Trap?" (inferred, 12-01) | 360×640 | ×3 | no |
| `top4` | First 7 s of "The Gym Class That Hid an Escape Tunnel" (inferred, 10-29) | 360×640 | ×3 | no |
| `top5` | First 7 s of "80 Victories in a Plane Nobody Could See" (inferred, 10-28) | 360×640 | ×3 | no |
| `hero-bg-v2` | Site hero montage: snow train, town crossing, locomotive | 480×854, 24 fps | ×2.25 | no |
| `web_film_v5_720p` | **The creator's 80.8 s promo film for his course.** Horizontal, UI screens, sentence captions. **Not a Short:** used only for sound and for the production breakdown it shows | 1280×720 | — | yes |
| **`pesHEx2iVts` [full Short]** | **"The Jar That Hid Two Nobel Prizes", complete, with sound** (the same video as `top1`) | 1080×1920, 30 fps, 60.15 s | ×1 | yes (stereo) |

What this means for the measurements:
- The site clips are openings and excerpts. The middle, the ending, the sound and the heatmap come from the one full Short. It is an October video (the channel's first day): its captions are smaller than in the Nov–Dec Shorts (58 vs ~74 px); everything else matches the later clips.
- The site clips are low-res. HEX colours are reliable. Font identification was done at 720p (hook) and re-checked at 1080p on the full Short.
- No subtitles anywhere. Words/min come from counting the word-synced captions (all 183 cards of the full Short were read at 1080p).

Data files (all in `analysis/`):
- `feas-*/` — feasibility sheets
- `vsheet-*.jpg` — vertical sheets with the aspect ratio kept
- `pulse-*/` and `pulse-summary.json` — pacing
- `beatgrid-web_film.txt`
- `caption-font-match.png`, `tamil-caption-candidates.png`, `tamil-font-candidates.png`, `tamil-metrics.json`
- `channel-shorts.tsv`
- [full Short] `measures-pesHEx2iVts.json` (all its numbers), `cards-pesHEx2iVts.tsv` (card times and word counts; no text), `shots-pesHEx2iVts.tsv` (36 shots with transition types), `heatmap-pesHEx2iVts.json`, `pulse-pesHEx2iVts/` (its contact sheets were moved to scratch), `beatgrid-pesHEx2iVts.txt`

Full-res key frames stay in scratch `cs-keys/`: `key-opening-hook-*`, `key-closeup-face-*`, `key-twoshot-dialogue-*`, `key-wide-establishing-*`, `key-wide-city-*`, `key-characters-group-*`, `key-transition-whip-*`, `key-transition-dissolve-*`, `hook_*.png` (caption frames). Full Short: `cs-keys/jar/` (1080p frames), `cs-work/jar-sheet05.jpg` (0.5 s sheet), `jar-end.jpg` (ending, every 2 frames), `jar-cards2-*.png` / `jar-gaps.png` (caption reads), `jar-spec-mid.png` / `jar-spec-side.png` (spectrograms).

---

## 0. Feasibility verdict: 🟢 three.js (authored stylized 3D, not AI video and not footage)

- The numbers point to "footage" (hook: flat 0.00, texture 0.82, 207 colours; top2/top3 are similar). This is the known false alarm for stylized 3D with fine ground textures, DOF and motion blur (see the stage-0 lesson).
- **By eye it is authored 3D:**
  - The geometry is clean and identical across shots.
  - The same toon characters keep their exact proportions and faces from shot to shot.
  - Lettering in the world stays sharp and stable in neighbouring 0.1 s frames: "AQUA REGIA / HCl : HNO₃ 3:1", "BROADWAY", "SAND CREEK", "10".
  - Nothing morphs or swims. There is no handheld shake and no skin.
- The creator's promo film says so too ("Every Short is a 3D world, written in code, by Claude"; "none of it is AI video"). It also shows the build layers: voice and word timing → rough animatic → bare 3D world → materials and props → characters → light and shadows → camera path → colour grade and post → captions and sound. Treat this as the creator's claim, but it matches what the frames show, and it is the same order as REV's stage 3.

## 1. Channel (yt-dlp metadata, looked up 2026-12-13; full list in `analysis/channel-shorts.tsv`)

- **45 Shorts**, from 2026-10-24 (3 on day one) to 2026-12-12: about **0.9 uploads/day**.
- **69.2M views** in total; median 381K. **20 Shorts ≥ 1M**, 12 ≥ 3M. Median like/view ratio 1.67%.
- Length 41–74 s, median **59 s**. Median views per Short: 140K in October → 1.0M in November → 1.38M in December.
- The creator's promo film claims, for Sep 7 – Dec 5: 62.7M views, +27,989 subscribers and ~$11K estimated revenue, plus 12.3M views in the 7 days to Dec 5. These are his numbers, not checked.

**Hits:**

| Views | Date | Title | Type |
|---|---|---|---|
| 6.44M | 10-24 | The Jar That Hid Two Nobel Prizes | anecdote |
| 4.90M | 11-19 | Why Every Train Carries Sand | why-explainer |
| 4.64M | 12-01 | Why Can't a Tank Crush This Czech Trap? | why-explainer |
| 4.18M | 10-29 | The Gym Class That Hid an Escape Tunnel | anecdote |
| 4.07M | 11-25 | Why Do Trains Climb a Hill Just to Stop? | why-explainer |
| 3.96M | 10-28 | 80 Victories in a Plane Nobody Could See | anecdote |

**Story formula, from the titles plus the openings of 6 Shorts:**

- **Title:** a concrete, visible object plus a contradiction.
  - "Why…?" titles (14 of them) have a median of 2.0M views.
  - "The X that/who…" titles (28) have a median of 184K, though they include the biggest hit.
  - Trains are the strongest topic (median 3.5M), then war machines and WW2 stories.
- **First words, from frame 0:**
  - A person does something that looks absurd: "He poured a ton of sand into a brand-new locomotive and ran pipes from it down to his own wheels." / "He set a steel star no heavier than a piano in the path of the Nazi tanks, and refused to bolt it to the ground." / "He dug his part of the American trench crooked on purpose".
  - It is told in the third person and past tense, with no intro, no greeting and no channel name. The first caption is on screen at 0.0 s and the first motion comes at 0.1 s.
  - Variants: a situation plus a clever act ("When the Nazis marched into Copenhagen, a chemist hid two Nobel Prize medals by dropping them into a jar of acid") or a "rule" hook plus the second person ("The deadliest pilot in the sky had one rule… Imagine you're flying over France at sunrise").
- **"You see," turns to the hidden reason.** In the why-explainers it comes at ~4–5 s ("engineers here are paid by the ton", "he's guarding the Czech…"). ✅ [full Short] In the anecdote it comes late, at **38.5 s (64%)**, after the story has run, and opens the science explanation.
- **Humour beat:** a sceptical authority figure gets a deadpan answer, e.g. the sergeant groans "…a war, son, not building sandcastles!" and the soldier replies "I used to set up bowling pins".

**Full structure, ✅ [full Short] "The Jar That Hid Two Nobel Prizes"** (17 sentences, 253 words, 14.9 words/sentence; beat times from the 183 caption cards):

| Time | Beat | What is said / shown |
|---|---|---|
| 0.0–5.7 s | **Hook** (1 sentence) | Situation + clever act: the Nazis enter Copenhagen; a chemist hides two gold Nobel medals by dropping them into a jar of acid. 4 setups in 5.7 s (street → whip to institute → medals macro → jar). |
| 5.7–14.6 s | **Stakes** | Whose medals they were (physicists who defied Hitler), names engraved on them, smuggling gold was a crime → "all three were finished" if found. |
| 14.6–26.9 s | **The act** | "So," he pours the acid and waits; gold is stubborn, it takes hours; only an orange liquid is left; he hides it on a shelf among other bottles. Macro inside the jar (2.8 s, the longest early shot). |
| 26.9–32.5 s | **The test** | Soldiers search the institute: drawers, papers, and walk right past the jar (tension beat, shots 0.9–1.4 s). |
| 32.5–38.5 s | **Time skip** | He flees to Sweden; the jar sits on the shelf for the rest of the war (calendar flips); he comes back and finds it. |
| 38.5–48.3 s | **"You see," the science turn** | Zoom-through into the jar → atom world with toon acid characters: gold is "lazy", nitric acid pries atoms loose, hydrochloric acid grabs them; "one atom at a time". 4 long-ish shots (2.0–2.9 s). |
| 48.3–52.6 s | **Reversal** | "So," he adds one chemical and the gold falls out as dust. |
| 52.6–59.3 s | **Payoff** | The Nobel foundation recasts the medals from that very gold; two scientists get their prizes back… |
| 57.5–60.15 s | **Ending** | Payoff line ends on the irony callback: made from the gold *the soldiers had walked right past*. Final shot = a repeat of the 31 s setup (soldier tracking past the jar), so the last image is the punchline. The last word "past." lands at 59.27 with a sub-boom, the grade warms up (59.3), and the picture **fades to black in 8 frames (59.87–60.13)**. |

- **No call to action, no "follow", no question, no channel name, no outro card.** The Short ends on the payoff word ~0.9 s before the end.
- **Loop:** not a seamless sentence loop (last line → first line don't join) and the fade to black breaks the picture loop. But the ending is a *callback* (the opening's soldiers + the search scene), and the heatmap rises over the last 1.5 s (replays), see section 7.
- **Connectors** drive it: "So," (×2), "Days later", "Then", "You see,", "But", "Together,". Sentences are short-clause chains, past tense, third person.
- **Our template for a 55 s Tamil Short:** hook 0–5 s (person + absurd/clever act) → stakes 5–14 s → act 14–26 s → test/tension 26–32 s → time skip/twist 32–36 s → "ஏன் தெரியுமா?" turn 36–46 s (the mechanism, inside a macro/abstract world) → reversal 46–50 s → payoff + callback line 50–54 s → cut/fade on the last word at ~54.3 s.

## 2. Recognizable in one second (must match)

1. **Toon "ink-face" people in a rich, warm 3D world.** Big cream heads (#FFFAEE in neutral light, #FEEAAF in warm light) with a thick plum-black outline (#2A232D), brush-ink faces, thin black stick limbs, and 3D period costumes and hats.
2. **One- or two-word white captions in Montserrat ExtraBold/Black**, ~74 px, with a thick near-black stroke. They pop in and switch every ~0.4–0.5 s (full Short: median 0.30 s, 3.0 cards/s), centred at y≈1340 (70% of the height). All white, no highlight colour, sentence case, punctuation kept. ✅ [full Short] at 1080p: never 3+ words (max 2, 1.38 words/card), never a highlight colour in 183 cards.
3. **Golden-hour cinematic grade:** warm sun, soft long shadows, a painterly blue sky (#5591C8) with cream cumulus clouds (#F6E7D4), shallow depth of field, bloom and motion blur.
4. **The camera never stops.** Push-ins, whip-pans with heavy motion blur and short dissolves; a new camera setup every ~1.2–3 s in the openings and **every 1.67 s on average over a full Short** (36 shots/60 s, longest 2.94 s); still frames are only 1–9% of the time.
5. **Infographics inside the scene:** a cyan holographic wireframe box (#6BD9D0, edges #92F7E6) around the key object, and small dark pill labels (#2B312C, text #DAFFEC, gold icon #D8B04D, e.g. "$ PAID").

## 3. Frame layout (1080×1920)

| Element | Position and size (px) | Colour (sampled) | Type | Treatment |
|---|---|---|---|---|
| **Caption** (all clips) | One line, centred at **x 540**. Cap top ≈1311, x-height band **1324–1363** (baseline ≈1363), descenders to ≈1378. Width 200–500 px (max seen 495, "sandcastles!" = 47% of the width) | fill **#FDFCFD**, stroke **#0D0908** | **Montserrat 800–900, ~74 px** (Nov–Dec Shorts: fitted 73–76 px; October Shorts: ~58 px). Fill-mask IoU at 720p: Montserrat 900 @72 = 0.704, 800 @74 = 0.690; Archivo Black 0.643, Rubik 0.630, Poppins 0.608 | Outside stroke ≈7 px that merges between letters and fills small counters, slightly heavier at the bottom; no box behind the text. ✅ [full Short, October, 1080p]: Montserrat 800 at **58–59 px** (fit by width on 4 words), cap top 1297, x-height 1309–1341 (32 px), baseline **1341**, descenders 1353, centre x 540–542, outside stroke **4–5 px (~0.085 em)** — same proportion as the later 74 px / ~7 px. Use the Nov–Dec 74 px version. Each card scale-pops ~110%→100% over 2–3 frames and hard-switches with no fade; no caption during speech pauses. Words per card 1.5–1.8 (max 2) |
| **Watermark** (top1–5; none in the hook demo) | "© SEGMENT ZERO" (small icon + caps). Top-left at x≈140, y≈274 in top2; top-right at x≈790–980, y≈200 in top5. The position changes between shots | white, ~60–70% opacity | Wide-tracked caps, ~18–20 px | none |
| **Hologram highlight** (top2) | Wraps the subject, e.g. (240,714)–(600,1095) | edges #92F7E6, lines/fill #6BD9D0, translucent | — | Additive glow |
| **Pill label** (top2) | Above the highlighted object, ~190×66 at (300,690) | bg #2B312C, text #DAFFEC, icon #D8B04D | Bold sans caps ~30 px | — |
| **Subject placement** | Faces and the action sit in the upper 2/3. The caption sits over the lower body or the ground; nothing important below y≈1650 (Shorts UI) | | | |

**Palette** (sampled with `sz-tools/sample.py`; frame named):

| Element | HEX | Frame |
|---|---|---|
| Face, neutral light | #FFFAEE / #FEF5EE | hook |
| Face, warm key light | #FEEAAF | top5 |
| Outlines and ink | #2A232D / #261E28 | hook |
| Sky | #5591C8 / #679BC6 | hook |
| Sky, bright town | #3799DB | hero |
| Clouds | #F6E7D4 | hook |
| Sunlit path | #FAD28F | hook |
| Soil strata | #B66933 / #C77837 / #8E5031 | hook |
| Olive helmet | #A99470 | hook |
| Khaki uniform | #8B6F4A | hook |
| Flag red | #C85352 | hook |
| Banner red | #DF201A | top1 |
| Warm interior wall | #E6A575 | top1 |
| Window glow | #FDF5DB | top1 |
| Locomotive teal | #1A6979 / #328594 | top2 |
| Brass | #F8CC95 | top2 |
| Graded forest | #4F5550 / #676F58 (desaturated) | top2 |

## 4. Font

- **Captions: Montserrat** (geometric heavy sans: double-storey a, flat-sided G, straight-tailed y), weight **ExtraBold 800 to Black 900**, ~74 px on 1080×1920.
- Confirmed by a fill-mask overlay on 5 caption crops from the 720p hook (`analysis/caption-font-match.png`, the IoU numbers above).
- `src/fonts/Montserrat[wght].ttf` and its `Montserrat-OFL.txt` are in place.
- Build note: in Chromium, `-webkit-text-stroke: 14px #0D0908; paint-order: stroke fill;` on HTML text gives the outside stroke (verified in headless Edge).

## 5. Scene / graphics

**World:**
- Stylized realistic 3D at real scale.
- PBR materials with painterly textures: cobblestones, plank walls, soil strata with pebbles, brick façades, wood, brass and painted steel.
- Dense vegetation: grass tufts, poppies, conifer forests. Debris and rock piles.
- Readable signs and labels modelled into the world.
- Vehicles and machines are detailed hero props: steam locomotive, tanks, biplanes, Czech hedgehog obstacles.
- Skies are painted, with chunky cumulus clouds.

**Characters** (Cyanide-&-Happiness-like, built in 3D):
- **Head:** a large cream sphere with toon shading and a thick plum-black outline (inverted-hull look).
- **Face:** 2D **brush-ink** features painted on: thick, slightly ragged strokes for brows, eyes (dots, arcs or half-closed lids) and mouth, plus freckles, round wire glasses and moustaches. Expression changes per beat.
- **Body:** 3D period costume with an outline (shirt and trousers, uniform, overalls). Some videos use bean or egg-shaped torsos (the Czech soldiers).
- **Limbs:** **thin black stick limbs** with small dark mitts and boots. Hats and helmets are separate outlined meshes.
- **Proportions** (hook, standing soldier): face disc ≈ 0.20 H, head with helmet ≈ 0.30 H, costume torso ≈ 0.34 H, legs ≈ 0.33 H, limb thickness ≈ 0.02 H.
- Crowds are small groups of 2–6 people.

**Light and post:**
- Warm golden-hour key light, soft long shadows, warm bounce light and a cool sky fill. Interiors use window light with bloom.
- Distant haze; shallow DOF on mid shots, plus macro shots (medals, wheels, goggles).
- Bloom on glints, a filmic grade (warm highlights, slightly desaturated greens) and a light vignette.

**Effects:** dust and debris, steam and smoke, black and orange explosion puffs (top5), fizzing acid and bubbles (top1), grinder sparks (top3), waving cloth flags, the hologram boxes and pills.

## 6. Camera and transitions

- **Always moving:** push-ins on characters, tracking along machines, tilts and cranes from a detail to a wide, fast pushes to extreme face close-ups (top5), aerial chases (top5). Mostly at character height, often low angles.
- **Transitions:**
  - Whip-pans with heavy motion blur are the most common link between beats (top1 1.6 s, top2 4.5 s).
  - Short cross-dissolves of 0.1–0.2 s (top1 3.0 s and 5.8 s).
  - Hard cuts on action (top1 3.8 s, top5).
  - Explainer shots chain beats in **one continuous camera move** (top2: conductor → push down to the wheels → whip to the yard).
- The `pulse.py` hard-cut count over-counts these fast moves at 360p (95–226 "cuts"/min). The real numbers are below.

## 7. Pacing (openings: `analysis/pulse-summary.json`; full Short: `analysis/measures-pesHEx2iVts.json`)

| Clip | Length | Camera setups | s/setup | Still share | Motion | Caption cards/s | Words/card | Words/min (from captions) |
|---|---|---|---|---|---|---|---|---|
| hook_720 (trench) | 14.6 s | 5 | 2.9 | 0.01 | 7.3 | 1.99 | 1.66 | **197** |
| top1 (jar) | 7.0 s | 5 | 1.4 | 0.04 | 12.4 | 2.29 | 1.7 | 235 |
| top2 (train sand) | 7.0 s | 3 | 2.3 | 0.01 | 16.1 | 2.57 | 1.7 | 270 |
| top3 (Czech trap) | 7.0 s | 3 | 2.3 | 0.01 | 15.5 | 2.43 | 1.8 | 266 |
| top4 (gym tunnel) | 7.0 s | 4 | 1.75 | 0.09 | 14.9 | 2.43 | 1.5 | 220 |
| top5 (pilot) | 7.0 s | 6 | 1.2 | 0.01 | 23.9 | 2.29 | 1.6 | 214 |
| film (promo, not a Short) | 80.8 s | 6 shots | 13.5 | 0.56 | 2.25 | sentence captions | — | calm read |
| **pesHEx2iVts [full Short]** | **60.15 s** | **36** | **1.67** (median 1.63) | 0.09 | 12.0 | **3.04** | **1.38** | **252** |

- Across all openings: **26 camera setups in 49.6 s ≈ one every 1.9 s (~31/min)**. The trench hook holds one dialogue two-shot for 7.4 s while the camera keeps drifting.
- Captions change about **2.0–2.6 times per second** in the Nov–Dec openings (mean card 0.39–0.50 s); the October full Short is faster, 3.0 cards/s (median card 0.30 s) because it has more 1-word cards.

**✅ [full Short] narration pace (real speed, with sound):**
- **253 words in 60 s = 252 words/min**, steady through the video (by 15-s quarter: 244 / 248 / 268 / 250). So the 7-s previews were *not* sped up; the 197 of the trench hook is the slow one (a dialogue scene).
- 17 sentences, 14.9 words/sentence. Male voice, centre-panned, f0 ≈110–125 Hz.
- Pauses: between sentences **0.4–0.5 s** typical (range 0.25–0.8; the longest 0.8 s at 17.9 s on a repeated-phrase beat); at commas 0.35–0.45 s. ~7 s of the 60 s are pauses, so the articulation rate while speaking is ≈290 words/min. Captions cover the pauses (cards are contiguous; 183 cards, 0.0–59.97 s).
- First word at 0.0 s, last word at 59.27 s. No silent run ≥ 0.5 s anywhere.

**✅ [full Short] cut rhythm (`shots-pesHEx2iVts.tsv`):**
- **36 setups / 35 changes in 60 s = 35 per minute, mean 1.67 s, median 1.63 s, min 0.36 s, longest 2.94 s.** No shot is ever longer than 3 s.
- Transitions: **14 dissolves (5–6 frames), 13 hard cuts, 7 whip-pans (~8 frames), 1 zoom-through** (into the jar at the "You see" turn).
- The pace does **not** speed up at the end: changes per 15-s quarter are 10 / 8 / 9 / 8. The rhythm is flat; what changes is shot *length by role*: the 4 longest shots (2.7–2.9 s) are the "inside the jar" macro/abstract shots (19.9, 38.5, 49.9 s) and the final shot (57.5 s); the fastest run (0.77 + 0.36 s) is the payoff montage at 52.6–53.7 s.
- Motion mean 12.0; still share 9%; the only still run ≥ 1 s is 1.2 s at 48.6 s (the reversal beat).
- Nothing is ever still in the openings: longest still run 0 s in every opening clip. First visual change at 0.1 s; first caption at 0.0 s.

**✅ [full Short] retention heatmap** (`heatmap-pesHEx2iVts.json`, 100 points, relative):
- Shape: **steep fall in the first 4 s, then a smooth decay with no mid-video bumps, and a replay rise over the last ~1.5 s.**
- Values: 1.00 at 0 s → 0.63 at 1 s → 0.36 at 2 s → 0.31 at 3 s → 0.21 at 5 s → 0.13 at 10 s → 0.065 at 20 s → 0.028 at 30 s → 0.014 at 40 s → 0.005 at 50 s. Below 50% at 1.22 s, below 25% at 3.66 s.
- End: 0.006 at 58 s → 0.013 (58.6) → 0.039 (59.2) → 0.098 (59.8) → 0.115 (60.4): the payoff word plus the fade makes people replay; the last second is watched ~20× more than second 50.
- Lesson: the first 2 s decide everything (the hook sentence and the first whip at 1.6 s); the "You see" turn at 38.5 s gives no visible bump; the end must invite a rewatch.

## 8. Sound

- **Shorts:** narration on every Short, since word-synced captions start at 0.0 s. Pace as above.

**✅ [full Short] the mix** (`measures-pesHEx2iVts.json` → `loudness`, `music`, `sfx`; spectrograms in scratch `cs-work/jar-spec-*.png`):
- **Loudness: −14.1 LUFS integrated, LRA 1.7 LU (very compressed), true peak −1.8 dBTP.** Stereo but almost mono (L/R correlation 0.97, side 18 dB under mid): voice in the centre, music and SFX give the width.
- **Music: yes, a sustained stereo underscore** (pad/strings-like partials at 450–1700 Hz), **no beat** (beat grid 87.5 BPM, fit 0.20 = no real grid), so cuts are not on a beat.
  - Starts low under the first word and **swells at ~1.5 s with the first whip-pan + boom.**
  - Level **15–18 dB under the voice** (pause floor −30…−34 dB vs voice −13 dB on the same scale; −43 dB when the music is out).
  - It **drops out briefly** at 10.5–11.5, 12.5–13.0, 23.0–26.5 (the waiting/hiding beat, Foley carries it), 36.5–37.0 and 47.0–49.0 s (right before the reversal), then comes back.
  - **Second half +4–5 dB** from 26.8 s (the search/tension beat) and brighter at 48–56 s (payoff).
  - At the "You see" turn (38.5 s): no drop-out, +2 dB, and a low boom on the atom-world reveal at 39.5 s.
  - End: the loudest stereo moment is a **sub-boom (39–51 Hz) on the last word** (59.24 s), then everything fades with the picture over the last ~0.25 s.
- **SFX: dense, Foley-led, ~0.6 events/s** (37 side-channel events ≥ 9 dB in 60 s):
  - **7 booms/low hits** at 1.55, 1.86, 32.5, 35.26, 39.54, 54.98, 59.24 s: on the first whip, the time skip, the turn reveal, the payoff casting and the last word.
  - **7 clicks/ticks** (0.0, 0.39, 6.18, 10.92, 20.44, 33.36, 36.34): one on frame 0, the calendar flips.
  - **19 knocks/clinks/plinks** that follow on-screen action: glass on glass as the jar goes on the shelf (a run of 8 between 22.3 and 26.3 s), drawers, the medals.
  - **4 rustles** (papers, cloth) at 21.5, 28.6, 41.5, 47.8 s; fizz under the acid shots.
  - **Whooshes only under the whip-pans** (clear at 1.6, 8.1, 32.5 s). Dissolves and hard cuts get no whoosh; not every cut has an SFX.
- **No silence:** no gap ≥ 0.5 s anywhere; Foley fills the music drop-outs.
- **Promo film** (the creator's own sound taste; not a Short):
  - Narration-led: the 300–3400 Hz band carries 34–52% of the energy.
  - A quiet **continuous bed** about 11 dB under the voice (100 ms RMS: p10 −30 dB, median −18.5 dB). It never drops to silence (no gaps ≥ 0.5 s).
  - Soft bass (12% of energy below 150 Hz) and almost nothing above 5 kHz, i.e. a dark, soft mix.
  - The beat grid is weak (73.3 BPM, fit 0.20), so this is an ambient or cinematic bed, not a beat-cut edit.
  - A swell at 66.6 s (−28.5 → −14.6 dB) under the call to action.
- **Ours** (stage 5): Tamil narration plus our own soft cinematic bed. Never their audio. Recipe from the full Short:
  - Master to **−14 LUFS, true peak ≤ −1.5 dBTP**, heavy compression (LRA ≈ 2 LU). Voice centred.
  - **Beatless stereo pad** 15–18 dB under the voice, in from 0 s and swelling at the first whip (~1.5 s); 0.5–3 s drop-outs before big beats (the act, the reversal); +4 dB from the tension beat to the end.
  - **SFX ~0.6/s:** a click on frame 0; a whoosh on every whip-pan (only those); a boom on the first whip, the time skip, the turn reveal, the payoff and the last word (6–7 total, the last one a sub-boom ~45 Hz); Foley clinks/rustles/fizz synced to on-screen action.
  - End: sub-boom on the last word, fade the audio with the picture over the last 0.25 s. No silence ≥ 0.5 s.

---

## 9. Tamil adaptation (decided)

- **Caption font:** **Catamaran 800, ~70 px** for Tamil, with **Montserrat 800** for Latin and digits, via the stack `font-family: Montserrat, Catamaran`. Montserrat has no Tamil glyphs, so Tamil falls through to Catamaran. The treatment is the original's: fill #FDFCFD, `-webkit-text-stroke: 14px #0D0908; paint-order: stroke fill`, pop-in, one line, centred at x 540, band y≈1290–1400.
  - Why Catamaran: it is the heavy geometric, single-weight-stroke match to Montserrat (`analysis/tamil-caption-candidates.png`).
  - Alternatives: Noto Sans Tamil 900 (heavier, wider) and Noto Sans Tamil 800 at `wdth` 85 (condensed, for long words).
  - Rejected: Baloo Thambi 2 (too bubbly), Mukta Malar, Anek Tamil, Hind Madurai, Arima and Meera Inimai (not this feel).
  - Files: `src/fonts/Catamaran[wght].ttf` with `Catamaran-OFL.txt`, `src/fonts/Montserrat[wght].ttf` with `Montserrat-OFL.txt`; all candidates are in `src/fonts/candidates/`.
- **Why the size drops to ~70 px:** Tamil ink is 1.15–1.6× taller than Latin at the same size (vowel signs ி ீ above, ு ூ below), and the same content is 1.33–1.54× wider. Catamaran is 1.54× (`analysis/tamil-metrics.json`).
- **Words per card:**
  - The original averages 1.5–1.8 English words per card (max 2, ≤ ~500 px).
  - **Tamil: 1 word per card by default; 2 only if both are short** (≤ ~620 px together at 70 px; hard max 860 px).
  - Never split or hyphenate a word. If a single word exceeds 860 px, scale that card down (minimum 60 px).
  - Line height 1.35.
- **Rhythm:**
  - The original shows ~2.0–2.6 cards/s. Tamil TTS runs at 111–127 words/min (edge-tts ta-IN; measure the planned Gemini Tamil voice), which is ~1.9–2.1 words/s. With 1 word per card that gives **the same ~2 cards/s rhythm as the original**.
  - Keep each card ≥ 0.35 s. A 60 s Short holds ≈110–130 Tamil words.
- **Emphasis:** the original uses no highlight colour or caps. Keep every caption white; Tamil's lack of capitals costs nothing here.
- **Story formula in Tamil:**
  - Open on frame 0 with a person doing something that looks absurd, e.g. "அவர் புது ரயிலுக்குள் ஒரு டன் மணலைக் கொட்டினார்…" ("He poured a ton of sand into a brand-new train…").
  - Then "ஏன் தெரியுமா?" ("Do you know why?") / "காரணம்…" ("The reason…") as the "You see," turn, then the hidden reason.
  - Strongest topic families to localise: trains and engineering ("why does X have Y?") and clever people in history.

## 10. Hardest to draw in three.js, and where to start

1. **World density, and our own asset library (the biggest cost).** The creator claims a library of "104 places, props and character packs, 76 materials, 42 skies". We need our own:
   - Procedural terrain with soil strata.
   - `InstancedMesh` grass, poppies, rocks and debris.
   - Buildings from the `makeCity` code in `examples/x-followers/src/scenes.js` and `examples/data-center`.
   - CC0 models (Kenney, Quaternius, Poly Haven) restyled with one shared painterly PBR material set, and CC0 HDRI or painted skies.
   - One hero machine per story (locomotive, tank, bridge…) modelled from primitives: lathe, extrude, RoundedBox.
2. **The post stack:**
   - Soft shadows (PCSS/VSM) and GTAO (as in `examples/room`, with a seeded `Math.random`).
   - DOF (BokehPass), UnrealBloom and a LUT colour grade.
   - **Motion blur for the whip-pans**, by averaging 8–16 sub-frames per output frame. Rendering is offline, so this stays deterministic.
3. **Characters.** Start from `examples/simply-animated/src/rig.js` (`poseIK`, `walker`) and restyle it:
   - Head radius ≈ 0.10 H (rig: 0.075).
   - Thigh and shin ≈ 0.17 H (rig: 0.235).
   - Limbs ≈ 0.012 H radius in #2A232D.
   - Add a cream sphere head with an inverted-hull outline (BackSide, ×1.05, #2A232D).
   - Paint faces as **canvas textures with brush-ink strokes** (variable-width paths), swapped per expression.
   - Add outlined costume meshes, hats and helmets.
   - Extreme face close-ups (top5) need 2K face textures.
4. **Effects:** cloth flags (a vertex wave), dust and smoke sprites, explosion puffs, the acid jar (transmission material + bubble sprites), sparks.
5. **Easy parts:** captions and the watermark as a DOM overlay (the `examples/x-followers/src/hud.js` pattern, frames depend only on t); hologram boxes (EdgesGeometry + additive glow + a translucent fill) and pill labels.
6. **The contract:** `examples/x-followers/src/video.html` (`renderFrame(t)`, `READY`, fonts from `src/fonts/`).

## Open questions (⏳)

- ✅ Answered by the full Short `pesHEx2iVts` (2026-12-14): words/min at real speed (252, previews not sped up), music and SFX (§8), middle structure and ending/CTA (§1), retention heatmap (§7), 1080p caption check (§3). Caveat: one Short only, and an October one (smaller captions); a Nov–Dec "Why…?" Short with sound would confirm the later style.
- How dense a world to aim for. A full-density world matching theirs is days of asset work; a simplified one is faster but less recognizable.
- What the planned Gemini Tamil voice measures in words/min (affects words per card).

## Decision log / notes for the build

- 2026-12-13: The metadata pass over all 45 Shorts worked. Right after it, every download got "Sign in to confirm you're not a bot". Lesson: query only the ids you need, or use `--sleep-requests`; never use cookies.
- 2026-12-14: Footage came from the creator's own site instead (the user's OK).
- `scripts/tts.py` and `scripts/feasibility.py` crash on Windows cp1252 with Tamil text or the "→" print. Run Python with `PYTHONUTF8=1`. Proper fix: `encoding='utf-8'` / `PYTHONUTF8`.
- `scripts/pulse.py` fails on clips without an audio track. Workaround: copy the clip with an `anullsrc` track (done in scratch `cs-work/`).
- `pulse.py`'s hard-cut threshold over-counts fast camera moves; count setups by eye on 0.1 s sheets (`sz-tools/vsheet.py`) plus `sz-tools/cuts.py`. Its contact sheets squash vertical frames; use `vsheet.py`.
- PIL here has no raqm and draws Tamil wrongly. Render Tamil only in Chromium (`render.cjs` is fine).

### Stage-1 sample frame (2026-12-14, main agent)
- `analysis/sample-caption/video.html` renders the caption spec: Montserrat 800 74 px, fill #FDFCFD, `-webkit-text-stroke: 14px #0D0908; paint-order: stroke fill`, flex band top 1284 px / height 110 px (centre ≈1339), centred at x 540.
- English replica vs original `hook_3.5` ("ten steps,"): bounding box within L+0 T−1 R+1 B−2 px at 720p; fill-mask IoU 0.772 (the rest is bright pebbles in the original's background at th 245). Letterforms overlay cleanly → Montserrat confirmed. First pass was 6 px too low (top 1290 → 1284).
- Tamil cards in Catamaran 800 70 px shape correctly in Chromium (பெரிய எம்டன்); watermark "© நமக்குத் தெரியாதது" top-left. Images: `analysis/caption-side-by-side.jpg`, `analysis/stage1-sample.jpg`.
- 2026-12-14 — **User decision: simpler worlds.** Keep the recognizable layer (toon characters, golden-hour/night light, post stack: DOF + bloom + grade + motion blur, camera always moving, captions, hologram boxes/pills, watermark) but build sparse sets with few hero props. Grow a reusable prop/material library episode by episode instead of matching Segment Zero's density up front.
