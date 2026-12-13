# Channel: Ulagam Arivom 3D

Everything specific to this channel lives here. The director skill (`../../.claude/skills/director/`) is shared
by all channels. Owner decisions below override older research notes.

## Brand
- Top-left badges: YouTube icon + `@UlagamArivom3D`, Instagram icon + `@ulagamarivom`. Not the channel name.
- **Per-platform exports (13 Dec 2026):** YouTube and Instagram both display YouTube @UlagamArivom3D and Instagram @ulagamarivom. Only Facebook hides the YouTube badge. On Facebook show Instagram and Facebook @ulagamarivom. Never include `#InstagramReels` in Facebook captions.
- Set the body platform from the platform query before the first rendered frame, including with a custom player. Use the channel-specific Instagram CSS override from Episode 28's index.html. Export with `--platform yt`, `--platform ig` and `--platform fb` as requested. Verify each MP4's actual badges after rendering.
- Working badge code: `../../episodes/_template/index.html` (`#handles`).

## How videos are made (owner decisions, 11 Dec 2026)
- **No mascot or character.** Objects and the camera tell the story.
- Use the Episode 28 V2 X-ray and physical cutaway style below. This replaces the earlier opaque-only direction.
- **Realistic objects built in code**, in the Segment Zero style. Download only if needed, with the owner's OK.
- **Owner approval, in this order:** the hook, then script and narration style, then look and shots, then the browser preview.
  No MP4 is rendered before the last approval.

## Episode 28 V2 production standard · approved 13 Dec 2026

Apply [Ulagam Arivom realism](../../.agents/skills/ulagamarivom-realism/SKILL.md) on every animation and rebuild, including work by sub-agents. EP28 V2 sets the minimum finish. WatchTheWhySide's guardrail Reel is the visual reference for material detail, physical contact, selective transparency and camera continuity. Judge the actual pictures before accepting technical checks.

Use [the sewing machine](../../episodes/ulagamarivom/ep28-sewing-machine/sequence.js) as the baseline for future Ulagam Arivom videos. Review [Ulla Enna Irukku](../../research/12-uei-harvester-instagram-30fps.md) and [The Why Side](../../research/13-whyside-guardrail-instagram-30fps.md) before planning the shots.

- Open on a visible problem in motion. Let the audience see a failed attempt, the part that fixes it and a final test of the same problem.
- Model the real mechanism in its housing. Begin in a warm everyday setting. Reveal it with a brief cyan rim-lit X-ray against navy, then push inside or physically slide a panel away. Keep the working part solid and warm. Use selective transparency to clear obstructions, then restore the exterior.
- Match surface detail to the material. For thread and fabric use matte fibres and fine twisted strands, with the strongest detail in close-ups. Check for shimmer in motion.
- Follow one moving object through the process. Change framing with each new action, usually every 1.5–3 seconds. Use close tracking, overhead views and magnified sections. Show critical contact slowly, then replay at operating speed. Check the action with the sound off.
- Use a short part name, a tracking leader and a gold ring or edge on the moving part. Keep Tamil captions low and highlight only key words. Review the tallest glyphs and the 30 fps transitions at phone size.
- After the proof, return from inside to the working machine. Record a fresh recap with the same Tamil voice, adapting “இப்ப நீங்க ஒரு [பொருள்] எப்படி வேலை செய்யுதுன்னு ஜீரோல இருந்து பாத்துட்டீங்க!” to the subject. Invite viewers to subscribe to உலகம் அறிவோம். Keep the camera moving as the red subscribe button clicks, changes state and the bell rings. Time these actions to the actual recording.

## Look and style
### Material realism · owner direction, 13 December 2026
- Give every visible surface the texture and reflectivity of its real material. Avoid a uniform glossy finish. Use reference photos to judge colour, texture scale, roughness and wear.
- For railway scenes, keep the wheel contact strip polished, the rail sides oxidised and rough, the concrete porous, the ballast angular and dusty, and the rubber dark and matte. Use fine surface relief and varied roughness so these differences hold up in close-ups.
- Before each preview, inspect a wide shot and moving close-ups under the actual scene lighting at phone size. Check that the materials are distinguishable without labels. If unrelated surfaces share a glossy sheen or highlights hide detail, correct the material maps, reflections and lighting before sharing. Keep the cyan X-ray glow confined to the reveal.

### Lighting and shared assets
- Full notes: `../../research/08-segmentzero-vehicle-look.md`.
- Matte paint (roughness 0.5 or more), soft colour mottling, lighter top faces, dirt band near the floor.
- Golden-hour light: low warm sun, blue sky fill, cool rim, sky-tinted haze. Richer colour, cool shadows,
  warm highlights, no film grain, one glow at a time.
- Working code: shared `../../engine/materials.js` (`weather()`, `MAT`, `mergeStatic`), `../../engine/look.js`, and `../../assets/procedural/` (promoted from `../../samples/fridge-full/`).

## Layout (1080×1920)
- Keep text inside x 54–886 and y 202–1469.
- One-word captions centred at y ≈ 1419 for the 62 px Episode 28 font. Keep the full outline inside the safe area and raise taller fonts as needed.

