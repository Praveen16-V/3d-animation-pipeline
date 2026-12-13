# Shared 3D Asset Library

Reusable procedural Three.js models (`assets/procedural/`) and binary GLB models (`assets/glb/`) shared across all channels and episodes.

## Using assets in a scene
Every episode served via `engine/server.mjs` maps `/assets/*` and `/engine/*` automatically:

```js
import { makeCompressor, makeFridge } from '/assets/procedural/refrigerator.js';
import { makeRoom } from '/assets/procedural/tamil-kitchen.js';
```

## Adding a new asset
1. **Procedural model:** add a `.js` module under `assets/procedural/` importing helpers from `/engine/materials.js`, and export a factory returning `{ group, ... }`.
2. **GLB model (Blender / Sculta / downloaded):** place `<name>.glb` under `assets/glb/` (after cleaning with HullYeah if AI-generated, and getting owner OK for downloads).
3. Register the asset in `assets/catalog.json` so directors and builders can discover and reuse it instead of rebuilding from scratch.
