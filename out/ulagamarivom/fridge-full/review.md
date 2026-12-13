# Director review: fridge full episode (11 Dec 2026) — self-graded

Verdict: READY FOR OWNER, with the open items below.
Checks: `review/checks.json`: all automatic checks pass (no page errors, deterministic, 96% of frames moving, longest still 2.97 s, all tags inside the safe zone).
Sheet: `review/sheet.jpg` (24 frames). Frame 0: `review/frame0.jpg`.

| # | Pass/Fail | Time | What is wrong | Fix |
|---|---|---|---|---|
| 1 | Pass | 0–3 s | Hook shows the back coil with heat waves, caption "அனல்", chip "வெப்பம்". Two visual events by 3 s. | None |
| 2 | Fail | 0–3 s | The coil reads black, not hot orange. The colour script wants `#ff6a10` on the coil. Frame 0 is also dark (brightness 24). | Give the coil an emissive hot tint and lift the hook exposure |
| 3 | Pass | 3–7 s | Fan pointed at the fridge, red ✕ tag "வாயு ஓடல" appears at 7 s. | None |
| 4 | Pass | 7–18 s | Compressor with "இது Compressor", R600a chip at 12–18 s. One glow at a time. | None |
| 5 | Pass | 18–29 s | Condenser with red problem tag, heat waves rise, sun chip "வெயில்". | None |
| 6 | Pass | 29–40 s | Capillary tube with "இது Capillary Tube", red pulse on the tube. | None |
| 7 | Pass | 40–51 s | Panels lift at 40 s, evaporator labelled, −18°C chip. | Panels lift at 40 s, not 51 s as in the bible. Update the bible. |
| 8 | Pass | 51–63 s | Surprise line in a red tag, one heat glow runs freezer to coil. | None |
| 9 | Pass | 63–70 s | Panels close, wide golden-hour shot, "கமெண்ட்" caption. | None |
| 10 | Fail | 63–70 s | A dark arrow-like stick shows below the fridge in the payoff. The compressor arrow is set to hidden, so this is another object. | Find and hide it |
| 11 | Open | 0–70 s | Steps 2 and 3 have no sourced measured figure (the 022 pattern uses one per step). | Source two figures, or accept none |

Still open: nothing for the owner to decide except the review of the preview.
