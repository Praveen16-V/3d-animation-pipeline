# 03 - Extra Tools to Reach "Best in Class" Animation Quality

**Channel:** Ulagam Arivom 3D (Tamil 3D science-explainer Shorts)
**Researched:** 10 Dec 2026
**Machine:** Windows 11, RTX 3070 Laptop (8 GB), Blender 5.1, Node 22, Python 3.12, ffmpeg + NVENC
**Current pipeline:** Babylon.js + Vite, all-primitive geometry, deterministic `renderAt(t)`, Puppeteer -> FFmpeg, Gemini TTS (Tamil)

> Licences, prices and star counts were checked on the date above, using the project pages where possible. Some figures (AI-3D pricing, VRAM needs) came from third-party sources that disagree; those are flagged. Re-check any licence before monetised use.

---

## 0. Summary table

| # | Tool | Category | Licence | RTX 3070 / Windows | Verdict |
|---|------|----------|---------|--------------------|---------|
| 1 | **Blender 5.1 headless (`blender -b -P`) + EEVEE toon shading** | Render engine | GPL (outputs are yours) | Excellent | **USE** |
| 2 | **remi-kailli/blender-procedural-animation-skill** | Agent skill (Blender films) | MIT (code) | Built and tested on an RTX 3070 8 GB | **USE** (as a template) |
| 3 | **ahujasid/mcp-for-blender** (formerly blender-mcp) | Blender MCP | GPL-3.0 (v2.4+) | Good (uvx) | **TRY** (look-dev only) |
| 4 | MifBlender MCP | Blender MCP | Free (paid sibling product exists) | Windows listed | SKIP for now |
| 5 | **Grease Pencil Line Art / inverted-hull outlines** | Ink outlines | Built into Blender | Excellent | **USE** |
| 6 | **Geometry Nodes** (forest scatter, toon fire/smoke puffs) | Procedural / VFX | Built into Blender | Excellent | **USE** |
| 7 | **Poly Haven + public API** | HDRIs, textures, models | CC0 assets; API free incl. commercial, needs a "Powered by Poly Haven" credit | n/a | **USE** |
| 8 | **Quaternius** | Stylised low-poly models + animated characters | CC0 | n/a | **USE** |
| 9 | **Kenney** | Low-poly kits | CC0 | n/a | **USE** |
| 10 | **Poly Pizza API** | Low-poly model search | CC0 / CC-BY (filter per model) | n/a | **USE** |
| 11 | ambientCG | PBR textures | CC0 | n/a | TRY |
| 12 | BlenderKit | Models and materials (add-on) | RF / CC0 | Add-on only, weak scripting | TRY (manual) |
| 13 | Sketchfab (CC0/CC-BY filter) | Models | Per model | Download API needs OAuth | TRY |
| 14 | **Hunyuan3D-2 / 2mini (local)** | AI image -> 3D | Tencent community licence (excludes EU/UK/S. Korea; India OK) | Shape about 6 GB OK; texture needs about 16 GB, so **no texture on 8 GB** | **TRY** (shape only, then toon-shade) |
| 15 | TripoSG (local) | AI image -> 3D shape | MIT | 8 GB minimum, Linux-first | TRY |
| 16 | TRELLIS.2 | AI image -> 3D | MIT | Official: 24 GB, Linux only | SKIP locally |
| 17 | **Tripo / Meshy (cloud)** | AI text/image -> 3D | Paid plan = commercial; free tier is CC-BY or non-commercial | Cloud | **TRY** (pay per hero prop) |
| 18 | Hyper3D Rodin (cloud) | AI image -> 3D | Commercial on paid plans | Cloud, about $0.30-0.80 per generation via resellers | TRY |
| 19 | **Mesh2Motion** | Auto-rig + CC0 animations | MIT code, CC0 animations | Runs locally (Node/Docker) | **USE** |
| 20 | Mixamo | Auto-rig + mocap library | Free, royalty-free, Adobe login, no API | Web | TRY (manual) |
| 21 | AccuRIG (Reallusion) | Auto-rig | Free tool | Windows app | TRY |
| 22 | UniRig | AI auto-rig | MIT | 8 GB for inference, Linux-first | TRY later |
| 23 | Rigify | Rig generator | Built into Blender | Excellent | TRY (for 3D hero characters) |
| 24 | **iart-ai/motion-skills** | Agent skills (motion and easing principles) | MIT | Any | **USE** (principles and timing skill) |
| 25 | **JDhruv14/line-art-animation** | Inked 2D figures with procedural gait and springs (SVG) | MIT | Any | **USE** (character base) |
| 26 | JohnHeibel/ClaudeAnimationBase | Hand-painted 2D cartoon kit (p5.js), 31 emotions | MIT | Slow without a strong GPU | TRY (acting reference) |
| 27 | kaomei/stickman-video-director | Stickman Shorts skill (AI-video or code engine) | MIT | Code engine is local | TRY (story/caption patterns) |
| 28 | matinsizen/ai-3d-animator-skill | Three.js + Blender, 14 styles incl. Cel/Anime | MIT | bash/python3 scripts need adapting | TRY |
| 29 | Moh4696/open-3d-skills | Three.js sites and reels | MIT | Any | SKIP (web-site oriented) |
| 30 | nexu-io/motion-anything | Web motion engine, 403 recipes | Apache-2.0 | Any | SKIP (UI/launch videos) |
| 31 | Anil-matcha/zack-d-films-ai-video-generator | AI-video "Zack D" shorts via MuAPI (Veo etc.) | MIT code, paid API | Cloud | SKIP (cost, no control) |
| 32 | scenario-labs/skills | Skills for the Scenario MCP (image/video/3D gen) + Blender "expert tools" | MIT skills, paid service | Cloud | SKIP (unless you subscribe) |
| 33 | calesthio/OpenMontage | Full agent video studio (Remotion/HyperFrames, WhisperX) | **AGPL-3.0** | Windows documented | TRY (borrow ideas, not code) |
| 34 | zhuyansen/awesome-claude-video-skills | Curated list, about 180 repos, security-graded | List | n/a | **USE** (as a discovery index) |
| 35 | **HyperFrames (HeyGen)** | HTML/GSAP -> MP4 compositor | Apache-2.0 | CLI needs Node 22.19+; Studio has a Windows app | **USE** (captions and 2D overlays) |
| 36 | Remotion | React -> MP4 compositor | Source-available; free up to 3 people | Good | TRY (licence limits) |
| 37 | GSAP (all plugins) | Tweening | Free "standard no-charge" licence, commercial OK | Any | **USE** |
| 38 | **WhisperX + Tamil wav2vec2 align model** | Word timestamps | BSD-2 (WhisperX) + MIT model (vakyansh-tamil) | GPU OK | **USE** |
| 39 | stable-ts `model.align()` | Align known text with Whisper | MIT, **archived** | GPU OK | TRY (fallback) |
| 40 | ctc-forced-aligner (MMS) | Forced alignment, 1100+ languages | Code BSD-2; **default model CC-BY-NC** | GPU OK | TRY (non-commercial tests only) |
| 41 | pmndrs/postprocessing, three.js ToonOutlinePassNode | Web toon/outline post-processing | Zlib / MIT | Any | TRY (only if staying in web) |
| 42 | Babylon CellMaterial, `renderOutline`, NME toon shader | Web toon in the current stack | Apache-2.0 | Any | **USE** (quick win for existing scenes) |

