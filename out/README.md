# out: results for all channels

`out/<channel>/<episode-id>/` — one folder per episode, nothing shared between episodes.

An episode folder holds:
- `script-sheet.md` (owner-approved script and narration)
- `look-and-shot-bible.md`
- `review.md` and `review/` (director checks)
- `previews/` (still frames shared for feedback)
- the final video (`<episode-id>.mp4`), thumbnail and upload text

The code project that builds an episode names its channel and episode id in `episode.json`; the renderer and
the director checker use it to write into the right folder.
