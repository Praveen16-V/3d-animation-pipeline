# Segment Zero light, colour and motion, measured at 30 fps

Studied 11 December 2026 at the owner's request ("learn more from the Segment Zero videos for the lighting and
colors, 30 frames per second"). Four Shorts were downloaded (608×1080, 30 fps, video only), measured on every
frame, viewed as frame grids, then deleted. Only this note is kept.

| Short | Setting |
|---|---|
| t62JpTmUGNs | steam train, autumn valley (outdoor) |
| E6s4-H8uzaE | A-40 flying tank, golden hour (outdoor) |
| E-gp4pJgPIc | AI shutdown, labs and rooms (indoor, the closest to our kitchen shots) |
| UmNxiv1XK-k | airship cabin, portholes (indoor, warm practical light) |

Tool: `analyze.py` (per frame: mean luma, contrast = luma std, % pixels below 6 % luma "crushed" and above
96 % "clipped", HSV saturation, shadow tint = blue − red in the darkest quarter, highlight tint = red − blue in
the brightest quarter, k-means palette) and `motion.py` (frame-to-frame and 1-second change).

## Numbers (all 0–1 scale)

| | Train | Tank | AI rooms | Airship | **Segment Zero range** | **Our fridge v3 (before fixes)** |
|---|---|---|---|---|---|---|
| Mean brightness | 0.40 | 0.42 | 0.53 | 0.56 | **0.40–0.56** | 0.36 |
| Darkest 10 % of frames | 0.29 | 0.38 | 0.23 | 0.31 | **0.23–0.38** | **0.10** |
| Shadow brightness | 0.20 | 0.18 | 0.23 | 0.28 | **0.18–0.28** | **0.09** |
| Crushed-black pixels | 1 % | 1 % | 7 % | 4 % | **1–7 %** | **33 %** |
| Contrast | 0.17 | 0.20 | 0.23 | 0.24 | **0.17–0.24** | 0.25 |
| Saturation | 0.33 | 0.39 | 0.37 | 0.43 | **0.33–0.43** | **0.58** |
| Shadow tint (+ = cool) | +0.02 | 0.00 | +0.02 | −0.12 | **neutral to slightly cool** | −0.10 (warm, red) |
| Highlight tint (+ = warm) | +0.08 | +0.22 | +0.12 | +0.18 | **+0.08 to +0.22** | +0.24 |
| Frames with motion | 96 % | 99 % | 92 % | 84 % | **84–99 %** | 100 % |
| Seconds with a big picture change | 97 % | 100 % | 95 % | 93 % | **93–100 %** | low: one framing per 6–13 s |

Palettes: Segment Zero is dominated by mid neutrals (warm greys, beige, slate, navy) with one or two saturated
accents at 5–8 % of the frame (teal, sky blue, orange). Ours was dominated by near-black maroon (43 % of pixels in
two dark-maroon clusters), from the back-of-fridge and coil shots.

## What the frames show

- **Base is neutral and bright; colour comes from accents.** Pale tiled walls, beige floors, grey machines.
  Saturated colour sits on a few things: a glowing orb, a red lever with a red glow, neon blocks, a gold rim.
- **Every room has its own light colour** (white lab, purple neon room, golden chess hall), so a cut changes the
  mood as well as the framing.
- **Local coloured practical light**: the hero object throws a soft glow of its own colour onto nearby walls
  (red beside the SHUTDOWN lever, blue around the AI orb, gold around portholes).
- **Shadows are lifted, never black**: the darkest quarter of a frame averages 0.18–0.28. Soft ambient occlusion
  in corners, soft shadow edges.
- **Outdoor: golden hour.** Low warm sun, long soft shadows, blue sky fill, haze, strong depth of field and
  motion blur on fast moves.
- **The picture changes almost every second.** Hard cuts are only every 1.5–6 s, but between cuts the camera
  flies, whips, orbits or tracks so the frame keeps changing (93–100 % of seconds).
- **Ink lines are on the characters**, drawn like 2D faces. Machines get painted trim lines and panel seams,
  not black outlines.
- **End card**: a small red "subscribe" pill at the top for the last 1–1.5 s while the shot keeps moving.

## Targets for our renders

- Mean brightness 0.42–0.52, darkest 10 % of frames ≥ 0.22, crushed pixels ≤ 7 %.
- Saturation 0.35–0.45: neutral base, saturated accents only on the part being explained.
- Shadows neutral or slightly cool (blue − red ≥ 0); highlights warm (+0.08 to +0.2).
- A new framing every 1.5–3 s, with whips or flashes between; the camera never holds.
- Coloured practical glow from the hero part onto its surroundings.

## Update: 12 Shorts (11 Dec 2026, owner asked for at least 10)

Added 8 more, measured every frame at 30 fps, then deleted: pesHEx2iVts (Nobel jar), v6CeIQoC_Po (Czech trap),
jScOW4C-eb4 (train drinking water), g4ryx5D0G3o (snow train fan), s9tiDKZ9kiw (Night Witches), xsw_2Xz0bIQ (traffic town),
0onFRmC_qJ8, UnAZfyqz26w.

| Measure | Median of 12 | Range |
|---|---|---|
| Mean brightness | 0.46 | 0.27–0.58 |
| P10 brightness | 0.32 | 0.17–0.43 |
| Crushed black pixels | 2.4 % | 0.4–7.1 % |
| Saturation | 0.41 | 0.31–0.55 |
| Shadow tint (blue − red) | 0.00 (neutral) | −0.19 to +0.18 |
| Highlight warmth (red − blue) | +0.17 | −0.09 to +0.30 |
| Shadow brightness | 0.21 | 0.12–0.30 |
| Contrast | 0.20 | 0.17–0.24 |
| Seconds with a big picture change | 84–100 % | |

What the frame grids show:
- **One setting colour per video**: snow blue-white (snow train), mint-green lab walls (Nobel jar), orange-gold for the atom close-up. The hero object brings the only strong accent (red fan, orange jar).
- **Warm practical lights** (windows, lamps, headlights) glow against a cooler base; night scenes go deep blue, not black.
- **Macro inserts**: they cut inside the subject (a sea of gold atoms with faces, ice crystals), lit brightly, for 2–4 s.
- **Energy bursts** on key words: a blue radial glow behind the spinning fan blades.
- Night video (Night Witches) is the only one under 0.3 brightness; even there blacks stay above 4 %.

Fridge v5 after re-tuning (exposure 0.72, colour 1.55): brightness 0.50, crushed 2.3 %, saturation 0.35,
shadow brightness 0.20, highlight +0.15 — all inside the 12-Short range. Shadows read warm (−0.19) because of
the maroon body. Picture changes in 70 % of seconds (theirs 84–100 %): the main gap left.
