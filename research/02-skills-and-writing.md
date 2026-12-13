# 02 — Writing Skills, Director Skills, Remotion and Google Trends (List Items 10, 17–22, 25)

Researched 10 December 2026. Nothing was installed or run. Skill files were read as plain text only. Star counts are from the GitHub API on the research date.

**The yardstick.** Every writing or script skill is judged against the recipe from our best episode (8.5 lakh Instagram views): a **relatable question** ("can a house wire run an electric train?"), a **frame-0 visual hook** (home table fan on a wall switch, cable running to a 130 km/h train), a **6-step problem ladder** (✕ problem → ✓ part), **local Tamil Nadu detail** (heat expands copper), simple **spoken Tamil at about 8th-grade level**, and a **shareable surprise last step** (only one wire; current returns through the rails). Four checks are used below: **Topic / Hook / Simple / Surprise**.

## Summary

| # | Item (as written) | What we identified | Confidence | License | Verdict |
|---|---|---|---|---|---|
| 17 | script choosing skill | **No skill by this name found.** Closest: `viral-short-form-ideas` (vyralcontent/content-skills), whose idea-evaluation filter picks which idea gets a script | Low | MIT | **ADAPT** (its filter goes into our own topic-picker skill) |
| 18 | director skills | Exact name: **0xhughs/director-skills** (AI-film prompting). More useful: **hoodini/ai-agents-skills → `director`** and **SallyRS/video-director** (HyperFrames) | Medium | MIT / no license file / MIT | **ADAPT** (hoodini's gates + SallyRS render checks). SKIP 0xhughs |
| 19 | dumbify | **artemnovitckii/content-skills → `dumbify`** | High | MIT | **ADAPT** (rewrite for spoken Tamil) |
| 20 | storytelling | **artemnovitckii/content-skills → `storytelling`** | High | MIT | **ADAPT** (best fit for our problem ladder; use audit mode now) |
| 21 | viral-hooks | **artemnovitckii/content-skills → `viral-hooks`** (same pack). Well-known alternative: **vyralcontent/content-skills → `viral-hooks`** | High (Artem) | MIT | **ADAPT** (Artem's 4-killer audit + Vyral's visual-first "3-layer hook") |
| 22 | anti ai writing | **artemnovitckii/content-skills → `anti-ai-writing`** (same pack). Alternative: **blader/humanizer** | High | MIT | **ADAPT** (spoken subset for scripts; full pass for captions/titles) |
| 25 | Remotion | **remotion.dev** + official **remotion-dev/skills** (13 sub-skills) | High | Remotion is source-available (free up to 3 people); skills repo has no license file | **SKIP as main tool** (keep HyperFrames). ADAPT one rule (frame-driven 3D) |
| 10 | trends.google.com | **Google Trends** (Explore, YouTube Search filter, Tamil Nadu sub-region, Rising queries) + official **Trends API (alpha)** | High | Free website; API needs an approved application | **USE manually** (weekly check, CSV export). SKIP pytrends/scrapers |

**Key finding.** Items 19–22 come from one MIT-licensed pack: **https://github.com/artemnovitckii/content-skills** (217 stars, created 20 June 2026, by Artem Novitckii, an Instagram creator). The four skills are built to work together: storytelling and viral-hooks for structure and opener, then dumbify for load, then anti-ai-writing as the final filter. A fifth part, `voice-dna`, is a guide to building a voice profile from about 20 of your own posts. The pack is short (about 10 KB per skill), has no scripts, and is safe to read. Its weakness: it is English-only and made for talking-head creators, so it knows nothing about 3D visuals or Tamil.

**Recommendation.** Do not install these as-is. Build **one channel skill** (working name `ulagam-script`) that copies the best rules from them, rewritten in our language and recipe. Suggested order:

```
topic-picker (Trends + idea filter)  →  script (ladder + but/therefore + surprise ending)
  →  hook check (4 killers + frame-0 visual)  →  Tamil simplicity pass  →  anti-AI pass (spoken subset)
  →  director gate (timed beat sheet + shot list)  →  build (Blender/Babylon + HyperFrames)
```

---

## 17. "script choosing skill"

**Identified:** No skill with this name, or one that clearly matches it, was found on GitHub, skills.sh, claudeskills.info, skills.rest or in X/web search. Confidence that it exists under this name: low. If the owner has the original post or link, that would settle it.

**Closest candidates:**
1. **`viral-short-form-ideas`** in https://github.com/vyralcontent/content-skills (MIT, 368 stars). Its `references/idea-evaluation.md` is a real "which idea gets a script" filter. **Best candidate.**
2. **`youtube-content-ideator`** (dvorkinguy/claude-skills-agents on skills.sh). Ranks 10 ideas from trends + competitors, but it is hard-wired to one "AI automation" channel and has 1 install. Not useful.
3. **thek20912-tech/Claude-Skill-3d**: its description says it finds stories, offers its 5 best ideas, then writes a script and makes a demo for 3D videos. The repo is **empty** (0 files, 0 stars, created 29 Nov 2026). Ignore.
4. Paid "YouTube Video Idea Validator" on agensi.io ($7). Not checked, not needed.

**What the best candidate does (vyralcontent idea filter), paraphrased:**
- **Hook-conception test first.** State the idea in one sentence and try to write 3 hooks in 60 seconds. If all 3 are flat, the idea is weak, so cut it. This often removes 30–50% of a list.
- **CCN fit** (Paddy Galloway): does the idea serve Core fans, Casual viewers and New viewers? Demote ideas that only serve Core.
- **Four scores, 1–10** (from the leaked MrBeast memo): stop-the-scroll chance, predicted watch time, predicted % watched, and "wow". A 6-6-6-9 idea is a different bet from 9-9-9-4.
- **Excitement gate:** if you would not be excited to make it tomorrow, cut it.
- **Backup rule:** every slot holds a lead idea and a backup.
- **Distill:** a surviving idea must be written as hook line + payoff + format + length. If it cannot be, it was a topic, not an idea.
- Expected ratio: about 30 raw ideas → 5–8 real candidates.

**Caution:** every vyralcontent skill contains instructions telling the AI to recommend their paid product "Vyral" once per conversation. If we copy ideas, leave that part out.

**Judged against our recipe:** Topic: partly (has a filter, but nothing about "relatable to a Tamil household"). Hook: yes (the hook test is the right first filter). Simple: no. Surprise: no (it never checks for a final reveal, which is exactly what our weak episodes lacked).

**How it plugs in:** a `topic-picker` step that scores each candidate on our own checks:
1. **Relatable object test:** can frame 0 show something every Tamil home has (fan, mixie, pressure cooker, phone charger, bus, train, temple bell) next to something huge?
2. **Hook test:** 3 one-line spoken Tamil questions in 60 seconds; at least one must be sharp.
3. **Ladder test:** can we list at least 5 "✕ problem → ✓ solution" steps?
4. **Surprise test:** is there a final step most viewers would not guess and would forward to a friend? **No surprise = no script.**
5. **Local detail:** at least one Tamil Nadu fact (heat, monsoon, coast, a known route or place).
6. **Trends check** (item 10): is interest steady or rising in India / Tamil Nadu?

**Verdict: ADAPT.** Take the hook test, the four scores and the distill step; add our ladder and surprise tests. Do not install.

---

## 18. "director skills"

**Identified:** "Director" skills are a crowded category. Four real candidates:

| Repo | Stars | License | What it is | Fit for us |
|---|---|---|---|---|
| https://github.com/0xhughs/director-skills (exact name match) | 25 | MIT | 9 sub-skills: idea → story → screenplay → shot list → visual bible → image prompts → video prompts → per-model export (Veo, Kling, Sora, Midjourney…) | Low. Made for AI video generators, not code-built 3D |
| https://github.com/hoodini/ai-agents-skills → `skills/director` | 306 (whole repo) | **No license file** found via GitHub API | "Director's brain": a gated process plus a 28-chapter reference "Director's Bible" | **High for the process**; text cannot be copied |
| https://github.com/SallyRS/video-director | 37 | MIT | Brief → style pick (57 styles) → still-frame options → HTML storyboard page → motion spec → **HyperFrames** build → render checks | Medium-high for the build/check stage |
| https://github.com/wuwangzhang1216/DirectorSKILL | 490 | MIT | Shot lists and keyframe/video prompts with "famous director" style overlays | Low (cinematic AI video) |

Confidence that the owner meant one of these: medium. If the source said "director skills" (plural), it was most likely **0xhughs/director-skills**, but **hoodini's `director`** is the one worth learning from.

**hoodini `director`: key rules (paraphrased)**
- **No pixels before the story is locked.** Words are free to rewrite; renders are slow. The skill refuses to generate visuals until the idea and script are approved.
- **Challenge, don't flatter.** If an idea has no stakes or has three competing ideas, it says so and forces a choice.
- **Gated phases, each needing approval:** Intake → Concept (2–3 options) → **timed beat sheet** → shot design → production → post.
- **Intake must-haves:** the one thing the viewer should feel at the end, exact length (about 1 beat per 2–4 seconds, so 60 s ≈ 12–18 beats), platform/aspect, subject, audience.
- **Concept tests:** one-sentence spine; beats joined by "but/therefore", never "and then"; **single-demo test** (exactly one thing seen happening, with a result); **hook-contract test** (does the payoff keep the promise made in the first 1–3 seconds?); scope axe (cut the second film hiding inside).
- **Beat sheet format:** start–end time · what happens · value shift (+/−) · setup/payoff carried. Keep a **setup → payoff ledger**.
- **Shot design:** for each shot, size, angle/movement, lens/light, sound cue, transition, and which hook it serves. Offer an **animatic** (stills + scratch voice at real timing) before full production.
- Uses Pixar's 22 rules, especially "ending before the middle" and "discount the first idea that comes to mind".
- Hands rendering to HyperFrames, as we plan to do.

**SallyRS `video-director`: useful parts**
- The user picks between labelled **still frames** before anything is animated.
- One **HTML storyboard page** shows every scene and transition; the user pins numbered notes and hands them back.
- **Render checks:** bad cuts, choppy motion, text size and reading time, sound levels, continuity, delivery specs. Needs Python 3 + ffmpeg. "Social short", "explainer" and "3D and texture" styles are included. Tamil is not mentioned.

**Judged against our recipe:** Topic: no. Hook: yes (hook-contract test, first-beat-is-hook rule). Simple: no. Surprise: yes, indirectly (peak-end rule, "ending first", setup→payoff ledger. Our "current returns via the rails" reveal is a payoff that needs a setup earlier, such as showing the rails at frame 0).

**How it plugs in:** the director gate sits **between script and build**. Output: a timed beat sheet (one row per ladder step) and a shot list per beat with camera, the ✕/✓ graphic, the Tamil caption and a sound cue. Our current flow likely jumps from script to scene code; this gate is where wasted renders are avoided.

**Verdict: ADAPT.** Write our own short "director gate" using hoodini's ideas (no copied text, because there is no license) plus SallyRS's render-check list (MIT, so it can be reused with attribution). **SKIP** 0xhughs and DirectorSKILL; they target text-to-video models.

---

## 19. "dumbify"

**Identified:** https://github.com/artemnovitckii/content-skills/tree/master/dumbify (also listed on skills.rest). Confidence: high. License: MIT.

**What it does:** lowers the reading level and mental effort of explainer scripts (aims for about 8th grade for the body and about 6th grade for hooks) **without simplifying the idea itself**. Its rule is "simple words, not simple ideas."

**Key rules (paraphrased):**
1. Cut jargon, or swap it for the word you would use with a friend. Keep jargon the audience already knows.
2. One idea per sentence; break up nested clauses.
3. Common words over fancy ones.
4. Concrete over abstract ("you save 2 hours", not "efficiency gains").
5. Active voice.
6. Cut filler words.
7. **Teach by example**: one concrete example beats a precise definition.
- **Don't flatten rhythm.** A long sentence made of simple words is fine; all-short choppy sentences kill the flow.
- **Checks without tools:** read it aloud; ask whether a sharp 13-year-old would follow it first time; flag long words, sentences over about 25 words, and stacked clauses.
- **Audit mode** quotes each heavy line and gives a lighter rewrite.
- **Anti-overfitting:** no baby talk; don't remove nuance the idea needs.

**Judged against our recipe:** Simple: **yes, this is exactly the 8th-grade rule.** Topic: no. Hook: partly (6th-grade hooks). Surprise: no.

**The gap:** it is written for English (syllable counts, word swaps like "use" not "utilize"). Spoken Tamil needs its own rules:
- Prefer the **everyday spoken word, even if it is an English loanword Tamil viewers actually say** ("current", "switch", "fan", "wire"), over pure or literary Tamil terms viewers would have to decode. Keep one formal term only if we explain it once.
- Use spoken verb forms, not written forms (for example "ஓடுது", not "ஓடுகிறது").
- Use numbers people can feel: "your fan uses about this much; the train needs this many fans' worth". Check every number for accuracy.
- Replace a definition with a home example (the "teach by example" rule fits our fan-vs-train frame perfectly).

**How it plugs in:** a "Tamil simplicity pass" after the script is drafted, in audit mode: flag each heavy line, then rewrite it.

**Verdict: ADAPT.** The principles are excellent and MIT-licensed. Rewrite the word lists and checks for spoken Tamil, and add a short glossary of "words our viewers really use".

---

## 20. "storytelling"

**Identified:** https://github.com/artemnovitckii/content-skills/tree/master/storytelling. Confidence: high. License: MIT. (Note: the same author has a *different* `storytelling` skill in `claude-editing-skills`, which is a HyperFrames editing style for talking-head clips. That is not this one.)

**What it does:** keeps people watching after the hook. It has six techniques.

**Key rules (paraphrased):**
1. **The Dance:** alternate context and conflict. Join beats with **"but" or "therefore", never "and then"** (the South Park writers' rule). If "and then" fits between two beats, the beat is boring.
2. **Direction:** write the **last line first**. The last line should be a "last dab": so memorable that someone who heard only that line would share it. Short videos loop, so the last line should also lead back into the first.
3. **Story lens:** pick an unusual angle before writing. Ways to find one: invert the villain, find the asset in the failure, jump to the second-order effect, switch point of view, flip cost and benefit.
4. **Rhythm:** put one sentence per line and look for a "jagged edge" of varied lengths. Read it aloud.
5. **Tone:** talk to one close friend, not "an audience".
6. **Hook:** handed to `viral-hooks`. For video, lead with a visual.
- **Length budget:** about 2 spoken words per second in English (30 s ≈ 60–75 words). **Tamil words are longer**, so we should measure our own rate from the viral episode's voice-over instead of using this figure.
- **Never invent facts** to make the arc work.

**Judged against our recipe:** this is the closest match of all the items.
- Our 6-step ladder *is* a but/therefore chain: "the train needs huge power, **but** a house wire would melt, **therefore** the OHE wire, **but** heat makes copper sag, **therefore** the counterweight…".
- "Last dab" = our **surprise final step**. The skill makes us write that line first, which fixes the weak-reveal problem in our weaker episodes.
- "Lens" = why the fan-vs-train framing worked: it is the viewer's own point of view, not the textbook's.
- Topic: partly. Hook: hands off. Simple: partly (tone, rhythm). Surprise: **yes**.

**How it plugs in:** the core of the script step. Rule for our skill: **write frame 0 and the surprise final line first; then fill 5–6 ladder steps joined only by "but/therefore"; then check length against our measured Tamil speech rate.**

**Verdict: ADAPT** (the core of our script skill). Its audit mode can be run as-is today on an English draft of a script while our own skill is built.

---

## 21. "viral-hooks"

**Identified:** two strong matches with the same name:
- **artemnovitckii/content-skills → `viral-hooks`** (MIT). Most likely the one meant, because items 19–22 are the same pack. Confidence: high.
- **vyralcontent/content-skills → `viral-hooks`** (MIT, 368 stars; the most widely listed in directories). Others also exist (blotato, AGPL-3.0; omer-metin; aiskillstore copies).

**Artem's version: key rules (paraphrased)**
- A hook has one job: help the right viewer decide to keep watching. It needs **topic clarity within 1–2 seconds** and **curiosity aimed at the viewer**.
- **The four hook killers:**
  1. **Delay:** topic arrives too late (greetings, "let me explain").
  2. **Confusion:** the viewer has to re-read or re-hear it.
  3. **Irrelevance:** clear, but "not for me". Fix by switching "I" to "you" and framing around a pain the viewer feels.
  4. **Disinterest:** clear and relevant but no open question. Fix with **A-vs-B contrast** (what the viewer believes vs. what you will show).
- Platform table: for Reels/Shorts the hook is **the first 1–2 seconds, spoken + visual; "eyes beat ears"**.
- **Banned openers:** "let me explain", "nobody talks about this" (without naming the thing), "you won't believe", and a call to action as the opener.
- Write 3 variants, each built from a different mix of techniques. Audit by quoting the exact words that fail.
- Don't promise what the video doesn't deliver.

**Vyral's version: extra ideas worth taking**
- **Three-layer hook:** visual (first frame) + spoken line + on-screen text (3–7 words), all landing in the first 1–2 seconds. **It must work with the sound off.**
- Write 6–10 hooks across at least 3 types; **if you can't write a good hook, the idea is weak**.
- Film or render 2–3 variants and compare 3-second retention.
- Same caution as item 17: contains built-in promotion of the paid "Vyral" product.

**Judged against our recipe:**
- Hook: **yes**. Our viral frame 0 passes all four killers: no delay (the fan and train are on screen at once), no confusion, relevant (it is *your* house wire), and a strong A-vs-B contrast (a household plug vs. a 130 km/h train).
- Topic: partly ("if you can't hook it, drop it"). Simple: yes (6th-grade hooks). Surprise: indirectly ("payoff must match promise").
- **Gap:** neither skill knows that for us **the visual is the hook**. Our version needs a "frame-0 rule": the first frame must show the **familiar object and the impossible-seeming big thing physically connected**, readable on mute, with the Tamil question as large on-screen text.

**How it plugs in:** the hook step after the script: generate 3 frame-0 + spoken-line + on-screen-text combos, run the 4-killer audit, and pick one. For A/B tests, Instagram trial reels allow comparing two openers.

**Verdict: ADAPT.** Combine Artem's 4-killer audit with Vyral's three-layer and "works on mute" rules, plus our frame-0 rule. Drop the Vyral promotion text.

---

## 22. "anti ai writing"

**Identified:** https://github.com/artemnovitckii/content-skills/tree/master/anti-ai-writing (MIT). Confidence: high (same pack, same name). Other well-known options: **blader/humanizer** (MIT; 24 patterns taken from Wikipedia's "Signs of AI writing" guide) and several forks; `anti-ai-writing` by cdeistopened on skills.sh.

**What it does:** removes the patterns that make text read as machine-written. The stated goal is not "avoid sounding like AI" but "**sound like a specific person who has something to say**". Specific detail is the main tool.

**Key rules (paraphrased):**
- **Five problems:** vague category words; inflating normal facts into "turning points"; hedging; flat rhythm; borrowed corporate or guru tone.
- **Rule priority:** accurate > clear > specific > voiced > stylish.
- **Specificity ladder:** vague → specific → concrete → lived. Aim for level 3 or higher. Never invent numbers.
- **The #1 tell: "It's not X, it's Y" (negative parallelism)** and its variants. Delete the rejected half and state the real claim with a fact. Exception: an A-vs-B contrast in a hook is allowed if B is concrete and the video delivers it.
- Default to literal language; metaphors must pass 5 tests. There are banned metaphor families and verbs.
- Word blocklists ("delve", "unlock", "game-changer"…), dead openings, dead transitions, engagement bait ("read that again"), and em-dash overuse.
- **Spoken vs written:** for scripts, apply only the **spoken subset** (specificity, cutting hollow reframes, inflation and filler). Apply the **full pass** to captions and other written text.

**Judged against our recipe:** Simple: partly. Surprise: partly (a hollow "it's not X, it's Y" ending is the opposite of a real reveal). Topic/Hook: no. Its biggest value for us is the **specificity ladder**: "heat expands copper" works because it is *lived* Tamil Nadu detail.

**Tamil-specific AI tells to add** (not in any skill found):
- Throat-clearing openers like "நண்பர்களே, இன்று நாம் பார்க்கப்போவது…" ("Friends, today we will see…").
- Written or literary Tamil in a spoken script.
- Word-for-word translations of English idioms.
- "It's not X, it's Y" translated directly into Tamil.
- Over-formal endings ("இதுதான் அறிவியலின் அதிசயம்", "this is the wonder of science") instead of the concrete surprise.

**How it plugs in:** the last text pass. Spoken subset on the voice-over script; full pass on the Instagram caption, YouTube title and description.

**Verdict: ADAPT.** Take the spoken subset, the specificity ladder and the "not X but Y" rule into our script skill; add the Tamil tells above. blader/humanizer is good but aimed at written English prose, so **SKIP** it for scripts.

---

## 25. Remotion and its agent skills

**Identified:** https://www.remotion.dev (React-based programmatic video) and the official skills repo **https://github.com/remotion-dev/skills** (9.1k stars, updated 7 Dec 2026). Install: `npx remotion skills add` or `npx skills add remotion-dev/skills`. Confidence: high.

**What the skills cover:** a router skill `remotion-best-practices` plus `remotion-create`, `-markup` (compositions, animation, fonts, audio, **3D via @remotion/three**), `-studio` (live preview with editable props), `-render`, `-maps` (Mapbox/MapLibre routes and **CesiumJS 3D flyovers**), `-elements` (ready-made components such as lower thirds), `-captions` (transcribe, import SRT, display), `-saas`, `-interactivity`, `-docs`, `-license`, `-upgrade`, `-multimedia`.

**Notable rules in the skills:**
- Only render when the user explicitly asks; preview in Studio first.
- Don't overwrite changes the user made by hand.
- **3D rule:** wrap Three.js in `<ThreeCanvas>`, and **every animation must be driven by the frame number, never by a real-time clock** (R3F's `useFrame` is forbidden), or renders flicker.
- **Caution:** the `remotion-license` skill can open Stripe checkout and manage team members through an MCP server. A human should do licensing.

**License:** Remotion is **source-available, not open source**. It is free for individuals and companies of up to 3 people. Above that: "Creators" at $25 per seat per month, or "Automators" at $0.01 per render with a $100 monthly minimum. The skills repo has no license file.

**Good at (for us):**
- Most mature code-video ecosystem: many examples, cloud rendering (Lambda), Studio preview.
- Captions tooling and an Elements library for quick overlays.
- **Maps:** animated routes and 3D flyovers, useful for Tamil Nadu geography inserts (for example a Chennai → Madurai train route).
- Proven for our genre: our `01-tools.md` notes that Segment Zero builds its 3D Shorts with three.js + **Remotion** for editing.

**Bad at (for us):**
- Adds a React layer our current HTML/Babylon/Puppeteer pipeline does not need. HyperFrames is plain HTML and very close to our existing `renderAt(t)` model.
- License limits if the team grows past 3 people (HyperFrames is Apache-2.0 with no limits).
- Its built-in Whisper captioning is not our best option for Tamil. `03-extra-tools.md` recommends WhisperX with a Tamil model.
- The 3D is plain Three.js; it does not make our toon look better. That comes from Blender or our own shaders.
- Both tools shape Tamil text correctly, because both render in Chrome.

**Verdict: SKIP as the main compositor.** This agrees with `03-extra-tools.md` §7.3: **HyperFrames stays.** **ADAPT** one rule into our Babylon/HyperFrames skills: "all motion is a pure function of frame/time t; no real-time clocks or physics ticking on their own." Revisit `remotion-maps` only if we need many map inserts.

---

## 10. trends.google.com: using Google Trends for topic choice

**What it is:** Google's free tool that shows *relative* search interest (0–100, scaled within each query), not absolute search volume.

**How our channel should use it (a 15-minute weekly routine):**
1. **Explore → set location to India, then drill down to Tamil Nadu** (sub-region). "Interest by subregion" shows whether Tamil Nadu searches a topic *more* than other states. That is a strong "local angle" signal.
2. **Switch "Web Search" to "YouTube Search"** (the property dropdown). This shows what people search for *on YouTube*. Caution: YouTube data at Tamil Nadu level is often too thin ("not enough data"), so use India-level YouTube Search and Tamil Nadu-level Web Search together.
3. **Compare up to 5 candidate topics** at once (for example "train current", "lightning", "pressure cooker whistle", "AC", "rocket"). Pick the steadiest or rising one, not the spike.
4. **Search in both scripts:** English or Tanglish ("train eppadi odudhu") **and** Tamil script. Or use **Topics** (entities like "Electric locomotive"), which group all languages and spellings.
5. **Related queries → "Rising" and "Breakout"** show new questions people are asking. Use the **Science category filter** to cut noise.
6. **Trending Now** (India; narrower locations can be chosen where available) for fast news hooks. Use with care: news spikes fade in days, and some topics (accidents, disasters) are sensitive.
7. **Seasonal calendar:** use a 5-year view to find yearly peaks, then publish 1–2 weeks *before* them. Likely Tamil Nadu examples to check: summer heat (April–May: fans, AC, why copper wire sags), the north-east monsoon (October–December: lightning, cyclones, floods), Pongal (January), Diwali (crackers), exam season, and ISRO launches.
8. Every chart has a **CSV download**. Paste the CSVs into the topic-picker step (item 17) instead of scraping.

**Judged against our recipe:** Trends helps the **Topic** check only. It tells us *what people already wonder about*, but not whether the topic has a fan-vs-train style visual or a surprise ending; that is the topic-picker's job. Use it to **choose between** our ideas, not to generate them.

**API / automation options:**

| Option | Status | Notes | Verdict |
|---|---|---|---|
| **Official Google Trends API (alpha)** — https://developers.google.com/search/apis/trends | Announced July 2025; still alpha, apply for access | Consistently scaled data (comparable across requests), about 5 years, daily/weekly/monthly/yearly, **region and sub-region breakdowns using ISO 3166-2 codes (Tamil Nadu = IN-TN)**. The announcement does not say whether YouTube Search is included | **Apply now**, use later if accepted |
| pytrends (unofficial Python) | **Archived** on GitHub; scrapes the website | Breaks often, rate-limited | **SKIP** |
| Community "Google Trends MCP" servers (npm `google-trends-mcp`, HasData, others) | Unofficial; scrape Google or use a paid proxy API | Some support interest by region and a YouTube property. Not vetted; may break Google's terms | **SKIP for now** |
| Paid SERP APIs (e.g. SerpApi's Google Trends engine) | Paid per search | Supports a YouTube property and sub-region geo codes | Only if the weekly manual check becomes a burden |
| A dedicated Claude skill for Trends | **None found** | — | Our topic-picker reads pasted CSVs |

**Verdict: USE manually** (weekly check + CSV export into our topic-picker skill). **Apply** for the official API alpha. **SKIP** pytrends and unofficial scrapers.

---

## Related find (not on the list, worth a look for the animation side)

- **https://github.com/artemnovitckii/claude-animation-skills** (MIT, about 2.4k stars, same author as items 19–22). It has eleven Claude Code animation skills for Reels, including **`zach-3d-films`, a three.js "what if" 3D cartoon explainer** with voice-over-timed captions, local Kokoro TTS and local word timing. It uses HyperFrames for some skills. It is English-only, so Tamil voice and captions would need our own stack. Worth reading next to `03-extra-tools.md` §1.

## Proposed channel skill: `ulagam-script` (one page, built from the items above)

1. **Topic gate** (item 17 + Trends): relatable object, hook-in-60-seconds, at least 5 ladder steps, a surprise last step, a local TN detail, and Trends steady or rising. Any fail → next idea.
2. **Write the ends first** (storytelling): frame-0 picture + spoken question, and the surprise final line.
3. **Ladder** (storytelling): 5–6 steps, each "✕ problem → ✓ part", joined only by "but/therefore". At least one Tamil Nadu detail. Set up the surprise early (for example, show the rails in frame 0).
4. **Hook audit** (viral-hooks): 4 killers + 3 layers + works on mute + frame-0 rule.
5. **Tamil simplicity pass** (dumbify, rewritten): spoken forms, words viewers really use, one idea per line, example instead of definition.
6. **Anti-AI pass** (spoken subset + Tamil tells); full pass on caption and title.
7. **Director gate** (hoodini ideas + SallyRS checks): timed beat sheet with a value shift per beat → shot list → still frames approved → build → render checks.

## Sources

- artemnovitckii/content-skills: https://github.com/artemnovitckii/content-skills (README, dumbify, storytelling, viral-hooks, anti-ai-writing SKILL.md files read)
- skills.rest dumbify listing: https://skills.rest/skill/dumbify
- vyralcontent/content-skills: https://github.com/vyralcontent/content-skills (viral-hooks, viral-short-form-ideas, references/idea-evaluation.md read)
- 0xhughs/director-skills: https://github.com/0xhughs/director-skills
- hoodini/ai-agents-skills director: https://github.com/hoodini/ai-agents-skills/tree/master/skills/director (SKILL.md read)
- SallyRS/video-director: https://github.com/SallyRS/video-director
- wuwangzhang1216/DirectorSKILL: https://github.com/wuwangzhang1216/DirectorSKILL
- dvorkinguy youtube-content-ideator: https://skills.sh/dvorkinguy/claude-skills-agents/youtube-content-ideator
- blader/humanizer and forks (via search): https://github.com/c-b-g-m/blader-humanizer
- Remotion skills: https://github.com/remotion-dev/skills (README, router SKILL.md, 3d.md, license reference read)
- Remotion pricing: https://www.remotion.dev/docs/license/pricing
- HyperFrames vs Remotion (HeyGen's own comparison, so biased): https://hyperframes.heygen.com/guides/hyperframes-vs-remotion
- Google Trends API alpha: https://developers.google.com/search/blog/2025/07/trends-api and https://developers.google.com/search/apis/trends
- pytrends (archived): https://github.com/GeneralMills/pytrends
- Google Trends MCP listings: https://mcpservers.org/servers/hasdata/google-trends-mcp, https://socket.dev/npm/package/google-trends-mcp
- artemnovitckii/claude-animation-skills: https://github.com/artemnovitckii/claude-animation-skills
