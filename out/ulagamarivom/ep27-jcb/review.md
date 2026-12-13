# Director review: episodes/ulagamarivom/ep27-jcb (12 Dec 2026) — Inner-JCB Cutaways + 30 fps Audit Verified

Verdict: **READY FOR OWNER** *(all 5 JCB inner cutaway bays built inside the real JCB 3DX with removable opaque outer panels, tight closeups, and 3,180/3,180 frames audited at native 30 fps; ready for owner live preview inspection before render)*

## 1. Automated Gate B Checks (`review/checks.json` & `scan_30fps.json` — post inner-cutaway pass)
- **Duration / FPS:** `106.0 s` (`3,180` frames at `30 fps`, voice-first from `audio-v2/voice-check.json`)
- **Full 30 fps Scan (`3,180` frames):** `0` page errors, `0` flat frames, `0` freezes (`maxFreezeSec: 0`), `0` safe-zone violations
- **Determinism:** `100%` (`nonDeterministicAt: []`)
- **Motion:** **`100%` moving frames**, longest still stretch **`0 s`**
- **Frame 0:** brightness `125/255` (`0.490`), contrast `53`
- **Safe Zone & Overlap (`[data-hud]` × 6):** `0` issues (`textIssues: {}`)

## 2. Segment Zero Measurements (3 fps, `analyze.py` + `seconds-changing.py`)
- **Mean brightness (`luma`):** `0.531` (target `0.40–0.56` ✅) · `lumaP10`: `0.469` · `shadowLuma`: `0.270` · `highlightLuma`: `0.801`
- **Contrast:** `0.212` (target `0.17–0.24` ✅)
- **Crushed blacks (<6% luma):** `0.3%` (target `≤ 7%` ✅) · **Clipped (>96%):** `0.2%`
- **Saturation:** `0.346` (target `0.33–0.45` ✅)
- **Highlight warmth (`R − B`):** `+0.134` (target `+0.08 to +0.22` ✅)
- **Shadow tint (`B − R`):** `-0.125` (warm due to 26% sunlit TN red-soil foreground `#bf602e` — permitted setting-colour note per checklist #14)
- **Seconds with big change:** `54%` (median `0.064`, one continuous move per subject per owner's 11 Dec camera rule)

## 3. Independent Reviewer Findings & Fixes Applied

| Checklist # | Independent Review Finding (Pass 1) | Fix Applied & Verified (Pass 2) |
|---|---|---|
| #3, #27 | Captions at `15.46s`, `28.71s`, `99.38s`, `103.79s` caught small mid-pop (~35% scale) | Clamped `#capWord` pop scale to `0.88–1.0` so words stay full readable size on every frame (`sheet.jpg` verified) |
| #4, #6, #20 | Crowbars straight/floating at Frame 0; JCB bucket cropped off | Added fulcrum stone + 3 bowed steel crowbars wedged under boulder lip with active prying motion + JCB dipper framed right (`frame0.jpg`) |
| #5, #12, #21, #24 | Tractor (`6–11s`), Car Tire (`28s`), and full JCB (`41–73s`, `99–104s`) cropped; `86s` sparks floating above trench | Widened tractor (`z = 8.35`), car tire (`z = 6.25`), and full-JCB cameras (`z = 9.4–10.6`, centered on `x = -0.2`); lowered bucket teeth into trench at `82.7–88.2s` with sparks anchored to bucket tip |
| #10 | §4 Shot List lacked exact trigger voice words | Added exact Tamil trigger words to every row of `look-and-shot-bible.md` §4 |
| #16, #17, #28 | Flat orange dirt slab, lollipop trees, flat-shaded rocks, untrimmed yellow panels | Added procedural mottled red-soil dirt/pebble texture (`makeEarthMat`), multi-cluster 2-tone neem trees, smooth-shaded displaced `IcosahedronGeometry` rocks, charcoal boom trim stripe, and cutaway steel riser pipes on the Spool Valve (`assets.js`) |
| #22, #25 | `இது Hydraulic Oil` pointer missed pipe & crossed caption; problem text pills used instead of red pulses; `#bigStat` slightly near right edge | Fixed `Hydraulic Oil` target to `localToWorld(-0.10, 0.44, 0.08)` with pill lifted above pipe (`19.88s`, `24.29s`); shifted `#bigStat` inward (`right: 218px`); replaced problem text pills with pure numeric chips + 3D red part pulses (`textIssues: {}`) |
| #23 | Subtle `OutlinePass` edge line | Boosted `OutlinePass` (`edgeStrength: 4.8`, `edgeThickness: 1.8`, `#ffd23f`) targeting active parts |
| #26 | `1.43 s` frozen end (`104.54–105.97 s`) | Blended linear + easeInOut camera motion (`0.55*lin + 0.45*easeInOut`) → `100%` moving frames, `0.03 s` longest still |

## 4. 20 fps Frame-by-Frame Animation Audit & Fixes (12 Dec 2026)
Full 2,120-frame scan at 20 fps (`0` flats, `0` freezes) + 11 high-density 20 fps visual contact strips audited and re-verified after fixes:

| # | Window | Glitch Found at 20 fps | Fix Applied & Visually Verified |
|---|---|---|---|
| 1 | `2.9–6.2 s` | Hook JCB bucket cropped/disconnected while boulder disappeared into bucket | Centered `hookJcbA/B` (`tgt.x = 0.55, z = 8.6`); animated bucket sweeping physically into the trench (`2.9–3.85 s`) to meet and scoop the boulder |
| 2 | `6.2–11.4 s` | Tractor cable thin/low and edges tight in frame | Framed tractor (`-0.95`) & boulder (`+1.10`) cleanly inside `z = 7.45`; thickened/elevated steel cable (`r = 0.042, y = 0.68`) with 14 bright snap sparks at `9.5 s` |
| 3 | `11.4–25.5 s` | Small piston rod poked slightly high; oil lift hesitated after `16.5 s` flash; `#bigStat` popped from tiny scale | Shortened small piston rod (`0.42`), boosted air squish bounce, started oil lift immediately at `16.55 s`, clamped `#bigStat` pop min scale to `0.86` |
| 4 | `33.2–40.6 s` | Detached opaque cylinder shell overlapped yellow boom; push↔pull oil colour snapped in 1 frame | Lifted `cutawayShell` cleanly UP & hidden (`< 0.72`); smoothly cross-faded chamber oil colours (`36.75–37.25 s`) |
| 5 | All stage swaps (`6.2, 11.4, 16.5, 25.5, 33.2, 46.8, 57.73, 82.67, 88.2, 97.2 s`) | Floating spool beads outside closed pipes; 1-frame mid-whip teleports on stage swaps | Added `THREE.DoubleSide` open-front cutaway steel riser pipes cradling rising oil beads; added crisp `0.24 s` white-flash cuts (`FLASHES`) with `0.0 s` whip at every stage swap |
| 6 | `57.73–68.57 s` | Climax JCB slightly off-centre with stray cutaway shell | Centered `climaxA/B` (`tgt.x = 0.35, z = 10.2`) and ensured detached cylinder shell is hidden |
| 7 | `68.57–82.67 s` | `Math.sin(1.4 * PI)` caused sudden backward/forward sign-flip during stabilizer level-out | Replaced with C1-continuous tilt (`-0.145 rad` back → `0.0` level over `74.2–76.4 s`) as stabilizer legs plant and lift rear tires |
| 8 | `82.67–88.2 s` | Bucket hovered above trench instead of biting bedrock | Corrected arm kinematics (`boom: -0.24, dipper: -0.26, bucket: -0.22`) so teeth physically bite grey bedrock slab with sparks bursting directly off the teeth and pulsing red hoses |
| 9 | `88.2–97.2 s` | Relief valve beads popped in all at once; oil tank clipped right edge | Added progressive `streamFront` (`90.85–91.55 s`) shooting amber oil from valve mouth into the fully framed right oil tank (`reliefA/B` `tgt.x = 0.35–0.40`) |
| 10 | `97.2–106.0 s` | Payoff JCB slightly right-biased; dumped boulder did not drop from exact bucket release point | Centered `payoffA/B` (`tgt.x = 0.30, z = 10.6`) and computed exact `jcb.boulderMount` world release point at `101.4 s` so boulder drops under parabolic gravity (`y0 - 0.5 * 9.2 * dt^2`) as bucket curls open |

## 5. Inner-JCB Opaque Cutaways, Tight Closeups & Full 30 fps (`3,180`-Frame) Audit (12 Dec 2026)
Moved all 5 JCB mechanical subsystems directly **inside the real JCB 3DX** (removing the 3 detached tabletop benches for Pump, Spool Valve, and Relief Valve) with removable opaque outer metal panels that glide cleanly off-screen and tight closeup cameras, then audited all `3,180` frames at native **30 fps** + 7 high-density 30 fps contact strips:

| # | Window | Outer Part Removed (Opaque Lift-Off) | Inner Mechanism Shown in Tight Closeup (Verified at 30 fps) |
|---|---|---|---|
| 1 | `25.5–33.2 s` | Front yellow engine hood (`hoodCover`) + raised front loader arms | Diesel engine block, spinning crankshaft pulley, meshing Steel & Bronze **Hydraulic Gear Pump**, glowing amber oil pipe, and live red-needle **Pressure Gauge** (`32 PSI` tire → `3,850 PSI · 110×`) |
| 2 | `33.2–40.6 s` | Boom cylinder outer yellow half-shell (`cutawayShell`) | **Boom Hydraulic Cylinder** in tight closeup: chrome rod, grooved piston head with twin black O-ring seals, brass hose ports, glowing oil beads, and smooth push↔pull dual-chamber cross-fade |
| 3 | `46.8–57.73 s` | Cab side console cover (`cabPanelR`, mounted clear above rear tire) | **Spool Valve Manifold** inside JCB operator console: sliding chrome spool rod, 3 bronze machined lands, linked cab joystick, and 3 open-front cutaway steel riser pipes routing amber oil |
| 4 | `74.2–82.67 s` | Rear right stabilizer sleeve cover (`stabR.cover`, positioned behind rear tire at `x = 1.44`) | **Stabilizer Hydraulic Jack Ram** inside the yellow sleeve: expanding amber oil pushing the sealed steel piston & chrome rod down to plant the footpad and lift the rear rubber tire off the earth |
| 5 | `88.2–97.2 s` | Side hydraulic tank door (`tankCoverR`, between front & rear tires) | **Pressure Relief Valve & Cutaway Oil Reservoir**: crimson over-pressure line compressing the helical steel spring, lifting the bronze conical poppet, and shooting a progressive golden oil jet straight back into the JCB's oil tank |

- **30 fps Polish Fixes Verified:** Raised Spool Valve above rear tire (`y = 1.54`) & hid risers when closed; lifted front loader arms clear of the engine pressure gauge; moved stabilizer legs behind rear tire (`x = 1.44`) and centered closeup; increased lift travel on all 5 outer covers so every panel glides completely off-screen with zero 1-frame disappearance.

## Still Open (for Owner Live Browser Check)
- Inspect the upgraded inner-JCB cutaways & tight closeups in live playback at `http://127.0.0.1:5181/` (interactive player with synced `voice.mp3`).
- Final MP4 render (`node engine/render.mjs episodes/ulagamarivom/ep27-jcb --approved` for `--platform yt` and `--platform ig` / `--platform fb`) remains **locked** until owner explicitly approves rendering.
