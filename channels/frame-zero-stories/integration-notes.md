# Integration notes (from module builders)

- Fog per shot (scene.fog.density): night ~1 km out .0009, night close .0022, Penang dawn .0007, island day .0008. Preset night is .0011.
- Night key light moved to the sea side (presets.js sun.dir [.55,.5,.45]); moon disc stays at [.45,.42,-.62].
- Explosion first flash too big (fills half the frame for 2 frames): scale the flash down at integration.
- Searchlight + SpotLight + hotspot + bloom blows tank to white: use light:false or lower lightIntensity.
- Ships: grey turns sepia in golden/dawn — cool ship.materials.grey/.super/.hull per shot.
- Train roof riders: lower toon root ~.35 m when using POSES.sit.
- Tea-shop interior dark in shopkeeper close-up: add a fill light.
- Holo fake funnel = index 3 (stern). Emden has 10 guns.
- Call loadSetFonts() once before building sets; renderer.compile early to avoid first-frame shader stalls.
