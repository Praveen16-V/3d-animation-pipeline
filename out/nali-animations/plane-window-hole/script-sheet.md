# Script & Narration Sheet: The Hole in Your Plane Window

**Status: DRAFT 1, waiting for the owner's approval of the hook, the script and the narration style. No animation code and no render until approved.**

## 0. Hook (the owner confirms this one separately)

| Option | Type | Spoken line | On screen at frame 0 | What happens by 3 s |
|---|---|---|---|---|
| A | Strange physical action, as a statement (default) | "They drilled a hole through your plane window. On purpose." | A drill bit pushing through a window layer, sparks, a window-seat passenger staring at the tiny hole. Caption "A HOLE". | Whip to the window from the passenger's side, hologram of three layers fades in, the hole glows yellow, chip "ON PURPOSE" pops. |
| B | Question everyone has had | "What is that tiny hole in your plane window for?" | The window close-up, a finger pointing at the dot, clouds behind. | Push-in on the dot, whip to a passenger scratching their head with a question mark. |
| C | Visual shock first | "There's a hole in the window of a plane, thirty-five thousand feet up." | The dot in the window with the earth tiny below, a sweat drop on the passenger. | Camera pulls back to show the whole plane, then punches in on the hole. |

**Recommended: A.** It states one strange physical action, speaks to "you" like Nali's hits, and shows the stake in frame 0. The title uses Nali's winning pattern: "Your Plane Window Has a Hole. On Purpose. ✈️".
**Confirmed by the owner:** not yet.

## 1. Topic and plan
- **Channel:** Nali Animations
- **Why this topic:** Nali's top three Shorts (26–28K views) are "an everyday thing is designed on purpose" stories, about 35 s long. This one is something every flyer has seen, it has a clear hidden reason, and it shows well as a cutaway. It is not a Segment Zero story and is not among Nali's earlier episodes. The plane theme matched the biggest hit (ep66, the dark cabin).
- **Format and length:** 9:16 Short, about 39 s, 155 words. The answer is held to about 22 s, past the half-way point.
- **Ending:** the last line loops into the first.
- **Facts and numbers:** all qualitative, no numbers. Sources:

| Claim in the script | Source |
|---|---|
| A cabin window is three layers (outer, middle, inner) | AFAR; Mental Floss |
| The outer layer carries the pressure; the middle layer is a backup; the inner "scratch pane" protects the others | AFAR; Mental Floss; Fortune (quoting pilot Mark Vanhoenacker in Slate) |
| The hole is drilled through the middle layer and lets pressure equalize, so the outer layer carries the load | AFAR; Mental Floss; Fortune |
| If a layer ever gives out, it's the outer one | Fortune (quoting Slate) |
| Trapped air between sealed layers would expand and compress as the plane climbs and descends, straining the other layers | Mental Floss |
| The hole also lets moisture out, so the window stays fog-free | AFAR; Mental Floss; Fortune |
| Outside air at cruising height is thin and very cold; the cabin is pressurized to something like a few thousand feet above sea level | AFAR; Mental Floss |
| Chip packets swell in flight | Common knowledge, used only as a 2 s picture. Optional. |

Sources: https://www.afar.com/magazine/why-airplane-windows-have-tiny-holes · https://www.mentalfloss.com/transportation/planes-airports/why-airplane-windows-have-tiny-holes · https://fortune.com/2015/06/01/airplane-window-holes/ (quoting a Slate column by pilot Mark Vanhoenacker; the Slate column itself was not opened). One travel site says the hole protects the inner pane; most sources say the outer pane takes the load and the middle pane is the backup, which is what the script follows.

## 2. Script (hook A)

Times are estimates at about 4.2 words per second; real times come from `voice-check.json` after the voice is built.

