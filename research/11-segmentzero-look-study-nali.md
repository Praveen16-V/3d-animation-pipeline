# 11 — Segment Zero look study for Nali: characters, sets, light, camera (top 10 Shorts, 30 fps)

Studied 12 December 2026 for Nali Animations, after the owner rejected the first Nali preview ("we need the characters, camera movements, lighting and scenes exactly like the segment zero"). The 10 most-viewed Segment Zero Shorts (list in 05a/05b) were watched in the browser and paused at 12–18 points each, plus close-up frames of every character type. Nothing was downloaded. Timing numbers at 30 fps are already in 05a, 05b and 09 and are not repeated; this note covers **what the picture is made of**, which those files under-describe.

Videos: pesHEx2iVts (Nobel jar), t62JpTmUGNs (train sand), v6CeIQoC_Po (Czech trap), at0Zr2AVcMA (escape tunnel), NZNwLGbbQi8 (hill station), UmNxiv1XK-k (Red Baron), xsw_2Xz0bIQ (traffic town), 0onFRmC_qJ8 (empty lawn), E-gp4pJgPIc (AI shutdown), UnAZfyqz26w (Churchill ARK).

## What our first Nali build got wrong (the gap list)

| Ours (rejected) | Segment Zero (every one of the 10) |
|---|---|
| Bare beige wall, one seat, empty sky | **Every frame is full of set**: shelves of bottles, chandeliers, carpets, wallpaper, signs, trees, fences, flags, crowds. No empty backgrounds anywhere. |
| Explanation on abstract slabs over flat blue/yellow fields | **Cutaways happen in the real object, in its world**: the tunnel is a slice of the real ground under the real camp; the tank is a cyan hologram parked on the real road. The world stays visible around it. |
| Shaded 3D sphere heads, small heads | **Big flat-looking cream discs**, head as wide as the body, thick ink outline, drawn 2D faces, drawn hair. |
| Plain capsule body in one colour | **Costume printed on the body**: collars, ties, buttons, pockets, belts, zips, badges, flag patches, waistcoats. |
| Huge uppercase condensed captions | **Lowercase, as spoken, with punctuation** ("grins," "because"), heavy geometric sans (Montserrat ExtraBold look), white with a thin dark stroke and soft shadow, about 80 px tall at 1080 wide, centre at 70 % height. |
| Big boxed handle badges | Only a tiny faint "© SEGMENT ZERO" watermark near the top right of centre. |
| Mostly front-on, mid-distance, locked cameras | Low angles, over-shoulder, close-ups with the head filling 40–60 % of the width, foreground objects blurred, camera always flying. |
| Flat even light | Golden-hour or warm practical light, heavy bloom on brass/lamps/sun, light shafts through windows, strong background depth of field. |

## Characters (measured from close-ups)

- **Proportions** (head diameter = 1 unit): body width 0.9–1.0; body height 1.4–1.6 (shoulder to hem); legs 0.9–1.1; total height about 3.5 heads. Arms leave the body at the top third and are 0.9 heads long.
- **Head**: a flat-faced disc (reads 2D, can turn about 30°), cream `#F2EDE3`, lit by the scene with a soft gradient (warmer on the sun side). Ink outline about 3 % of head width, near-black warm brown `#1B0F08`. The head sits straight on the body, no neck.
- **Face** (drawn, swapped whole): small black oval eyes about 0.33 heads apart at mid-height; short stroke brows; small mouth low on the face. Sets seen: neutral dots, smug half-lids, angry squint "> <", shocked dot-in-circle, worried zig-zag mouth with sweat drop, gritted-teeth grin, closed sleepy, big open laugh. Glasses and moustaches are drawn on the face texture.
- **Hair**: a dark drawn shape over the top and back of the head with a spiky or swept fringe edge; it breaks the head outline. Bald and grey-haired variants. Hats are 3D props with outlines (helmets, caps, top hats, crowns, goggles).
- **Body**: one rigid rounded block, slightly bean-shaped (wider at the hem). The costume is painted on: lab coat with lapels and red tie, hoodie with drawstrings and zip, uniform with belt and buttons, waistcoat, dress (cone body). Lit with a soft gradient, outlined.
- **Limbs**: thin black sticks (about 4 % of head width), straight, with small black oval shoes and tiny round hands. Two-segment legs when walking.
- **Acting**: whole-face swaps on 1 frame, rigid body tilts, arm snaps in 3–4 frames, no lip-sync (see 05a/05b for frame counts).
- **Cast size**: scenes are populated: 2–8 characters in most wide shots, crowds in town or ceremony shots, background extras doing small loops.

## Sets

- **Real, specific, dense.** Each setting is modelled with its typical clutter: lab = bottle shelves + chalkboard + lab door with "LAB. 3" sign; server room = racks, screen, warning signs, cables; border post = flag, barrier, sentry box, sandbags, trees; station = platform planks, signs, crates.
- **One hero object, richest of all**: the train, tank, jar or switch has small parts, trim lines, brass, rivets, labels, and gets the only strong glow.
- **Labels live in the world**: signs, boards, painted numbers ("No. 2" on the hillside), printed body labels. HUD chips are few (1–3 per video) and small.
- **Environment shading**: smooth PBR-ish matte materials, low-poly faceted foliage, no outlines on the world (except the most toon Nobel video), soft ambient occlusion in corners.
- **Analogy scenes are full sets too** (kitchen with checker floor for "socks", phone photo at sunset, roller coaster), never a blank studio.
- **Metaphor worlds** (sea of gold atoms with faces, wall of brass portholes) are filled edge to edge.

## Light

- **Outdoor**: golden hour, low warm sun behind-side, long soft shadows, blue haze on distance, bloom on the sun. Story turns often switch noon → sunset.
- **Indoor**: bright neutral base (pale tiles, cream walls) with warm practical lights: windows glowing, lamps, chandeliers, a red glow from the danger switch. Windows are bright, slightly blown out, with light falling on floors.
- **One accent glow** on the hero part. Shadows lifted (never black). Numbers in 09: brightness about 0.46, saturation about 0.41.
- **Depth of field everywhere**: backgrounds soft on every medium and close shot; frequent blurred foreground object (lamp post, jar, ramp edge).

## Camera (how shots are framed)

- **Close and low.** Character close-ups fill 40–60 % of the width; machines are shot from wheel height looking up.
- **Over-shoulder and point-of-view** shots (behind the pilot, binocular mask).
- **The camera is always flying**: push-ins on holds, fly-to moves between framings, blur whips between places, crane-ups for reveals (frame counts in 05a/05b).
- **Depth layers in every frame**: foreground object, character, set, distant background.

## Captions and HUD

- Captions: lowercase as spoken, punctuation kept, 1–2 words, heavy geometric sans, white, thin dark stroke plus soft drop shadow, about 80 px cap-to-baseline at 1080 wide, centre 70 % height, hard swap on the word.
- Chips: small dark rounded pills with a coloured icon and short upper-case text ("1 TON", "PAID", "GRIP ✕"), anchored in the world, 6-frame pop.
- Progress map: small dark rounded panel top centre when the story counts steps.
- Watermark: tiny, faint, top area. Subscribe: small red pill "+ Subscribe for more" at the top for the last ~1.4 s.

## For Nali

Nali keeps its own top-left handles (owner's brand), but makes them small and quiet like the Segment Zero watermark. Everything else follows this note. The Nali skills in `channels/nali-animations/skills/` turn it into rules and code.