---

## 1. Agent skill packs for animation and video

The skill ecosystem has grown a lot in 2026. The index **zhuyansen/awesome-claude-video-skills** (https://github.com/zhuyansen/awesome-claude-video-skills) lists about 180 repos, each with a security grade. Use it to find new skills. Most packs target 2D motion graphics, web pages or paid AI-video APIs. Few target stylised 3D. The useful ones for this channel:

### 1.1 remi-kailli/blender-procedural-animation-skill - USE (as a template)
- **URL:** https://github.com/remi-kailli/blender-procedural-animation-skill
- **What:** Markdown playbooks that take an agent from brief to finished short 3D film in Blender. Covers intake, modelling, look-dev, physics settling, directing, animation, review and finishing. The agent renders, looks at its own renders, and iterates.
- **Licence:** MIT for code and skills. The example films, characters and brands are all rights reserved, so do not reuse those.
- **Fit:** Very good. Both demo films were rendered in Cycles on an **RTX 3070 8 GB**, the same GPU as yours. Runs `blender -b --factory-startup -P script.py`.
- **How Claude drives it:** Copy the skills into `.claude/skills/`. Claude writes one Python script per asset, pose and camera move, renders stills headlessly, reviews them and iterates.
- **Caveats:** No toon/NPR guidance. The author says it works best on simple stylised characters. Hands are rigid meshes, and hair and cloth are out of reach. Add your own toon look-dev skill on top (section 2).

### 1.2 iart-ai/motion-skills - USE (the principles and timing parts)
- **URL:** https://github.com/iart-ai/motion-skills (about 2.8k stars)
- **What:** 10 core skills from a 56+ skill collection: explainer-video, chart-animation, animated-infographic, lower-thirds, **motion-art-direction** and **animation-principles** (easing and timing).
- **Licence:** MIT. Install with `npx skills add iart-ai/motion-skills` or as a Claude Code plugin.
- **Use for:** The animation-principles and art-direction skills give Claude a written motion vocabulary (anticipation, overshoot, hold timing). That fixes the "mechanical tween" problem whatever the render engine. The Remotion parts are less relevant.

### 1.3 JDhruv14/line-art-animation - USE (2D character base)
- **URL:** https://github.com/JDhruv14/line-art-animation (about 1.6k stars)
- **What:** A TypeScript library and Claude skill that draws **inked line-art figures in SVG**. Limbs are two curved pen strokes through the joints. `gait()` solves walking (planted feet, minimum-jerk swings), and `motion.ts` provides springs, pendulums and wind. Includes headless-Chrome frame capture to ffmpeg.
- **Licence:** MIT. Ships as a Claude Code plugin with a small local MCP server for reading its guides.
- **Fit:** This is the closest match to the Ricks Clips / Segment Zero characters (round head, stick limbs) and to the Zelva inked look. Render the characters with alpha and composite them over Blender toon backgrounds. You will need to add hats and uniforms per role and a Tamil-scientist cast.

### 1.4 JohnHeibel/ClaudeAnimationBase - TRY
- **URL:** https://github.com/JohnHeibel/ClaudeAnimationBase (about 3.6k stars)
- **What:** A p5.js + p5.brush starter for hand-painted cartoon videos. One mascot ("Clawd") with **31 acted emotions**, hats, emotes and dances, plus an ANIMATION_GUIDE that makes the agent storyboard, render contact sheets and self-review.
- **Licence:** MIT. Rendering is slow without a dedicated GPU (yours is fine).
- **Use for:** Study its acting and emotion system and its "render contact sheet, critique, fix" loop. Copy that loop into your own pipeline.

### 1.5 kaomei/stickman-video-director - TRY (patterns only)
- **URL:** https://github.com/kaomei/stickman-video-director (about 11k stars)
- **What:** Script -> stickman Shorts with voice-over, captions and SFX, with 20+ styles. Engine A uses AI video models (Google Flow, paid credits). Engine B generates layered image assets and animates them in code locally.
- **Licence:** MIT.
- **Use for:** Story beats, caption styles and SFX timing for Shorts. Its characters are image-model output, so they are less controllable than SVG rigs.

### 1.6 matinsizen/ai-3d-animator-skill - TRY
- **URL:** https://github.com/matinsizen/ai-3d-animator-skill
- **What:** A "Pro 3D Animator" skill with two paths: Three.js (browser, Playwright export) or headless Blender (bpy). 14 art-style recipes, including **Cel/Anime** (toon bands, ink outline, smears), **Cartoon Bold** and **Low-poly Flat**. Five procedural example models.
- **Licence:** MIT. About 100 stars.
- **Fit:** The scripts use `bash` and `python3`, so they need small Windows edits. The models are procedural joint hierarchies, not skinned rigs.
- **Use for:** Mine the style-recipe documents for your toon look-dev skill.

### 1.7 calesthio/OpenMontage - TRY (ideas only)
- **URL:** https://github.com/calesthio/OpenMontage
- **What:** A full "agent video studio": 11 pipelines, Remotion or HyperFrames rendering, WhisperX word timestamps, Piper TTS, stock-footage tools.
- **Licence:** **AGPL-3.0.** Fine for personal use of the outputs, but do not copy its code into a pipeline you might share or sell.
- **Fit:** No 3D or Blender pipeline. Useful for its caption and subtitle tooling ideas.

### 1.8 The rest - SKIP
| Repo | Why skip |
|---|---|
| Moh4696/open-3d-skills (MIT) | Built for 3D web sites (scroll films, cursor rigs). Only `frame-capture` and `render-reel` overlap with what you already have. |
| nexu-io/motion-anything (Apache-2.0) | UI and launch-video motion. Not 3D storytelling. |
| Anil-matcha/zack-d-films-ai-video-generator (MIT) | Runs everything through paid MuAPI (nano-banana, Veo 3.1, MiniMax TTS). Per-video cost, no frame-level control, no Tamil-specific narration control. |
| scenario-labs/skills (MIT) | Needs a Scenario account (paid usage). Its "expert tools" for Blender duplicate what Blender MCP or plain `bpy` already give you. |
| Other 3D entries in the awesome list (cinematic-3d-video, DisturbedMediaGroup/claude-animation-skill) | Small; worth a 10-minute skim of their camera-move notes only. |

---

## 2. Blender automation for quality (the biggest lever)

**Main recommendation:** keep Babylon for quick diagrams, but move "hero" shots to **Blender 5.1 EEVEE with a toon look, rendered headlessly**. Everything in the Wing It references (stepped-band fire, charcoal smoke, cel clouds, low-poly pines with hard shadows) is standard Blender NPR technique. Blender Studio's own film *Wing It!* was made entirely in EEVEE with custom toon shading. Its production files are behind the Blender Studio subscription and the licence was not confirmed.

### 2.1 Headless rendering - USE
- **How:** `blender -b scene.blend -P build_shot.py -- --shot 03` for scene building, then `blender -b shot.blend -a` for animation, or `-f N` for single frames (good for review stills).
- **Cycles + OptiX:** `blender -b file.blend -E CYCLES -a -- --cycles-device OPTIX`. Set the device in the script too (`prefs.addons['cycles'].preferences.compute_device_type = 'OPTIX'`), because a known bug report says the CLI flag alone can fall back to CPU.
- **EEVEE:** For toon work EEVEE is the right engine. It is near real time on a 3070 and gives the "Shader to RGB" node that toon shading relies on (Cycles has no Shader to RGB). On a laptop with a display attached, headless EEVEE works normally.
- **Output:** PNG sequence or EXR -> ffmpeg `h264_nvenc` / `hevc_nvenc`. Keep your deterministic contract: one Python file per shot, seeded randomness, no UI state.

### 2.2 Toon / NPR shading in EEVEE - USE
- **Core recipe:** Diffuse BSDF -> **Shader to RGB** -> **Colour Ramp set to Constant** (2-4 hard bands) -> mix with a palette colour, plus a fresnel rim light. This produces the stepped-band look on fire, clouds and trees.
- **New in Blender 5.1:** A **Raycast shader node** in both EEVEE (screen-space only) and Cycles. Blender ships a toon-shading demo file that uses it. It is useful for contact shadows and hard cast-shadow masks inside toon materials.
- **Third-party add-ons (paid, not needed at first):** Stylized BSDF (targets 5.1), Make It Toon! (needs Blender 5.3+). The EEVEE NPR prototype and Goo Engine ports are not merged into 5.1, so ignore them for now.
- **Lighting:** One strong sun with sharp shadows (small angle), a cool-tinted world or HDRI for fill, AO on, a little bloom (keep it low; strong bloom washes out toon fire). Colour management: AgX or Standard, with a final colour-balance pass in the compositor.

### 2.3 Ink outlines - USE
| Method | Look | Cost | Notes |
|---|---|---|---|
| **Inverted hull** (Solidify modifier, flipped normals, black emission material) | Clean, even cartoon outline | Very cheap | Best default for props, trees and characters. Fully scriptable. |
| **Grease Pencil Line Art modifier** | Inked, tapered, graphic-novel lines (Zelva look), crease and silhouette lines | Medium | Real 3D-aware ink. Bake Line Art before final render for speed. Grease Pencil data still does not work with Geometry Nodes. |
| Freestyle | Classic line rendering | Slow | Use only if Line Art fails. |
| Compositor edge detect (depth/normal pass) | Post-process outline | Cheap | Good extra layer for distant scenery. |

### 2.4 Geometry Nodes - USE
- **Forests:** Distribute Points on Faces -> Instance on Points (Quaternius or Kenney pines) with random scale and rotation, density driven by a vertex group or noise. Scriptable from Python by building node groups or appending a saved node group from a "library.blend".
- **Toon fire and smoke:** Animated metaball or icosphere "puff" instances that grow, rise and shrink, shaded with a 3-band constant ramp (yellow -> orange -> red, or charcoal greys for smoke) plus an inverted-hull outline. This is the standard technique behind stylised explosion packs. Free tutorials: Simon3D's anime-explosion Geometry Nodes video (see the BlenderNation "Anime Explosion Smoke" post) and the 80.lv "2D-style 3D explosion with Geometry Nodes" breakdown.
- **Cel clouds:** Clusters of displaced spheres, remeshed (Voxel Remesh in Geometry Nodes), with a 2-band toon material and a soft rim.

### 2.5 Blender MCP servers
- **ahujasid/mcp-for-blender** - **TRY** for look-dev
  - URL: https://github.com/ahujasid/blender-mcp (now "mcp-for-blender", about 38k stars).
  - What: Runs Python inside a live Blender, takes viewport/camera/render screenshots (`look` tool), searches Poly Haven, Sketchfab and Poly Pizza, and calls Tripo, Hunyuan3D, Rodin or Meshy for generation.
  - Licence: **GPL-3.0 from v2.4.0** (MIT up to 2.3.4). Outputs are yours either way.
  - Windows: Install with `winget install astral-sh.uv`, then `uvx mcp-for-blender setup`. Known issues: `spawn uvx ENOENT` (use the full path) and Smart App Control blocking (use `py -m blender_mcp`).
  - Security: arbitrary code execution and an unauthenticated localhost socket. Keep it on localhost, save files first, and consider `BLENDER_MCP_SAFE_MODE=1`.
  - Verdict: Great for interactive look-dev ("make this pine look like Wing It", see screenshot, adjust). For **production** renders stay with plain headless scripts. They are deterministic, version-controllable and need no running GUI.
- **MifBlender** - SKIP for now. A free Windows MCP server with hundreds of typed tools for Blender 3.6-5.2. Listings disagree on tool count and it is tied to a paid product (MifBridge). Re-evaluate if ahujasid's server disappoints.

### 2.6 Rigging and auto-rigging
| Tool | URL | What | Licence | Fit | Verdict |
|---|---|---|---|---|---|
| **Mesh2Motion** | https://github.com/Mesh2Motion/mesh2motion-app | Mixamo-like: upload a GLB, pick a skeleton type, auto-assign animations, export GLB | MIT code, **CC0 animations** | Runs locally (`npm run dev` or Docker). No CLI documented, but there is an API.md | **USE** |
| Mixamo | https://www.mixamo.com | Auto-rig humanoids + large mocap library | Free, royalty-free, Adobe login | Web only, no official API | TRY (manual batch) |
| AccuRIG | https://actorcore.reallusion.com/auto-rig | Auto-rig, better fingers than Mixamo | Free | Windows app, GUI | TRY |
| UniRig | https://github.com/VAST-AI-Research/UniRig | AI skeleton + skinning for any mesh (animals, machines) | MIT | 8 GB for inference, Linux-first, full checkpoint not yet released | TRY later |
| Rigify | Built into Blender | Generates full control rigs from metarigs | Built-in | Fully scriptable | TRY for 3D hero characters |
| Quaternius Universal Base Characters + Universal Animation Library | https://quaternius.com | Already-rigged CC0 characters + CC0 animations (glTF) | CC0 | n/a | **USE** for background extras |

**Character strategy:** Your references use **2D characters in 3D worlds**, so you do not need full 3D character rigs. Two good routes:
1. **SVG/canvas characters** (line-art-animation style) rendered with alpha, then composited over Blender plates in HyperFrames or ffmpeg. Fastest, and closest to Ricks Clips.
2. **Grease Pencil characters inside Blender**. They live in 3D space, so camera moves, parallax and lighting stay consistent. They can be built and keyed from Python (the Grease Pencil v3 API changed in Blender 4.3+, so check examples against 5.1).

---

## 3. Free asset libraries (commercial use)

| Library | URL | Content | Licence | API Claude can call? | Verdict |
|---|---|---|---|---|---|
| **Poly Haven** | https://polyhaven.com, API: https://github.com/Poly-Haven/Public-API | HDRIs, PBR textures, realistic models | **CC0** | **Yes**, free REST API, commercial OK. Live-API apps must show a "Powered by Poly Haven" credit | **USE** |
| **Quaternius** | https://quaternius.com | Stylised low-poly nature, buildings, vehicles, animals, rigged characters + animation library | **CC0** | No (direct downloads, itch.io) | **USE** |
| **Kenney** | https://kenney.nl/assets | Low-poly kits (city, nature, space, trains, vehicles) | **CC0** | No (zip downloads) | **USE** |
| KayKit | https://kaylousberg.itch.io | Stylised low-poly kits + character animations | CC0 | No | USE |
| **Poly Pizza** | https://poly.pizza | 10k+ low-poly models (many ex-Google Poly) | Per model: CC0 or CC-BY (some NC/SA, so filter) | **Yes**: `https://api.poly.pizza/v1/`, free key in `X-Auth-Token` header; also built into Blender MCP | **USE** |
| ambientCG | https://ambientcg.com | PBR materials, HDRIs | CC0 | Yes (public JSON API) | TRY (Poly Haven covers most needs) |
| BlenderKit | https://www.blenderkit.com | 48k+ free models, materials, HDRIs | Royalty-free or CC0, commercial OK | Only through the Blender add-on; poor for headless scripting | TRY (manual) |
| Sketchfab | https://sketchfab.com (filter "Downloadable" + CC0/CC-BY) | Huge variety | Per model; CC-BY needs credit | Download API needs OAuth token; supported by Blender MCP | TRY |

**Practical rule:** Build a local `assets/` library once (Quaternius + Kenney + selected Poly Haven HDRIs). Normalise everything to GLB, real-world scale and a shared toon palette, and record source and licence in a `credits.json`. Toon-shading CC0 low-poly assets is the fastest way past "programmer art". The trains, trees, buildings and vehicles already exist.

---

## 4. AI 3D model generation

Use AI generation only for **hero props that no library has** (for example a specific Indian locomotive, ISRO rocket or temple). Then re-shade them with your toon material. That hides texture flaws and gives a consistent look.

| Tool | URL | Quality | Cost | Local on 8 GB? | Licence / commercial | Verdict |
|---|---|---|---|---|---|---|
| **Hunyuan3D-2 / 2mini (+Turbo)** | https://github.com/Tencent-Hunyuan/Hunyuan3D-2 | Good shapes; 2.1 adds PBR textures | Free | **Shape: yes** (about 6 GB official). **Texture: no** (16 GB official for shape + texture). 2mini (0.6B) is the safest. Windows supported. API server + Blender add-on included | Tencent Hunyuan 3D Community Licence: **excludes EU, UK, South Korea**; India is fine; limited commercial use (reported under 1M MAU, check the LICENSE) | **TRY** (shape-only -> toon shade) |
| TripoSG | https://github.com/VAST-AI-Research/TripoSG | Sharp, clean geometry, no textures | Free | 8 GB minimum, Linux-first install | MIT | TRY |
| TRELLIS.2 | https://github.com/microsoft/TRELLIS.2 | Very high (PBR GLB, 512-1536 res) | Free | Official: 24 GB, Linux only. Community 8 GB claims are unverified | MIT (nvdiffrast has its own NVIDIA licence) | SKIP locally; use hosted demos |
| **Tripo (cloud)** | https://www.tripo3d.ai | Very good, fast, built-in auto-rig | Pro about $20/month; API pricing reported at about $1 per 100 credits, about 40-50 credits per model (sources disagree on whether API needs a Business plan) | Cloud | Paid = commercial; free tier is CC-BY or non-commercial (sources conflict) | **TRY** |
| **Meshy (cloud)** | https://www.meshy.ai, API docs: https://docs.meshy.ai | Very good, has low-poly mode, remesh, rig | API needs Pro (about $20/month, 1,000 credits); text-to-3D preview 5-20 credits | Cloud | Free plan output is CC-BY 4.0; paid = commercial | **TRY** (low-poly mode suits toon) |
| Hyper3D Rodin Gen-2 / 2.5 | https://hyper3d.ai (also via fal.ai) | Top-tier detail | About $0.30-0.80 per generation via resellers (fal.ai lists $0.40 for Gen-2.5) | Cloud | Commercial on paid use | TRY for 1-2 hero assets |

**How Claude drives these:** All four cloud services have REST APIs (Python `requests`), and Blender MCP wraps Tripo, Hunyuan3D, Rodin and Meshy. Local Hunyuan3D exposes `python api_server.py --port 8080` (curl-able). Workflow: generate a 2D concept in your target style -> image-to-3D -> decimate/remesh -> toon material + outline -> asset library.

---

## 5. Stylised VFX (fire, smoke, explosions, clouds)

### 5.1 In Blender - USE
- **Geometry Nodes "puff" systems** (section 2.4). Spawn spheres along a path or burst, drive scale with a curve (fast in, slow out), offset upward with noise, and shade with a **constant colour ramp** (3 bands) plus an outline. Charcoal smoke trails: the same system with grey bands, larger puffs, slower decay and a darker outline. Fully deterministic, renders fast in EEVEE, and matches the Wing It reels closely.
- **Mantaflow smoke + toon shader** - possible but slow and fiddly to stylise. Use only for one-off hero explosions. Quantise the volume density with a colour ramp in the Principled Volume.
- **Flipbooks:** Render a toon explosion once (transparent PNG sequence), then reuse it as an image-sequence plane or a Babylon sprite sheet. Build a library of 10-15 effects (fire loop, small/large explosion, smoke trail, dust puff, steam, spark burst, cloud puff).
- **EmberGen** (JangaFX) - SKIP. Excellent, but paid only (30-day trial). Blender Geometry Nodes covers the stylised look.
- Paid shortcut (optional): "Stylized Explosions" on Superhive/Blender Market (royalty-free, EEVEE + Cycles).

### 5.2 In Babylon (existing scenes) - quick wins, USE
- **CellMaterial** (`@babylonjs/materials`, Apache-2.0) for banded toon lighting, or the **Node Material Editor toon shader** as a base for custom 3-band ramps.
- **Outlines:** `mesh.renderOutline = true` (inverted hull, cheap), `EdgesRenderer` for hard edges, or a depth/normal Sobel post-process (add FXAA; forum reports say it can darken distant areas and may not work on WebGPU).
- **Motion blur for free:** Because `renderAt(t)` is deterministic, render 4-8 sub-frames between t and t + 1/fps and average them (accumulation blur). This gives real, physically correct motion blur in Puppeteer capture.

### 5.3 In Three.js - only if you migrate
- `MeshToonMaterial` + **ToonOutlinePassNode** (WebGPU) or `OutlineEffect` (WebGL); pmndrs/postprocessing (Zlib) for bloom, SMAA, outline and LUT. Not worth a migration on its own. Blender is the bigger quality jump.

---

## 6. Motion quality (fixing "mechanical tween motion")

| Need | Tool / technique | Licence | Verdict |
|---|---|---|---|
| Easing with personality | GSAP eases (`back.out`, `elastic`, `expo.inOut`, CustomEase); all ex-Club plugins (MorphSVG, SplitText, CustomEase) now free | GSAP standard no-charge licence (commercial OK; restriction only on competing no-code animation tools) | **USE** |
| Springs (deterministic) | Analytic damped-spring formula `x(t) = 1 - e^(-ζωt)(cos ωd·t + …)` in a tiny `spring(t, stiffness, damping)` helper; `motion` / popmotion (MIT) as references | MIT | **USE** |
| Secondary motion | Lagged followers (each child follows its parent with a delay + spring), pendulum and wind helpers (line-art-animation `motion.ts`), Blender **Wiggle Bones** / spring-bone add-ons for antennae, hats and cables | MIT / GPL | **USE** |
| 12 principles as rules | iart-ai `animation-principles` skill + a channel "motion bible" skill: every move has anticipation (5-8 frames), overshoot (5-10%), settle, and holds of at least 12 frames before narration beats | MIT | **USE** |
| Camera | Damped "follow" rig (spring on position and look-at), slow push-ins, gentle Perlin handheld noise (0.2-0.5 deg), rack-focus/DoF on reveals. In Blender: camera on a Bezier path + Follow Path + noise F-curve modifier | Built-in | **USE** |
| Motion blur | Blender EEVEE/Cycles motion blur (shutter 0.5); in Babylon, sub-frame accumulation (5.2) | Built-in | **USE** |
| Keyframe tooling | Theatre.js (core Apache-2.0, studio AGPL) | Mixed | SKIP (development has slowed; GSAP + code springs are enough) |
| Smear frames | Short stretched copies or a motion-blur-shaped "smear" mesh on fast moves (Cel/Anime recipe in matinsizen skill) | n/a | TRY |

**Biggest single change:** stop using linear or plain ease-in-out tweens. Ban them in the skill/CLAUDE.md, require spring or overshoot easing plus a 2-4 frame stagger between related parts. Make Claude render a **contact sheet** (every 4th frame tiled) for each shot and critique timing before the full render.

---

## 7. Captions and compositing

### 7.1 Word-level timestamps for Tamil
You already **have the exact script** (it goes into Gemini TTS), so use **forced alignment** (align known text to audio). It is more accurate than transcription.

| Tool | URL | How | Licence | Verdict |
|---|---|---|---|---|
| **WhisperX with a Tamil align model** | https://github.com/m-bain/whisperX | WhisperX has **no default Tamil aligner** (its defaults cover te, hi, ml but not ta). Pass `--align_model Harveenchadha/vakyansh-wav2vec2-tamil-tam-250` (MIT, Wav2Vec2 CTC). Better still, skip ASR: call `whisperx.align()` directly with your script text as the segments | WhisperX BSD-2; model MIT | **USE** |
| stable-ts | https://github.com/jianfch/stable-ts | `model.align(audio, text, language='ta')` aligns known text using Whisper (Tamil is a Whisper language). Outputs SRT/ASS/JSON word timings | MIT, but **archived** (development paused) | TRY (fallback; still works) |
| ctc-forced-aligner | https://github.com/MahmoudAshraf97/ctc-forced-aligner | `ctc-forced-aligner --audio_path a.wav --text_path t.txt --language tam --romanize` -> word JSON | Code BSD-2; **default MMS model is CC-BY-NC 4.0** | TRY (tests only; swap the model for commercial use) |

**Tip:** Gemini TTS gives no timestamps. Generate narration **one sentence per call** (or split on silence with ffmpeg `silencedetect`). Sentence boundaries are then exact, and the aligner only has to place words inside each sentence. Tamil words are long, so show one word, or 2 short words, at a time.

### 7.2 Rendering big outlined Tamil captions
- Tamil needs proper text shaping (conjuncts, vowel signs). **Browser rendering (HyperFrames, Remotion, Babylon GUI) shapes Tamil correctly.** ffmpeg/libass shapes correctly only if your libass build includes HarfBuzz, so test before relying on ASS burn-in.
- Fonts (SIL OFL, free commercial): Noto Sans Tamil (Black), Mukta Malar ExtraBold, Catamaran Black, Hind Madurai Bold. Style: white fill, 8-12 px black stroke, drop shadow, yellow highlight on the key word, a scale "pop" (1.15 -> 1.0 spring) on each word.

### 7.3 Compositor: HyperFrames vs Remotion
| | HyperFrames | Remotion |
|---|---|---|
| URL | https://github.com/heygen-com/hyperframes | https://www.remotion.dev |
| Authoring | Plain HTML + CSS + GSAP/Lottie/Three.js, no build step | React components |
| Rendering | Seeks frames in headless Chrome -> FFmpeg, deterministic | Same idea; more mature cloud renderer (Lambda) |
| Licence | **Apache-2.0, no render fees or thresholds** | Source-available: free for individuals and companies up to 3 people; Company Licence beyond that (contractors may count in v5) |
| Claude support | 9 official skills (`npx skills add heygen-com/hyperframes`) | Official Remotion skills widely available |
| Fit for you | Very close to your current Puppeteer + `renderAt(t)` model. Can layer Blender plates (video), 2D SVG characters and captions | Good, but React adds a layer you do not need |
| **Verdict** | **USE** | TRY (only if you need its ecosystem) |

---

## 8. Recommended stack

Render all hero 3D shots in **Blender 5.1 EEVEE** driven by headless Python scripts that Claude writes. Use a single reusable toon "look" (Shader-to-RGB constant ramps, hard sun shadows, inverted-hull outlines, optional Grease Pencil Line Art for the inked Zelva style), Geometry Nodes for forests, clouds and puff-based fire and smoke, and CC0 assets from Quaternius, Kenney, Poly Pizza and Poly Haven, with occasional Tripo, Meshy or local Hunyuan3D-2mini hero props re-shaded to match. Characters are 2D inked SVG rigs (built on line-art-animation's gait and spring code) or Grease Pencil objects, composited with word-by-word Tamil captions in **HyperFrames**. Timings come from **WhisperX forced alignment with an MIT Tamil wav2vec2 model**, and final encodes use ffmpeg NVENC. Babylon stays for fast diagrammatic inserts, upgraded with CellMaterial, outlines and sub-frame motion blur. The remi-kailli Blender skill (proven on an RTX 3070) and iart-ai's animation-principles skill serve as the agent playbooks.

## 9. Top 5 things that would raise quality most

1. **Switch hero shots to Blender EEVEE with a proper toon look-dev template** (banded shading, strong key-light shadows, rim light, outlines, colour grade). Lighting and shading are the biggest gap between "programmer art" and the Wing It reels.
2. **Replace primitives with a curated CC0 low-poly asset library** (Quaternius, Kenney, Poly Pizza, Poly Haven HDRIs) plus a few AI-generated hero props. Same toon material on everything gives instant visual coherence.
3. **Add characters with acting**: 2D inked SVG or Grease Pencil characters (round heads, role hats and uniforms) with an emotion and pose library, placed inside the 3D sets. This adds the missing "character".
4. **Write a motion bible skill and enforce it**: springs and overshoot instead of plain tweens, anticipation and settle, staggered secondary motion, damped camera rigs with subtle handheld noise, real motion blur, and a contact-sheet self-review before every full render.
5. **Build a reusable toon VFX and caption kit**: Geometry Nodes puff fire, smoke, explosions and cel clouds rendered to flipbooks, plus big outlined word-by-word Tamil captions timed by forced alignment and rendered in HyperFrames.

---

### Sources (main)
- https://github.com/zhuyansen/awesome-claude-video-skills
- https://github.com/iart-ai/motion-skills
- https://github.com/remi-kailli/blender-procedural-animation-skill
- https://github.com/Moh4696/open-3d-skills
- https://github.com/matinsizen/ai-3d-animator-skill
- https://github.com/kaomei/stickman-video-director
- https://github.com/nexu-io/motion-anything
- https://github.com/Anil-matcha/zack-d-films-ai-video-generator
- https://github.com/scenario-labs/skills
- https://github.com/JDhruv14/line-art-animation
- https://github.com/JohnHeibel/ClaudeAnimationBase
- https://github.com/calesthio/OpenMontage
- https://github.com/ahujasid/blender-mcp
- https://mcpservers.org/servers/mifsopo1/mifblender
- https://www.cgchannel.com/2026/03/discover-5-key-features-in-blender-5-1
- https://developer.blender.org/docs/release_notes/5.1/grease_pencil/
- https://studio.blender.org/films/wing-it/
- https://www.blendernation.com/2022/04/10/anime-explosion-smoke/
- https://80.lv/articles/2d-style-3d-explosion-created-in-blender-with-geometry-nodes
- https://docs.blender.org/manual/en/4.5/advanced/command_line/arguments.html
- https://github.com/Poly-Haven/Public-API
- https://quaternius.com/packs/universalanimationlibrary.html
- https://www.cgchannel.com/?p=170308 (BlenderKit)
- https://github.com/Tencent-Hunyuan/Hunyuan3D-2
- https://huggingface.co/tencent/Hunyuan3D-2/blob/main/LICENSE
- https://github.com/microsoft/TRELLIS.2
- https://github.com/VAST-AI-Research/TripoSG
- https://github.com/VAST-AI-Research/UniRig
- https://github.com/Mesh2Motion/mesh2motion-app
- https://docs.meshy.ai/api/pricing
- https://www.3daistudio.com/3d-generator-ai-comparison-alternatives-guide/ai-3d-generator-pricing-compared
- https://fal.ai/models/fal-ai/hyper3d/rodin/v2.5
- https://github.com/m-bain/whisperX (alignment.py default models)
- https://huggingface.co/Harveenchadha/vakyansh-wav2vec2-tamil-tam-250
- https://github.com/jianfch/stable-ts
- https://github.com/MahmoudAshraf97/ctc-forced-aligner
- https://github.com/heygen-com/hyperframes
- https://www.remotion.dev/docs/license/faq
- https://webflow.com/blog/gsap-becomes-free
- https://threejs.org/docs/pages/ToonOutlinePassNode.html
- https://forum.babylonjs.com/t/how-can-i-create-a-beautiful-outline-for-meshes-aka-cell-shading/61556
- https://jangafx.com/software/embergen