| # | Time | Spoken line | What we see | Caption words / chip |
|---|---|---|---|---|
| 1 | 0.0–2.4 | They drilled a hole through your plane window. On purpose. | Drill pushes through a window layer, sparks; hologram of three layers; hole glows yellow. | A HOLE / ON PURPOSE |
| 2 | 2.4–5.3 | You've seen it. A tiny dot, at the bottom, on every flight. | Window seat close-up, finger points at the dot, passenger shrugs. | A TINY DOT |
| 3 | 5.3–11.0 | Up high, the air outside is thin and freezing. Inside, the cabin is kept comfortable. That difference pushes on every window, the whole flight. | Whip outside: plane at cruising height. Particle world: a few lonely air molecules with faces outside, a crowd of molecules inside pressing on the window. Chips: OUTSIDE THIN / INSIDE COSY. | THIN AIR / PUSHING |
| 4 | 11.0–13.1 | So a plane window isn't one pane. It's three. | Cutaway: the window peels into three layers. | THREE |
| 5 | 13.1–17.9 | The outer layer takes the push. The middle layer is a backup. The inner layer just protects them from scratches. | Counted chips: 1 OUTER = LOAD, 2 MIDDLE = BACKUP, 3 INNER = SCRATCH. A child scratches the inner layer with a key and the others stay clean. | 1 · 2 · 3 |
| 6 | 17.9–21.7 | But trapped air between the layers would swell and squeeze, like a chip packet on a flight. | 2 s analogy: a chip packet puffs up on a tray table, then the air-between-layers bubble swells against the panes, red pulse. | TRAPPED AIR |
| 7 | 21.7–23.1 | That's what the hole is for. | Whip to the hole; it glows yellow; the red pulse stops. | THE HOLE |
| 8 | 23.1–27.1 | It lets cabin air flow through, so the outer layer carries the load, and the backup stays fresh. | Air molecules stream through the hole; the outer pane takes the push, the middle pane relaxes (colour goes from red to green). Chip: BACKUP READY. | OUTER = LOAD |
| 9 | 27.1–30.7 | If a layer ever gives out, it's the outer one. And the backup is waiting. | Outer layer cracks in a toon crack, the green middle layer holds. | BACKUP WAITING |
| 10 | 30.7–33.3 | The hole also lets moisture out, so your window stays clear. | Droplets drift out through the hole; the window stays clear while a fogged window in the next seat is blank. | NO FOG |
| 11 | 33.3–37.0 | So next flight, find that dot. It isn't a flaw. Someone drilled it there, on purpose. | Passenger finds the dot and smiles; last frame returns to the drill from frame 0. Subscribe pill. | ON PURPOSE |

## 3. Narration style
- **Voice:** Gemini 3.8 Flash TTS, `Aoede` (female), the voice Nali's recent hits use; Edge `en-US-AvaNeural` as fallback (`channels/nali-animations/voice-settings.json`). A short voice sample of the hook can be made on request.
- **Tone:** curious and respectful, short sentences, no jokes about danger.
- **Speed:** 4.0–4.4 words per second (Segment Zero). Nali's recent hits run slower (about 3.5), so the pace is a decision for the owner.
- **Reference episode:** none yet; this one becomes it if approved.

## 4. Other choices
- **Captions:** 1–2 words, swapped on the spoken word, centred at y 1344.
- **Music and sound effects:** low bed; a soft "tick" on each chip; a hiss as air passes through the hole; a quiet crack at line 9.
- **On-screen brand:** YouTube and Instagram handles, top-left.
- **Title ideas:** "Your Plane Window Has a Hole. On Purpose. ✈️" (recommended) · "That Tiny Dot on Your Plane Window Isn't a Mistake".
- **Pinned comment idea:** "Be honest: what did you think that dot was? ✈️👇"
- **Thumbnail idea:** a huge window with the glowing hole, the passenger puppet pointing at it, text "ON PURPOSE".

## Owner approval
- [ ] Hook (A, B or C)
- [ ] Script
- [ ] Narration style
- [ ] Other choices
- Approved by the owner on: not yet
