# 07 — Director stage for the shared pipeline (proposal, 11 Dec 2026)

**Status: approved by the owner and built on 11 Dec 2026** at `../.claude/skills/director/` (not `skills/director/` as written below). Channel pages are in `../channels/<channel>/` and episode documents in `../out/<channel>/<episode-id>/`.

## Do we already have a director? Yes, partly.

| Where | What it is | What it covers | Gap |
|---|---|---|---|
| `Ulagam Arivom 3D/.agents/skills/channel-director` + `DIRECTOR-PLAYBOOK.md` | Showrunner skill, used on episodes 011–025 (`director-brief.md`, `director-review.md` in each) | Greenlight score, shot bible (frame 0, beats every 2–3 s, hero craft spec, Tamil audio plan), automated QA, "dailies" review on 6 axes, never render before user approval | Built for the old Babylon.js engine and npm scripts. No **colour script** or **object look cards** with references. Reviews were self-graded (e.g. 53/60) and still passed weak visuals (see 00-LEARNINGS §3.7) |
| `Ilan Frames …/.claude/skills/ilan-director` | Comedy animation director | Disney principles, character acting, camera and light, visual QA before preview | Character comedy, not machine explainers |
| `Dei porambokku/DIRECTOR-PLAYBOOK.md` | Channel playbook | Retention and pacing rules | 2D cut-out style |
| This folder (research/02) | Ideas from hoodini `director` + SallyRS `video-director` | Gated phases, still-frame approval, render checks | Not built yet |

So the habits exist, but nothing does the part you asked for: **lock scenes, colours and object looks before animation**, check them **again after**, and work for every channel on the new three.js pipeline.

## Proposal: one shared `director` skill with two gates

**Gate A: before animation (Look & Shot Bible, you approve)**
1. Beat sheet, timed to the script: one row per beat, with what changes visually.
2. Colour script: one strip per beat with mood, light, key colours and the one glow.
3. Object look cards: for each hero object, a real-world reference, the must-have details, the materials, and library or GLB vs built-in-code.
4. Shot list: camera, framing, transitions, and on-screen chips and captions.
5. Frame-0 and climax stills shown in the browser preview. Animation starts only after you OK them.

**Gate B: after animation, before render (Director review, you approve)**
1. Browser preview player (play, scrub, frame step) plus a contact sheet of about 15–30 frames.
2. Checklist written from the reference videos: frame-0 hook, a visual change every 2–3 s, realism per look card, colour script followed, caption and chip overlap, safe zones, the one glow.
3. A second Claude grades it fresh, not the builder. It writes `review.md` with frame-level fixes.
4. You watch the preview and give notes. **Only your OK unlocks `render.mjs --approved`.**

Example of both gates for the fridge sample: `../out/ulagamarivom/sample-fridge-10s/look-and-shot-bible.md` and `review-v2.md`.

## Where it would live

`3d Animation pipeline/skills/director/` (shared). Each channel adds its own page (brand, colours, audience, KPIs). For Ulagam Arivom, that page can reuse the KPIs from its existing `DIRECTOR-PLAYBOOK.md`. Changing the channel folders themselves needs your OK.
