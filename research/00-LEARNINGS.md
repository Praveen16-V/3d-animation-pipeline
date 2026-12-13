# 00 — Learnings Summary (read this first)

**Date:** 10 December 2026 · **For:** Ulagam Arivom 3D, and later other channels using this shared pipeline.
**Status:** learning only. Nothing installed, nothing bought, no skills created yet. Skills get built from this after your approval.

Detail files:
- [01-tools.md](01-tools.md): every tool, site and repo on your list (items 1–13, 24–26), incl. codedshorts.com and getupinside.com.
- [02-skills-and-writing.md](02-skills-and-writing.md): script choosing, director, dumbify, storytelling, viral hooks, anti-AI writing, Remotion, Google Trends.
- [03-extra-tools.md](03-extra-tools.md): 42 extra tools rated (Blender toon, asset libraries, AI 3D, rigging, captions).
- [04-reference-videos.md](04-reference-videos.md): 11 top Shorts measured at 30 fps + 26 rules. Contact sheets in [ref-frames/](ref-frames/).
- [05a](05a-segmentzero-craft-top1-5.md) + [05b](05b-segmentzero-craft-top6-10.md): Segment Zero's top 10 Shorts studied frame by frame at 30 fps (transitions, camera, acting, machines, captions).
- [06-zero-to-build-spec.md](06-zero-to-build-spec.md): the new Zero-to-Build format, screen layout and measured animation numbers.
- [07-director-stage-proposal.md](07-director-stage-proposal.md): existing director skills across channels + the proposed two-gate director stage (11 Dec 2026).
- [08-segmentzero-vehicle-look.md](08-segmentzero-vehicle-look.md): how Segment Zero's vehicles, textures and colours are made, and the matte + golden-hour presets we adopted (11 Dec 2026).
- [09-segmentzero-light-colour-30fps.md](09-segmentzero-light-colour-30fps.md): Segment Zero light, colour and motion measured at 30 fps (11 Dec 2026).
- [10-rival-study-uei-eib-whyside.md](10-rival-study-uei-eib-whyside.md): deep IG + YT frame-level study of `@ullaennairukku`, `@explainedinbitz`, and `@WatchTheWhySide` (12 Dec 2026).
- **Ep 027 Inner-Cutaway & 30 fps QA rules (12 Dec 2026):** Saved in [../channels/ulagamarivom/channel.md](../channels/ulagamarivom/channel.md) and [../.claude/skills/director/references/review-checklist.md](../.claude/skills/director/references/review-checklist.md) — mount all machine subsystems inside the real hero machine with opaque lift-off outer covers gliding fully off-screen, frame inner parts in tight phone closeups (65–80% portrait width) with zero tire/arm occlusion, use continuous exterior whips between bays, and audit all `duration × 30` frames at native **30 fps** before rendering.
- **Director skill:** [../.claude/skills/director/SKILL.md](../.claude/skills/director/SKILL.md). Use it before animating and before rendering any video.
- Working example: [../samples/fridge-10s](../samples/fridge-10s) (assets.js = reusable models + `weather()` material; its bible and review are in [../out/ulagamarivom/sample-fridge-10s](../out/ulagamarivom/sample-fridge-10s)).
- Channel details: [../channels/ulagamarivom/channel.md](../channels/ulagamarivom/channel.md). Results: `../out/<channel>/<episode-id>/`.

---

## 1. The five biggest lessons

