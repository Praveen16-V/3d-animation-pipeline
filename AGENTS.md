# 3D Animation Pipeline — Agent Guide

This workspace is a multi-channel 3D vertical-video (1080×1920, 30 fps) animation pipeline built on Three.js, Python TTS, and headless browser rendering. Every channel is self-contained under `channels/<channel-id>/` and mirrored across `.agents/skills/` and `.claude/skills/` so this pipeline works in **any AI tool** (Antigravity, Claude Code, Codex, Cursor, Gemini CLI, etc.).

## Channels

| Channel ID | Name | Direction & Skill | Voice Settings | Episode Starter |
|---|---|---|---|---|
| `ulagamarivom` | Ulagam Arivom 3D (உலகம் அறிவோம்) | [channel.md](channels/ulagamarivom/channel.md) · [ulagamarivom-realism](.agents/skills/ulagamarivom-realism/SKILL.md) | [voice-settings.json](channels/ulagamarivom/voice-settings.json) | `episodes/_template/` |
| `nali-animations` | Nali Animations (`@nalianimations`) | [channel.md](channels/nali-animations/channel.md) · [SKILL.md](.agents/skills/nali-animations/SKILL.md) · `channels/nali-animations/skills/` | [voice-settings.json](channels/nali-animations/voice-settings.json) | `channels/nali-animations/episode-template/` |
| `frame-zero-stories` | Frame Zero Stories (`@theframezerostories`) | [channel.md](channels/frame-zero-stories/channel.md) · [style.md](channels/frame-zero-stories/style.md) · [SKILL.md](.agents/skills/frame-zero-stories/SKILL.md) | [voice-settings.json](channels/frame-zero-stories/voice-settings.json) | `channels/frame-zero-stories/episode-template/` |
| `dei-porambokku` | Dei Porambokku (டேய் பொறம்போக்கு · `@deiporambokku`) | [channel.md](channels/dei-porambokku/channel.md) · [DIRECTOR-PLAYBOOK.md](channels/dei-porambokku/DIRECTOR-PLAYBOOK.md) · [SKILL.md](.agents/skills/dei-porambokku/SKILL.md) | [voice-settings.json](channels/dei-porambokku/voice-settings.json) | `episodes/_template/` |
| `ilan-frames` | Ilan Frames | [channel.md](channels/ilan-frames/channel.md) · [production-rules.md](channels/ilan-frames/production-rules.md) · [SKILL.md](.agents/skills/ilan-frames/SKILL.md) | [voice-settings.json](channels/ilan-frames/voice-settings.json) | `episodes/_template/` |
| `samayal-ragasiyam` | Samayal Ragasiyam / Cooking Ragasiyam (`@cookingragasiyam`) | [channel.md](channels/samayal-ragasiyam/channel.md) · [tamil-3d-cooking.md](channels/samayal-ragasiyam/tamil-3d-cooking.md) · [SKILL.md](.agents/skills/samayal-ragasiyam/SKILL.md) | [voice-settings.json](channels/samayal-ragasiyam/voice-settings.json) | `episodes/_template/` |
| `topple-lab` | Topple Lab (`@topplelab`) | [channel.md](channels/topple-lab/channel.md) · [BRAND.md](channels/topple-lab/BRAND.md) · [SKILL.md](.agents/skills/topple-lab/SKILL.md) | — *(ASMR foley, no voiceover)* | `episodes/_template/` |
| `one-rule-fights` | One Rule Fights | [channel.md](channels/one-rule-fights/channel.md) | — | `episodes/_template/` |

## Core Workflow (all channels)

1. Read [.claude/skills/director/SKILL.md](.claude/skills/director/SKILL.md) and the target channel's `channels/<channel>/channel.md` (plus its channel-specific skill listed above).
2. Follow the three owner-approval gates in order:
   - **Gate 1 — Hook, script & narration:** Write `out/<channel>/<episode>/script-sheet.md` and get owner approval. Build voice (for narrated channels) with:
     `python .claude/skills/director/scripts/build_voice.py episodes/<channel>/<episode> narration.json`
   - **Gate A — Look & shot bible:** Write `out/<channel>/<episode>/look-and-shot-bible.md`, render stills (`node engine/stills.mjs episodes/<channel>/<episode>`), and get owner approval.
   - **Gate B — Preview review:** Run `node .claude/skills/director/scripts/review-frames.mjs episodes/<channel>/<episode>`, inspect the live preview (`node engine/server.mjs episodes/<channel>/<episode>`), and get owner approval before final render (`node engine/render.mjs episodes/<channel>/<episode> --approved`).

## Skills Locations

- Shared director skill & scripts: `.claude/skills/director/`
- Channel skills (mirrored for cross-AI discovery): `.agents/skills/` and `.claude/skills/` (plus `channels/nali-animations/skills/` for Nali).
