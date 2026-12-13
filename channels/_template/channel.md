# Channel: <Channel Name>

Copy this `_template` folder to `channels/<channel-id>/` and fill in the channel's details.
The director skill (`../../.claude/skills/director/`) is shared across all channels. Channel decisions here override older research notes.

## Brand
- Top-left badges: YouTube icon + `@<YouTubeHandle>`, Instagram icon + `@<InstagramHandle>`. Not the channel name.
- Starter code: `../../episodes/_template/index.html` (`#handles`).

## How videos are made
- **Character / mascot rule:** (e.g. No mascot, or describe the channel's mascot).
- **Cutaways:** (e.g. Opaque cutaways where panels lift off — no see-through x-ray).
- **Assets:** Built in code using `../../engine/materials.js` and `../../assets/`, or Blender/Sculta GLB with owner's OK.
- **Owner approval, in this order:** hook → script and narration style → Gate A look and shots → Gate B browser preview. No MP4 render before Gate B approval.

## Look and style
- Full standard: `../../research/08-segmentzero-vehicle-look.md`.
- Shared look helpers: `../../engine/materials.js` (`weather()`, `MAT`, `mergeStatic`) and `../../engine/look.js` (`setupStage`, `setupGoldenHourLights`, `setupComposer`).

## Layout (1080×1920)
- Keep text inside x 54–886 and y 202–1469.
- Captions centred at y ≈ 1405.

## Narration
- Voice settings live in `voice-settings.json` in this channel folder.
- Language & tone: (e.g. conversational English / spoken Tamil, target words/sec).
- Build voice with the shared director tool:
  `python .claude/skills/director/scripts/build_voice.py <project> <narration.json>`
- **No gaps:** each line's slot is its speech plus a short breath; time the animation to `voice-check.json`.

## Audience and targets
- Who watches and from which feed (Shorts / Reels):
- Targets (e.g. stayed to watch ≥ 60%, APV ≥ 100%):

## Banned
Calm establishing shot at frame 0, toy-like primitives, anything static > 4 s, duplicated top/bottom text.

## Episodes
- Source projects: `../../episodes/<channel-id>/<episode-id>/`
- Outputs (scripts, bibles, previews, audio, final MP4): `../../out/<channel-id>/<episode-id>/`
