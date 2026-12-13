# Episodes

Source scene projects live under `episodes/<channel>/<episode-id>/`.
Rendered previews, scripts, bibles, audio, and final MP4s are written separately into `out/<channel>/<episode-id>/`.

## Starting a new episode
1. Copy `episodes/_template/` to `episodes/<channel>/<episode-id>/`.
2. Update `episode.json` with `{"channel": "<channel>", "episode": "<episode-id>"}`.
3. Update the handle badges in `index.html` for that channel.
4. Build the voice after Gate 1 script approval:
   `python .claude/skills/director/scripts/build_voice.py episodes/<channel>/<episode-id> narration.json`
5. Preview live in the browser:
   `node engine/server.mjs episodes/<channel>/<episode-id>`
6. Render Gate A stills:
   `node engine/stills.mjs episodes/<channel>/<episode-id>`
7. Run Gate B checks:
   `node .claude/skills/director/scripts/review-frames.mjs episodes/<channel>/<episode-id>`
8. After owner approval of the browser preview, render the final MP4:
   `node engine/render.mjs episodes/<channel>/<episode-id> --approved`
