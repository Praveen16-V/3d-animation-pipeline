# Director review: fridge-10s (11 Dec 2026) — self-graded

First run of the shared director's Gate B. The second-reviewer step was not run, so the builder graded its own work.

**Verdict: FIX FIRST** (item 4), unless the owner is happy to render it as a test sample.

## Found by this review and fixed

| What was wrong | Time | Fix |
|---|---|---|
| Water droplets depended on the previously drawn frame, which could cause a jump in a parallel render | 3.2–10 s | Droplet state is now set on every frame |
| Handle badges and the temperature / checklist chips sat outside the safe zones | whole video | Moved inside |
| Long caption word ran into the right margin | 1.3–2.1 s | Long words shrink to fit |
| Hard-edged box under the red problem glow | 4.1–6.4 s | Glow is now a soft halo |

Automatic checks after the fixes: no page errors, deterministic, text inside safe zones with no overlaps, 100% of frames moving.

## Checklist items that still fail or are weak

| # | Result | Time | What is wrong | Fix |
|---|---|---|---|---|
| 4 | Fail | 0–0.33 s | The ice falls with no visible cause | A steel tumbler tipping the ice, or hands only |
| 7 | Weak | 6.3–6.6 s, 8.8–9.0 s | The fly-to and the push to the compressor blur past the subject for a few frames | Shorter blur, keep the fridge centred |
| 8 | Weak | 7.3–8.8 s | The fridge interior reads pale at phone size | More colourful food, cooler interior light |
| 14 | Weak | 9.3–9.6 s | The arrow overlaps the copper pipes | Move the arrow to the side of the compressor |
