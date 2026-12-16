# Pre-render QA checklist (every episode, before showing the user)

Written 2026-11-18 from the Ep1 long-form 18-point feedback. Run all of it after the animation is done and BEFORE asking for render approval.

## 1. Automatic staging check (every frame, 30 fps, no video encode)

```
node engine/render.js <ep> --v2 --overlaps --workers 4        # ~1.5 min for 5 min of video
```

Report: `episodes/<ep>/build/qa-staging.txt` (and `.json`). Each line gives a time, the frames, the script line, who, and what:

| kind  | means | must be |
|-------|-------|---------|
| `in`    | part of a character inside furniture, a wall, the door, the window, a table or a lamp | 0, except 1-8 frame passes through a doorway |
| `floor` | part of a character below the floor (deeper than 3 cm) | 0 for heads and bodies; shoe soles of 4-6 cm are OK |
| `cuts`  | two characters' cards slicing through each other | 0, except single transition frames |
| `face`  | a face hidden behind a set piece (lamp!) or another character | 0 in any shot where that person speaks or reacts |
| `hand`  | a hand behind another character | check any that are meant to touch (kerchief, slap, grab) |
| `error` | the stage crashed on that frame | 0, always (the real render would crash) |

Fix, re-run, repeat until the report holds only the benign leftovers above.

## 2. Staging rules that prevent the usual problems

- **Furniture:** walk paths go AROUND furniture, using waypoints. Never use a straight line from the door to a seat. Standing on the sofa means y = cushion top (0.49), not a point inside the seat.
- **Doors:** stand centred outside the frame, and walk straight in and out through a point just inside it (`DOORIN`). Near the back wall a card turns only a little toward the camera (the billboard limit is already in direction.js).
- **Sitting:** the seat point sits at the chair's front edge, so the chair stays behind the sitter's card.
- **Lying on the floor:** the card's centre line is about head radius + 3 cm above the floor (0.37 m for our chibi heads). Tuck the floor-side arm; gestures go on the top arm.
- **Two characters close together** (polishing, slapping, grabbing): make the cards parallel (`P.yawLike = '<other id>'`), and keep the one who acts in front.
- **Group shots:** nobody stands between the camera and the speaker. Check the camera line, or use a two-shot from the side where both faces are clear.
- **Props on the head** (glasses, towel): draw them on the character, so they move with the head. Never use a separate fx.
- **Lamps and other tall props:** angle the close-ups so the prop is not between the lens and the face.

## 3. Story and voice

- **Dialogue bridges:** no jumps. Every topic change gets a line that leads into it.
- **TTS style words:** Gemini sometimes reads the style text aloud ("shouting", "flat robotic"). Run speech-to-text on EVERY new clip, and trim with `clip: [a, 99]` in the script generator where needed.
- **Signs and addresses** must be readable on screen: house boards on the set texture, a location card for the main house.

## 4. Visual pass

- Stills of every changed beat in one contact sheet. Look at every face, every sign and every prop.
- About one frame per second across the WHOLE video, not only the act you just changed.
- Then show the preview and wait for approval. Never render before the user says so.

## 5. Ricks style match (added 2026-11-21 after the Ep03 review; see docs/style-guide.md)

Check the episode against the Ricks Clips look before asking for approval. Ep03 had all four of these gaps, and the user had them fixed.

| check | how | must be |
|-------|-----|---------|
| **Cuts** | count `tr: cut()` in direction.js | Hard cuts only on punches (a crash zoom on a shock, a deadpan beat). Everything else uses `flight` (Ep03 `fly()` uses blur 8 and shutter 0.5, so motion shows as a smooth streak, not ghost copies), `whip` or `dissolve`. |
| **Flight paths** | stills mid-move plus the `--overlaps` report | The camera never sweeps through a face, which happens easily when pulling back from an insert. Use a dissolve there instead. A 1–2 frame blurred pillar passing the lens is fine. |
| **Character placement** | stills on each side of a move | Nobody jumps to a new spot. If a character has to move, they walk there on screen, and the camera follows. |
| **Mood light** | 1 fps contact sheet | The light colour follows the beats (Ep03: red shock, orange anger, pink shy, gold prayer, cold blue deadpan) via set `st.key` / `st.fill` plus the grade tint. It must clearly show on faces. It must not spill onto the next character's punchline. |
| **Backgrounds behind faces** | close-up stills | Calm and soft (close-ups use `aperture` about 1.5). No loud high-contrast patterns competing with the face. |
| **Captions** | `chunks` in build/timeline.json | One line each, 1–2 words. Pairs over 15 letters split into single words (speech.js does this automatically). No caption on screen for under about 0.18 s. |
| **Characters** | stills | Off-white heads with a thick outline, simple black faces, bean bodies in clothes, thin limbs, floor shadows. |
