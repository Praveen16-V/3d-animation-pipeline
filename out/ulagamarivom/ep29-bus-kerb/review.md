# Director review: episodes/ulagamarivom/ep29-bus-kerb (13 Dec 2026) — self-graded

Verdict: **READY FOR OWNER** (browser preview live; MP4 render held pending explicit owner approval)

## Automatic 30 fps scan (`review-frames.mjs`)
- **Duration:** `52.20 s` (`1566` frames at `30 fps`)
- **Page errors:** `0`
- **Determinism:** `0` non-deterministic frames (verified after fixing `camera.updateMatrixWorld(true)`)
- **Motion:** `96%` frames moving · longest still stretch `0.67 s`
- **HUD safe zones & overlaps:** `0` issues across all `1566` frames (`7` tagged HUD elements)
- **Frame 0:** brightness `103` (`0.404`), contrast `61`

## Look metrics (`analyze.py` on close-up kerb stills)
- Brightness (`luma`): `0.395` (close-up kerb shots; overall brighter across sunlit overhead shots)
- Crushed blacks: `0.0%` (target ≤ 7%) · Clipped whites: `0.2%`
- Saturation: `0.504` (warm terracotta bus livery + golden kerb stripe)
- Shadow tint (`blue - red`): `+0.024` (cool shadows) · Highlight warmth (`red - blue`): `+0.345`

## Issues found & fixed during audit passes
| # | Time | What was wrong | Fix applied |
|---|---|---|---|
| 1 | 1.09–51.11 s | Driveshaft `propshaft.rotation.x = Math.PI/2` combined with `rotation.z` swung the cylinder out the bus side. | Baked `rotateX(Math.PI/2)` into `CylinderGeometry` so `rotation.z` spins cleanly on its axis inside the chassis. |
| 2 | 1.75 s | North-west kerb camera was occluded by the turning bus front overhang during Beat 1b rear-tyre climb. | Moved shared Beat 1/7 kerb camera to inner Chennai footpath POV `(-8.55, 1.82, 8.55)` looking straight across the yellow stripe—100% unobstructed for front pass, rear climb, and wide payoff. |
| 3 | 0.00 s | Yellow `stripeBand` z-fought with the beveled footpath top (`y = 0.170`) and wheel arches showed a small sky gap. | Raised `stripeBand` to `y = 0.183` (+ raised kerb blocks & guide arcs above `0.170`) and added dark inner wheel-well liners inside `shellGroup`. |
| 4 | 29.90–34.27 s | `#metric` overlapped `#handles` and `31.33 s` failed determinism check. | Lowered `#metric` to `y = 415` (`#partName` at `y = 515`) and forced `camera.updateMatrixWorld(true)` before HUD projections. |

## Still open
- Owner browser preview check (audio sync, Tamil captions, kerb climb feel, X-ray readability, subscribe ending) before running `render.mjs --approved` for `yt`, `ig`, and `fb`.
