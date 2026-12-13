# 08 — Segment Zero vehicle look: "Why Did the Soviets Put Wings on a Tank?" (E6s4-H8uzaE)

Studied on 11 Dec 2026 from 20 full-resolution frames (1080×1920, every 3 s). 57 s Short by @segmentzero: the A-40 winged tank.

## How the vehicles are built (all doable in three.js code, no downloads needed)

- **Simple hard-surface shapes, well proportioned.** The tank hull is boxes and extruded slopes with small chamfers. Roadwheels are cylinders with a hub and a rim lip. Nothing is high-poly; the silhouette and proportions carry the realism.
- **Lots of small functional details:** hatches, vent louvres, rivet and bolt lines, tow hooks and eyes, a steel cable with shackles, antennas, mirrors, track links, and wire bracing between the wings. Roughly 20–40 small parts per vehicle.
- **Surface detail lives in textures, not geometry:** corrugated-metal stripes on the tail and fuselage, rib lines on the fabric wings, panel seams, a slightly darker grime band at the bottom edges.
- **Matte paint, not gloss:** roughness around 0.6–0.8, almost no clear-coat. Top faces are lighter (sky light) and sides darker. Small colour variation per panel, with no single flat colour.

## Light and colour (most of the "wow")

- **Golden-hour key light:** low warm sun (peach/orange), long soft shadows, rim light on edges.
- **Cool fill:** deep blue sky gradient overhead, blue-grey shadows. The warm/cool contrast is what makes it look rich.
- **Palette:** saturated but limited. Olive green + warm peach + sky blue, with red as the only accent (star, warning).
- **Atmosphere:** haze in the distance (fog tinted to the sky colour), strong depth of field, heavy camera motion blur, light bloom on the sun and fire. No film grain.
- **Ground and world:** cracked concrete with tar lines and dirt, and forests of many simple instanced trees. The detail density is high, but each item is simple.

## What we change in our pipeline

1. Material presets → matte (roughness 0.55–0.8), per-panel colour jitter, edge/grime gradient, panel-line + corrugation + rivet textures generated in code.
2. Light preset "golden hour": low warm sun, blue sky hemisphere, sky-tinted fog, warm rim light.
3. Remove glossy clear-coat from painted objects; keep gloss only for glass, chrome and water.
4. Keep building machines in code (like Segment Zero). Download only nature and backgrounds if needed (CC0 HDRI skies, Poly Haven ground textures, trees), with the owner's OK.