## Narration (from episodes 022–025, confirm on each script sheet)
- Gemini TTS voice `ta-in-assistant-3` (warm female Tamil teacher), tempo 1.2, mastered to −14.5 LUFS.
- Spoken Tamil (pechu tamizh), never textbook Tamil.
- **Reference episode: 022 (train).** The owner wants every voice-over to sound the same as 022: same voice,
  speed, flow, background bed and accents (owner, 11 Dec 2026, after the fridge v1 voice had long gaps).
  Settings live in `voice-settings.json` inside this channel folder; build it with the shared tool, never a hand-made ffmpeg mix:
  `.claude/skills/director/scripts/build_voice.py <project> <narration.json>` (uses `engine/voice/tts.py` and `channels/ulagamarivom/voice-settings.json`).
- **Line shape like 022:** one flowing line per step: problem, fix, "இது <English part>", proof. About 2.4–2.6
  spoken words per second overall.
- **No gaps:** each line's slot is its speech plus ~0.2 s breath (35 ms lead-in). The next line starts right
  after. Never give lines fixed beat slots; time the animation to the voice, not the voice to the animation.

## Audience and targets
From the channel's own playbook (`../../../Ulagam Arivom 3D/DIRECTOR-PLAYBOOK.md`, read-only from here):
- Mostly 25–44 year old Tamil adults on phones, arriving from the Shorts feed. Not childish.
- Targets: stayed to watch ≥ 60%, average percentage viewed ≥ 100%.
- Winning topic test: an everyday machine they touch weekly, with a hidden trick inside, and a visible failure or surprising outcome the mechanism can explain.

## Story selection before scripting · 13 Dec 2026

Read [the verified topic and hook comparison](../../research/14-ulagamarivom-topic-and-hook-review.md) at the concept stage. Apply its five-question comparison before recommending a topic. Keep a short table with the closest successful and weaker precedents, the audience prediction, muted first three seconds, verified mechanism and final proof. Separate subject choice from the opening, title and thumbnail. Compare results at equal ages within each platform where possible. The train and Chennai tunnel are the two recent cross-platform references. Treat the newer hydraulic JCB as a separate test. The guardrail study illustrates a second route through a surprising reversal. A familiar shortcut is one option. Avoid forcing the same opener onto every subject.

## Concept & IG Rules (learned 12 Dec 2026)
Full study: `../../research/10-rival-study-uei-eib-whyside.md`.
- **5-part concept test:** (1) Everyday TN machine they have personally seen, (2) open with a visible challenge or surprising consequence, (3) introduce each part when it answers a visible question, (4) include 1 quick everyday visual analogy mid-video + 1 closing "aha!" twist, (5) seed local memory for comments.
- **No static hero frame 0:** Frame 0 must show human struggle, active motion, or an impossible paradox (static bike showcase scored 86K vs 4.1M for active farmers).
- **Cutaway & pacing tools:** Use two-tone silver-vs-bronze coding on interacting moving parts, mechanism speed ramps (`slow-mo → full RPM`), and bold floating world numbers (`1× → 100×`, `3,500 PSI`) at payoff beats.
- **Instagram Reels:** Drop multi-row checklist HUDs during playback; use a clean upper-third Tamil hook title, a 6-part caption with a numbered `இந்த வீடியோல:` glossary + 5 tight hashtags (never `#InstagramReels` on FB), and post a specific question comment ~3 minutes after upload.

## Inner-Machine Cutaways, Closeups & 30 fps QA (owner decisions, 12 Dec 2026)
Learned while building and refining Episode 027 (`ep27-jcb`):
- **Show inner parts INSIDE the real machine — not detached outside benches:** Build internal mechanisms (pumps, valves, rams, tanks) physically inside the hero machine's real bays/housings. Only standalone physics analogies (like a tractor pull or syringe/Pascal demo) sit separately.
- **When removing outer panels physically:** Unlatch and lift/slide the real outer painted hood, door, sleeve, or half-shell cleanly **all the way off-screen** (`visible` only hidden past `0.92–0.96` travel) so panels never pop out mid-frame.
- **Frame every inner mechanism in tight phone-readable closeup:** Push the camera in close (`~2.2–3.1 m`, `fov 34–36°`) so gears, seals, springs, spools, and oil streams fill ~65–80% of the vertical `9:16` width. Clear any obstructing exterior parts (e.g., lift loader arms clear of the engine bay; mount valve bays above tires or behind tire edges) so zero wheels or bars block the closeup.
- **Continuous exterior camera whips between machine bays:** Glide the camera smoothly along the exterior of the machine (`z` well outside max width) from bay to bay so viewers understand spatial location inside the real machine; use crisp `0.24 s` white-flash cuts only on true scene/prop swaps.
- **Audit at full native 30 fps (never lower) before rendering:** Scan all `duration × 30` frames for `0` page errors, `0` flat frames, `0` freezes (`maxFreezeSec: 0`), and `0` safe-zone violations, and visually inspect **30 fps contact strips** of every panel lift-off, chamber cross-fade, linkage move, and physics release (exact world-space gravity release, C1-continuous tilts, open-front `DoubleSide` cutaway pipes cradling flow beads).

## Banned
Calm establishing shot at frame 0, toy-like primitives, anything static for more than 3–4 s, the same text at
the top and bottom, empty black backgrounds for exterior shots. Use navy for interior reveals.

## Episodes
Each episode has its own folder: `../../out/ulagamarivom/<episode-id>/`