1. **Code-built 3D can be best-in-class.** Segment Zero (64.6M views in 90 days, seller-reported) is built entirely in code by Claude with three.js + Remotion. Not AI video, not Blender. Our problem was never "code"; it was **building everything from boxes and cylinders**.
2. **Quality comes from a library, not from each episode.** Segment Zero has 87 characters, 100+ costumes, 29 actions, 76 materials, 42 skies and 8 light moods, with a picture catalog Claude chooses from. We rebuild every object from scratch every episode, so nothing ever gets better.
3. **A simple character in a detailed, warmly lit world.** Ricks Clips (19–36M views) and Segment Zero both use flat round-head characters with one hat or prop for their role, inside richly modelled 3D sets with golden-hour light, long soft shadows and shallow depth of field. Our videos have no character and flat daylight.
4. **The camera never stops.** All reference videos move in 66–99% of frames, with a new framing every 1.5–3 s, whip-pans with motion blur, and focus pulls. Ours slide parts in and stop.
5. **Our 022 recipe already works; keep it.** Everyday funny frame 0 → a question everyone has → local Tamil Nadu detail → ✕/✓ build ladder → surprise final step. Trains are proven twice (our 022, and Segment Zero's three train Shorts at 1.7–4.7M).

## 2. What we found for each item on your list

| # | Item | What it is | Verdict |
|---|---|---|---|
| 1 | jolteon | Headless renderer (wrong-nebula), photoreal only | Skip for now |
| 2 | bone dry | **BoneDry**: rigging + procedural animation engine | Try (character walk/point clips, machine linkages) |
| 3 | hollyyah | **HullYeah**: cleans AI-generated/scanned meshes | Use (if we use AI 3D models) |
| 4–5 | forma / sculta | **Sculta** (Forma renamed): write precise 3D parts as code → GLB | Try (gears, cutters, blades, pantographs) |
| 6 | graphify | Knowledge-graph skill (already installed) | Not for animation |
| 7 | getupinside.com | Paid skill pack for code-built 3D Shorts ($35 lifetime) | Optional study purchase |
| 8 | egoist/motionscript | GPU video-from-TSX CLI, very young | Skip |
| 9 | scenario open source | Skills over Scenario's **paid** API + free Blender "expert" skills | Adapt ideas; paid API optional |
| 10 | trends.google.com | Topic research: YouTube Search filter + Tamil Nadu + Rising | Use manually |
| 11 | mifblender | Blender MCP, ~737 tools, render-vs-reference compare | Try (Blender look-dev and asset prep) |
| 12 | threejs | Web 3D; what Segment Zero uses | **Use as the main scene engine** |
| 13 | babylonjs | Our current engine | Keep for old episodes only |
| 14 | Wing It fire/smoke | Blender Studio-style toon VFX | Build our own toon VFX kit |
| 15 | Zelva ink style | AI-assisted 2D illustration, 90–105 s drama | Later, as a separate "story" style |
| 16 | Ricks Clips | Round-head characters in 3D worlds | **Main style reference** |
| 17 | script choosing skill | Not found by that name; closest has a good idea filter | Adapt into our script skill |
| 18 | director skills | Several; best ideas from `hoodini/director` + `SallyRS/video-director` | Adapt into our director skill |
| 19–22 | dumbify, storytelling, viral-hooks, anti-AI writing | One MIT pack (artemnovitckii/content-skills), English only | Adapt (rewrite for spoken Tamil) |
| 23 | koensalomons/keyframes | **Not found** (404; no such public repo) | Need the exact link |
| 24 | Segment Zero / codedshorts.com | The proven code-built workflow; skill €29.90, full pack €69 | **Strong study candidate** |
| 25 | remotion | React video; free only for teams ≤3 | Skip as main; HyperFrames instead |
| 26 | hyperframes | HTML → MP4 (HeyGen), agent skills | **Use** for captions, chips, compositing |

## 3. Things not on your list that we need

1. **An asset library + picture catalog.** Free commercial-use sources: Quaternius and Kenney (CC0 stylised models and animated characters), Poly Pizza (CC0/CC-BY, has an API), Poly Haven (HDRIs, textures, models; API). Indian-specific things (WAP-7 loco, MTC bus, Chennai buildings, temple, auto-rickshaw) we'll have to make once and reuse forever.
2. **Our own mascot/character kit.** A round-head Tamil explorer (matches the amber explorer in your brand art), plus role props (railway engineer cap, lab coat, helmet, police cap, farmer towel). Base options: inked 2D SVG figures (`JDhruv14/line-art-animation`, MIT) or simple 3D characters (Quaternius + Mesh2Motion auto-rig).
3. **A toon look + lighting presets.** Toon/stepped shading, outlines, golden-hour key light, cool fill, haze, depth of field: 6–8 named "light moods" like Segment Zero's.
4. **A toon VFX kit** for the Wing It look: stepped-colour fire puffs, chunky smoke trails, sparks, dust, water splash, electric arcs, x-ray/hologram mode.
5. **Tamil word-level timing** for one-word captions: WhisperX + the MIT Tamil alignment model `Harveenchadha/vakyansh-wav2vec2-tamil-tam-250`.
6. **A motion style guide**: springs, anticipation, overshoot, holds, continuous camera, whip-pans with motion blur (`iart-ai/motion-skills` has the principles).
7. **A real director review loop**: grey-block animatic timed to voice → your notes → final, with a checklist written from the reference videos, plus side-by-side comparison against a reference frame. This replaces our self-scored "53/60" reviews that passed weak visuals.
8. **Sound**: music bed + SFX on cuts/whips (YouTube Audio Library free; Epidemic Sound has a Claude connector).

## 4. Rules learned from the reference videos (short version)

Full list with numbers: [04-reference-videos.md](04-reference-videos.md#rules-for-ulagam-arivom).
- **Length:** 55–65 s for story + science; 25–40 s for a single "how it works". (Our 022 was 96 s and still worked; test shorter.)
- **Pacing:** new framing every 1.5–3 s; nothing static > 4 s; camera moving ≥ 70% of frames.
- **Hook:** voice and caption start at frame 0; subject + danger both in frame 0; 2+ visual events by 3 s.
- **Captions:** 1 word at a time (~3 changes/s), heavy font 72–80 px, white with 5–6 px black outline + hard shadow, centred at 70% height. **None of the four channels colour keywords** (our current amber/cyan highlights go against this; worth an A/B test).
- **Science made visible:** x-ray/hologram mode, molecules with faces, heat as colour, red pulsing glow on the problem part, small number chips, "follow the energy" camera.
- **Light & colour:** warm low golden-hour key, long soft shadows, cool blue fill; time of day as chapter colour; one accent colour + the only glow reserved for the hero object; shallow depth of field.
- **Character acting:** hold each reaction 0.5–1 s; sweat drop / red face + steam / snap zoom for emotions.
- **Ending:** callback punchline or "today" twist; last frame rhymes with frame 0; no end card.
- **Conflict to test:** references open with a strange *statement* ("He poured a ton of sand into a new locomotive"), but our 022 opened with a *question* and went viral. Keep both patterns and test.

## 5. Recommended direction (for your approval)

**Engine:** three.js scenes built by Claude in code (the proven Segment Zero path), **using real GLB assets instead of primitives**, with toon shading, outlines and golden-hour light presets. HyperFrames on top for captions, chips and the final MP4. Blender (+ MifBlender, Sculta, HullYeah) is the **asset factory**: model, clean and prepare Indian-specific assets and toon VFX once, export GLB, reuse forever. Babylon stays only for the old episodes.

**Styles for Ulagam Arivom (one skill each):**
1. **Toon Build** (main): Zero-to-Build machine explainers with our mascot in warm, detailed toon 3D worlds (Ricks Clips/Segment Zero look + our ✕/✓ ladder).
2. **Toon Disaster VFX**: Wing It-style fire, smoke and explosions for disaster/what-if topics.
3. **Ink Story** (later): Zelva-like graphic-novel style for history/story topics.

**Shared skills (used by every style and later by other channels):**
- `script`: topic choosing (Trends + idea filter) + 022 recipe + hooks + dumbify + anti-AI, in spoken Tamil.
- `director`: animatic → notes → final loop with the reference-video checklist.
- `asset-library`: catalog with pictures, where to get/make assets, licences.
- `captions-tamil`: word-level alignment + caption styling.
- `sound`: music and SFX rules.

## 6. Decisions only you can make

1. **Approve the direction** above (three.js + real assets + HyperFrames, Blender as the asset factory)?
2. **Buy Segment Zero's skill?** €29.90 (skill + full asset library) or €69 (adds app, course, guide). It would show exactly how their quality is achieved and give a ready asset library; the risk is looking like a clone, so we'd use it to learn and build our own Tamil look. getupinside ($35) is a second, weaker option.
3. **Which styles first?** Recommend Toon Build first, Toon Disaster VFX second, Ink Story later.
4. **Missing links:** the exact `koensalomons/keyframes` link (404), if you still want it checked.
